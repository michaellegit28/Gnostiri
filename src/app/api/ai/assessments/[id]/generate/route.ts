import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { generateDocumentQuiz, isAiConfigured, QUIZ_TEXT_CAP } from "@/lib/desk-ai";
import { validateQuizItem } from "@/lib/desk-pipeline";
import { MAX_ITEMS, buildItem, parseItems } from "@/lib/ai-assessment-items";
import { generationAllowance, getDailyCount, incrementDaily } from "@/lib/ai-usage";

export const dynamic = "force-dynamic";

// University AI lane — assessment generation. Turns a real source (one of the
// learner's own AI notes, or pasted text) into MCQ items via the same
// env-gated generator the Desk pipeline uses. Every generated item still
// passes the house invariants, and scoring stays deterministic afterwards —
// the model authors; the key is stored server-side and the grade never
// depends on a model.
//
// Fails gracefully: 503 when the AI is not configured on this deployment,
// and it never fabricates an item from nothing.

const SETUP_PENDING = "The AI lane is being set up — migrations pending.";
const AI_UNAVAILABLE = "AI generation isn't configured on this deployment yet — add items by hand instead.";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to generate items" }, { status: 401 });
  const { id } = await params;

  // Cost guard: a daily generation cap per user (fail-open when the limiter is
  // not configured, like the middleware and tutor patterns). AI calls cost
  // money — this is the endpoint's budget.
  const premium = await hasPremiumAccess({ id: user.id, email: user.email }, "university");
  const cap = await generationAllowance(premium);
  if (cap !== null) {
    const used = await getDailyCount(user.id, "assessment-generate");
    if (used >= cap) {
      return NextResponse.json(
        { error: `Daily generation limit reached (${cap}). Try again tomorrow, or add items by hand.`, upgrade: !premium },
        { status: 429 }
      );
    }
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const p = (payload ?? {}) as Record<string, unknown>;
  const noteId = typeof p.noteId === "string" ? p.noteId : null;
  const pasted = typeof p.text === "string" ? p.text.trim() : "";

  // Resolve the source: one of the learner's own notes, or pasted text.
  let source = "";
  let sourceTitle = "Pasted text";
  try {
    if (noteId) {
      const note = await prisma.aiNote.findFirst({
        where: { id: noteId, userId: user.id },
        select: { title: true, body: true },
      });
      if (!note) return NextResponse.json({ error: "Note not found" }, { status: 404 });
      source = note.body;
      sourceTitle = note.title;
    } else if (pasted) {
      source = pasted.slice(0, QUIZ_TEXT_CAP);
    } else {
      return NextResponse.json({ error: "Pick one of your notes, or paste source text" }, { status: 400 });
    }
    if (!source.trim()) {
      return NextResponse.json({ error: "That source has no text to generate from" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }

  if (!isAiConfigured()) {
    return NextResponse.json({ error: AI_UNAVAILABLE }, { status: 503 });
  }

  try {
    const assessment = await prisma.aiAssessment.findFirst({
      where: { id, userId: user.id },
      select: { id: true, title: true, config: true },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    const items = parseItems(assessment.config);
    const room = MAX_ITEMS - items.length;
    if (room <= 0) {
      return NextResponse.json({ error: `An assessment holds at most ${MAX_ITEMS} items` }, { status: 400 });
    }

    const drafts = await generateDocumentQuiz(assessment.title || sourceTitle, source);
    if (!Array.isArray(drafts) || drafts.length === 0) {
      return NextResponse.json({ error: "The model returned no items — add them by hand instead" }, { status: 502 });
    }

    let added = 0;
    let skipped = 0;
    const next = [...items];
    for (const draft of drafts) {
      if (added >= room) break;
      // The same house invariants the Desk pipeline enforces: a generated
      // item that can't be graded unambiguously never lands.
      const verdict = validateQuizItem(draft);
      if (!verdict.ok) {
        skipped += 1;
        continue;
      }
      try {
        next.push(
          buildItem({
            prompt: draft.stem,
            options: draft.options,
            correctIndex: draft.options.indexOf(draft.correctAnswer),
            explanation: draft.explanation,
          })
        );
        added += 1;
      } catch {
        skipped += 1;
      }
    }

    if (added === 0) {
      return NextResponse.json(
        { error: `No generated item passed the house invariants (${skipped} dropped)` },
        { status: 502 }
      );
    }

    await prisma.aiAssessment.update({
      where: { id },
      data: { config: { items: next } as unknown as object },
    });
    // Count the successful generation against the daily budget (fail-open).
    await incrementDaily(user.id, "assessment-generate");
    return NextResponse.json({ added, skipped, count: next.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }
}