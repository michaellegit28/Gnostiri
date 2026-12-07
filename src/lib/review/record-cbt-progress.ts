// Recording what a sitting taught, per topic.
//
// The database half of the review queue: a sitting writes topic-level accuracy
// for a signed-in learner, so the review queue and the weak-topic drill fill
// from the main flow instead of only from per-topic quizzes.
//
// Never fatal: a sitting must not fail because a progress row could not be
// written.

import prisma from "@/lib/db";
import { AppDomain } from "@prisma/client";
import type { TopicAccuracySummary } from "@/lib/review/cbt-progress";

/**
 * Record what the learner proved, per topic.
 *
 * The Progress table has no unique key on (user, domain, entity, id), so the
 * row is found and updated rather than upserted — the same shape the topic
 * quiz flow uses.
 */
export async function recordCbtTopicProgress(
  userId: string,
  summaries: TopicAccuracySummary[],
  domain: AppDomain = "highschool"
): Promise<void> {
  if (!userId || !summaries.length) return;
  const now = new Date();
  for (const summary of summaries) {
    try {
      const existing = await prisma.progress.findFirst({
        where: {
          userId,
          domain,
          entityType: "topic",
          entityId: summary.topicId,
        },
        select: { id: true },
      });
      const status = summary.accuracy >= 0.7 ? "completed" : "in_progress";
      if (existing) {
        await prisma.progress.update({
          where: { id: existing.id },
          data: { status, accuracy: summary.accuracy, lastStudied: now },
        });
      } else {
        await prisma.progress.create({
          data: {
            userId,
            domain,
            entityType: "topic",
            entityId: summary.topicId,
            status,
            accuracy: summary.accuracy,
            lastStudied: now,
          },
        });
      }
    } catch {
      // A progress row is a convenience, never a blocker for the sitting.
    }
  }
}
