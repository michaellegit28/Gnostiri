import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { buildRenderManifest } from "@/lib/exam-manifest";
import { setMarked, type MarkableEntry } from "@/lib/exam/mark";

export const dynamic = "force-dynamic";

// POST /api/practice/mark — set or clear the "mark for review" flag on one
// question of the CURRENT section.
//
// The flag rides alongside the answer in the session's `answers` JSON: one
// record, no migration, and the flag survives a reload because it is stored
// with the attempt rather than in the tab. The guards mirror
// /api/practice/draft exactly — same ownership, same active-session check,
// same "only the active section accepts writes" rule — so a stale client
// can never write a mark into a section it has already left.

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as {
    sessionId?: unknown;
    sectionId?: unknown;
    questionId?: unknown;
    marked?: unknown;
  } | null;

  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  const sectionId = typeof body?.sectionId === "string" ? body.sectionId : "";
  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const marked = body?.marked === true;

  if (!sessionId || !sectionId || !questionId) {
    return NextResponse.json(
      { error: "sessionId, sectionId and questionId are required" },
      { status: 400 },
    );
  }

  const session = await prisma.practiceSession.findUnique({
    where: { id: sessionId },
    include: { examination: { select: { slug: true } } },
  });
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  if (session.userId !== user.id) {
    return NextResponse.json({ error: "This session belongs to another learner" }, { status: 403 });
  }
  if (session.status !== "active") {
    return NextResponse.json({ error: "Session already submitted" }, { status: 409 });
  }
  if (session.expiresAt && session.expiresAt < new Date()) {
    return NextResponse.json({ error: "Session expired" }, { status: 410 });
  }

  const manifest = await buildRenderManifest(
    session.examination.slug,
    session.subjectSlug,
    session.topicId,
  );
  const manifestSection = manifest?.sections.find((candidate) => candidate.sectionId === sectionId);
  if (!manifestSection) {
    return NextResponse.json({ error: "Section not part of this board" }, { status: 404 });
  }

  // Bridge lock: only the active section accepts writes.
  if (manifestSection.order !== session.currentSectionIndex) {
    return NextResponse.json(
      { error: "Locked", lockedSection: true, activeSectionIndex: session.currentSectionIndex },
      { status: 409 },
    );
  }

  if (!manifestSection.questions.some((candidate) => candidate.id === questionId)) {
    return NextResponse.json(
      { error: "Question is not part of this practice section" },
      { status: 403 },
    );
  }

  const stored =
    (session.answers as unknown as Record<string, MarkableEntry[]>) ?? {};
  const sectionEntries = stored[sectionId] ?? [];
  const nextEntries = setMarked(sectionEntries, questionId, marked).map((entry) => ({
    ...entry,
    // Every entry in a section has the same shape, so the scorer can read
    // `selectedAnswer` without caring whether the flag came first.
    selectedAnswer: typeof entry.selectedAnswer === "string" ? entry.selectedAnswer : null,
  }));

  await prisma.practiceSession.update({
    where: { id: session.id },
    data: {
      answers: { ...stored, [sectionId]: nextEntries } as unknown as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({ ok: true, questionId, marked });
}
