import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { getTopicReviewQueue } from "@/lib/review/topics";
import { reviewReasonLabel } from "@/lib/review/queue";

/**
 * Progress-page review card: the analytics say WHICH topics need another look;
 * this is the door that turns them into a sitting (/cbt/drill samples strictly
 * within those topics). It reads the same review queue as Today, so the two
 * screens can never disagree about what needs review.
 */
export default async function ReviewDrillCard({ userId }: { userId: string }) {
  const items = await getTopicReviewQueue(userId, "highschool", 6);
  if (!items.length) return null;

  return (
    <section aria-labelledby="review-drill-heading" className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary" aria-hidden>
            <RotateCcw className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 id="review-drill-heading" className="font-serif text-lg font-semibold text-slate-100">
              Review your {items.length} {items.length === 1 ? "topic" : "topics"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {items.slice(0, 4).map((item) => `${item.topicTitle} (${reviewReasonLabel(item)})`).join(" · ")}
              {items.length > 4 ? "…" : ""}
            </p>
          </div>
        </div>
        <Link
          href="/cbt/drill"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Start the review <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
