import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { planContentReversal } from "@/lib/content-reversal";

export const dynamic = "force-dynamic";

const TARGET_TYPE = "assessmentItem";

type RevertResult =
  | { status: "not-found" }
  | { status: "missing-source"; version: number }
  | { status: "invalid-source"; version: number }
  | { status: "latest-requested"; latestVersion: number }
  | { status: "ok"; version: number };

// Content fields only. reviewStatus and needsCheck are deliberately absent:
// a reversal must not silently change human review state, and an agent must
// never write verified status.
function isAssessmentSnapshot(snapshot: unknown): snapshot is {
  stem: string;
  options: Prisma.InputJsonValue;
  correctAnswer: string | null;
  explanation: string | null;
  marks: number;
  negativeMarks: number | null;
  orderIndex: number;
  isPublished: boolean;
  difficulty: string;
} {
  if (typeof snapshot !== "object" || snapshot === null) return false;
  const candidate = snapshot as Record<string, unknown>;
  return (
    typeof candidate.stem === "string" &&
    candidate.stem.trim().length > 0 &&
    candidate.options !== undefined &&
    (candidate.correctAnswer === null || typeof candidate.correctAnswer === "string") &&
    (candidate.explanation === null || typeof candidate.explanation === "string") &&
    typeof candidate.marks === "number" &&
    (candidate.negativeMarks === null || typeof candidate.negativeMarks === "number") &&
    typeof candidate.orderIndex === "number" &&
    typeof candidate.isPublished === "boolean" &&
    typeof candidate.difficulty === "string"
  );
}

/**
 * POST /api/admin/content/assessment-items/{targetId}/revert { version, reason? }
 *
 * Restore assessment CONTENT metadata to an earlier revision. Human review
 * state is not restored, so a content reversal cannot quietly downgrade or
 * upgrade verification.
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
      const item = await tx.assessmentItem.findUnique({
        where: { id: params.targetId },
        select: {
          id: true,
          stem: true,
          options: true,
          correctAnswer: true,
          explanation: true,
          marks: true,
          negativeMarks: true,
          orderIndex: true,
          isPublished: true,
          difficulty: true,
        },
      });
      if (!item) return { status: "not-found" };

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
            snapshot: item,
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
        currentSnapshot: item,
        revisions,
        requestedVersion,
        reason,
        validate: isAssessmentSnapshot,
      });

      if (plan.status === "not-found") return { status: "not-found" };
      if (plan.status === "missing-source") return { status: "missing-source", version: plan.version };
      if (plan.status === "invalid-source") return { status: "invalid-source", version: plan.version };
      if (plan.status === "latest-requested") return { status: "latest-requested", latestVersion: plan.latestVersion };
      if (plan.status === "baseline") return { status: "missing-source", version: plan.baseline.version };

      const snapshot = plan.reversal.snapshot as {
        stem: string;
        options: Prisma.InputJsonValue;
        correctAnswer: string | null;
        explanation: string | null;
        marks: number;
        negativeMarks: number | null;
        orderIndex: number;
        isPublished: boolean;
        difficulty: string;
      };

      await tx.assessmentItem.update({
        where: { id: params.targetId },
        data: {
          stem: snapshot.stem,
          options: snapshot.options,
          correctAnswer: snapshot.correctAnswer,
          explanation: snapshot.explanation,
          marks: snapshot.marks,
          negativeMarks: snapshot.negativeMarks,
          orderIndex: snapshot.orderIndex,
          isPublished: snapshot.isPublished,
          difficulty: snapshot.difficulty,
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

    if (result.status === "not-found") return NextResponse.json({ error: "Assessment item not found" }, { status: 404 });
    if (result.status === "missing-source") return NextResponse.json({ error: `Version ${result.version} does not exist` }, { status: 404 });
    if (result.status === "invalid-source") return NextResponse.json({ error: `Version ${result.version} is not a valid assessment snapshot` }, { status: 422 });
    if (result.status === "latest-requested") return NextResponse.json({ error: `Version ${result.latestVersion} is current; nothing to reverse` }, { status: 400 });

    return NextResponse.json({ reverted: true, version: result.version, restoredFrom: requestedVersion });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A newer revision was written; retry" }, { status: 409 });
    }
    throw error;
  }
}