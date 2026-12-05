// Which board a weak-topic drill belongs to.
//
// The weak topics carry their board in their topic id ("jamb-english",
// "waec-math"), so the drill can always be built for the board the learner
// actually got weak in. The remembered preference (Profile.preferredExam)
// comes second, and JAMB is the last resort — the same board the rest of the
// app assumes until a board is chosen.

export const DEFAULT_DRILL_BOARD = "jamb";

function normalize(code: string | null | undefined): string | null {
  if (typeof code !== "string") return null;
  const trimmed = code.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * @param weakExamCodes The boards the learner's weak topics belong to.
 * @param preferredExam The board the learner last sat (remembered).
 */
export function resolveDrillBoard(weakExamCodes: (string | undefined | null)[], preferredExam?: string | null): string {
  for (const code of weakExamCodes) {
    const normalized = normalize(code);
    if (normalized) return normalized;
  }
  return normalize(preferredExam) ?? DEFAULT_DRILL_BOARD;
}
