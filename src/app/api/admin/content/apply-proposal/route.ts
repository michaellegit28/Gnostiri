import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { planProposalPublication } from "@/lib/content-apply";
import { nextRevisionVersion } from "@/lib/content-versioning";

export const dynamic = "force-dynamic";

// POST /api/admin/content/apply-proposal — the PUBLISH step for an approved
// correction (directive §5: humans govern, Gnostiri delivers).
//
// An administrator may publish only an APPROVED correction, only onto the
// publishable text fields, only with the proposal's own approved text, and
// only once. The change lands through the append-only revision system: the
// pre-change question row is snapshotted, the change is recorded as a NEW
// ContentRevision, and the existing revert route can reverse it. AI never
// reaches this route; the decision was already made by a human.
export async function POST(req: NextRequest) {
  const { user, authorized } = await requireAdmin();
  if (!authorized || !user) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    contributionId?: unknown;
    targetRef?: unknown;
    field?: unknown;
  } | null;
  const contributionId = typeof body?.contributionId === "string" ? body.contributionId : "";
  if (!contributionId) return NextResponse.json({ error: "contributionId is required" }, { status: 400 });

  const contribution = await prisma.academicContribution.findUnique({
    where: { id: contributionId },
    select: {
      id: true,
      kind: true,
      status: true,
      title: true,
      targetRef: true,
      proposedCorrection: true,
      publishedAt: true,
    },
  });
  if (!contribution) return NextResponse.json({ error: "Contribution not found" }, { status: 404 });

  const verdict = planProposalPublication({
    contribution,
    targetRef: typeof body?.targetRef === "string" && body.targetRef.trim() ? body.targetRef : null,
    field: typeof body?.field === "string" && body.field.trim() ? body.field : null,
  });
  if (!verdict.ok) {
    const status =
      verdict.code === "already-published" ? 409 : verdict.code === "not-approved" || verdict.code === "wrong-kind" ? 409 : 400;
    return NextResponse.json({ error: verdict.reason }, { status });
  }
  const plan = verdict.plan;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUnique({ where: { id: plan.targetId } });
      if (!question) return { status: "target-not-found" as const };

      let revisions = await tx.contentRevision.findMany({
        where: { targetType: plan.targetType, targetId: plan.targetId },
        orderBy: { version: "desc" },
        take: 100,
      });

      // First write to this target still records a baseline: version 1 is the
      // current row, so the publish itself is reversible from birth.
      if (revisions.length === 0) {
        await tx.contentRevision.create({
          data: {
            targetType: plan.targetType,
            targetId: plan.targetId,
            version: 1,
            snapshot: question,
            changedById: user.id,
            changedByEmail: user.email,
            reason: "Baseline recorded before publication",
          },
        });
        revisions = await tx.contentRevision.findMany({
          where: { targetType: plan.targetType, targetId: plan.targetId },
          orderBy: { version: "desc" },
          take: 100,
        });
      }

      const version = nextRevisionVersion(revisions.map((revision) => revision.version));
      const postSnapshot = { ...question, [plan.field]: plan.value };

      const revision = await tx.contentRevision.create({
        data: {
          targetType: plan.targetType,
          targetId: plan.targetId,
          version,
          snapshot: postSnapshot,
          changedById: user.id,
          changedByEmail: user.email,
          reason: plan.revisionReason,
        },
        select: { id: true, version: true },
      });

      await tx.question.update({
        where: { id: plan.targetId },
        data: { [plan.field]: plan.value },
      });

      await tx.academicContribution.update({
        where: { id: contribution.id },
        data: { publishedAt: new Date(), publishedRevisionId: revision.id },
      });

      return { status: "ok" as const, version: revision.version, revisionId: revision.id };
    });

    if (result.status === "target-not-found") {
      return NextResponse.json(
        { error: "No question with that id — fix the target on the publish form." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      published: true,
      targetType: plan.targetType,
      targetId: plan.targetId,
      field: plan.field,
      revisionVersion: result.version,
      revisionId: result.revisionId,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Record to update not found")) {
      return NextResponse.json({ error: "Contribution not found" }, { status: 404 });
    }
    throw error;
  }
}
