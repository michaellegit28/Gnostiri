import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { buildReversalRevision } from "@/lib/content-versioning";

export const dynamic = "force-dynamic";

const TARGET_TYPE = "question";

type RevertResult =
  | { status: "not-found" }
  | { status: "missing-source"; version: number }
  | { status: "invalid-source"; version: number }
  | { status: "latest-requested"; latestVersion: number }
  | { status: "ok"; version: number };

/**
 * POST /api/admin/content/questions/{targetId}/revert { version, reason? }
 *
 * Restore a question to an earlier version by writing a NEW revision that
 * carries that snapshot forward. The live row and the revision are updated in
 * one transaction, so a failed apply never leaves a revision without a matching
 * live change.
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
      const question = await tx.question.findUnique({ where: { id: params.targetId } });
      if (!question) return { status: "not-found" };

      let revisions = await tx.contentRevision.findMany({
        where: { targetType: TARGET_TYPE, targetId: params.targetId },
        orderBy: { version: "desc" },
        take: 100,
      });

      // First reversal still needs a baseline to reverse FROM: version 1 is the
      // current row, recorded by the same administrator.
      if (revisions.length === 0) {
        const baseline = await tx.contentRevision.create({
          data: {
            targetType: TARGET_TYPE,
            targetId: params.targetId,
            version: 1,
            snapshot: question,
            changedById: user.id,
            changedByEmail: user.email,
            reason: "Baseline recorded before reversal",
          },
        });
        revisions = [baseline];
      }

      const source = revisions.find((revision) => revision.version === requestedVersion);
      if (!source) return { status: "missing-source", version: requestedVersion };

      const latest = revisions[0];
      if (source.version >= latest.version) return { status: "latest-requested", latestVersion: latest.version };

      const snapshot = source.snapshot as unknown as {
        questionText?: unknown;
        options?: unknown;
        correctAnswer?: unknown;
        explanation?: unknown;
        imageUrl?: unknown;
      };
      if (
        !snapshot ||
        typeof snapshot.questionText !== "string" ||
        !snapshot.questionText.trim() ||
        typeof snapshot.correctAnswer !== "string" ||
        !snapshot.correctAnswer.trim()
      ) {
        return { status: "invalid-source", version: source.version };
      }

      const reversal = buildReversalRevision(
        {
          targetType: TARGET_TYPE,
          targetId: params.targetId,
          version: latest.version,
          snapshot: latest.snapshot,
        },
        {
          targetType: TARGET_TYPE,
          targetId: params.targetId,
          version: source.version,
          snapshot: source.snapshot,
        },
        {
          changedById: user.id,
          changedByEmail: user.email,
          reason: reason ?? `Reverted question to version ${source.version}`,
        },
      );

      await tx.question.update({
        where: { id: params.targetId },
        data: {
          questionText: snapshot.questionText,
          options: (snapshot.options ?? []) as Prisma.InputJsonValue,
          correctAnswer: snapshot.correctAnswer,
          explanation: typeof snapshot.explanation === "string" ? snapshot.explanation : null,
          imageUrl: typeof snapshot.imageUrl === "string" ? snapshot.imageUrl : null,
        },
      });

      await tx.contentRevision.create({
        data: {
          targetType: TARGET_TYPE,
          targetId: params.targetId,
          version: reversal.version,
          snapshot: reversal.snapshot as Prisma.InputJsonValue,
          restoredFromVersion: reversal.restoredFromVersion ?? null,
          changedById: user.id,
          changedByEmail: user.email,
          reason: reversal.reason,
        },
      });

      return { status: "ok", version: reversal.version };
    });

    if (result.status === "not-found") {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    if (result.status === "missing-source") {
      return NextResponse.json({ error: `Version ${result.version} does not exist` }, { status: 404 });
    }
    if (result.status === "invalid-source") {
      return NextResponse.json({ error: `Version ${result.version} is not a valid question snapshot` }, { status: 422 });
    }
    if (result.status === "latest-requested") {
      return NextResponse.json(
        { error: `Version ${result.latestVersion} is current; nothing to reverse` },
        { status: 400 },
      );
    }

    return NextResponse.json({ reverted: true, version: result.version, restoredFrom: requestedVersion });
  } catch (error) {
    // A concurrent reversal can win the unique version constraint. The loser
    // reports the conflict; the transaction leaves no partial reversal behind.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A newer revision was written; retry" }, { status: 409 });
    }
    throw error;
  }
}