"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Target } from "lucide-react";
import type { LearningDomain } from "@/lib/learning-domain";
import StatRings from "@/components/progress/StatRings";
import ActivityBars from "@/components/progress/ActivityBars";
import AccuracyTrend from "@/components/progress/AccuracyTrend";
import TopicMasteryBar from "@/components/progress/TopicMasteryBar";

/**
 * The Progress tab — an analytics dashboard, not a task list.
 *
 * Server-resolved lane (no toggle here: switching school type lives in the
 * menu and Settings). Order: headline rings → weekly activity → accuracy
 * trend → weak/strong topics with mastery bars → what to do next. Global
 * Ranking and achievements sit at the bottom of the page (server shell).
 */

interface TopicSummary {
  topicId: string;
  topicTitle: string;
  subjectTitle?: string;
  accuracy: number;
}

interface DashboardData {
  weakTopics: TopicSummary[];
  strongTopics: TopicSummary[];
  recentAttempts: { id: string; accuracy: number }[];
  dailyMinutes: { date: string; minutes: number }[];
  accuracyTrend: { date: string; accuracy: number }[];
  streak?: number;
  accuracy: number | null;
  minutes: number | null;
}

export default function ProgressDashboard({ domain }: { domain: LearningDomain }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetch(`/api/progress/dashboard?domain=${domain}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load progress data");
        return res.json();
      })
      .then((payload: DashboardData) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load your progress. Please try again later.");
      });
    return () => {
      cancelled = true;
    };
  }, [domain, retryKey]);

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-sm flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <p role="alert" className="text-red-300">{error}</p>
        <button
          type="button"
          onClick={() => setRetryKey((k) => k + 1)}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800/30 px-5 py-2.5 font-semibold text-slate-300 transition-colors hover:border-slate-400 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div role="status" aria-busy="true" aria-label="Loading your progress" className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        <div className="h-40 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        <p className="sr-only">Loading your progress…</p>
      </div>
    );
  }

  const weak = data.weakTopics ?? [];
  const strong = data.strongTopics ?? [];
  const attempts = data.recentAttempts ?? [];
  const dailyMinutes = data.dailyMinutes ?? [];
  const accuracyTrend = data.accuracyTrend ?? [];

  return (
    <div className="space-y-6">
      <StatRings streak={data.streak ?? 0} accuracy={data.accuracy} minutes={data.minutes} />

      <ActivityBars days={dailyMinutes} />

      <AccuracyTrend points={accuracyTrend} />

      {attempts.length === 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-6 text-center">
          <h2 className="font-serif text-lg font-bold text-ink">Take your first quiz</h2>
          <p className="mt-1 text-sm text-muted">
            One practice session fills your rings, starts your weekly graph and finds your weak spots.
          </p>
          <Link
            href="/practice"
            className="gn-motion mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Target className="h-4 w-4" aria-hidden />
            Take your first quiz
          </Link>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5" aria-labelledby="weak-heading">
          <div className="flex items-center gap-2.5 text-slate-400">
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden />
            <h2 id="weak-heading" className="text-lg font-serif font-semibold text-slate-100">Weak topics (&lt; 60%)</h2>
          </div>
          {weak.length === 0 ? (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-400">No weak spots yet — every quiz sharpens the picture.</p>
              <Link
                href="/practice"
                className="gn-motion inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Target className="h-4 w-4" aria-hidden />
                Take a practice quiz to find your weak spots
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {weak.map((item) => (
                <li key={item.topicId} className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-200">{item.topicTitle}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{item.subjectTitle || "—"}</p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-slate-400">{Math.round(item.accuracy * 100)}%</span>
                  </div>
                  <TopicMasteryBar accuracy={item.accuracy} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5" aria-labelledby="strong-heading">
          <div className="flex items-center gap-2.5 text-slate-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden />
            <h2 id="strong-heading" className="text-lg font-serif font-semibold text-slate-100">Strong topics (&ge; 85%)</h2>
          </div>
          {strong.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">Score 85% or higher in a quiz and the topic lands here.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {strong.map((item) => (
                <li key={item.topicId} className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-200">{item.topicTitle}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{item.subjectTitle || "—"}</p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-slate-400">{Math.round(item.accuracy * 100)}%</span>
                  </div>
                  <TopicMasteryBar accuracy={item.accuracy} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {attempts.length > 0 ? (
        <p className="text-sm text-muted">
          {attempts.length} recent attempt{attempts.length === 1 ? "" : "s"} graded — the trend above is your latest {accuracyTrend.length}.
        </p>
      ) : null}
    </div>
  );
}