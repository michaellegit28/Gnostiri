// The review queue, read from the learner's own rows.
//
// Server-only: it reads Progress rows (the learner's real topic history) and
// the Topic titles, then hands them to the pure queue builder so Today,
// /progress and the drill all rank the same topics the same way.

import prisma from "@/lib/db";
import { AppDomain } from "@prisma/client";
import {
  buildTopicReviewQueue,
  REVIEW_STALE_DAYS,
  REVIEW_WEAK_ACCURACY,
  type TopicReviewItem,
} from "@/lib/review/queue";

/**
 * Topics that need another look, most urgent first.
 *
 * @param limit How many topics to return. The drill asks for a generous
 *   number; the cards ask for the handful they show.
 */
export async function getTopicReviewQueue(
  userId: string,
  domain: AppDomain = "highschool",
  limit = 40
): Promise<TopicReviewItem[]> {
  if (!userId) return [];
  const now = new Date();
  const staleBefore = new Date(now.getTime() - REVIEW_STALE_DAYS * 86400000);

  const rows = await prisma.progress.findMany({
    where: {
      userId,
      domain,
      entityType: "topic",
      OR: [{ accuracy: { lt: REVIEW_WEAK_ACCURACY } }, { lastStudied: { lt: staleBefore } }],
    },
    select: { entityId: true, accuracy: true, lastStudied: true },
    orderBy: { lastStudied: "asc" },
    take: 200,
  });
  if (!rows.length) return [];

  const topics = await prisma.topic.findMany({
    where: { id: { in: rows.map((r) => r.entityId) }, domain },
    select: { id: true, title: true, parent: { select: { title: true } } },
  });
  const topicById = new Map(topics.map((t) => [t.id, t]));

  return buildTopicReviewQueue(
    rows.map((row) => {
      const topic = topicById.get(row.entityId);
      return {
        topicId: row.entityId,
        topicTitle: topic?.title ?? row.entityId,
        subjectTitle: topic?.parent?.title ?? undefined,
        examCode: row.entityId.includes("-") ? row.entityId.split("-")[0] : undefined,
        accuracy: row.accuracy,
        lastStudied: row.lastStudied,
      };
    }),
    now,
    { limit }
  );
}
