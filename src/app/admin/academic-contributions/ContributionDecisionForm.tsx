"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * The decide control. It only POSTs the decision to the admin API — the server
 * re-checks the admin gate, the state machine and the decided/undecided state,
 * and records who decided. Approval is not publication.
 */
export default function ContributionDecisionForm({
  contributionId,
  currentStatus,
}: {
  contributionId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function decide(decision: "approve" | "reject" | "under-review") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/academic-contributions/${contributionId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: note.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Could not record the decision");
        setBusy(false);
        return;
      }
      setNote("");
      setBusy(false);
      router.refresh();
    } catch {
      setError("Could not record the decision — check your connection");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <label htmlFor={`note-${contributionId}`} className="sr-only">
        Decision note (optional)
      </label>
      <input
        id={`note-${contributionId}`}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Decision note (optional)"
        maxLength={1000}
        className="min-h-[44px] w-full rounded-xl border border-line bg-bg px-3 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-64"
      />
      <div className="flex flex-wrap gap-2">
        {currentStatus === "submitted" && (
          <button
            type="button"
            onClick={() => void decide("under-review")}
            disabled={busy}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Mark under review
          </button>
        )}
        <button
          type="button"
          onClick={() => void decide("approve")}
          disabled={busy}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-success px-4 text-sm font-semibold text-on-success transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => void decide("reject")}
          disabled={busy}
          className="inline-flex min-h-[44px] items-center rounded-xl border border-error/40 bg-error/10 px-4 text-sm font-semibold text-rose-600 transition-colors hover:bg-error/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reject
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
