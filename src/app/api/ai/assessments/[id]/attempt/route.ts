import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { recordLearningActivity } from "@/lib/activity";
import { parseItems, scoreAttempt, type AttemptResponse } from "@/lib/ai-assessment-items";

export const dynamic = "force-dynamic";

// University AI lane — deterministic assessment attempts. The client sends only
// its option picks; the correct key is read server-side from the stored items,
// so a score can never be client-invented. No model grades this — the score is
// reproducible, and the attempt is persisted for the learner's own history.

const SETUP_PENDING = "The AI lane is being set up — migrations pending.";

/**
 * POST { responses: [{ itemId, optionId }] } — grades deterministically and
 * stores the attempt (responses + score + per-item feedback).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to take assessments" }, { status: 401 });
  const { id } = await params;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const rawResponses = (payload as { responses?: unknown })?.responses;
  const responses: AttemptResponse[] = Array.isArray(rawResponses)
    ? rawResponses
        .map((entry) => {
          const row = (entry ?? {}) as Record<string, unknown>;
          return {
            itemId: typeof row.itemId === "string" ? row.itemId : "",
            optionId: typeof row.optionId === "string" ? row.optionId : "",
          };
        })
        .filter((entry) => entry.itemId && entry.optionId)
    : [];

  try {
    const assessment = await prisma.aiAssessment.findFirst({
      where: { id, userId: user.id },
      select: { id: true, title: true, config: true },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    const items = parseItems(assessment.config);
    if (items.length === 0) {
      return NextResponse.json({ error: "This assessment has no items yet" }, { status: 400 });
    }
    if (responses.length === 0) {
      return NextResponse.json({ error: "Answer at least one item before submitting" }, { status: 400 });
    }

    const result = scoreAttempt(items, responses);

    // One attempt per click; the score and the raw picks are both persisted so
    // the history is auditable later.
    const attempt = await prisma.aiAssessmentAttempt.create({
      data: {
        assessmentId: assessment.id,
        responses: responses as unknown as object,
        score: result.score,
        feedback: result.feedback as unknown as object,
      },
      select: { id: true, createdAt: true },
    });

    // A finished attempt is real learning activity — the streak advances.
    await recordLearningActivity(user.id);

    return NextResponse.json(
      {
        attempt,
        score: result.score,
        correctCount: result.correctCount,
        total: result.total,
        feedback: result.feedback,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }
}

/** GET — this assessment's attempts (newest first), with scores. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your attempts" }, { status: 401 });
  const { id } = await params;
  try {
    const assessment = await prisma.aiAssessment.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });
    const attempts = await prisma.aiAssessmentAttempt.findMany({
      where: { assessmentId: assessment.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, score: true, createdAt: true },
    });
    return NextResponse.json({ attempts });
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }
}