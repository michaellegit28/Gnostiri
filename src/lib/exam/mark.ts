/**
 * Mark-for-review — the shared semantics.
 *
 * A learner can flag a question they want to come back to. The flag lives
 * alongside the answer in the attempt's `answers` JSON, so it survives a
 * reload and travels with the paper. There is no separate table and no
 * migration: the answer entry IS the record.
 *
 * These helpers are pure because both sides need the same rules and the
 * rules are easy to get subtly wrong — a merge that drops the answer, or a
 * count that counts unanswered flags twice.
 */

export interface MarkableEntry {
  questionId: string;
  marked?: boolean;
  [key: string]: unknown;
}

/** Is this question marked for review? */
export function isMarked(entries: MarkableEntry[] | null | undefined, questionId: string): boolean {
  if (!entries || !Array.isArray(entries)) return false;
  const entry = entries.find((candidate) => candidate?.questionId === questionId);
  return entry?.marked === true;
}

/** Every marked question id, in the order the entries appear. */
export function markedIds(entries: MarkableEntry[] | null | undefined): string[] {
  if (!entries || !Array.isArray(entries)) return [];
  return entries.filter((entry) => entry?.marked === true).map((entry) => entry.questionId);
}

/** How many questions are marked. */
export function markedCount(entries: MarkableEntry[] | null | undefined): number {
  if (!entries || !Array.isArray(entries)) return 0;
  return entries.reduce((total, entry) => (entry?.marked === true ? total + 1 : total), 0);
}

/**
 * Set (or clear) the mark on one question.
 *
 * The merge is deliberately conservative: every other field on the entry is
 * preserved, because on a practice session the same entry carries the
 * learner's answer and its source. A question that does not have an entry yet
 * gets one — you can flag a question before you answer it.
 */
export function setMarked(
  entries: MarkableEntry[] | null | undefined,
  questionId: string,
  marked: boolean,
): MarkableEntry[] {
  const list = Array.isArray(entries) ? [...entries] : [];
  const index = list.findIndex((entry) => entry?.questionId === questionId);

  if (index === -1) {
    list.push({ questionId, marked });
    return list;
  }

  const existing = list[index];
  list[index] = { ...existing, questionId, marked };
  return list;
}

/**
 * Merge a client's marks into the stored entries, without letting the client
 * touch anything else. The server keeps the answer; the client may only say
 * "this one is flagged".
 */
export function mergeMarks(
  stored: MarkableEntry[] | null | undefined,
  incoming: { questionId: string; marked?: boolean }[],
): MarkableEntry[] {
  let list = Array.isArray(stored) ? [...stored] : [];
  for (const entry of incoming) {
    if (!entry?.questionId) continue;
    list = setMarked(list, entry.questionId, entry.marked === true);
  }
  return list;
}

/**
 * Carry the stored review marks across a merge of the ANSWERS.
 *
 * This is the opposite direction to `mergeMarks`: the client owns the answer,
 * the server owns the flag. An autosave rebuilds a section's answers from the
 * client's answer list, and that list has no `marked` field — so an overwrite
 * would wipe every flag the learner set. The result keeps the incoming answer
 * and takes the flag from what was already stored.
 */
export function carryMarks(
  stored: MarkableEntry[] | null | undefined,
  incoming: MarkableEntry[] | null | undefined,
): MarkableEntry[] {
  const marks = new Map<string, boolean>();
  for (const entry of Array.isArray(stored) ? stored : []) {
    if (entry?.questionId) marks.set(entry.questionId, entry.marked === true);
  }

  return (Array.isArray(incoming) ? incoming : []).map((entry) => {
    const wasMarked = marks.get(entry?.questionId) === true;
    // An explicit `marked: false` from the client still wins — the learner may
    // clear a flag in the same interaction that changes the answer. A missing
    // field means "no statement", so the stored flag survives there.
    if (entry?.marked === false) return { ...entry, marked: false };
    if (entry?.marked === true) return { ...entry, marked: true };
    return wasMarked ? { ...entry, marked: true } : entry;
  });
}
