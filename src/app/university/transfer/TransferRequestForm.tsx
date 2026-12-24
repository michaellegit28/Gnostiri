"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type TransferOption = {
  slug: string;
  title: string;
  code: string | null;
  level: number | null;
};

export default function TransferRequestForm({ courses }: { courses: TransferOption[] }) {
  const router = useRouter();
  const [toCourseSlug, setToCourseSlug] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!toCourseSlug) {
      setError("Choose the course you want to transfer to");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/university/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toCourseSlug, reason: reason.trim() || undefined }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not submit the transfer request");
        setBusy(false);
        return;
      }
      setMessage("Transfer request submitted for administrator review.");
      setReason("");
      setBusy(false);
      router.refresh();
    } catch {
      setError("Could not submit the transfer request — check your connection");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="transfer-course" className="block text-sm font-semibold text-slate-200">
          Course to transfer to
        </label>
        <select
          id="transfer-course"
          name="toCourseSlug"
          required
          value={toCourseSlug}
          onChange={(event) => setToCourseSlug(event.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-white/15 bg-bg px-3 text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <option value="">Choose a course…</option>
          {courses.map((course) => (
            <option key={course.slug} value={course.slug}>
              {course.code ? `${course.code} — ` : ""}
              {course.title}
              {course.level != null ? ` (${course.level} level)` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="transfer-reason" className="block text-sm font-semibold text-slate-200">
          Reason for the transfer <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <textarea
          id="transfer-reason"
          name="reason"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Tell the administrator why this course is a better fit."
          className="w-full rounded-xl border border-white/15 bg-bg px-3 py-2 text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-emerald-300">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !toCourseSlug}
        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Submitting…" : "Request transfer"}
      </button>
    </form>
  );
}
