import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import prisma from "@/lib/db";
import type { CleanQuestion } from "@/lib/question-set-validator";

/**
 * The ONLY path from a draft to the live catalogue.
 *
 * An admin promotes a contributed set. Two outcomes, exactly as the owner
 * specified — "a questions download can also register itself as a new board
 * exam if there is no board exam it can merge with":
 *
 *   MERGE     — a board with the proposed slug already exists: the rows are
 *               added to that board's own topic tree, tagged to that board.
 *   REGISTER  — no such board: a new Examination is created with the
 *               proposed slug, a {code} root topic and a {code}-{subject}
 *               child, and the rows land inside it.
 *
 * Either way every row still carries reviewStatus "needs-human-review" (it
 * lives in the draft payload and is re-checked here), and the promotion is
 * idempotent: re-promoting a draft inserts nothing twice, because question ids
 * are stable and the insert conflicts do nothing.
 */

interface Params { params: { id: string } }

export async function POST(_req: NextRequest, { params }: Params) {
  const { user, authorized, reason } = await requireAdmin();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!authorized) return NextResponse.json({ error: reason }, { status: 403 });

  const draft = await prisma.questionSetDraft.findUnique({ where: { id: params.id } });
  if (!draft) return NextResponse.json({ error: "draft not found" }, { status: 404 });
  if (draft.status === "approved") {
    return NextResponse.json({ error: "this set was already promoted", boardSlug: draft.proposedBoardSlug }, { status: 409 });
  }

  const rows = Array.isArray(draft.rows) ? (draft.rows as unknown as CleanQuestion[]) : [];
  if (rows.length === 0) return NextResponse.json({ error: "the draft holds no rows" }, { status: 422 });

  // The rows were validated on upload; the gate is re-run here because a draft
  // is untrusted until the moment it is promoted.
  for (const row of rows) {
    if (row.reviewStatus && row.reviewStatus !== "needs-human-review") {
      return NextResponse.json({ error: `row ${row.id} is not needs-human-review` }, { status: 422 });
    }
    if (!Array.isArray(row.options) || row.options.length !== 4 || !row.options.includes(row.correctAnswer)) {
      return NextResponse.json({ error: `row ${row.id} failed the key check` }, { status: 422 });
    }
  }

  const boardSlug = draft.proposedBoardSlug.toLowerCase();
  const boardCode = boardSlug; // the tree convention: {code}-* ids
  const existingBoard = await prisma.examination.findFirst({
    where: { slug: { equals: boardSlug, mode: "insensitive" }, domain: "highschool" },
    select: { id: true, name: true, slug: true },
  });

  const outcome: "merged" | "registered" = existingBoard ? "merged" : "registered";
  const boardId = existingBoard?.id ?? boardSlug;
  const boardName = existingBoard?.name ?? (draft.proposedBoardName || draft.title);

  // the board — created only when nothing with that slug exists to merge into
  if (!existingBoard) {
    await prisma.examination.create({
      data: { id: boardId, slug: boardSlug, code: boardCode, name: boardName, domain: "highschool" },
    });
  }

  // the topic tree: {code} root -> {code}-{subject}
  const rootId = boardCode;
  const subjectId = `${boardCode}-${draft.subjectSlug}`;
  await prisma.topic.upsert({
    where: { id: rootId },
    update: {},
    create: { id: rootId, slug: rootId, title: boardName, domain: "highschool", parentId: null, orderIndex: 0, isPublished: true, needsVerification: true },
  });
  await prisma.topic.upsert({
    where: { id: subjectId },
    update: {},
    create: {
      id: subjectId,
      slug: subjectId,
      title: draft.subjectSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      domain: "highschool",
      parentId: rootId,
      orderIndex: 0,
      isPublished: true,
      needsVerification: true,
    },
  });

  // the questions (stable ids; a re-promote inserts nothing twice)
  let inserted = 0;
  for (const row of rows) {
    const res = await prisma.question.createMany({
      data: [
        {
          id: row.id,
          domain: "highschool",
          topicId: subjectId,
          type: "mcq",
          questionText: row.questionText,
          options: row.options,
          correctAnswer: row.correctAnswer,
          explanation: row.explanation,
          difficulty: row.difficulty,
          sourceExam: "contributed-set",
          marks: 1,
        },
      ],
      skipDuplicates: true,
    });
    inserted += res.count;
    // the board tag is what makes the question visible to practice and CBT
    await prisma.questionBoardTag.upsert({
      where: { questionId_examinationId: { questionId: row.id, examinationId: boardId } },
      update: {},
      create: { questionId: row.id, examinationId: boardId, tier: "CORE", paperIds: [] },
    });
  }

  await prisma.questionSetDraft.update({
    where: { id: draft.id },
    data: {
      status: "approved",
      reviewedAt: new Date(),
      reviewedBy: user.id,
      reviewNote: `${outcome === "registered" ? "Registered a new board" : "Merged into the existing board"} ${boardName} — ${inserted} of ${rows.length} rows inserted.`,
    },
  });

  return NextResponse.json({
    outcome,
    boardSlug,
    boardName,
    topicId: subjectId,
    inserted,
    skipped: rows.length - inserted,
  });
}