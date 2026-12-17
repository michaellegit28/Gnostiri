import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { validateQuestionSet, type CleanQuestion } from "@/lib/question-set-validator";
import { notifyAdmins } from "@/lib/notify";
import prisma from "@/lib/db";

/**
 * Question-set drafts — the upload half of board registration.
 *
 * A premium user POSTs a set; it is validated row by row by the untrusted-input
 * gate (src/lib/question-set-validator.ts) and stored as a draft that is
 * private to them and invisible to every other student. Nothing reaches the
 * live catalogue from here — an admin promotes a draft through
 * /api/question-sets/[id]/promote, which is the only path in.
 *
 * POST  /api/question-sets  { title, proposedBoardSlug, proposedBoardName,
 *                             subjectSlug, questions: [...] }
 * GET   /api/question-sets  — the caller's own drafts, newest first
 */

const MAX_ROWS = 500;

function slugSafe(value: unknown): string | null {
  return typeof value === "string" && /^[a-z0-9-]{2,60}$/.test(value) ? value : null;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  // Contribution is a premium entitlement, the same gate the download route uses.
  const entitled = await hasPremiumAccess({ id: user.id, email: user.email }, "highschool");
  if (!entitled) {
    return NextResponse.json({ error: "Contributing a question set is part of Premium" }, { status: 403 });
  }

  let body: {
    title?: unknown;
    proposedBoardSlug?: unknown;
    proposedBoardName?: unknown;
    subjectSlug?: unknown;
    questions?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (title.length < 3) return NextResponse.json({ error: "give the set a title" }, { status: 400 });

  const boardSlug = slugSafe(body.proposedBoardSlug);
  if (!boardSlug) {
    return NextResponse.json({ error: "proposedBoardSlug must be 2-60 lowercase letters, digits or dashes" }, { status: 400 });
  }
  const boardName = typeof body.proposedBoardName === "string" ? body.proposedBoardName.trim().slice(0, 120) : "";
  const subjectSlug = slugSafe(body.subjectSlug);
  if (!subjectSlug) return NextResponse.json({ error: "subjectSlug must be 2-60 lowercase letters, digits or dashes" }, { status: 400 });

  if (!Array.isArray(body.questions) || body.questions.length === 0) {
    return NextResponse.json({ error: "the upload contains no questions" }, { status: 400 });
  }
  if (body.questions.length > MAX_ROWS) {
    return NextResponse.json({ error: `a set may hold at most ${MAX_ROWS} questions` }, { status: 400 });
  }

  // The untrusted-input gate. A stem already in the live bank is rejected here,
  // so a contributor cannot silently clone a question into a second board.
  const existing = await prisma.question.findMany({ select: { questionText: true } });
  const verdict = validateQuestionSet(body.questions, existing.map((q) => q.questionText));
  if (!verdict.ok) {
    return NextResponse.json(
      { error: verdict.error ?? "the upload did not pass verification", rejected: verdict.rejected },
      { status: 422 }
    );
  }

  const id = `draft-${boardSlug}-${Date.now().toString(36)}`;
  const rows: CleanQuestion[] = verdict.clean;
  await prisma.questionSetDraft.create({
    data: {
      id,
      userId: user.id,
      title,
      proposedBoardSlug: boardSlug,
      proposedBoardName: boardName || title,
      subjectSlug,
      status: "submitted",
      rowCount: rows.length,
      rows: rows as unknown as object,
    },
  });

  // A queued contribution should not wait silently for someone to open a page.
  try {
    await notifyAdmins({
      title: "A question set is awaiting review",
      body: `${title} · proposed ${boardSlug}`,
      href: "/admin/question-sets",
    });
  } catch {
    console.error("Failed to notify admins about a new question set");
  }

  return NextResponse.json(
    {
      id,
      accepted: rows.length,
      rejected: verdict.rejected.length,
      rejectedDetail: verdict.rejected,
      note:
        verdict.rejected.length > 0
          ? "Every question that could not be verified was rejected and did not land. Your set is a private draft, invisible to other students, until it is reviewed."
          : "Your set is a private draft, invisible to other students, until it is reviewed.",
    },
    { status: 201 }
  );
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  // Only the uploader's own drafts — never another student's, and never a
  // draft belonging to somebody else's board proposal.
  const drafts = await prisma.questionSetDraft.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      proposedBoardSlug: true,
      proposedBoardName: true,
      subjectSlug: true,
      status: true,
      rowCount: true,
      reviewNote: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ drafts });
}