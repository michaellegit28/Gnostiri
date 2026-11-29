"use client";

import Link from "next/link";

/**
 * Weekly study activity — the hero chart. Seven bars, one per day, each
 * growing upward on mount. An empty week shows faint ghost bars with a soft
 * bounce and one CTA, so a new student sees the shape of the habit, not a
 * blank card.
 */

interface Day {
  date: string;
  minutes: number;
}

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export default function ActivityBars({ days }: { days: Day[] }) {
  const max = Math.max(30, ...days.map((day) => day.minutes));
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  const empty = total === 0;

  return (
    <section aria-labelledby="activity-heading" className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="activity-heading" className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">
          This week&apos;s study minutes
        </h2>
        <p className="text-xs text-muted">{total} min total</p>
      </div>

      {empty ? (
        <div className="relative mt-4">
          <ul className="flex h-32 items-end gap-2" aria-hidden="true">
            {days.map((day, index) => (
              <li key={day.date} className="flex flex-1 flex-col items-center gap-2">
                <span className="w-full rounded-t-md border border-line-strong/50 bg-surface-2/40 motion-safe:animate-bounce" style={{ height: `${18 + index * 4}%`, animationDelay: `${index * 90}ms`, animationDuration: "1.6s" }} />
                <span className="text-[10px] text-subtle">{DAY_LETTERS[index]}</span>
              </li>
            ))}
          </ul>
          <div className="absolute inset-0 flex items-center justify-center">
            <Link
              href="/practice"
              className="gn-motion inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Start studying to build your graph
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex h-32 items-end gap-2" role="img" aria-label={`Study minutes per day this week: ${days.map((day, index) => `${DAY_LETTERS[index]} ${day.minutes}`).join(", ")} minutes`}>
          {days.map((day, index) => (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
              <span className="w-full text-center text-[10px] text-muted">{day.minutes > 0 ? day.minutes : ""}</span>
              <div
                className="w-full origin-bottom rounded-t-md bg-gradient-to-t from-primary/40 to-primary"
                style={{
                  height: `${Math.max(2, (day.minutes / max) * 100)}%`,
                  animation: "gn-bar-rise 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
                  animationDelay: `${index * 70}ms`,
                }}
              />
              <span className="text-[10px] text-muted">{DAY_LETTERS[index]}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}