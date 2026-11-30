import Link from "next/link";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { ArrowRight, BookOpen, History, MonitorPlay } from "lucide-react";
import { GSE, GSE_NAME } from "@/lib/exam-brand";
import { EXAM_BANK, EXAM_CLASSES, EXAM_CLASS_ORDER, type ExamBankBoard } from "@/lib/exam-bank";
import { countBoardQuestions } from "@/lib/board-bank";

export const dynamic = "force-dynamic";

/**
 * Examination Centre — an action-oriented board picker, not a sitemap.
 *
 * Order: hero → "Continue" (resuming is the likeliest intent) → the boards
 * that actually have content → a quiet line about upcoming formats → a
 * non-intrusive "your board isn't classified yet" banner. A format class
 * with no boards is never shown — an empty card would be a lie about what
 * works. No developer documentation ships on this page: the routes a learner
 * walks are the links themselves.
 *
 * Coverage counts are honest and derive from the ONE bank definition
 * (src/lib/board-bank.ts): subjects from the topic tree, papers from the
 * paper bank, practice questions from the board's own topic tree — the same
 * helper the board page and the practice picker use, so no two surfaces can
 * disagree.
 */
export default async function HighSchoolHubPage() {
  const examinations = await prisma.examination.findMany({
    where: { domain: "highschool" },
    select: { id: true, slug: true, code: true, name: true, country: true },
  });
  const bySlug = new Map(examinations.map((e) => [e.slug, e]));

  // Honest coverage per registry board.
  const coverage = new Map<string, { subjects: number; papers: number; questions: number }>();
  for (const board of EXAM_BANK) {
    const exam = bySlug.get(board.slug);
    if (!exam) { coverage.set(board.slug, { subjects: 0, papers: 0, questions: 0 }); continue; }
    const [subjects, papers, questions] = await Promise.all([
      prisma.topic.count({ where: { domain: "highschool", parentId: board.code.toLowerCase() } }),
      prisma.examPaper.count({ where: { examinationId: exam.id, isPublished: true } }),
      // The board's bank is its own topic tree — the same helper the board page
      // and the practice picker use, so no two surfaces can disagree.
      countBoardQuestions(board.code.toLowerCase(), exam.id),
    ]);
    coverage.set(board.slug, { subjects, papers, questions });
  }

  // Resume banner for returning learners — the likeliest intent, so it sits
  // directly under the hero.
  let recentActivity: { link: string; label: string } | null = null;
  const user = await getCurrentUser();
  if (user) {
    const lastProgress = await prisma.progress.findFirst({
      where: { userId: user.id, domain: "highschool" },
      orderBy: { lastStudied: "desc" },
    });
    if (lastProgress) {
      const topic: {
        id: string;
        title: string;
        parentId: string | null;
        parent?: { id: string; title: string; parentId: string | null; parent?: { title: string } | null } | null;
      } | null = await prisma.topic.findFirst({
        where: { id: lastProgress.entityId, domain: "highschool" },
        include: { parent: { include: { parent: true } } },
      });
      if (topic?.parent) {
        const subjectTopic = topic.parent;
        const examCode = subjectTopic.parentId || "";
        const subjectSlug = subjectTopic.id.replace(`${examCode}-`, "");
        const topicSlug = topic.id.replace(`${subjectTopic.id}-`, "");
        if (examCode && subjectSlug && topicSlug) {
          recentActivity = {
            link: `/highschool/${examCode.toLowerCase()}/${subjectSlug.toLowerCase()}/${topicSlug.toLowerCase()}/study`,
            label: `Continue: ${subjectTopic.parent?.title || examCode.toUpperCase()} ${subjectTopic.title} — ${topic.title}`,
          };
        }
      }
    }
  }

  // Only classes with at least one classified board are shown — an empty
  // format section would advertise something that does not work yet.
  const liveBoards = EXAM_BANK.filter((b) => b.status === "live");
  const liveCountries = Array.from(new Set(liveBoards.map((b) => b.country)));
  const totals = Array.from(coverage.values()).reduce(
    (sum, c) => ({ subjects: sum.subjects + c.subjects, papers: sum.papers + c.papers, questions: sum.questions + c.questions }),
    { subjects: 0, papers: 0, questions: 0 },
  );
  const populatedClasses = EXAM_CLASS_ORDER.filter((classId) => EXAM_BANK.some((b) => b.examClass === classId));

  return (
    <div className="min-h-screen bg-transparent text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Hero */}
        <header className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-electric/30 bg-electric/10 px-3 py-1 text-xs font-semibold text-electric-text">
            <BookOpen className="h-3.5 w-3.5" aria-hidden /> High School · Examination Centre
          </span>
          <p className="text-sm font-semibold text-muted">
            <span className="text-ink">{GSE}</span> — {GSE_NAME}. Boards appear as {GSE}-&#123;board&#125; (e.g. {GSE}-JAMB).
          </p>
          <h1 className="text-3xl md:text-5xl font-serif font-bold tracking-tight">
            The examination centre, <span className="text-electric-text">board by board</span>
          </h1>
          <p className="text-slate-400 text-base md:text-lg">Select your exam board to start practicing.</p>
          {liveBoards.length > 0 ? (
            <p className="text-sm text-muted">
              {liveBoards.map((b) => b.name).join(", ")}
              {liveCountries.length > 0 ? ` (${liveCountries.join(", ")})` : ""} ·{" "}
              {totals.questions.toLocaleString()} practice question{totals.questions === 1 ? "" : "s"} across{" "}
              {totals.subjects} subject{totals.subjects === 1 ? "" : "s"} and {totals.papers} published paper
              {totals.papers === 1 ? "" : "s"}.
            </p>
          ) : (
            <p className="text-sm text-muted">
              No board is live right now — new systems are added as their banks are transcribed and verified.
            </p>
          )}
        </header>

        {/* Continue — resuming is the likeliest intent, so it sits at the top. */}
        {recentActivity && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-electric/30 bg-electric/10 p-4">
            <span className="flex items-center gap-3 text-sm font-medium text-electric-text">
              <History className="w-5 h-5 shrink-0" aria-hidden />
              {recentActivity.label}
            </span>
            <Link
              href={recentActivity.link}
              className="gn-motion inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:self-auto"
            >
              Resume
              <ArrowRight className="w-3.5 h-3.5" aria-hidden />
            </Link>
          </div>
        )}

        {/* Boards — only classes that actually have boards. */}
        {populatedClasses.map((classId) => {
          const boards = EXAM_BANK.filter((b) => b.examClass === classId);
          return (
            <section key={classId} className="space-y-4" aria-labelledby={`class-${classId}`}>
              <div className="flex items-center gap-3">
                {classId === "cbt" ? (
                  <MonitorPlay className="w-4 h-4 text-electric-text" aria-hidden />
                ) : (
                  <BookOpen className="w-4 h-4 text-electric-text" aria-hidden />
                )}
                <h2 id={`class-${classId}`} className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">
                  {EXAM_CLASSES[classId].label}
                </h2>
                <span className="text-xs text-subtle">
                  · {boards.length} board{boards.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {boards.map((board) => (
                  <BoardCard key={board.slug} board={board} stats={coverage.get(board.slug) ?? { subjects: 0, papers: 0, questions: 0 }} />
                ))}
              </div>
            </section>
          );
        })}

        <p className="text-sm text-muted">More exam formats coming soon.</p>

        {/* Your system isn't here yet — a quiet banner, not a billboard. */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-line bg-surface/40 p-4">
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">Your board isn&apos;t classified yet?</span> New systems are added
            every term — sign in and we&apos;ll notify you when yours lands.
          </p>
          <Link
            href="/login"
            className="gn-motion inline-flex min-h-[44px] items-center justify-center self-start rounded-lg border border-line px-4 text-sm font-semibold text-ink transition-colors hover:border-electric/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:self-auto"
          >
            Get notified — it&apos;s free
          </Link>
        </div>
      </div>
    </div>
  );
}

function BoardCard({ board, stats }: { board: ExamBankBoard; stats: { subjects: number; papers: number; questions: number } }) {
  const live = board.status === "live";
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-electric/40">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-serif font-bold text-slate-100">{board.name}</h3>
          {!live && (
            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">In preparation</span>
          )}
        </div>
        <p className="mt-1 text-xs text-muted">{board.country}</p>
        <p className="mt-2 text-sm text-muted">{board.note}</p>
        <p className="mt-2 text-xs text-muted">
          {stats.questions} practice Qs · {stats.papers} papers
        </p>
      </div>
      <div className={board.cbtReady ? "grid grid-cols-2 gap-2" : ""}>
        {board.cbtReady && live && (
          <Link
            href={`/cbt/setup?board=${board.code}`}
            className="gn-motion inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MonitorPlay className="w-4 h-4" aria-hidden /> Start CBT
          </Link>
        )}
        <Link
          href={`/highschool/exams/${board.slug}`}
          className={`gn-motion inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            board.cbtReady && live
              ? "border border-line text-slate-200 hover:border-electric/50"
              : "bg-primary text-on-primary hover:bg-primary-hover"
          }`}
        >
          Open board
          <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}