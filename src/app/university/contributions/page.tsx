import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { CONTRIBUTION_KIND_LABELS, isContributionStatus } from "@/lib/academic-contributions";
import ContributionForm from "./ContributionForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Academic contributions — Gnostiri University",
  description:
    "Propose courses, subjects, modules, topics, study materials and corrections. Every proposal is reviewed by a human administrator before anything is published.",
};

function statusLabel(status: string): string {
  if (status === "submitted") return "Awaiting review";
  if (status === "under-review") return "Under review";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Not taken forward";
  return status;
}

/**
 * Academic Contributions — the student-facing half of directive §5.
 *
 * Students see ONLY their own proposals; submissions are private to platform
 * administration until a human decides. This page never decides anything: the
 * form posts to the student API and the admin decision route owns the rest.
 */
export default async function UniversityContributionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/university/contributions")}`);

  let rows: Array<{
    id: string;
    kind: string;
    status: string;
    title: string;
    targetRef: string | null;
    decisionNote: string | null;
    createdAt: Date;
  }> = [];
  let notProvisioned = false;
  try {
    rows = await prisma.academicContribution.findMany({
      where: { proposedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        kind: true,
        status: true,
        title: true,
        targetRef: true,
        decisionNote: true,
        createdAt: true,
      },
    });
  } catch {
    notProvisioned = true;
  }

  return (
    <main className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-12 md:py-16">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
          <Link
            href="/university"
            className="inline-flex min-h-[44px] items-center rounded transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            University
          </Link>
          <span className="text-slate-600" aria-hidden>/</span>
          <span className="truncate text-slate-300">Contributions</span>
        </nav>

        <header className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">
            Gnostiri University
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">
            Academic contributions
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Propose a new course, subject, module or topic; share study material; or correct
            something you believe is wrong. Every proposal goes to the platform administrators —
            you will be notified when it is decided. Proposals are private to the administration
            and never publish content on their own.
          </p>
        </header>

        {notProvisioned ? (
          <section
            role="alert"
            className="rounded-2xl border border-warning/40 bg-warning/10 p-5 text-sm text-warning-text"
          >
            Contributions are not provisioned on this deployment yet. Nothing has been lost —
            try again once the migration is applied.
          </section>
        ) : (
          <>
            <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
              <h2 className="mb-4 font-serif text-xl font-bold">Make a proposal</h2>
              <ContributionForm kinds={Object.entries(CONTRIBUTION_KIND_LABELS)} />
            </section>

            <section className="space-y-4" aria-label="Your contributions">
              <h2 className="font-serif text-xl font-bold">Your proposals</h2>
              {rows.length === 0 ? (
                <p className="text-sm text-slate-400">
                  You have not submitted anything yet. A correction or a missing topic is as
                  valuable as a full course proposal.
                </p>
              ) : (
                <ul className="space-y-3">
                  {rows.map((row) => (
                    <li
                      key={row.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.02] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-serif text-base font-bold">{row.title}</h3>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                            row.status === "approved"
                              ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                              : row.status === "rejected"
                                ? "border-rose-400/40 bg-rose-500/10 text-rose-200"
                                : "border-violet-400/40 bg-violet-500/10 text-violet-200"
                          }`}
                        >
                          {statusLabel(isContributionStatus(row.status) ? row.status : row.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {CONTRIBUTION_KIND_LABELS[row.kind as keyof typeof CONTRIBUTION_KIND_LABELS] ??
                          row.kind}{" "}
                        · {row.createdAt.toISOString().slice(0, 10)}
                        {row.targetRef ? ` · ${row.targetRef}` : ""}
                      </p>
                      {row.decisionNote && (
                        <p className="mt-2 text-xs text-slate-300">
                          Administrator note: {row.decisionNote}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
