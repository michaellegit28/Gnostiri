import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import {
  MAX_ITEMS,
  MAX_OPTIONS,
  MIN_OPTIONS,
  buildItem,
  parseItems,
  type AssessmentItem,
} from "@/lib/ai-assessment-items";

export const dynamic = "force-dynamic";

// University AI lane — assessment items. Items live inside AiAssessment.config
// (no extra migration needed). Server-owned; identity from the session;
// ownership enforced in the WHERE clause. Fails gracefully (503) if the AI-lane
// tables aren't migrated yet.
const SETUP_PENDING = "The AI lane is being set up — migrations pending.";

/**
 * GET — the assessment's items (author view). Ownership enforced: only the
 * owner reads the key, because they authored it. The take flow never needs
 * answers client-side — scoring happens server-side in the attempt route.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your assessments" }, { status: 401 });
  const { id } = await params;
  try {
    const assessment = await prisma.aiAssessment.findFirst({
      where: { id, userId: user.id },
      select: { id: true, title: true, config: true },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });
    return NextResponse.json({ items: parseItems(assessment.config) });
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }
}

/**
 * POST — append one item. The body carries option TEXTS and the index of the
 * correct one; option ids are minted server-side, so nothing client-supplied
 * can forge a key.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage your assessments" }, { status: 401 });
  const { id } = await params;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const p = (payload ?? {}) as Record<string, unknown>;
  const prompt = typeof p.prompt === "string" ? p.prompt.trim() : "";
  const options = Array.isArray(p.options)
    ? p.options.filter((text): text is string => typeof text === "string" && text.trim().length > 0)
    : [];
  const correctIndex = typeof p.correctIndex === "number" ? Math.trunc(p.correctIndex) : -1;
  const explanation = typeof p.explanation === "string" ? p.explanation.trim() : undefined;

  if (!prompt) return NextResponse.json({ error: "A question is required" }, { status: 400 });
  if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
    return NextResponse.json({ error: `Add ${MIN_OPTIONS}–${MAX_OPTIONS} options` }, { status: 400 });
  }
  if (correctIndex < 0 || correctIndex >= options.length) {
    return NextResponse.json({ error: "Mark which option is correct" }, { status: 400 });
  }

  let item: AssessmentItem;
  try {
    item = buildItem({ prompt, options, correctIndex, explanation });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid item" }, { status: 400 });
  }

  try {
    const assessment = await prisma.aiAssessment.findFirst({
      where: { id, userId: user.id },
      select: { id: true, config: true },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    const items = parseItems(assessment.config);
    if (items.length >= MAX_ITEMS) {
      return NextResponse.json({ error: `An assessment holds at most ${MAX_ITEMS} items` }, { status: 400 });
    }
    const next = [...items, item];

    await prisma.aiAssessment.update({
      where: { id },
      data: { config: { items: next } as unknown as object },
    });
    return NextResponse.json({ item, count: next.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: SETUP_PENDING }, { status: 503 });
  }
}