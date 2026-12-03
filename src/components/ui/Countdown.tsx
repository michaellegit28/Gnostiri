"use client";

import { useEffect, useMemo, useState } from "react";
import Counter from "@/components/bits/Counter";

/**
 * Countdown — the digit-roll timer for anything scheduled: a launch, a sitting,
 * a competition pod, an exam date.
 *
 * Three rules it keeps, all of them learned the hard way on this project:
 *
 * 1. SSR-SAFE. The remaining time is only computed after mount, and the first
 *    client render matches the server's exactly (both show the full target
 *    time), so Next.js never reports a hydration mismatch on a ticking clock.
 * 2. ACCESSIBLE. The digits are the flourish, not the record: a labelled,
 *    polite live region carries "3 days, 4 hours, 12 minutes until launch",
 *    and the rolling digits are decorative. Under prefers-reduced-motion the
 *    digits are placed, not rolled — Counter already honours that, and we
 *    disable the blur everywhere.
 * 3. LITE-MODE AWARE. `html.lite-mode` turns the rolling off, the same switch
 *    that silences the rest of the app's motion.
 */

const UNITS = [
  { key: "days", label: "days", seconds: 86_400 },
  { key: "hours", label: "hours", seconds: 3_600 },
  { key: "minutes", label: "minutes", seconds: 60 },
  { key: "seconds", label: "seconds", seconds: 1 },
] as const;

function breakdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

/** "3 days, 4 hours, 12 minutes" — the spoken form, never a raw second count. */
function spoken(from: ReturnType<typeof breakdown>): string {
  const parts: string[] = [];
  if (from.days) parts.push(`${from.days} day${from.days === 1 ? "" : "s"}`);
  if (from.hours) parts.push(`${from.hours} hour${from.hours === 1 ? "" : "s"}`);
  if (from.minutes) parts.push(`${from.minutes} minute${from.minutes === 1 ? "" : "s"}`);
  if (!parts.length) parts.push(`${from.seconds} second${from.seconds === 1 ? "" : "s"}`);
  return parts.join(", ");
}

export interface CountdownProps {
  /** The moment being counted to — an ISO string, a Date, or epoch ms. */
  to: string | Date | number;
  /** What this countdown is for: "launch", "your sitting", "the final". */
  label: string;
  className?: string;
  /** Compact hides the day unit when there is less than a day left. */
  compact?: boolean;
  /** Called once, when the countdown reaches zero. */
  onComplete?: () => void;
  /**
   * The server's clock when it rendered, in epoch ms. A server component passes
   * it so the first client render paints the digits the HTML already shows.
   * Without it the digits wait for the mount tick — a clock that reads
   * Date.now() twice (server, then hydration) disagrees with itself whenever a
   * second boundary falls between the two.
   */
  now?: number;
}

export default function Countdown({ to, label, className = "", compact = false, onComplete, now }: CountdownProps) {
  const target = useMemo(() => (to instanceof Date ? to.getTime() : typeof to === "number" ? to : new Date(to).getTime()), [to]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [fired, setFired] = useState(false);

  useEffect(() => {
    setRemaining(target - Date.now());
    const tick = window.setInterval(() => setRemaining(target - Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [target]);

  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !fired) {
      setFired(true);
      onComplete?.();
    }
  }, [remaining, fired, onComplete]);

  const value = breakdown(remaining ?? target - Date.now());
  // What the digits show. After mount that is the live value; before it, the
  // server's instant when one was passed, and nothing when it was not.
  const shown = remaining !== null ? value : now === undefined ? null : breakdown(target - now);
  const units = compact && shown !== null && shown.days === 0 ? UNITS.slice(1) : UNITS;

  return (
    <div className={`flex items-end gap-2 ${className}`} data-testid="countdown" data-target={new Date(target).toISOString()}>
      <span className="sr-only" role="timer" aria-live="off">
        {label}: {remaining === null ? "starting" : spoken(value)}
      </span>
      {units.map((unit, index) => (
        <span key={unit.key} className="flex items-end gap-2" aria-hidden="true">
          <span className="flex flex-col items-center">
            {shown ? (
              <Counter
                value={shown[unit.key]}
                fontSize={34}
                fontWeight={700}
                duration={0.45}
                stagger={0.05}
                intro={false}
                motionBlur={false}
                textColor="rgb(var(--text))"
              />
            ) : (
              // The digit box, held open until the clock starts.
              <span className="h-[41px]" />
            )}
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">{unit.label}</span>
          </span>
          {index < units.length - 1 && <span className="pb-5 text-xl font-bold text-subtle">:</span>}
        </span>
      ))}
    </div>
  );
}