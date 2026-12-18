"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * The publish control for an APPROVED correction. It only POSTs the target and
 * the field to the admin apply route — the published TEXT is always the
 * proposal's own approved correction, the server re-checks every rule, and the
 * change lands in the append-only revision history.
 */
export default function PublishCorrectionForm({
  contributionId,
  targetRef,
}: {
  contributionId: string;
  targetRef: string | null;
}) {
  const router = useRouter();
  const initialRef = targetRef && /^question:/.test(targetRef) ? targetRef : "";
  const [ref, setRef] = useState(initialRef);
  const [field, setField] = useState("questionText");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/content/apply-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contributionId, targetRef: ref.trim() || undefined, field }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not publish the correction");
        setBusy(false);
        return;
      }
      setMessage(`Published as revision v${data?.revisionVersion}. It can be reversed from content history.`);
      setBusy(false);
      router.refresh();
    } catch {
      setError("Could not publish — check your connection");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void publish(event)} className="space-y-3 rounded-xl border border-line bg-surface-2 p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Publish this correction</h3>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1 text-xs text-muted">
          Target (question:&lt;id&gt;)
          <input
            value={ref}
            onChange={(event) => setRef(event.target.value)}
            placeholder="question:<question id>"
            required
            className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-bg px-3 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <label className="text-xs text-muted">
          Field
          <select
            value={field}
            onChange={(event) => setField(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-bg px-3 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-44"
          >
            <option value="questionText">Question text</option>
            <option value="explanation">Explanation</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="mt-auto inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Publishing…" : "Publish"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-emerald-600">
          {message}
        </p>
      )}
    </form>
  );
}
