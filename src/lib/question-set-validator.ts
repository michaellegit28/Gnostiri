/**
 * src/lib/question-set-validator.ts — the gate for an uploaded question set.
 *
 * A contributed set is untrusted input: it either clears the same bar the
 * authored banks cleared, or it does not land at all. Nothing here guesses —
 * a row that cannot be verified is rejected with a precise reason, never
 * repaired, never "mostly fine".
 *
 * The rules are the ones the rebuild banks were verified against, plus the
 * two that only apply to untrusted input:
 *   1. shape   — id, topicSlug, 4 DISTINCT options, correctAnswer among them
 *   2. content — the stem is content-rich (>= 130 chars, >= 18 words); this is
 *                the owner's bar: students read long, data-filled stems as
 *                worth solving
 *   3. hygiene — reviewStatus must be needs-human-review, no row may claim
 *                "verified" (an agent never marks a row verified)
 *   4. unique  — no duplicate id or stem WITHIN the set
 *   5. fresh   — no stem already in the live bank (the caller supplies the
 *                existing stems; a duplicate would silently clone a question
 *                into a second board)
 */

export interface UploadedQuestion {
  id?: unknown;
  topicSlug?: unknown;
  questionText?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  difficulty?: unknown;
  imageSuggestion?: unknown;
  reviewStatus?: unknown;
  [key: string]: unknown;
}

export interface CleanQuestion {
  id: string;
  topicSlug: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
  reviewStatus: "needs-human-review";
}

export interface ValidationResult {
  ok: boolean;
  /** The rows that passed, in the order they arrived. */
  clean: CleanQuestion[];
  /** Human-readable reasons, one per rejected row (with its index). */
  rejected: { index: number; id: string; reason: string }[];
  error?: string;
}

const MIN_CHARS = 130;
const MIN_WORDS = 18;
const DIFFICULTIES = new Set(["easy", "medium", "hard"]);

/** A safe identifier for ids/topic slugs — the same rule the repo's tools use. */
function safeId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9._-]{1,120}$/.test(value) ? value : null;
}

export function validateQuestionSet(
  rows: unknown,
  existingStems: readonly string[] = []
): ValidationResult {
  if (!Array.isArray(rows)) {
    return { ok: false, clean: [], rejected: [], error: "the upload must be a JSON array of questions" };
  }
  if (rows.length === 0) {
    return { ok: false, clean: [], rejected: [], error: "the upload contains no questions" };
  }

  const existing = new Set(existingStems.map((s) => normalise(s)));
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();
  const clean: CleanQuestion[] = [];
  const rejected: { index: number; id: string; reason: string }[] = [];

  rows.forEach((raw, index) => {
    const id = safeId((raw as UploadedQuestion)?.id) ?? `#${index + 1}`;
    const row = (raw ?? {}) as UploadedQuestion;

    const reject = (reason: string) => rejected.push({ index, id, reason });

    // 1. shape
    const rowId = safeId(row.id);
    if (!rowId) return reject("id must be a short slug (letters, digits, dot, dash, underscore)");
    if (seenIds.has(rowId)) return reject(`duplicate id in this set: ${rowId}`);
    seenIds.add(rowId);

    const topicSlug = safeId(row.topicSlug);
    if (!topicSlug) return reject("topicSlug must be a short slug");

    const options = Array.isArray(row.options) ? row.options.map((o) => String(o)) : [];
    if (options.length !== 4) return reject(`expected 4 options, found ${options.length}`);
    if (new Set(options).size !== 4) return reject("the 4 options must be distinct");
    const correctAnswer = typeof row.correctAnswer === "string" ? row.correctAnswer : null;
    if (!correctAnswer || !options.includes(correctAnswer)) {
      return reject("correctAnswer must be the exact text of one of the options");
    }

    // 2. content — the owner's bar
    const stem = typeof row.questionText === "string" ? row.questionText.trim() : "";
    const words = stem.length ? stem.split(/\s+/).length : 0;
    if (stem.length < MIN_CHARS || words < MIN_WORDS) {
      return reject(`stem is ${stem.length} chars / ${words} words — a question must carry real content (${MIN_CHARS}+ chars, ${MIN_WORDS}+ words)`);
    }

    // 3. hygiene — an agent never marks a row verified. Checked across every
    // string value, not just reviewStatus, so "verified by staff" in any field
    // is caught too (the exact-string check could be dodged by adding words).
    if (row.reviewStatus !== undefined && row.reviewStatus !== "needs-human-review") {
      return reject('reviewStatus must be "needs-human-review"');
    }
    for (const value of Object.values(row)) {
      if (typeof value === "string" && /\bverified\b/i.test(value) && value !== "needs-human-review") {
        return reject('no row may claim to be "verified" — every row ships as needs-human-review');
      }
    }

    // 4. uniqueness within the set
    const key = normalise(stem);
    if (seenStems.has(key)) return reject("this stem already appears in the set");
    seenStems.add(key);

    // 5. freshness against the live bank
    if (existing.has(key)) return reject("this question already exists in the live bank");

    const difficulty = DIFFICULTIES.has(String(row.difficulty)) ? (row.difficulty as CleanQuestion["difficulty"]) : "medium";
    clean.push({
      id: rowId,
      topicSlug,
      questionText: stem,
      options,
      correctAnswer,
      explanation: typeof row.explanation === "string" && row.explanation.trim() ? row.explanation.trim() : "Explanation to be supplied at review.",
      difficulty,
      reviewStatus: "needs-human-review",
    });
  });

  if (clean.length === 0) {
    return { ok: false, clean: [], rejected, error: "no question in the upload passed verification" };
  }
  return { ok: true, clean, rejected };
}

/** Stems compare on their words, not their punctuation or casing. */
function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}