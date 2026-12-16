import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { presetFor } from "@/lib/cbt/config";
import { gradeSubject, type CbtReport, type SubjectResult } from "@/lib/cbt/scoring";
import { getCurrentUser } from "@/lib/server-auth";
import { recordLearningActivity } from "@/lib/activity";
import { summarizeTopicAccuracy } from "@/lib/review/cbt-progress";
import { recordCbtTopicProgress } from "@/lib/review/record-cbt-progress";
import { descendantTopicIds } from "@/lib/cbt/data";

interface SubmitBody {
  boardCode?: string;
  mode?: "simulation" | "practice";
  answers?: Record<string, { chosen: number | null; text?: string; marked?: boolean }>;
  durationUsedSec?: number;
  /** subject papers as delivered (topicId + question ids + option count) */
  papers?: { topicId: string; title: string; questionIds: string[] }[];
}

/**
 * POST /api/cbt/submit — authoritative grading. The client never saw the
 * keys; everything it claims about correctness is recomputed here from the DB.
 *
 * A sitting may be anonymous, but the ANSWER KEY IS NOT: an anonymous caller
 * gets scores only. The scheme, explanations and marking guides are revealed
 * only once the caller is a known learner.
 */
export async function POST(req: NextRequest) {
  let body: SubmitBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  // Resolved BEFORE anything is graded or looked up: the reveal boundary is a
  // decision about the caller, not a filter applied to the output afterwards.
  const cbtUser = await getCurrentUser();
  const revealToCaller = Boolean(cbtUser);

  const preset = presetFor(body.boardCode ?? "");
  if (!preset) return NextResponse.json({ error: "unknown board" }, { status: 400 });
  const mode = body.mode === "practice" ? "practice" : "simulation";
  const boardRoot = preset.code.toLowerCase();
  const papers = (body.papers ?? []).filter((p) => /^[a-z0-9-]+$/.test(p.topicId) && p.topicId.startsWith(`${boardRoot}-`));
  if (!papers.length) return NextResponse.json({ error: "papers required" }, { status: 400 });
  if (papers.some((p) => !Array.isArray(p.questionIds) || p.questionIds.length > 100)) {
    return NextResponse.json({ error: "paper too large" }, { status: 400 });
  }

  const allIds = papers.flatMap((p) => p.questionIds).filter((id) => /^[A-Za-z0-9._-]+$/.test(id));
  if (allIds.length > 300) return NextResponse.json({ error: "too many questions" }, { status: 400 });

  // Route-level reveal budget: a garbage-answering script cannot pull the bank
  // faster than a handful of submits per minute (the middleware's global
  // 100/min/IP still applies on top). Fails open on Redis errors by design —
  // production 503s upstream when the limiter is unconfigured entirely.
  const ip = req.ip ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rlUrl = process.env.UPSTASH_REDIS_REST_URL;
  const rlToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (rlUrl && rlToken) {
    try {
      const key = `route-limit:cbt-submit:${ip}:${Math.floor(Date.now() / 60000)}`;
      const incr = await fetch(`${rlUrl}/incr/${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${rlToken}` }, cache: "no-store" });
      const { result } = (await incr.json()) as { result?: number | string };
      if (Number(result) === 1) {
        await fetch(`${rlUrl}/expire/${encodeURIComponent(key)}/70`, { headers: { Authorization: `Bearer ${rlToken}` }, cache: "no-store" });
      }
      if (Number(result) > 6) return NextResponse.json({ error: "Too many submissions — slow down." }, { status: 429 });
    } catch {
      // fail open: the global middleware limit still bounds abuse
    }
  }

  // Membership check: a submitted id must be a real question under the topic
  // tree its paper claims. The sim is deliberately stateless and anonymous,
  // so membership — not a session — is what stops enumeration of the bank.
  const [idRows, topicSets] = await Promise.all([
    prisma.question.findMany({
      where: { id: { in: allIds } },
      select: { id: true, topicId: true, options: true, correctAnswer: true, questionText: true, type: true, markingGuide: true, explanation: true },
    }),
    Promise.all(papers.map((p) => descendantTopicIds(p.topicId))),
  ]);
  type GradeRow = {
    id: string;
    topicId: string;
    options: Prisma.JsonValue;
    correctAnswer: string;
    questionText: string;
    type: string;
    markingGuide: string | null;
    explanation: string | null;
  };
  // Explicit tuple types + Array.from keep this compatible with the repo's ES5
  // TS target without needing downlevelIteration.
  const rowById = new Map<string, GradeRow>(
    idRows.map((r) => [r.id, r] as [string, GradeRow])
  );
  const memberIds = new Set<string>();
  papers.forEach((p, i) => {
    const tree = new Set(topicSets[i]);
    for (const id of p.questionIds) {
      const row = rowById.get(id);
      if (row && tree.has(row.topicId)) memberIds.add(id);
    }
  });
  const memberPapers = papers.map((p) => ({ ...p, questionIds: p.questionIds.filter((id) => memberIds.has(id)) }));
  const byId = new Map<string, GradeRow>(
    Array.from(rowById.entries()).filter(([id]) => memberIds.has(id))
  );
  const answers = body.answers ?? {};

  const subjectResults: SubjectResult[] = [];
  const review: CbtReport["review"] = [];
  // What the learner proved, per topic — the review queue reads this.
  const answeredByTopic: { topicId: string; correct: boolean }[] = [];
  let answeredCount = 0;

  for (const paper of memberPapers) {
    let correct = 0;
    let answered = 0;
    for (const qid of paper.questionIds) {
      const row = byId.get(qid);
      const a = answers[qid];
      if (!row) continue;
      const options = Array.isArray(row.options) ? row.options.map(String) : [];
      const correctIndex = options.findIndex((o) => o === row.correctAnswer);
      const chosenIndex = a && typeof a.chosen === "number" ? a.chosen : null;
      if (chosenIndex !== null) answered++;
      const isCorrect = chosenIndex !== null && chosenIndex === correctIndex;
      if (isCorrect) correct++;
      answeredByTopic.push({ topicId: row.topicId, correct: isCorrect });
      // Keys are revealed only for questions the candidate actually answered,
      // and only to a resolved caller: a zero-effort submission must not return
      // the scheme, and an anonymous request must not receive the scheme at all.
      if (revealToCaller) {
        review.push({
          questionId: qid,
          subject: paper.title,
          chosenIndex,
          correctIndex: chosenIndex === null ? -1 : correctIndex < 0 ? 0 : correctIndex,
          correctText: chosenIndex === null ? "" : row.correctAnswer,
          options,
          questionText: row.questionText,
          correct: isCorrect,
          marked: Boolean(a?.marked),
          // Carried so the review screen can show the examiner's marking guide
          // for theory/practical items and hand the question to the tutor.
          type: row.type,
          markingGuide: row.markingGuide,
          explanation: row.explanation,
        });
      }
    }
    answeredCount += answered;
    const g = gradeSubject(correct, paper.questionIds.length, preset.scoring);
    subjectResults.push({
      topicId: paper.topicId,
      title: paper.title,
      total: paper.questionIds.length,
      correct,
      rawPercent: g.rawPercent,
      scaled: g.scaled,
      grade: g.grade,
    });
  }

  const totalScore = subjectResults.reduce((s, r) => s + r.scaled, 0);
  const maxTotal = preset.scoring.kind === "jamb-scale" ? preset.scoring.maxTotal : preset.scoring.maxTotal * subjectResults.length;
  const percent = maxTotal > 0 ? Math.round((totalScore / maxTotal) * 100) : 0;
  const grade = preset.scoring.kind === "percent" ? preset.scoring.grades.find((x) => percent >= x.min)?.grade : undefined;

  const report: CbtReport = {
    boardCode: preset.code,
    boardName: preset.name,
    mode,
    model: preset.scoring,
    subjects: subjectResults,
    totalScore,
    maxTotal,
    percent,
    passMark: preset.scoring.kind === "jamb-scale" ? preset.scoring.passMark : undefined,
    passed: preset.scoring.kind === "jamb-scale" ? totalScore >= preset.scoring.passMark : undefined,
    grade,
    review,
    answeredCount,
    questionCount: memberIds.size,
    durationUsedSec: Math.max(0, Math.min(Number(body.durationUsedSec) || 0, 24 * 3600)),
  };

  // The paper and the answers are never persisted. Topic-level accuracy IS
  // persisted for a signed-in learner: without it a sitting taught the
  // platform nothing, and the review queue and weak-topic drill could never
  // fill from the main flow. CBT remains usable anonymously so a prospective
  // student can sit a full sim before signing up; only the score is anonymous,
  // never the scheme.
  if (cbtUser) {
    await recordCbtTopicProgress(cbtUser.id, summarizeTopicAccuracy(answeredByTopic));
    await recordLearningActivity(cbtUser.id);
  }
  return NextResponse.json(report);
}
