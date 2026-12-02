import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import prisma from "@/lib/db";
import Link from "next/link";
import { ChevronRight, Upload } from "lucide-react";
import ContributeForm from "@/components/contribute/ContributeForm";

/**
 * Contribute a question set — the upload half of board registration.
 *
 * Premium only (the same entitlement that prices downloads), because a draft
 * that reaches the shared catalogue is a content decision. The page shows the
 * upload form and the caller's OWN drafts with their review status; no other
 * student's drafts are ever listed, and a draft is invisible to everyone else
 * until an admin promotes it.
 */
export const dynamic = "force-dynamic";

export default async function ContributePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const entitled = await hasPremiumAccess({ id: user.id, email: user.email }, "highschool");
  if (!entitled) {
    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-10 md:py-12">
        <nav className="flex items-center gap-2 text-sm text-muted">
          <Link href="/highschool/practice" className="hover:text-electric-text transition-colors">Practice</Link>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <span className="text-slate-100 font-medium">Contribute</span>
        </nav>
        <div className="gn-card mt-6 space-y-4 p-6 md:p-8">
          <div className="flex items-center gap-3">
            <Upload className="w-6 h-6 text-gold" aria-hidden />
            <h1 className="font-serif text-2xl font-bold">Contributing is part of Premium</h1>
          </div>
          <p className="text-sm text-muted">
            A contributed set is reviewed before it joins the shared catalogue, so the upload sits with
            Premium. Your practice, CBT and study are unlimited either way.
          </p>
          <Link
            href="/pricing"
            className="gn-btn-gold inline-flex min-h-[44px] items-center rounded-lg px-5 py-2.5 text-sm font-semibold"
          >
            See plans
          </Link>
        </div>
      </main>
    );
  }

  const drafts = await prisma.questionSetDraft.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      proposedBoardSlug: true,
      subjectSlug: true,
      status: true,
      rowCount: true,
      reviewNote: true,
      createdAt: true,
    },
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 md:py-12">
      <nav className="flex items-center gap-2 text-sm text-muted">
        <Link href="/highschool/practice" className="hover:text-electric-text transition-colors">Practice</Link>
        <ChevronRight className="w-4 h-4 text-slate-600" />
        <span className="text-slate-100 font-medium">Contribute</span>
      </nav>

      <header className="mt-4 space-y-3">
        <h1 className="gn-title-gradient font-serif text-3xl font-bold tracking-tight md:text-4xl">Contribute a question set</h1>
        <p className="max-w-2xl text-sm text-muted">
          Paste a question set as JSON. Every question is verified before it is held — a question whose
          answer is not one of its options, a stem too thin to be worth solving, or a question already in
          the live bank is rejected and does not land.
        </p>
        <p className="max-w-2xl text-sm text-muted">
          Your set is a <span className="font-semibold text-ink">private draft</span>: invisible to other
          students until it is reviewed, and promoted only after. If a board with your proposed name
          already exists, the set merges into it; if not, it registers a new one.
        </p>
      </header>

      <div className="mt-8">
        <ContributeForm />
      </div>

      {drafts.length > 0 && (
        <section className="mt-12 space-y-4">
          <h2 className="text-xl font-serif font-bold">Your drafts</h2>
          <ul className="space-y-3">
            {drafts.map((d) => (
              <li key={d.id} className="gn-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-semibold text-ink">{d.title}</div>
                  <div className="mt-1 text-xs text-muted">
                    {d.rowCount} question{d.rowCount === 1 ? "" : "s"} · board “{d.proposedBoardSlug}” ·{" "}
                    {new Date(d.createdAt).toLocaleDateString()}
                  </div>
                  {d.reviewNote && <div className="mt-1 text-xs text-subtle">{d.reviewNote}</div>}
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    d.status === "approved"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : d.status === "rejected"
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                        : "border-gold/40 bg-gold/10 text-gold"
                  }`}
                >
                  {d.status === "approved" ? "promoted" : d.status === "rejected" ? "not accepted" : "awaiting review"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}