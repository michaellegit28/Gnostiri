"use client";

import Countdown from "@/components/ui/Countdown";
import { LAUNCH_AT } from "@/lib/exam-brand";

/**
 * LaunchStrip — the countdown to the launch moment, on the signed-out landing.
 *
 * It renders NOTHING until a launch date is configured (LAUNCH_AT reads
 * NEXT_PUBLIC_LAUNCH_AT, and an unset or past date means no strip): a
 * countdown to a date we invented would be a lie told in public, and the
 * landing page is the most public surface we own. Set the value and it
 * appears — no code change, no redeploy of logic.
 */
export default function LaunchStrip() {
  if (!LAUNCH_AT) return null;
  const target = new Date(LAUNCH_AT).getTime();
  if (!Number.isFinite(target) || target <= Date.now()) return null;

  return (
    <section
      aria-label="Launch countdown"
      className="mt-10 flex flex-col items-start gap-4 rounded-2xl border border-primary/25 bg-primary/5 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-electric-text">Opening soon</p>
        <p className="mt-1 font-serif text-lg font-bold text-ink">Full access opens in</p>
      </div>
      <Countdown to={LAUNCH_AT} label="Time until full access opens" className="shrink-0" />
    </section>
  );
}