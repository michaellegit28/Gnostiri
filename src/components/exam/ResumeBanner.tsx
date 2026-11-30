"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";

/**
 * "Continue where you left off" on the Examination Centre. Personalized, so it
 * fetches client-side — that keeps the public page cacheable while signed-in
 * students still get their own resume card. Absent (not an error) for guests
 * and accounts with no history.
 */
export default function ResumeBanner() {
  const [resume, setResume] = useState<{ link: string; label: string } | null | "loading">("loading");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/progress/resume", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { resume: null }))
      .then((data: { resume?: { link: string; label: string } | null }) => {
        if (!cancelled) setResume(data.resume ?? null);
      })
      .catch(() => {
        if (!cancelled) setResume(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!resume || resume === "loading") return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-electric/30 bg-electric/10 p-4">
      <span className="flex items-center gap-3 text-sm font-medium text-electric-text">
        <History className="w-5 h-5 shrink-0" aria-hidden />
        {resume.label}
      </span>
      <Link
        href={resume.link}
        className="gn-motion inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:self-auto"
      >
        Resume
        <ArrowRight className="w-3.5 h-3.5" aria-hidden />
      </Link>
    </div>
  );
}