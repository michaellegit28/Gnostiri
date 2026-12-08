import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardCheck, ChevronRight } from "lucide-react";
import { EXAM_BANK, boardBySlug } from "@/lib/exam-bank";
import { GSE } from "@/lib/exam-brand";
import { CBT } from "@/lib/cbt/ui";

// Public content — the exam boards do not change per request.
// force-static: a dynamic-segment route must opt in for runtime ISR.
export const dynamic = "force-static";
export const revalidate = 300;

export const metadata = { title: `Practice — ${GSE} · Gnostiri` };

/**
 * /highschool/practice — the practice board index.
 *
 * Four breadcrumbs link here (contribute ×2, the print/download sheet ×2), and
 * until now the route did not exist: the request fell through to
 * /highschool/[exam] with examSlug="practice", boardBySlug() returned null for
 * it, and notFound() rendered — a soft 404 served with HTTP 200. Two of those
 * four links sit on the premium paywall branch, so a learner could hit them.
 *
 * One door per destination: this lists the boards that have practice content,
 * and each leads to that board's own practice picker. It does not duplicate the
 * subject list — the board page owns that.
 */
export default function PracticeBoardIndex() {
  const boards = EXAM_BANK.filter((board) => board.status === "live").map((board) => ({
    ...board,
    href: `/highschool/practice/${board.slug}`,
  }));

  if (!boards.length) return notFound();

  return (
    <main className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto w-full max-w-3xl px-5 py-10 md:py-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted">
          <Link href="/highschool/exams" className="transition-colors hover:text-electric-text">
            {GSE}
          </Link>
          <ChevronRight className="h-4 w-4 text-subtle" aria-hidden="true" />
          <span className="font-medium text-slate-100">Practice</span>
        </nav>

        <header className="mt-6">
          <p className={CBT.eyebrow}>{GSE}</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>Practice</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
            Pick an examination board to practise its past questions by topic. Every answer is
            explained, and the topics you keep getting wrong come back to you.
          </p>
        </header>

        <ul className="mt-8 space-y-3">
          {boards.map((board) => (
            <li key={board.code}>
              <Link
                href={board.href}
                className={`${CBT.card} group flex items-center justify-between gap-4 p-4 transition-colors hover:border-primary/50`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className={`${CBT.chip} shrink-0`} aria-hidden="true">
                    <ClipboardCheck className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-100">
                      {board.name}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {board.country} · past questions by topic
                    </span>
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-electric-text"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-xs text-subtle">
          Looking for a full timed exam?{" "}
          <Link href="/cbt" className="text-electric-text hover:underline">
            Timed CBT
          </Link>{" "}
          runs the board&rsquo;s real format and timing.
        </p>
      </div>
    </main>
  );
}

/** Keeps the unused import honest if the board list is ever narrowed. */
export function isPracticeBoard(slug: string): boolean {
  return boardBySlug(slug) !== null;
}