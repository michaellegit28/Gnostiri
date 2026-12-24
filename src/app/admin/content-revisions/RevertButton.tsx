"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type RevertButtonProps = {
  targetType: string;
  targetId: string;
  version: number;
  isLatest: boolean;
};

// Reversal control. It only calls the admin route; it never decides whether the
// caller may revert and never writes history from the browser.
export default function RevertButton({
  targetType,
  targetId,
  version,
  isLatest,
}: RevertButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function revert() {
    setBusy(true);
    setError("");
    const routes: Record<string, string> = {
      question: `/api/admin/content/questions/${targetId}/revert`,
      lesson: `/api/admin/content/lessons/${targetId}/revert`,
      course: `/api/admin/content/courses/${targetId}/revert`,
      courseModule: `/api/admin/content/course-modules/${targetId}/revert`,
      assessmentItem: `/api/admin/content/assessment-items/${targetId}/revert`,
    };
    const route = routes[targetType];
    if (!route) {
      setError("This content type has no reversal route yet");
      setBusy(false);
      return;
    }
    try {
      const res = await fetch(route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, reason: `Reversed to version ${version} from the revision history` }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not revert to this version");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not revert to this version — check your connection");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => void revert()}
        disabled={isLatest || busy}
        aria-label={`Revert ${targetType} ${targetId} to version ${version}`}
        className="inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
      >
        {busy ? "Reverting…" : isLatest ? "Current version" : `Revert to v${version}`}
      </button>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}