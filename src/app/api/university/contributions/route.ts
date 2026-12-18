import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import {
  isContributionKind,
  evaluateContributionSubmission,
  CONTRIBUTION_KIND_LABELS,
  type ContributionKind,
} from "@/lib/academic-contributions";
import { notifyAdmins } from "@/lib/notify";

export const dynamic = "force-dynamic";

// POST /api/university/contributions — the student PROPOSE door (directive §5).
//
// A submission is PRIVATE to platform administration: it starts at "submitted"
// and only an administrator can move it. This route never publishes content,
// never edits or deletes a submission, and never trusts the body for identity
// or workflow fields — those come from the resolved session and the pure rules.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  if (!isContributionKind(raw.kind)) {
    return NextResponse.json(
      {
        error: `kind must be one of: ${Object.keys(CONTRIBUTION_KIND_LABELS).join(", ")}`,
      },
      { status: 400 },
    );
  }
  const kind = raw.kind as ContributionKind;

  const decision = evaluateContributionSubmission({
    user: { id: user.id, email: user.email },
    kind,
    draft: raw,
  });
  if (!decision.allowed || !decision.record) {
    return NextResponse.json({ error: decision.reason }, { status: 400 });
  }

  let created: { id: string };
  try {
    created = await prisma.academicContribution.create({
      data: {
        kind: decision.record.kind,
        // Explicit and literal: every submission starts private, waiting for a
        // human. The pure rules guarantee this; the route states it too.
        status: "submitted",
        title: decision.record.title,
        payload: decision.record.payload as unknown as object,
        justification: decision.record.justification,
        body: decision.record.body,
        targetRef: decision.record.targetRef,
        currentExcerpt: decision.record.currentExcerpt,
        proposedCorrection: decision.record.proposedCorrection,
        proposedById: decision.record.proposedById,
        proposedByEmail: decision.record.proposedByEmail,
      },
      select: { id: true },
    });
  } catch {
    // A missing table is an owner-side migration problem, not a learner-facing
    // crash. Say so honestly instead of 500ing.
    return NextResponse.json(
      { error: "Contributions are not provisioned on this deployment yet." },
      { status: 503 },
    );
  }

  // A queued contribution must not wait silently for someone to open a page.
  // Admin notification is best-effort: the submission is already stored.
  try {
    await notifyAdmins({
      title: "A new academic contribution needs review",
      body: `${CONTRIBUTION_KIND_LABELS[kind]} — ${decision.record.title}`,
      href: "/admin/review",
    });
  } catch {
    console.error("Failed to notify admins about a new academic contribution");
  }

  return NextResponse.json(
    { submitted: true, id: created.id, status: decision.record.status },
    { status: 201 },
  );
}

// GET — the caller's own submissions. A student never reads another learner's
// proposals; administration reads through the admin surface.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  try {
    const rows = await prisma.academicContribution.findMany({
      where: { proposedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        kind: true,
        status: true,
        title: true,
        targetRef: true,
        decisionNote: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ contributions: rows });
  } catch {
    return NextResponse.json(
      { error: "Contributions are not provisioned on this deployment yet." },
      { status: 503 },
    );
  }
}
