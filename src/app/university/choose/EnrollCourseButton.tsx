"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Minimal, functional enrollment button. No logic here decides access: the
// enrollment endpoint resolves the caller, entitlement and active course
// server-side. This button only reports what the server decided.

type EnrollCourseButtonProps = {
  courseSlug: string;
  courseTitle: string;
  disabled: boolean;
};

export default function EnrollCourseButton({
  courseSlug,
  courseTitle,
  disabled,
}: EnrollCourseButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/university/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseSlug }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not enroll in this course");
        setBusy(false);
        return;
      }
      router.push(`/university/${courseSlug}`);
    } catch {
      setError("Could not enroll in this course — check your connection");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => void enroll()}
        disabled={disabled || busy}
        aria-label={`Enroll in ${courseTitle}`}
        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Enrolling…" : disabled ? "Access required" : "Enroll"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}