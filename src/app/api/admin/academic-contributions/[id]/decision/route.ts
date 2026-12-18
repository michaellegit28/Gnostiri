import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import {
  canDecideContribution,
  canTransitionContribution,
  isContributionStatus,
} from "@/lib/academic-contributions";
import { createNotification } from "@/lib/notify";

export const dynamic = "force-dynamic";

const DECISIONS = {
  approve: { status: "approved", title: "Your academic contribution was approved" },
  reject: { status: "rejected", title: "Your academic contribution was reviewed" },
  "under-review": { status: "under-review", title: "Your academic contribution is under review" },
} as const;

type Decision = keyof typeof DECISIONS;

function isDecision(value: unknown): value is Decision {
  return typeof value === "string" && value in DECISIONS;
}

/**
 * POST /api/admin/academic-contributions/[id]/decision — the HUMAN DECIDE door.
 *
 * Only an ADMIN_EMAILS administrator reaches this route. A contribution that is
 * already decided cannot be decided again, every transition goes through the
 * state machine, and the deciding administrator is recorded on the row.
 *
 * Approval is NOT publication: no course, module, lesson, question or
 * assessment row is written here. Publishing approved content is a separate,
 * explicit owner action — "AI generates. AI analyses. AI validates. Humans
 * govern. Gnostiri delivers."
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, authorized } = await requireAdmin();
  if (!authorized || !user) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { decision?: unknown; note?: unknown } | null;
  if (!isDecision(body?.decision)) {
    return NextResponse.json({ error: "decision must be approve, reject or under-review" }, { status: 400 });
  }
  const decision = body.decision as Decision;
  const note = typeof body?.note === "string" && body.note.trim() ? body.note.trim().slice(0, 1000) : null;

  const contribution = await prisma.academicContribution.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      status: true,
      title: true,
      kind: true,
      proposedById: true,
    },
  });
  if (!contribution) return NextResponse.json({ error: "Contribution not found" }, { status: 404 });
  if (!isContributionStatus(contribution.status)) {
    return NextResponse.json({ error: "Contribution has an unsupported status" }, { status: 409 });
  }
  if (!canDecideContribution(contribution.status)) {
    return NextResponse.json({ error: "This contribution has already been decided" }, { status: 409 });
  }

  const targetStatus = DECISIONS[decision].status;
  if (!canTransitionContribution(contribution.status, targetStatus)) {
    return NextResponse.json(
      { error: `Cannot move a ${contribution.status} contribution to ${targetStatus}` },
      { status: 409 },
    );
  }

  const updated = await prisma.academicContribution.update({
    where: { id: contribution.id },
    data: {
      status: targetStatus,
      reviewedById: user.id,
      reviewedByEmail: user.email,
      decisionNote: note,
      decidedAt: targetStatus === "under-review" ? null : new Date(),
    },
    select: { id: true, status: true },
  });

  // The contributor hears the outcome through the shared single writer —
  // never a second email path, never a silent rejection.
  if (contribution.proposedById && targetStatus !== "under-review") {
    try {
      await createNotification(contribution.proposedById, {
        type: "contribution_decision",
        title: DECISIONS[decision].title,
        body:
          decision === "approve"
            ? `"${contribution.title}" was approved by an administrator. Publishing it into the catalogue is a separate step.`
            : `"${contribution.title}" was not taken forward.${note ? ` Note: ${note}` : ""}`,
        href: "/university/contributions",
      });
    } catch {
      console.error("Failed to create contribution decision notification");
    }
  }

  return NextResponse.json({ decided: true, id: updated.id, status: updated.status });
}
