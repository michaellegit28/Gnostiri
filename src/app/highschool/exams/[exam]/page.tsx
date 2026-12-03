import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/db";
import { SectionMark } from "@/components/logo/GnostiriLogo";
import { BookOpen, ChevronRight, Clock, FileText, HelpCircle, MonitorPlay, Target } from "lucide-react";
import { boardBySlug, EXAM_CLASSES } from "@/lib/exam-bank";
import {
  boardDifficultyMixDirect,
  boardTopicQuestionCountsDirect,
  totalOf,
  type TopicTypeCounts,
} from "@/lib/board-bank";
import { presetFor, scoringExplainer } from "@/lib/cbt/config";
import GlowPanel from "@/components/ui/GlowPanel";
import StatCounter from "@/components/ui/StatCounter";
import { topicSlugOf } from "./topic-slug";

// Public content, revalidated every 5 minutes (a bank changes on
// transcription, not per request). This route sat force-dynamic for months
// because on-demand ISR renders threw an unexplained digest — that digest was
// the cached bank-bank reads, root-caused and removed in the P0 series; every
// read here is now a Direct query. With the cause gone, ISR is safe and it is
// what makes the slowest High School page fast: force-dynamic made every
// visitor pay 6-17s for identical public content. The registry check runs
// BEFORE any DB query, so retired boards still 404 properly, and a failed
// read still degrades into the honest panel instead of cratering the route.
export const dynamic = "force-static";
export const revalidate = 300;

interface PaperSummary {
  id: string;
  subject: string;
  year: number;
  paperNumber: string;
  durationMinutes: number;
  totalMarks: number;
}

interface SubjectGroup {
  subject: string;
  papers: PaperSummary[];
}

interface TopicCount {
  id: string;
  title: string;
  topicSlug: string;
  questionCount: number;
}

interface SubjectCoverage {
  slug: string;
  title: string;
  href: string;
  topics: TopicCount[];
  questionCount: number;
}

interface BoardPageProps {
  params: {
    exam: string;
  };
}

