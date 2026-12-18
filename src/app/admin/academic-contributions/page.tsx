import Link from "next/link";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { CONTRIBUTION_KIND_LABELS, type ContributionKind } from "@/lib/academic-contributions";
import ContributionDecisionForm from "./ContributionDecisionForm";
import PublishCorrectionForm from "./PublishCorrectionForm";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

function statusLabel(status: string): string {
  if (status === "submitted") return "Awaiting review";
  if (status === "under-review") return "Under review";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Not taken forward";
  return status;
}

/**
 * Admin surface for Academic Contributions (directive §5).
 *
 * Waiting work first, recent decisions below. Decisions go through the admin
 * decision API — this page never writes a status from the browser, never
 * publishes content, and shows every submission's evidence so the decision is
 * an informed human act.
 */
export default async function AdminAcademicContributionsPage() {
  const { authorized, reason } = await requireAdmin();
  if (!authorized) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl bg-bg px-5 py-12 text-ink md:p-10">
        <section role="alert" className="gn-card rounded-2xl border border-error/30 p-6 md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-rose-300">Admin access unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">Contributions are locked</h1>
          <p className="mt-3 text-sm text-muted">
            {reason}. Set <code>ADMIN_EMAILS</code> to the comma-separated emails that may review contributions.
          </p>
        </section>
      </main>
    );
  }

  let waiting: Array<{
    id: string;
    kind: string;
    status: string;
    title: string;
    justification: string | null;
    body: string | null;
    targetRef: string | null;
    currentExcerpt: string | null;
    proposedCorrection: string | null;
    proposedByEmail: string | null;
    createdAt: Date;
  }> = [];
  let notProvisioned = false;
  try {
    waiting = await prisma.academicContribution.findMany({
      where: { status: { in: ["submitted", "under-review"] } },
      orderBy: { createdAt: "asc" },
      take: PAGE_SIZE,
      select: {
        id: true,
        kind: true,
        status: true,
        title: true,
        justification: true,
        body: true,
        targetRef: true,
        currentExcerpt: true,
        proposedCorrection: true,
        proposedByEmail: true,
        createdAt: true,
      },
    });
  } catch {
    notProvisioned = true;
  }

  let decided: Array<{
    id: string;
    kind: string;
    status: string;
    title: string;
    targetRef: string | null;
    proposedCorrection: string | null;
    publishedAt: Date | null;
    reviewedByEmail: string | null;
    decidedAt: Date | null;
  }> = [];
  if (!notProvisioned) {
    try {
      decided = await prisma.academicContribution.findMany({
        where: { status: { in: ["approved", "rejected"] } },
        orderBy: { decidedAt: "desc" },
        take: 30,
        select: {
          id: true,
          kind: true,
          status: true,
          title: true,
          targetRef: true,
          proposedCorrection: true,
          publishedAt: true,
          reviewedByEmail: true,
          decidedAt: true,
        },
      });
    } catch {
      decided = [];
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-8 bg-bg px-5 py-8 text-ink md:p-10">
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">Admin</p>
        <h1 className="font-serif text-3xl font-bold">Academic contributions</h1>
        <p className="max-w-3xl text-sm text-muted">
          Students propose; you decide; publishing into the catalogue is a separate explicit step.
          Nothing here ever publishes or edits official content.
        </p>
        <Link
          href="/admin/review"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Back to review centre
        </Link>
      </header>

      {notProvisioned ? (
        <p className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning-text">
          The AcademicContribution table is not provisioned yet. Apply the additive migration
          before reviewing contributions.
        </p>
      ) : waiting.length === 0 ? (
        <p className="text-sm text-muted">No contributions are waiting for a decision.</p>
      ) : (
        <ul className="space-y-4" aria-label="Waiting contributions">
          {waiting.map((row) => (
            <li key={row.id} className="gn-card space-y-3 rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-serif text-lg font-bold">{row.title}</h2>
                  <p className="mt-1 text-xs text-muted">
                    {CONTRIBUTION_KIND_LABELS[row.kind as ContributionKind] ?? row.kind} ·{" "}
                    {statusLabel(row.status)} · from {row.proposedByEmail ?? "a signed-in learner"} ·{" "}
                    {row.createdAt.toISOString().slice(0, 10)}
                    {row.targetRef ? ` · ${row.targetRef}` : ""}
                  </p>
                </div>
                <ContributionDecisionForm contributionId={row.id} currentStatus={row.status} />
              </div>
              {row.justification && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Justification</h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{row.justification}</p>
                </div>
              )}
              {row.currentExcerpt && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Current text</h3>
                  <p className="mt-1 whitespace-pre-wrap rounded-xl border border-line bg-surface-2 p-3 text-sm">
                    {row.currentExcerpt}
                  </p>
                </div>
              )}
              {row.proposedCorrection && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Proposed correction</h3>
                  <p className="mt-1 whitespace-pre-wrap rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                    {row.proposedCorrection}
                  </p>
                </div>
              )}
              {row.body && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Material</h3>
                  <p className="mt-1 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-line bg-surface-2 p-3 text-sm">
                    {row.body}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {decided.length > 0 && (
        <section aria-label="Recent decisions" className="space-y-3">
          <h2 className="font-serif text-xl font-bold">Recent decisions</h2>
          <ul className="space-y-3">
            {decided.map((row) => (
              <li key={row.id} className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold">{row.title}</span>{" "}
                    <span className={row.status === "approved" ? "text-emerald-600" : "text-rose-600"}>
                      · {statusLabel(row.status)}
                    </span>
                    <span className="text-xs text-muted">
                      {" "}
                      · by {row.reviewedByEmail ?? "an administrator"}
                      {row.decidedAt ? ` · ${row.decidedAt.toISOString().slice(0, 10)}` : ""}
                      {row.publishedAt ? " · published" : ""}
                    </span>
                  </span>
                </div>
                {row.status === "approved" && row.kind === "correction" && !row.publishedAt && (
                  <div className="mt-3">
                    <PublishCorrectionForm contributionId={row.id} targetRef={row.targetRef} />
                  </div>
                )}
                {row.proposedCorrection && (
                  <p className="mt-2 whitespace-pre-wrap rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs">
                    {row.proposedCorrection}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
