"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// The admin decision control. The browser never decides access: the admin
// decision route resolves the caller, checks ADMIN_EMAILS, and re-reads the
// transfer state before applying anything.

type TransferDecisionFormProps = {
  transferId: string;
};

export default function TransferDecisionForm({ transferId }: TransferDecisionFormProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState("");

  async function decide(decision: "approve" | "reject") {
    setBusy(decision);
    setError("");
    try {
      const res = await fetch(`/api/admin/course-transfers/${transferId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not record this decision");
        setBusy(null);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not record this decision — check your connection");
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void decide("approve")}
        disabled={busy !== null}
        aria-label={`Approve transfer ${transferId}`}
        className="inline-flex min-h-[44px] items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
      >
        {busy === "approve" ? "Approving…" : "Approve"}
      </button>
      <button
        type="button"
        onClick={() => void decide("reject")}
        disabled={busy !== null}
        aria-label={`Reject transfer ${transferId}`}
        className="inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
      >
        {busy === "reject" ? "Rejecting…" : "Reject"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}