export async function generateMetadata({ params }: { params: { exam: string } }) {
  if (!boardBySlug(params.exam.toLowerCase())) notFound();
  return { title: "Examination board" };
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

// Board page: ONE taxonomy, ONE count. The subject grid is computed from the
// board's own {code}-* topic tree (the same tree /cbt serves), so this page can
// never disagree with the practice bank. Published past papers — when they
// exist — are listed below the practice bank, never instead of it.
async function loadBoardData(examSlug: string) {
const examination = await prisma.examination.findFirst({
  where: {
    domain: "highschool",
    slug: {
      equals: examSlug,
      mode: "insensitive",
    },
  },
  include: {
    papers: {
      where: { isPublished: true },
      orderBy: [{ subject: "asc" }, { year: "desc" }, { paperNumber: "asc" }],
    },
  },
});

if (!examination) {
  notFound();
}
const cbtPreset = presetFor(examination.code);
const sectionBase = `/highschool/${examination.code.toLowerCase()}`;

// The board's topic tree: {code} -> {code}-{subject} -> {code}-{subject}-{topic}.
const boardCode = examination.code.toLowerCase();

// One parallel batch: the blueprint, the tree root and the two bank reads
// all depend on the examination row and nothing else, so they go together —
// this page used to make seven sequential round-trips and paid four of them
// in latency. A bank read that fails degrades on its own (the guard below
// still renders honestly); the blueprint read fails into the page guard.
const degrade = async <T,>(read: () => Promise<T>): Promise<T | null> => {
  try {
    return await read();
  } catch {
    return null;
  }
};

const [blueprintPapers, rootTopic, treeCounts, difficulty] = await Promise.all([
  prisma.examinationPaper.findMany({
    where: { examinationId: examination.id },
    orderBy: { sequence: "asc" },
    select: { paperId: true, paperName: true, questionTypes: true, durationMinutes: true, marks: true },
  }),
  prisma.topic.findFirst({
    where: { domain: "highschool", id: boardCode },
    select: { id: true },
  }),
  degrade(() => boardTopicQuestionCountsDirect(boardCode, examination.id)),
  degrade(() => boardDifficultyMixDirect(boardCode, examination.id)),
]);
const subjectTopics = rootTopic
  ? await prisma.topic.findMany({
      where: { domain: "highschool", parentId: rootTopic.id },
      orderBy: { orderIndex: "asc" },
      select: { id: true, title: true },
    })
  : [];

const childTopics = subjectTopics.length
  ? await prisma.topic.findMany({
      where: { parentId: { in: subjectTopics.map((s) => s.id) } },
      orderBy: { orderIndex: "asc" },
      select: { id: true, title: true, parentId: true },
    })
  : [];

const childrenByParent = new Map<string, TopicCount[]>();
for (const child of childTopics) {
  if (!child.parentId) continue;
  const list = childrenByParent.get(child.parentId) ?? [];
  list.push({
    id: child.id,
    title: child.title,
    topicSlug: topicSlugOf(child.id, child.parentId),
    questionCount: 0,
  });
  childrenByParent.set(child.parentId, list);
}

// ONE bank definition (src/lib/board-bank.ts): per-topic counts straight from
// the shared tree helper, RULE 4 applied. The hero count, every subject and
// topic card, the practice-engine sentence and the practice picker all read
// this same map, so no two surfaces can print different numbers again.
// treeCounts arrives from the parallel batch above (null when the read degraded).
const countsByTopic = new Map<string, number>();
if (treeCounts) {
  treeCounts.forEach((counts, topicId) => countsByTopic.set(topicId, totalOf(counts)));
}

const coverage: SubjectCoverage[] = subjectTopics.map((subject) => {
  const all = childrenByParent.get(subject.id) ?? [];
  // A topic with no questions is not drillable, so it is not listed. Empty
  // nodes seeded by an earlier round (the "-full-syllabus" placeholders and
  // legacy topic slugs) used to appear as rows with "0 q" and a dead link.
  const topics = all
    .map((topic) => ({ ...topic, questionCount: countsByTopic.get(topic.id) ?? 0 }))
    .filter((topic) => topic.questionCount > 0);
  const own = countsByTopic.get(subject.id) ?? 0;
  const questionCount = topics.reduce((sum, t) => sum + t.questionCount, own);
  return {
    slug: subject.id.slice(boardCode.length + 1),
    title: subject.title,
    href: `${sectionBase}/${subject.id.slice(boardCode.length + 1)}`,
    topics,
    questionCount,
  };
});

const treeQuestionCount = coverage.reduce((sum, s) => sum + s.questionCount, 0);
const treeTopicCount = coverage.reduce((sum, s) => sum + s.topics.length, 0);

// The board's ACTUAL difficulty distribution, measured from its own bank.
const difficultyMix = difficulty && difficulty.total > 0
  ? {
      easy: Math.round((difficulty.easy / difficulty.total) * 100),
      medium: Math.round((difficulty.medium / difficulty.total) * 100),
      hard: Math.round((difficulty.hard / difficulty.total) * 100),
      total: difficulty.total,
    }
  : null;
// The board's own marking and timing rules, as the platform prescribes them.
const markingRules = cbtPreset ? scoringExplainer(cbtPreset.scoring) : ["Marking rules land with this board's CBT format."];

// The board-format practice engine's bank IS the topic tree (the blueprint
// manifest serves it paper by paper). The practice card therefore prints the
// SAME number as the hero — that agreement is the unification.
const practiceCount = treeQuestionCount;

// Group published papers by subject, newest year first.
const bySubject = new Map<string, PaperSummary[]>();
for (const paper of examination.papers) {
  const summary: PaperSummary = {
    id: paper.id,
    subject: paper.subject,
    year: paper.year,
    paperNumber: paper.paperNumber,
    durationMinutes: paper.durationMinutes,
    totalMarks: paper.totalMarks,
  };
  if (!bySubject.has(paper.subject)) bySubject.set(paper.subject, []);
  bySubject.get(paper.subject)!.push(summary);
}
const groups: SubjectGroup[] = Array.from(bySubject, ([subject, papers]) => ({
  subject,
  papers,
}));


  const cbtReady = treeQuestionCount > 0;
  const hasPractice = practiceCount > 0 || treeQuestionCount > 0;

  return { examination, cbtPreset, sectionBase, blueprintPapers, boardCode, subjectTopics,
    childTopics, childrenByParent, treeCounts, countsByTopic, coverage, treeQuestionCount,
    treeTopicCount, difficultyMix, markingRules, practiceCount, bySubject, groups, cbtReady, hasPractice };
}

export default async function ExamBoardPage({ params }: BoardPageProps) {
  const examSlug = params.exam.toLowerCase();

  // Registry check FIRST — before any DB query — so retired boards (WAEC/NECO)
  // return proper 404 status instead of 200 with "In preparation" (force-dynamic
  // streaming limitation: notFound() after async work returns 200 shell).
  const registryBoard = boardBySlug(examSlug);
  if (!registryBoard) {
    notFound();
  }

  let data: Awaited<ReturnType<typeof loadBoardData>> | null = null;
  try {
    data = await loadBoardData(examSlug);
  } catch {
    // A DB read failed on this render — degrade honestly, never crater the route.
    data = null;
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-transparent text-slate-100 px-5 py-8 md:p-10">
        <div className="mx-auto max-w-3xl">
          <div role="status" className="rounded-2xl border border-line bg-surface px-6 py-10 text-center">
            <h1 className="font-serif text-2xl font-bold text-ink">{registryBoard.name} is temporarily unavailable</h1>
            <p className="mt-2 text-sm text-muted">We could not load this board&apos;s bank just now. Nothing here is inferred — try again in a moment.</p>
            <Link href="/highschool/exams" className="gn-motion mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Back to the Examination Centre</Link>
          </div>
        </div>
      </main>
    );
  }

  const { examination, cbtPreset, sectionBase, blueprintPapers, boardCode, subjectTopics, childTopics,
    childrenByParent, treeCounts, countsByTopic, coverage, treeQuestionCount, treeTopicCount,
    difficultyMix, markingRules, practiceCount, bySubject, groups, cbtReady, hasPractice } = data;
  return (
    <div className="min-h-screen bg-transparent text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/highschool" className="inline-flex min-h-[36px] items-center rounded hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">High School</Link>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <Link href="/highschool/exams" className="inline-flex min-h-[36px] items-center rounded hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Exams</Link>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <span className="text-slate-100 font-medium">{examination.name.toUpperCase()}</span>
        </nav>

        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(110%_100%_at_50%_0%,rgb(var(--surface))_0%,rgb(var(--bg))_55%,rgb(var(--bg-deep))_100%)] px-6 py-12 md:px-12 md:py-16 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-300 text-xs font-semibold border border-teal-500/30">
            <SectionMark variant="school" className="w-4 h-4" accent="rgb(var(--teal))" />
            <span>High School · Exams</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-serif font-bold tracking-tight">
            {examination.name.toUpperCase()} <span className="text-electric-text">practice bank</span>
          </h1>
          <p className="text-slate-400 text-base md:text-lg max-w-2xl mx-auto">
            {examination.country ? `${examination.country} — ` : ""}
            {treeQuestionCount.toLocaleString()} practice question{treeQuestionCount === 1 ? "" : "s"}
            {coverage.length > 0 && <> across {coverage.length} subject{coverage.length === 1 ? "" : "s"} and {treeTopicCount} topic{treeTopicCount === 1 ? "" : "s"}</>}.
          </p>

          {/* How this board actually examines — its own numbers, not ours. */}
          <h2 className="pt-2 text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            How this board examines
          </h2>
          <div className="mx-auto grid max-w-3xl gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface/50 p-3 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Marking</p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-300">
                {markingRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-surface/50 p-3 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Timing</p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-300">
                {blueprintPapers.length > 0 ? (
                  blueprintPapers.map((paper) => (
                    <li key={paper.paperId}>
                      {paper.paperName}: {formatDuration(paper.durationMinutes)}
                    </li>
                  ))
                ) : (
                  <li>Per-paper timing lands with the first published paper.</li>
                )}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-surface/50 p-3 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Difficulty in the bank</p>
              {difficultyMix ? (
                <>
                  <p className="mt-1 text-xs text-slate-300">
                    {difficultyMix.easy}% easy · {difficultyMix.medium}% medium · {difficultyMix.hard}% hard
                  </p>
                  <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="bg-success" style={{ width: `${difficultyMix.easy}%` }} />
                    <span className="bg-primary" style={{ width: `${difficultyMix.medium}%` }} />
                    <span className="bg-warning" style={{ width: `${difficultyMix.hard}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-subtle">measured across {difficultyMix.total.toLocaleString()} questions</p>
                </>
              ) : (
                <p className="mt-1 text-xs text-slate-400">No tagged questions yet — the mix appears as the bank fills.</p>
              )}
            </div>
          </div>
          {registryBoard && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-slate-300 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                Class: {EXAM_CLASSES[registryBoard.examClass].short}
              </span>
              {registryBoard.formats.map((f) => (
                <span key={f} className="text-[11px] font-medium text-teal-200 bg-teal-500/10 px-2 py-0.5 rounded-md border border-teal-500/20">
                  {f}
                </span>
              ))}
              {registryBoard.paperTypes.length > 0 && (
                <span className="text-[11px] font-medium text-slate-300 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                  Papers: {registryBoard.paperTypes.join(" · ")}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Entry points — the two ways in, always visible */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cbtPreset && (
            <Link
              href={`/cbt/setup?board=${examination.slug}`}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-6 transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary gn-motion gn-shadow ${
                cbtReady
                  ? "border-electric/40 bg-gradient-to-br from-electric/10 via-slate-900 to-slate-900 hover:border-electric"
                  : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center gap-3">
                <MonitorPlay className={`w-6 h-6 ${cbtReady ? "text-electric-text" : "text-slate-500"}`} />
                <div>
                  <div className="font-serif font-bold text-lg text-slate-100 group-hover:text-electric-text transition-colors">
                    Start CBT simulation
                  </div>
                  <p className="text-sm text-slate-400 mt-1">
                    {cbtReady
                      ? `Timed, shuffled, graded on our servers — ${cbtPreset.name} format.`
                      : `${cbtPreset.name} CBT is in preparation — the setup page shows what is live.`}
                  </p>
                </div>
              </div>
              <span className={`text-sm font-semibold ${cbtReady ? "text-electric-text" : "text-slate-400"}`}>
                {cbtReady ? "Open CBT setup →" : "Check CBT status →"}
              </span>
            </Link>
          )}

          <Link
            href={`/highschool/practice/${examination.slug}`}
            className={`flex flex-col justify-between gap-3 rounded-xl border p-6 transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
              hasPractice
                ? "border-teal-500/30 bg-gradient-to-br from-teal-500/10 via-slate-900 to-slate-900 hover:border-teal-400/60"
                : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <HelpCircle className={`w-6 h-6 ${hasPractice ? "text-teal-300" : "text-slate-500"}`} />
              <div>
                <div className="font-serif font-bold text-lg text-slate-100 group-hover:text-teal-300 transition-colors">
                  Practice by topic
                </div>
                <p className="text-sm text-slate-400 mt-1">
                  {`Board-format sessions on this board's topics — ${practiceCount.toLocaleString()} question${practiceCount === 1 ? "" : "s"} in the practice engine.`}
                </p>
              </div>
            </div>
            <span className={`text-sm font-semibold ${hasPractice ? "text-teal-300" : "text-slate-400"}`}>
              Open topic practice →
            </span>
          </Link>
        </div>

        {/* Paper structure — verified blueprint only */}
        {blueprintPapers.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-400">
              Paper structure in the practice engine
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blueprintPapers.map((paper) => (
                <div key={paper.paperId} className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif font-bold text-slate-100">{paper.paperName}</span>
                    <span className="text-xs font-mono text-slate-400">{paper.paperId}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-500" />{formatDuration(paper.durationMinutes)}</span>
                    <span className="flex items-center gap-1"><Target className="w-3.5 h-3.5 text-slate-500" />{paper.marks} marks</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {(Array.isArray(paper.questionTypes) ? paper.questionTypes.map(String) : []).join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Subject grid — computed from the board's topic tree */}
        {coverage.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center space-y-4">
            <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
            <h2 className="font-serif text-2xl font-bold">In preparation</h2>
            <p className="text-slate-400 text-sm max-w-xl mx-auto">
              {examination.name.toUpperCase()} is not live yet. The syllabus structure, paper
              blueprint and question bank land here together — we never show an empty grid as if
              it were content.
            </p>
          </section>
        ) : (
          <section className="space-y-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-serif font-bold">Subjects</h2>
              <span className="text-xs text-slate-400">Counts computed from the topic tree</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {coverage.map((subject) => (
                <GlowPanel key={subject.slug} className="[&>div]:!bg-transparent [&>div]:!shadow-none">
                  <div className="flex flex-col rounded-xl p-6 transition-all gn-motion">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-serif font-bold text-slate-100">
                        <Link href={subject.href} className="rounded hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                          {subject.title}
                        </Link>
                      </h3>
                      <span className="shrink-0 text-xs font-semibold text-electric-text bg-electric/10 border border-electric/20 px-2 py-0.5 rounded-md">
                        <StatCounter value={subject.questionCount} /> question{subject.questionCount === 1 ? "" : "s"}
                      </span>
                    </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {subject.topics.length} topic{subject.topics.length === 1 ? "" : "s"} in the {boardCode.toUpperCase()} syllabus tree
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {subject.topics.map((topic) => (
                      <li key={topic.id} className="flex items-center justify-between gap-3 text-sm">
                        <Link
                          href={`${sectionBase}/${subject.slug}/${topic.topicSlug}/study`}
                          className="inline-flex min-h-[36px] items-center rounded text-slate-300 hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {topic.title}
                        </Link>
                        <span className="flex items-center gap-3 shrink-0 text-xs text-slate-400">
                          <span>{topic.questionCount.toLocaleString()} q</span>
                          <Link
                            href={`${sectionBase}/${subject.slug}/${topic.topicSlug}/quiz`}
                            className="inline-flex min-h-[36px] items-center rounded px-1.5 font-semibold text-electric-text/80 hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Quiz
                          </Link>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 pt-4 border-t border-line">
                    <Link
                      href={subject.href}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-4 text-sm font-semibold text-electric-text hover:border-primary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Open {subject.title} <ChevronRight className="w-4 h-4" aria-hidden />
                    </Link>
                  </div>
                  </div>
                </GlowPanel>
              ))}
            </div>
          </section>
        )}

        {/* Past papers — honest status, never a false zero */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-teal-300" />
            <h2 className="text-xl font-serif font-bold">Past papers</h2>
          </div>
          {groups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center space-y-3">
              <p className="font-serif text-xl font-bold">Past-paper digitization in progress</p>
              <p className="text-slate-400 text-sm max-w-2xl mx-auto">
                {treeQuestionCount > 0 ? (
                  <>
                    {treeQuestionCount.toLocaleString()} practice question{treeQuestionCount === 1 ? "" : "s"} are
                    live across {coverage.length} subject{coverage.length === 1 ? "" : "s"} — every topic above is
                    drillable now. Scanned past papers land here as they are transcribed and checked
                    against official marking schemes; the CBT simulation and topic practice do not wait for them.
                  </>
                ) : (
                  <>
                    No past papers for {examination.name.toUpperCase()} have been published yet. Papers land
                    here as they are scanned, transcribed, and verified against official marking schemes.
                  </>
                )}
              </p>
            </div>
          ) : (
            groups.map((group, gi) => (
              <div key={group.subject} className="space-y-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs tracking-[0.25em] text-slate-400">
                    {String(gi + 1).padStart(2, "0")}
                  </span>
                  <Link
                    href={`/highschool/exams/${examination.slug}/${slugify(group.subject)}`}
                    className="rounded text-xl md:text-2xl font-serif font-bold hover:text-electric-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {group.subject}
                  </Link>
                  <span className="text-xs text-slate-400">
                    · {group.papers.length} paper{group.papers.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.papers.map((paper) => (
                    <Link
                      key={paper.id}
                      href={`/highschool/exams/${examination.slug}/${slugify(paper.subject)}/${paper.year}-${slugify(paper.paperNumber)}`}
                      className="flex flex-col justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-6 transition-all group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary gn-motion gn-shadow"
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <span className="font-serif text-3xl font-bold text-electric-text group-hover:text-cyan-300">
                          {paper.year}
                        </span>
                        <span className="text-xs font-medium text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50">
                          {paper.paperNumber}
                        </span>
                      </div>
                      <div className="space-y-2 text-sm text-slate-400">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-500" />
                          <span>{formatDuration(paper.durationMinutes)} duration</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-slate-500" />
                          <span>{paper.totalMarks} marks</span>
                        </div>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-semibold text-slate-400 group-hover:text-electric-text transition-colors">
                        Open paper →
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
