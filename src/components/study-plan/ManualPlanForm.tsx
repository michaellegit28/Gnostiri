"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useDomain } from "@/context/DomainContext";
import { DEFAULT_LEARNING_DOMAIN } from "@/lib/learning-domain";

/**
 * Write your study plan by hand — folded into the canonical Study plan
 * surface (/battle-plan) so there is one plan page, not two.
 *
 * Lane-scoped: the plan is written for the SESSION's lane, so this form
 * carries no domain selector (lane switches live only in the menu and
 * Settings).
 */

interface DraftItem {
  subject: string;
  topic: string;
  duration: number;
  priority: "high" | "medium" | "low";
}

export default function ManualPlanForm() {
  const { learningDomain } = useDomain();
  const lane = learningDomain ?? DEFAULT_LEARNING_DOMAIN;

  const [examDate, setExamDate] = useState("");
  const [items, setItems] = useState<DraftItem[]>([{ subject: "", topic: "", duration: 30, priority: "medium" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/study-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: lane,
          examDate: examDate || null,
          items: items.filter((item) => item.topic.trim()),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save your plan");
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="manual-plan-heading" className="gn-card rounded-2xl border border-line bg-surface p-6">
      <h2 id="manual-plan-heading" className="font-serif text-xl font-bold text-ink">
        Write it by hand
      </h2>
      <p className="mt-1 text-sm text-muted">
        Prefer your own plan? List the topics you will cover — your lane&apos;s study plan, saved for this device&apos;s session.
      </p>

      <form onSubmit={(event) => void save(event)} className="mt-5 space-y-5">
        <label className="block text-sm text-muted">
          Exam date (optional)
          <input
            type="date"
            value={examDate}
            onChange={(event) => setExamDate(event.target.value)}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>

        {items.map((item, index) => (
          <div key={index} className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2">
            <label className="block text-sm text-muted">
              Subject
              <input
                type="text"
                value={item.subject}
                onChange={(event) =>
                  setItems(items.map((entry, position) => (position === index ? { ...entry, subject: event.target.value } : entry)))
                }
                placeholder="Subject"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="block text-sm text-muted">
              Topic
              <input
                type="text"
                value={item.topic}
                onChange={(event) =>
                  setItems(items.map((entry, position) => (position === index ? { ...entry, topic: event.target.value } : entry)))
                }
                placeholder="Topic"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink placeholder:text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="block text-sm text-muted">
              Duration in minutes
              <input
                type="number"
                min={5}
                max={240}
                value={item.duration}
                onChange={(event) =>
                  setItems(items.map((entry, position) => (position === index ? { ...entry, duration: Number(event.target.value) } : entry)))
                }
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="block text-sm text-muted">
              Priority
              <select
                value={item.priority}
                onChange={(event) =>
                  setItems(
                    items.map((entry, position) =>
                      position === index ? { ...entry, priority: event.target.value as DraftItem["priority"] } : entry
                    )
                  )
                }
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-line bg-bg px-3 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
            </label>
            {items.length > 1 ? (
              <button
                type="button"
                onClick={() => setItems(items.filter((_entry, position) => position !== index))}
                className="inline-flex min-h-[44px] items-center justify-self-start rounded-lg border border-line px-4 text-sm font-semibold text-muted transition-colors hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}

        <button
          type="button"
          onClick={() => setItems([...items, { subject: "", topic: "", duration: 30, priority: "medium" }])}
          className="gn-motion inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add study item
        </button>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="text-sm text-success">
            Plan saved.
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {busy ? "Saving…" : "Save plan"}
        </button>
      </form>
    </section>
  );
}