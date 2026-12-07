// What needs review right now — the high-school review queue.
//
// The university lane has a real spaced-repetition scheduler (ConceptMastery +
// nextReviewDue). The high-school lane has no concept spine, so its review
// signal is built from the rows the learner already has: a topic they keep
// getting wrong (accuracy below 60%) and a topic they have not touched for a
// week. Both are honest, schema-free facts — nothing here is inferred.
//
// Pure on purpose: the same function decides the order on Today, on /progress
// and inside the drill, so the three screens can never disagree.

/** A topic not practised for this long is due for a revisit. */
export const REVIEW_STALE_DAYS = 7;

/** Below this accuracy a topic counts as weak. */
export const REVIEW_WEAK_ACCURACY = 0.6;

export type ReviewReason = "weak" | "stale";

export interface TopicReviewInput {
  topicId: string;
  topicTitle: string;
  subjectTitle?: string;
  examCode?: string;
  accuracy: number | null;
  lastStudied: Date | string;
}

export interface TopicReviewItem {
  topicId: string;
  topicTitle: string;
  subjectTitle?: string;
  examCode?: string;
  accuracy: number | null;
  reasons: ReviewReason[];
  daysSinceStudied: number;
  lastStudied: Date;
}

export interface TopicReviewOptions {
  staleDays?: number;
  limit?: number;
}

const DAY_MS = 86400000;

function toDate(value: Date | string): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * The review queue: which topics need another look, and why.
 *
 * Order: both reasons first (weak AND stale — the ones that will bite), then
 * weak, then stale; inside a class the longest untouched comes first.
 */
export function buildTopicReviewQueue(
  rows: TopicReviewInput[],
  now: Date = new Date(),
  options: TopicReviewOptions = {}
): TopicReviewItem[] {
  const staleDays = options.staleDays ?? REVIEW_STALE_DAYS;
  const limit = options.limit ?? Number.POSITIVE_INFINITY;
  const nowMs = now.getTime();
  const items: TopicReviewItem[] = [];

  for (const row of rows) {
    const lastStudied = toDate(row.lastStudied);
    if (!lastStudied) continue;
    const daysSinceStudied = Math.max(0, Math.floor((nowMs - lastStudied.getTime()) / DAY_MS));
    const reasons: ReviewReason[] = [];
    if (typeof row.accuracy === "number" && row.accuracy < REVIEW_WEAK_ACCURACY) reasons.push("weak");
    if (daysSinceStudied >= staleDays) reasons.push("stale");
    if (!reasons.length) continue;
    items.push({
      topicId: row.topicId,
      topicTitle: row.topicTitle,
      subjectTitle: row.subjectTitle,
      examCode: row.examCode,
      accuracy: row.accuracy,
      reasons,
      daysSinceStudied,
      lastStudied,
    });
  }

  const classOf = (item: TopicReviewItem): number =>
    item.reasons.length === 2 ? 0 : item.reasons[0] === "weak" ? 1 : 2;

  items.sort((a, b) => {
    const byClass = classOf(a) - classOf(b);
    if (byClass !== 0) return byClass;
    if (a.daysSinceStudied !== b.daysSinceStudied) return b.daysSinceStudied - a.daysSinceStudied;
    return (a.accuracy ?? 0) - (b.accuracy ?? 0);
  });

  return limit === Number.POSITIVE_INFINITY ? items : items.slice(0, limit);
}

/** Plain copy for the reason a topic is in the queue. */
export function reviewReasonLabel(
  item: Pick<TopicReviewItem, "reasons" | "daysSinceStudied" | "accuracy">
): string {
  const parts: string[] = [];
  if (item.reasons.includes("weak")) parts.push("below 60%");
  if (item.reasons.includes("stale")) {
    parts.push(
      item.daysSinceStudied === 1
        ? "1 day since practice"
        : `${item.daysSinceStudied} days since practice`
    );
  }
  return parts.join(" · ");
}
