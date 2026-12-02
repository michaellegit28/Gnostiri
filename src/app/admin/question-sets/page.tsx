import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import prisma from "@/lib/db";
import PromoteButton from "./PromoteButton";

/**
 * Admin review — the queue for contributed question sets.
 *
 * The only surface that can move a draft into the live catalogue. A promote
 * either merges the set into the existing board with that slug or registers a
 * new one (the owner's directive); the row count and outcome are recorded on
 * the draft so the promotion is auditable.
 */
export const dynamic = "force-dynamic";

export default async function AdminQuestionSetsPage() {
  const { user, authorized, reason } = await requireAdmin();
  if (!user) {
    return <div className="p-8 text-slate-200">Authentication required.</div>;
  }
  if (!authorized) {
    return <div className="p-8 text-slate-200">Not authorized ({reason}). Set ADMIN_EMAILS to allowlist admin emails.</div>;
  }

  const drafts = await prisma.questionSetDraft.findMany({
    where: { status: "submitted" },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: { user: { select: { email: true, name: true } } },
  });
  const handled = await prisma.questionSetDraft.findMany({
    where: { status: { not: "submitted" } },
    orderBy: { reviewedAt: "desc" },
    take: 25,
    select: {
      id: true,
      title: true,
      proposedBoardSlug: true,
      rowCount: true,
      status: true,
      reviewNote: true,
      reviewedAt: true,
      user: { select: { email: true } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/admin/alignments" className="hover:text-electric-text transition-colors">Admin</Link>
        <span aria-hidden>/</span>
        <span className="text-slate-100 font-medium">Question sets</span>
      </nav>

      <h1 className="mt-3 font-serif text-3xl font-bold">Contributed question sets</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        A promote merges the set into the existing board with that slug, or registers a new board if none
        exists. Every row was verified on upload and again at promotion; nothing unverified can enter the
        catalogue from here.
      </p>

      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-serif font-bold">Awaiting review ({drafts.length})</h2>
        {drafts.length === 0 ? (
          <p className="text-sm text-muted">Nothing is waiting.</p>
        ) : (
          <ul className="space-y-3">
            {drafts.map((d) => (
              <li key={d.id} className="gn-card space-y-3 p-5">
                {(() => {
                  const rows: { questionText: string; correctAnswer: string }[] = Array.isArray(d.rows)
                    ? (d.rows as unknown as { questionText: string; correctAnswer: string }[])
                    : [];
                  const rowCount = rows.length;
                  return (
                <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-serif text-lg font-bold text-ink">{d.title}</div>
                    <div className="mt-1 text-xs text-muted">
                      board “{d.proposedBoardSlug}” · subject {d.subjectSlug} · {d.rowCount} question
                      {d.rowCount === 1 ? "" : "s"} · from {d.user.email ?? d.user.name ?? "a contributor"} ·{" "}
                      {new Date(d.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <PromoteButton id={d.id} boardSlug={d.proposedBoardSlug} rows={d.rowCount} />
                </div>
                <details className="text-xs text-muted">
                  <summary className="cursor-pointer font-semibold text-slate-300">Preview the rows</summary>
                  <ol className="mt-2 space-y-2">
                    {rows.slice(0, 5).map((row, i) => (
                        <li key={i}>
                          <span className="text-slate-300">{row.questionText}</span>{" "}
                          <span className="text-emerald-300">→ {row.correctAnswer}</span>
                        </li>
                      ))}
                    {rowCount > 5 && <li>…and {rowCount - 5} more.</li>}
                  </ol>
                </details>
                </>
                  );
                })()}
              </li>
            ))}
          </ul>
        )}
      </section>

      {handled.length > 0 && (
        <section className="mt-12 space-y-4">
          <h2 className="text-xl font-serif font-bold">Recently handled</h2>
          <ul className="space-y-2 text-sm">
            {handled.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface/40 px-4 py-3">
                <span className="text-slate-200">
                  {d.title} <span className="text-muted">→ {d.proposedBoardSlug}</span>
                </span>
                <span className={d.status === "approved" ? "text-emerald-300" : "text-rose-300"}>
                  {d.status === "approved" ? "promoted" : "rejected"} · {d.reviewNote ?? ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}