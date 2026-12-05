import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { getWeakTopics } from "@/lib/progress";

/**
 * Today's weak-spot strip: one door to /cbt/drill, shown only when the
 * student actually has weak topics (accuracy < 60% in progress rows).
 * Renders nothing when the picture is clean — an empty "all good" card is
 * noise on a command-centre screen.
 */
export default async function WeakSpotsToday({ userId }: { userId: string }) {
  const weak = await getWeakTopics(userId, "highschool");
  if (!weak.length) return null;

  return (
    <section aria-labelledby="weak-spots-today" className="gn-shadow rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden>
            <Target className="h-4 w-4" />
          </span>
          <div>
            <h2 id="weak-spots-today" className="font-serif text-base font-bold text-slate-100">
              {weak.length} weak {weak.length === 1 ? "spot" : "spots"} waiting
            </h2>
            <p className="mt-1 text-sm text-muted">
              {weak.slice(0, 3).map((w) => w.topicTitle).join(" · ")}
              {weak.length > 3 ? "…" : ""} — below 60% in your recent practice.
            </p>
          </div>
        </div>
        <Link
          href="/cbt/drill"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Drill now <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
