import { randomUUID } from "crypto";

/**
 * AI-lane assessment items — the deterministic half of the University AI
 * Studio. Items live inside AiAssessment.config so the AI lane needs no
 * further schema migration; scoring is DETERMINISTIC (no model grades it),
 * so a score is reproducible, cheap and honest.
 *
 * Correct answers are only ever read server-side: the take flow submits
 * option picks and the server grades them against the stored key. The
 * browser never sends a score, and nothing client-side can invent one.
 */

export interface AssessmentOption {
  id: string;
  text: string;
}

export interface AssessmentItem {
  id: string;
  type: "mcq";
  prompt: string;
  options: AssessmentOption[];
  correctOptionId: string;
  /** Shown after the attempt, never before. */
  explanation?: string;
}

export interface AssessmentItemInput {
  prompt: string;
  /** Option texts in authoring order; ids are minted server-side. */
  options: string[];
  /** Index into `options` of the correct one (0-based). */
  correctIndex: number;
  explanation?: string;
}

export interface AttemptResponse {
  itemId: string;
  optionId: string;
}

export interface ItemFeedback {
  itemId: string;
  prompt: string;
  chosenOptionId: string | null;
  correctOptionId: string;
  correct: boolean;
  explanation?: string;
}

export interface AttemptResult {
  score: number;
  correctCount: number;
  total: number;
  feedback: ItemFeedback[];
}

export const MAX_ITEMS = 100;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 5;

export function newItemId(): string {
  return `itm_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function newOptionId(): string {
  return `opt_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

/** Defensive read of the stored item set — a malformed config yields no items. */
export function parseItems(config: unknown): AssessmentItem[] {
  if (!config || typeof config !== "object") return [];
  const items = (config as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const out: AssessmentItem[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<AssessmentItem>;
    if (
      typeof item.id !== "string" ||
      typeof item.prompt !== "string" ||
      !Array.isArray(item.options) ||
      typeof item.correctOptionId !== "string"
    ) {
      continue;
    }
    const options = item.options.filter(
      (option): option is AssessmentOption =>
        Boolean(option) && typeof option.id === "string" && typeof option.text === "string"
    );
    if (options.length < MIN_OPTIONS) continue;
    if (!options.some((option) => option.id === item.correctOptionId)) continue;
    out.push({
      id: item.id,
      type: "mcq",
      prompt: item.prompt,
      options,
      correctOptionId: item.correctOptionId,
      explanation: typeof item.explanation === "string" ? item.explanation : undefined,
    });
  }
  return out;
}

/** Validate an authoring payload into a stored item (option ids minted server-side). */
export function buildItem(input: AssessmentItemInput): AssessmentItem {
  const prompt = input.prompt.trim();
  const options = input.options
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({ id: newOptionId(), text }));
  if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
    throw new Error(`An item needs ${MIN_OPTIONS}–${MAX_OPTIONS} options`);
  }
  const correct = options[input.correctIndex];
  if (!correct) throw new Error("Mark which option is correct");
  return {
    id: newItemId(),
    type: "mcq",
    prompt,
    options,
    correctOptionId: correct.id,
    explanation: input.explanation?.trim() || undefined,
  };
}

/**
 * Deterministic scoring. The client supplies only its option picks; the
 * correct key is read from the stored items, so a score can never be
 * client-invented. Unanswered items count as incorrect.
 */
export function scoreAttempt(items: AssessmentItem[], responses: AttemptResponse[]): AttemptResult {
  const byItem = new Map(responses.map((response) => [response.itemId, response.optionId]));
  const feedback: ItemFeedback[] = items.map((item) => {
    const chosenOptionId = byItem.get(item.id) ?? null;
    const correct = chosenOptionId === item.correctOptionId;
    return {
      itemId: item.id,
      prompt: item.prompt,
      chosenOptionId,
      correctOptionId: item.correctOptionId,
      correct,
      explanation: item.explanation,
    };
  });
  const correctCount = feedback.filter((entry) => entry.correct).length;
  return {
    score: items.length > 0 ? correctCount / items.length : 0,
    correctCount,
    total: items.length,
    feedback,
  };
}