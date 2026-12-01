/**
 * src/lib/question-shuffle.ts — one shuffle policy for every question surface.
 *
 * Owner directive (2026-12-01): "questions should always be shuffled
 * independently to students — students taking the same exam should not have
 * the same questions in the same order as anyone else", while a *downloadable*
 * question set must keep the paper's real order (a downloaded paper has to
 * read like the real paper).
 *
 * So the bank keeps its CANONICAL order and only the presenting surface
 * shuffles, per session:
 *
 *   - practice / drill / exam attempts  → seeded by the session id, so every
 *     student gets a different order of the same set (scores stay comparable
 *     because the SET is identical; only the order differs)
 *   - live ranked pods                  → seeded by the MATCH id, so every
 *     participant in that pod gets the SAME order (a fair, comparable race),
 *     different pods get different orders
 *   - downloads / study "official order"→ no shuffle at all
 *
 * Everything here is pure and dependency-free: same seed + same input always
 * produces the same order, which is what makes a retake or a review replay
 * reproducible (the seed is the session id, stored with the attempt).
 */

/** FNV-1a — small, fast, and good enough to turn identifiers into a seed. */
export function hashSeed(...parts: Array<string | number>): number {
  let hash = 0x811c9dc5;
  const input = parts.join("\u0000");
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    // 16777619 is the FNV prime; the multiply is kept in 32-bit arithmetic.
    hash = Math.imul(hash, 0x01000193);
  }
  // Never return 0 — a zero seed would make every draw identical.
  return hash >>> 0 || 0x9e3779b9;
}

/** mulberry32 — a tiny deterministic PRNG. Deterministic by design, not crypto. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates driven by the PRNG above. Returns a NEW array and never
 * touches the input — callers pass the canonical order straight from the
 * manifest, so a shuffle can never rewrite the stored bank order.
 */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const random = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = out[i];
    out[i] = out[j];
    out[j] = swap;
  }
  return out;
}

/**
 * The presenting order for one student's attempt: the same SET every student
 * gets, in an order only their session can produce. Two sessions never share
 * a seed unless they share an id.
 */
export function shuffleForSession<T>(items: readonly T[], sessionId: string, salt = "questions"): T[] {
  return seededShuffle(items, hashSeed(salt, sessionId));
}

/**
 * The presenting order for a live pod: identical for every participant of that
 * match (a fair race) and different from the next match's. Pass the match id,
 * never a participant id, or participants would see different orders.
 */
export function shuffleForMatch<T>(items: readonly T[], matchId: string, salt = "questions"): T[] {
  return seededShuffle(items, hashSeed(salt, "match", matchId));
}

/** The bank's own order — downloads and "official order" study mode. */
export function canonicalOrder<T>(items: readonly T[]): T[] {
  return [...items];
}