import Link from "next/link";
import prisma from "@/lib/db";
import { getDueConcepts, type DueConcept } from "@/lib/spaced-repetition";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

/** "Due now", "Due yesterday", "N days overdue" — plain, never a vague label. */
function overdueLabel(overdueDays: number): string {
  if (overdueDays <= 0) return "Due now";
  if (overdueDays === 1) return "Due yesterday";
  return `${overdueDays} days overdue`;
}

/**
 * University Today — the University half of Home (IA rework: Home is
 * explicitly split per lane; the lanes never collapse). Strictly
 * lane-separated: no High School surface ever renders here.
 *
 * A caught-up student is not a dead end: the panel pivots to momentum —
 * resume, the week ahead, the study circle and quick actions — always from
 * real rows, never fabricated activity.
 */
export default async function UniversityToday({ userId }: { userId: string }) {
  const now = new Date();

  // Every block reads real rows; a failed read degrades honestly — nothing is
  // inferred and no number is fabricated.
  let dueCount = 0;
  let dueList: DueConcept[] = [];
  let resume: { concept: { title: string; course: { slug: string; title: string } } } | null = null;
  let nextUp: { nextReviewDue: Date | null; concept: { title: string } } | null = null;
  let streak = 0;
  let programme: { name: string; _count: { enrollments: number } } | null = null;
  let circle: { name: string; capacity: number; _count: { members: number } } | null = null;
  let failed = false;
  // The learner's spaced-repetition switch is honoured: with it off, no queue
  // is scheduled and nothing is claimed to be due.
  let srsEnabled = true;

  try {
    const preferences = await prisma.userPreference.findUnique({
      where: { userId },
      select: { srsEnabled: true },
    });
    srsEnabled = preferences?.srsEnabled ?? true;
  } catch {
    srsEnabled = true;
  }

  try {
    const [due, resumeRow, nextRow, profile, enrolment, rank, concepts] = await Promise.all([
    srsEnabled
      ? prisma.conceptMastery.count({ where: { userId, nextReviewDue: { lte: now } } })
      : Promise.resolve(0),
    prisma.conceptMastery.findFirst({
      where: { userId, status: { not: "mastered" }, lastReviewed: { not: null } },
      orderBy: { lastReviewed: "desc" },
      select: {
        concept: {
          select: {
            title: true,
            course: { select: { slug: true, title: true } },
          },
        },
      },
    }),
    prisma.conceptMastery.findFirst({
      where: { userId, nextReviewDue: { gt: now } },
      orderBy: { nextReviewDue: "asc" },
      select: { nextReviewDue: true, concept: { select: { title: true } } },
    }),
    prisma.profile.findUnique({ where: { userId }, select: { streak: true } }),
    prisma.enrollment.findFirst({
      where: { userId, status: "active" },
      orderBy: { enrolledAt: "desc" },
      select: {
        programme: {
          select: {
            name: true,
            _count: { select: { enrollments: { where: { status: "active" } } } },
          },
        },
      },
    }),
    prisma.rankState.findUnique({ where: { userId }, select: { groupId: true } }),
    // The queue itself, not just its size: the learner sees WHAT is due.
    srsEnabled ? getDueConcepts(userId, 3) : Promise.resolve<DueConcept[]>([]),
  ]);

    dueCount = due;
    dueList = concepts;
    resume = resumeRow;
    nextUp = nextRow;
    streak = profile?.streak ?? 0;
    programme = enrolment?.programme ?? null;

    // The ranking circle: RankState holds the group id, the group holds the seat count.
    const groupId = rank?.groupId ?? null;
    circle = groupId
      ? await prisma.leagueGroup.findUnique({
          where: { id: groupId },
          select: { name: true, capacity: true, _count: { select: { members: true } } },
        })
      : null;
  } catch {
    failed = true;
  }

  const peers = programme ? programme._count.enrollments : 0;
  const nextReview = nextUp?.nextReviewDue ? new Date(nextUp.nextReviewDue) : null;
  const nextLabel = nextReview
    ? nextReview.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })
    : null;

  if (failed) {
    return (
      <section
        aria-labelledby="uni-today-title"
        className="gn-card rounded-2xl border border-line bg-surface p-5 md:p-7"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-electric-text">
          University roadmap
        </p>
        <h2 id="uni-today-title" className="mt-1 font-serif text-2xl font-bold text-ink md:text-3xl">
          Today&apos;s path
        </h2>
        <p role="status" className="mt-3 max-w-2xl text-sm text-muted">
          Your revision schedule is temporarily unavailable — nothing is inferred after a failed read.
        </p>
        <Link
          href="/university"
          className="gn-motion mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <GraduationCap className="h-4 w-4" aria-hidden />
          Open your courses
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    );
  }

  const subtitle = !srsEnabled
    ? "Spaced repetition is off in your settings, so no review queue is scheduled."
    : dueCount > 0
      ? `${dueCount} concept${dueCount === 1 ? "" : "s"} due for review today — the scheduler keeps them just in time.`
      : nextLabel
        ? `You're all caught up. Next up: ${nextUp?.concept.title ?? "your next concept"} on ${nextLabel}.`
        : "You're all caught up. Here's what you can do next.";

  return (
    <section
      aria-labelledby="uni-today-title"
      className="gn-card rounded-2xl border border-line bg-surface p-5 md:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-electric-text">
            University roadmap
          </p>
          <h2 id="uni-today-title" className="mt-1 font-serif text-2xl font-bold text-ink md:text-3xl">
            Today&apos;s path
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p>
        </div>
        {streak > 0 ? (
          <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 text-sm font-semibold text-amber-200">
            <RotateCcw className="h-4 w-4" aria-hidden />
            {streak} day streak
          </span>
        ) : null}
      </div>

      <Link
        href={dueCount > 0 ? "/university/revision" : "/university"}
        className="gn-motion mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {dueCount > 0 ? (
          <>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Start revision
          </>
        ) : (
          <>
            <GraduationCap className="h-4 w-4" aria-hidden />
            Open your courses
          </>
        )}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>

      {dueList.length ? (
        <div className="mt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Due now</p>
          <ul className="mt-2 space-y-1.5">
            {dueList.map((item) => (
              <li
                key={item.conceptId}
                className="flex items-baseline justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{item.title}</span>
                  <span className="block truncate text-xs text-muted">{item.courseTitle}</span>
                </span>
                <span className="shrink-0 text-xs text-muted">{overdueLabel(item.overdueDays)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {resume ? (
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Continue where you left off</p>
            <p className="mt-2 text-sm font-semibold text-ink">{resume.concept.title}</p>
            <p className="mt-0.5 text-xs text-muted">{resume.concept.course.title}</p>
            <Link
              href={`/university/${resume.concept.course.slug}/concepts`}
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Resume <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : null}

        {nextReview ? (
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Next up this week</p>
            <p className="mt-2 text-sm font-semibold text-ink">{nextUp?.concept.title}</p>
            <p className="mt-0.5 text-xs text-muted">
              Review due {nextLabel}
            </p>
            <Link
              href="/university/revision"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Open revision <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {programme && peers > 1 ? (
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
              <Users className="h-4 w-4" aria-hidden />
              Your study circle
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">
              You and {peers - 1} other student{peers - 1 === 1 ? "" : "s"} share {programme.name}
            </p>
            <p className="mt-0.5 text-xs text-muted">Same programme, same school — a collaborative library, not a feed.</p>
          </div>
        ) : null}

        {circle ? (
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
              <Trophy className="h-4 w-4" aria-hidden />
              Ranking circle
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {circle.name} · {circle._count.members} of {circle.capacity} seats filled
            </p>
            <Link
              href="/league/ladder"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Open the ladder <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
              <Trophy className="h-4 w-4" aria-hidden />
              Ranking circle
            </p>
            <p className="mt-2 text-sm text-muted">
              Your first pod picks your circle — twenty students, one ladder.
            </p>
            <Link
              href="/league/ladder"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Join the ladder <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4">
        <Link
          href="/university/revision"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Got 5 minutes? Review
        </Link>
        <Link
          href="/university/ai"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          AI Studio
        </Link>
        <Link
          href="/library"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-electric-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <BookOpen className="h-4 w-4" aria-hidden />
          Library
        </Link>
      </div>
    </section>
  );
}