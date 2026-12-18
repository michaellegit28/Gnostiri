import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { planContentReversal } from "@/lib/content-reversal";

export const dynamic = "force-dynamic";

const TARGET_TYPE = "courseModule";

type RevertResult =
  | { status: "not-found" }
  | { status: "missing-source"; version: number }
  | { status: "invalid-source"; version: number }
  | { status: "latest-requested"; latestVersion: number }
  | { status: "ok"; version: number };

function isCourseModuleSnapshot(snapshot: unknown): snapshot is {
  title: string;
  orderIndex: number;
} {
  if (typeof snapshot !== "object" || snapshot === null) return false;
  const candidate = snapshot as Record<string, unknown>;
  return (
    typeof candidate.title === "string" &&
    candidate.title.trim().length > 0 &&
    typeof candidate.orderIndex === "number" &&
    Number.isFinite(candidate.orderIndex)
  );
}

/**
 * POST /api/admin/content/course-modules/{targetId}/revert { version, reason? }
 *
 * Restore a module's title and ordering. Identity fields (id, courseId, slug)
 * are never restored, because a reversal must not silently move a module to a
 * new address or a different course.
 */
export async function POST(req: NextRequest, { params }: { params: { targetId: string } }) {
  const { user, authorized } = await requireAdmin();
  if (!authorized || !user) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { version?: unknown; reason?: unknown } | null;
  const requestedVersion = Number(body?.version);
  if (!Number.isInteger(requestedVersion) || requestedVersion < 1) {
    return NextResponse.json({ error: "version must be a positive integer" }, { status: 400 });
  }
  const reason = typeof body?.reason === "string" && body.reason.trim() ? body.reason.trim().slice(0, 500) : null;

  try {
    const result = await prisma.$transaction(async (tx): Promise<RevertResult> => {
      const moduleRow = await tx.courseModule.findUnique({
        where: { id: params.targetId },
        select: { id: true, title: true, orderIndex: true },
      });
      if (!moduleRow) return { status: "not-found" };

      let revisions = await tx.contentRevision.findMany({
        where: { targetType: TARGET_TYPE, targetId: params.targetId },
        orderBy: { version: "desc" },
        take: 100,
      });

      if (revisions.length === 0) {
        const baseline = await tx.contentRevision.create({
          data: {
            targetType: TARGET_TYPE,
            targetId: params.targetId,
            version: 1,
            snapshot: moduleRow,
            changedById: user.id,
            changedByEmail: user.email,
            reason: "Baseline recorded before reversal",
          },
        });
        revisions = [baseline];
      }

      const plan = planContentReversal({
        targetType: TARGET_TYPE,
        targetId: params.targetId,
        currentSnapshot: moduleRow,
        revisions,
        requestedVersion,
        reason,
        validate: isCourseModuleSnapshot,
      });

      if (plan.status === "not-found") return { status: "not-found" };
      if (plan.status === "missing-source") return { status: "missing-source", version: plan.version };
      if (plan.status === "invalid-source") return { status: "invalid-source", version: plan.version };
      if (plan.status === "latest-requested") return { status: "latest-requested", latestVersion: plan.latestVersion };
      if (plan.status === "baseline") return { status: "missing-source", version: plan.baseline.version };

      const snapshot = plan.reversal.snapshot as {
        title: string;
        orderIndex: number;
      };

      await tx.courseModule.update({
        where: { id: params.targetId },
        data: {
          title: snapshot.title,
          orderIndex: snapshot.orderIndex,
        },
      });

      await tx.contentRevision.create({
        data: {
          targetType: TARGET_TYPE,
          targetId: params.targetId,
          version: plan.reversal.version,
          snapshot: plan.reversal.snapshot as unknown as Prisma.InputJsonValue,
          restoredFromVersion: plan.reversal.restoredFromVersion ?? null,
          changedById: user.id,
          changedByEmail: user.email,
          reason: plan.reversal.reason,
        },
      });

      return { status: "ok", version: plan.reversal.version };
    });

    if (result.status === "not-found") return NextResponse.json({ error: "Module not found" }, { status: 404 });
    if (result.status === "missing-source") return NextResponse.json({ error: `Version ${result.version} does not exist` }, { status: 404 });
    if (result.status === "invalid-source") return NextResponse.json({ error: `Version ${result.version} is not a valid module snapshot` }, { status: 422 });
    if (result.status === "latest-requested") return NextResponse.json({ error: `Version ${result.latestVersion} is current; nothing to reverse` }, { status: 400 });

    return NextResponse.json({ reverted: true, version: result.version, restoredFrom: requestedVersion });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A newer revision was written; retry" }, { status: 409 });
    }
    throw error;
  }
}