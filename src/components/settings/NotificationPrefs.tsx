"use client";

import { useEffect, useState } from "react";

/**
 * Notification preferences — device-local v1 (gnostiri.reminders). When on,
 * Today shows a once-a-day practice reminder banner (ReminderBanner reads the
 * same key). Server-side / cross-device delivery is the P1 backlog item — no
 * mailer is wired yet, so the label is honest about "this device".
 */
export default function NotificationPrefs() {
  const [reminders, setReminders] = useState(false);

  useEffect(() => {
    setReminders(localStorage.getItem("gnostiri.reminders") === "true");
  }, []);

  function toggle() {
    const next = !reminders;
    setReminders(next);
    localStorage.setItem("gnostiri.reminders", String(next));
    if (next) localStorage.removeItem("gnostiri.reminder-dismissed");
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface/40 p-5">
      <div>
        <h3 className="font-semibold text-slate-100">Practice reminder</h3>
        <p className="mt-1 text-xs text-muted">A once-a-day nudge on Today, on this device.</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={reminders}
        aria-label="Practice reminder"
        onClick={toggle}
        className={`gn-motion relative h-7 w-12 min-h-[44px] shrink-0 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          reminders ? "border-primary/60 bg-primary/30" : "border-line-strong bg-surface-2"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${reminders ? "left-6 bg-primary" : "left-0.5 bg-line-strong"}`}
        />
      </button>
    </div>
  );
}
