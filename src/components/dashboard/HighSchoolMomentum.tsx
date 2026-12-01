import { Flame, Sparkles, Star } from "lucide-react";
import prisma from "@/lib/db";
import { tierInfo, TIERS } from "@/lib/ranking";

/**
 * HighSchoolMomentum — the reward strip on the High School Home (the roadmap's
 * HS Home rewards pass).
 *
 * Design constraints it honours:
 * - Home stays ACTION-ONLY ("what now?") — so this is one compact row of earned
 *   facts (streak, stars this week, tier progress), not an analytics farm, and
 *   it carries no scrolling, no charts and no second CTA. The primary action on
 *   this screen stays the plan hero above it.
 * - Real rows only. Streak from Profile (advanced by src/lib/activity.ts on
 *   every completion), stars and tier from RankState with the week's movement
 *   from StarLedger, badges from LeagueBadge. Nothing is inferred.
 * - It degrades to nothing. A failed read returns null and Home renders exactly
 *   as before — a reward strip must never be the thing that breaks the screen.
 * - No manipulation: no countdown pressure, no "you're about to lose it"
 *   warnings. Progress is shown because it was earned.
 */
export default async function HighSchoolMomentum({ userId }: { userId: string }) {
  let streak = 0;
  let stars = 0;
  let starsThisWeek = 0;
  let tier = 1;
  let latestBadge: string | null = null;

  try {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [profile, rank, week, badge] = await Promise.all([
      prisma.profile.findUnique({
        where: { userId },
        select: { streak: true },
      }),
      prisma.rankState.findUnique({
        where: { userId },
        select: { stars: true, tier: true },
      }),
      prisma.starLedger.aggregate({
        where: { userId, createdAt: { gte: weekAgo } },
        _sum: { delta: true },
      }),
      prisma.leagueBadge.findFirst({
        where: { userId },
        orderBy: { awardedAt: "desc" },
        select: { label: true, awardedAt: true },
      }),
    ]);
    streak = profile?.streak ?? 0;
    stars = rank?.stars ?? 0;
    starsThisWeek = week._sum.delta ?? 0;
    tier = rank?.tier ?? 1;
    latestBadge = badge?.label ?? null;
  } catch {
    return null;
  }

  // A brand-new student has nothing earned yet — say that kindly and stop,
  // rather than printing a row of zeroes.
  if (streak === 0 && stars === 0 && !latestBadge) return null;

  const info = tierInfo(tier);
  const next = TIERS.find((t) => t.threshold > stars) ?? null;
  const toNext = next ? next.threshold - stars : 0;
  const span = next ? next.threshold - info.threshold : 0;
  const progress =
    next && span > 0 ? Math.min(100, Math.round(((stars - info.threshold) / span) * 100)) : 100;

  return (
    <section
      aria-label="Your momentum"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/50 p-4 sm:flex-row sm:items-center sm:gap-6"
    >
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {streak > 0 && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Flame className="h-4 w-4 text-gold" aria-hidden />
            {streak}-day streak
          </span>
        )}
        {starsThisWeek > 0 && (
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Star className="h-4 w-4 text-electric-text" aria-hidden />+{starsThisWeek.toLocaleString()} stars this week
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-muted">
          <Sparkles className="h-4 w-4 text-teal-300" aria-hidden />
          {info.label}
          {next ? ` · ${toNext.toLocaleString()} to ${next.label}` : " · top tier"}
        </span>
      </div>

      <div className="flex-1 sm:max-w-48">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress to the next tier: ${progress}%`}
        >
          <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {latestBadge && <span className="text-xs text-subtle">Latest badge: {latestBadge}</span>}
    </section>
  );
}