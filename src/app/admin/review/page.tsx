import Link from "next/link";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import TransferDecisionForm from "./TransferDecisionForm";

export const dynamic = "force-dynamic";

/**
 * Admin Review Centre — one landing place for what needs a human decision.
 *
 * The queues still live on their own surfaces (report triage, question-set
 * promotion, course-transfer decisions); this page makes them visible in one
 * place so nothing waits silently. It is admin-only server-side and reports a
 * queue as "not provisioned" if its table is absent, rather than failing the
 * whole review centre.
 */

type CountResult = { count: number | null };

async function countWithFallback(run: () => Promise<number>): Promise<CountResult> {
  try {
    return { count: await run() };
  } catch {
    // A missing table is an owner-side migration problem, not a learner-facing
    // crash. Say so honestly instead of 500ing the admin dashboard.
    return { count: null };
  }
}

type PendingTransfer = {
  id: string;
  reason: string | null;
  requestedAt: Date;
  user: { name: string | null; email: string | null };
  fromCourse: { title: string; slug: string };
  toCourse: { title: string; slug: string };
};

export default async function AdminReviewCentrePage() {
  const { authorized, reason } = await requireAdmin();
  if (!authorized) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl bg-bg px-5 py-12 text-ink md:p-10">
        <section role="alert" className="gn-card rounded-2xl border border-error/30 p-6 md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-rose-300">Admin access unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">The review centre is locked</h1>
          <p className="mt-3 text-sm text-muted">
            {reason}. Set <code>ADMIN_EMAILS</code> to the comma-separated emails that may review platform governance.
          </p>
        </section>
      </main>
    );
  }

  const [openReports, submittedSets, requestedTransfers, waitingContributions] = await Promise.all([
    countWithFallback(() => prisma.contentReport.count({ where: { status: "open" } })),
    countWithFallback(() => prisma.questionSetDraft.count({ where: { status: "submitted" } })),
    countWithFallback(() => prisma.courseTransfer.count({ where: { status: "requested" } })),
    countWithFallback(() => prisma.academicContribution.count({ where: { status: "submitted" } })),
  ]);

  let transfers: PendingTransfer[] = [];
  let transfersUnavailable = requestedTransfers.count === null;
  if (!transfersUnavailable && (requestedTransfers.count ?? 0) > 0) {
    try {
      transfers = await prisma.courseTransfer.findMany({
        where: { status: "requested" },
        orderBy: { requestedAt: "asc" },
        take: 50,
        select: {
          id: true,
          reason: true,
          requestedAt: true,
          user: { select: { name: true, email: true } },
          fromCourse: { select: { title: true, slug: true } },
          toCourse: { select: { title: true, slug: true } },
        },
      });
    } catch {
      transfers = [];
      transfersUnavailable = true;
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-8 bg-bg px-5 py-8 text-ink md:p-10">
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">Admin</p>
        <h1 className="font-serif text-3xl font-bold">Review centre</h1>
        <p className="max-w-3xl text-sm text-muted">
          One place to see everything waiting for a human decision. Reports are learner feedback, question sets are
          contributions, and course transfers are governance decisions — each still acts on its own surface.
        </p>
        <Link
          href="/admin/content-revisions"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Content revision history
        </Link>
      </header>

      <section aria-label="Waiting queues" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <article className="gn-card rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-lg font-bold">Learner reports</h2>
          <p className="mt-2 text-3xl font-serif font-bold text-electric-text">
            {openReports.count === null ? "Not provisioned" : openReports.count}
          </p>
          <p className="mt-1 text-sm text-muted">Open content reports awaiting triage.</p>
          <Link
            href="/admin/content-reports"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Open reports
          </Link>
        </article>

        <article className="gn-card rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-lg font-bold">Contributed question sets</h2>
          <p className="mt-2 text-3xl font-serif font-bold text-electric-text">
            {submittedSets.count === null ? "Not provisioned" : submittedSets.count}
          </p>
          <p className="mt-1 text-sm text-muted">Contributions uploaded for review.</p>
          <Link
            href="/admin/question-sets"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Review sets
          </Link>
        </article>

        <article className="gn-card rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-lg font-bold">Course transfers</h2>
          <p className="mt-2 text-3xl font-serif font-bold text-electric-text">
            {requestedTransfers.count === null ? "Not provisioned" : requestedTransfers.count}
          </p>
          <p className="mt-1 text-sm text-muted">Students waiting to change their active course.</p>
        </article>

        <article className="gn-card rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-lg font-bold">Academic contributions</h2>
          <p className="mt-2 text-3xl font-serif font-bold text-electric-text">
            {waitingContributions.count === null ? "Not provisioned" : waitingContributions.count}
          </p>
          <p className="mt-1 text-sm text-muted">Student proposals waiting for a human decision.</p>
          <Link
            href="/admin/academic-contributions"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Review contributions
          </Link>
        </article>
      </section>

      <section aria-label="Course transfer requests" className="space-y-4">
        <h2 className="font-serif text-2xl font-bold">Requested course transfers</h2>
        {transfersUnavailable ? (
          <p className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning-text">
            The course-transfer table is not provisioned yet. Apply the additive CourseTransfer migration before
            deciding transfers.
          </p>
        ) : transfers.length === 0 ? (
          <p className="text-sm text-muted">No transfer requests are waiting.</p>
        ) : (
          <ul className="space-y-3">
            {transfers.map((transfer) => (
              <li key={transfer.id} className="gn-card space-y-3 rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg font-bold">
                      {transfer.fromCourse.title} → {transfer.toCourse.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      From {transfer.user.email ?? transfer.user.name ?? "a student"} · requested{" "}
                      {transfer.requestedAt.toISOString().slice(0, 10)}
                      {transfer.reason ? ` · reason: ${transfer.reason}` : ""}
                    </p>
                  </div>
                  <TransferDecisionForm transferId={transfer.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}