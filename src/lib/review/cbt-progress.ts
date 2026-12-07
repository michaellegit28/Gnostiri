// What a CBT sitting teaches the platform — the pure part.
//
// Until now a sitting ended at the results screen: the learner saw a score and
// the platform forgot which topics the score belonged to. That made the weak
// topic drill and the review queue hollow — the main flow (sit a paper) could
// never fill them, because only the per-topic quiz flow wrote progress rows.
//
// A sitting now records topic-level accuracy, exactly like a topic quiz does,
// so "review what I keep getting wrong" is built from the learner's own
// sittings.
//
// Pure on purpose: the numbers are decided here, the rows are written by
// ./record-cbt-progress.ts (which owns the database).

export interface TopicAccuracySummary {
  topicId: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface AnsweredQuestion {
  topicId: string;
  correct: boolean;
}

/**
 * Group the answers of a sitting by topic. The numbers the platform stores
 * come from the questions the learner actually saw.
 */
export function summarizeTopicAccuracy(answers: AnsweredQuestion[]): TopicAccuracySummary[] {
  const byTopic = new Map<string, { correct: number; total: number }>();
  for (const answer of answers) {
    if (!answer.topicId) continue;
    const entry = byTopic.get(answer.topicId) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (answer.correct) entry.correct += 1;
    byTopic.set(answer.topicId, entry);
  }
  return [...byTopic.entries()].map(([topicId, entry]) => ({
    topicId,
    correct: entry.correct,
    total: entry.total,
    accuracy: entry.total > 0 ? entry.correct / entry.total : 0,
  }));
}
