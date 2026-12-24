import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * /admin — the index door.
 *
 * It does not re-implement any admin surface; it routes to them. One door per
 * destination, no duplicate logic, and it stays server-side behind the same
 * ADMIN_EMAILS gate the layout enforces.
 */
export default async function AdminIndexPage() {
  const { authorized, reason } = await requireAdmin();
  if (!authorized) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl bg-bg px-5 py-12 text-ink md:p-10">
        <section role="alert" className="gn-card rounded-2xl border border-error/30 p-6 md:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-rose-300">Admin access unavailable</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">The admin dashboard is locked</h1>
          <p className="mt-3 text-sm text-muted">
            {reason}. Set <code>ADMIN_EMAILS</code> to the comma-separated emails that may administer the platform.
          </p>
        </section>
      </main>
    );
  }

  const sections = [
    {
      href: "/admin/review",
      title: "Review centre",
      description: "Everything waiting for a human decision, in one queue.",
    },
    {
      href: "/admin/content-reports",
      title: "Content reports",
      description: "Triage what learners flagged on lessons and study items.",
    },
    {
      href: "/admin/content-revisions",
      title: "Content history",
      description: "Review append-only content revisions and reverse an earlier version.",
    },
    {
      href: "/admin/academic-contributions",
      title: "Academic contributions",
      description: "Decide student proposals — courses, topics, materials and corrections.",
    },
    {
      href: "/admin/question-sets",
      title: "Question sets",
      description: "Promote verified contributed question sets into the catalogue.",
    },
    {
      href: "/admin/alignments",
      title: "Alignments",
      description: "Review topic-board alignment records and their audit history.",
    },
  ];

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-8 bg-bg px-5 py-8 text-ink md:p-10">
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-text">Admin</p>
        <h1 className="font-serif text-3xl font-bold">Platform administration</h1>
        <p className="max-w-3xl text-sm text-muted">
          One index, one door per destination. Each admin surface keeps its own logic; this page only routes to it.
        </p>
      </header>

      <nav aria-label="Admin sections" className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="gn-card flex min-h-[44px] flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="font-serif text-lg font-bold text-ink">{section.title}</span>
            <span className="text-sm text-muted">{section.description}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}