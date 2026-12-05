"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";

/**
 * Once-a-day practice reminder on Today. Device-local: on when
 * gnostiri.reminders === "true" (Settings → Notifications) and not dismissed
 * today (gnostiri.reminder-dismissed holds the YYYY-MM-DD it was closed).
 */
export default function ReminderBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("gnostiri.reminders") !== "true") return;
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem("gnostiri.reminder-dismissed") === today) return;
      setShow(true);
    } catch { /* storage unavailable */ }
  }, []);

  if (!show) return null;

  function dismiss() {
    try {
      localStorage.setItem("gnostiri.reminder-dismissed", new Date().toISOString().slice(0, 10));
    } catch { /* ignore */ }
    setShow(false);
  }

  return (
    <aside role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3">
      <p className="flex items-center gap-2 text-sm text-slate-100">
        <Bell className="h-4 w-4 shrink-0 text-gold-text" aria-hidden />
        Practice reminder — a few questions now keeps the streak honest.
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/study-plan"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Open plan
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss reminder for today"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </aside>
  );
}
