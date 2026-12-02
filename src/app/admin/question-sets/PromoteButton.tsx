"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Promote a draft — the single action that moves a contributed set into the
 * live catalogue. Idempotent server-side: promoting twice returns 409 rather
 * than inserting twice, so a double-click cannot duplicate questions.
 */
export default function PromoteButton({
  id,
  boardSlug,
  rows,
}: {
  id: string;
  boardSlug: string;
  rows: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function promote() {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(`/api/question-sets/${id}/promote`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The promotion failed");
      setNote(
        `${data.outcome === "registered" ? "Registered a new board" : "Merged into the existing board"} — ${data.inserted} row(s) inserted.`
      );
      router.refresh();
    } catch (err) {
      setNote(err instanceof Error ? err.message : "The promotion failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void promote()}
        disabled={busy}
        className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50"
      >
        {busy ? "Promoting…" : `Promote ${rows} → ${boardSlug}`}
      </button>
      {note && (
        <span role="status" className="max-w-[16rem] text-right text-xs text-muted">
          {note}
        </span>
      )}
    </div>
  );
}