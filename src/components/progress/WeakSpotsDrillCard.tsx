import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { getWeakTopics } from "@/lib/progress";

/**
 * Progress-page drill card: the analytics say WHICH topics are weak; this is
 * the door that turns them into a sitting (/cbt/drill samples strictly within
 * those topics). Renders nothing when there is nothing weak — the dashboard's
 * own "no weak spots yet" copy already covers the clean case.
 */
export default async function WeakSpotsDrillCard({ userId }: { userId: string }) {
  const weak = await getWeakTopics(userId, "highschool");
  if (!weak.length) return null;

  return (
    <section aria-labelledby="drill-heading" className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary" aria-hidden>
            <Target className="h-4 w-4" />
          </span>
          <div>
            <h2 id="drill-heading" className="font-serif text-lg font-semibold text-slate-100">
              Drill your {weak.length} weak {weak.length === 1 ? "topic" : "topics"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {weak.slice(0, 4).map((w) => `${w.topicTitle} (${Math.round(w.accuracy * 100)}%)`).join(" · ")}
              {weak.length > 4 ? "…" : ""}
            </p>
          </div>
        </div>
        <Link
          href="/cbt/drill"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Start the drill <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
