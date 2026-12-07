import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { getTopicReviewQueue } from "@/lib/review/topics";
import { reviewReasonLabel } from "@/lib/review/queue";

/**
 * Today's review queue: what needs another look, and why.
 *
 * The high-school lane has no concept spine, so its review signal comes from
 * the learner's own rows — a topic below 60% (weak) or one not practised for a
 * week (stale). One door, to the drill that samples exactly those topics.
 * Renders nothing when the queue is empty: an "all good" card is noise on a
 * command-centre screen.
 */
export default async function ReviewQueueToday({ userId }: { userId: string }) {
  const items = await getTopicReviewQueue(userId, "highschool", 6);
  if (!items.length) return null;

  const shown = items.slice(0, 3);

  return (
    <section aria-labelledby="review-queue-today" className="gn-shadow rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden>
            <RotateCcw className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 id="review-queue-today" className="font-serif text-base font-bold text-slate-100">
              {items.length} {items.length === 1 ? "topic needs" : "topics need"} review
            </h2>
            <p className="mt-1 text-sm text-muted">
              From your own results — below 60%, or not practised for a week.
            </p>
            <ul className="mt-2 space-y-0.5 text-sm text-muted">
              {shown.map((item) => (
                <li key={item.topicId} className="truncate">
                  <span className="font-medium text-slate-100">{item.topicTitle}</span>
                  {item.subjectTitle ? ` · ${item.subjectTitle}` : ""} — {reviewReasonLabel(item)}
                </li>
              ))}
            </ul>
            {items.length > shown.length ? (
              <p className="mt-1 text-xs text-muted">
                …and {items.length - shown.length} more, all in the drill.
              </p>
            ) : null}
          </div>
        </div>
        <Link
          href="/cbt/drill"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Review now <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
