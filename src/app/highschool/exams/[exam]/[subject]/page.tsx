import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/db";
import { ChevronRight, Clock, Target, FileText, ArrowRight } from "lucide-react";
import { paperUrl, subjectSlugOf } from "@/lib/papers";
import { boardBySlug } from "@/lib/exam-bank";

// Public content: revalidated every 5 minutes (banks change on
// transcription, not per request) — the bank-bank data cache holds the
// heavy reads, this caches the rendered page.
// force-static: a dynamic-segment route must opt in for runtime ISR
// (otherwise every unlisted path re-renders per request).
export const dynamic = "force-static";
export const revalidate = 300;

interface SubjectPageProps {
  params: {
    exam: string;
    subject: string;
  };
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

/** A subject URL slug (e.g. "chemistry") reads best back as its real title. */
function titleCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => (part.length > 2 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

// All published papers for one subject of one board, newest year first.
export default async function ExamSubjectPage({ params }: SubjectPageProps) {
  const examSlug = params.exam.toLowerCase();

  // Registry check FIRST — before any DB query — so retired boards return proper 404.
  const registryBoard = boardBySlug(examSlug);
  if (!registryBoard) {
    notFound();
  }

  const examination = await prisma.examination.findFirst({
    where: {
      domain: "highschool",
      slug: { equals: examSlug, mode: "insensitive" },
    },
  });
  if (!examination) notFound();

  const boardCode = examination.code.toLowerCase();

  const papers = await prisma.examPaper.findMany({
    where: { examinationId: examination.id, isPublished: true },
    orderBy: [{ year: "desc" }, { paperNumber: "asc" }],
  });
  const subjectPapers = papers.filter((p) => subjectSlugOf(p.subject) === params.subject.toLowerCase());

  // No transcribed papers for this subject yet. A bare notFound() here read as
  // a broken page (a 404 shell on a URL the board itself can produce), so the
  // route stays alive and says the truth: papers land here as the board's
  // official papers are transcribed, and the topic-level practice that DOES
  // exist today is one tap away. No dead end, no invented content.
  if (subjectPapers.length === 0) {
    // The board's own tree names the subject — fall back to the URL slug.
    const subjectTopic = await prisma.topic.findFirst({
      where: { domain: "highschool", id: `${boardCode}-${params.subject.toLowerCase()}` },
      select: { title: true },
    });
    const subjectTitle = subjectTopic?.title ?? titleCase(params.subject);
    return (
      <div className="min-h-screen bg-transparent text-slate-100 p-6 md:p-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <nav className="flex items-center gap-2 text-sm text-slate-400">
            <Link href="/highschool/exams" className="hover:text-electric-text transition-colors">Exams</Link>
            <ChevronRight className="w-4 h-4 text-slate-600" />
            <Link href={`/highschool/exams/${examination.slug}`} className="hover:text-electric-text transition-colors">
              {examination.name.toUpperCase()}
            </Link>
            <ChevronRight className="w-4 h-4 text-slate-600" />
            <span className="text-slate-100 font-medium">{subjectTitle}</span>
          </nav>

          <div className="gn-card space-y-5 p-6 md:p-8">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-teal-300" aria-hidden />
              <h1 className="font-serif text-2xl font-bold md:text-3xl">{subjectTitle}</h1>
            </div>
            <p className="text-sm text-muted">
              No {examination.name.toUpperCase()} {subjectTitle} papers are transcribed yet. They appear here
              year by year as the board&apos;s official papers are added.
            </p>
            <p className="text-sm text-muted">
              Until then, every {subjectTitle} topic in the board&apos;s syllabus is available as practice
              questions right now.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/highschool/practice/${examination.slug}`}
                className="gn-btn-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                Practice {subjectTitle} topics
                <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
              <Link
                href={`/highschool/exams/${examination.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-electric/50"
              >
                All {examination.name.toUpperCase()} subjects
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const subjectTitle = subjectPapers[0].subject;

  return (
    <div className="min-h-screen bg-transparent text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/highschool/exams" className="hover:text-electric-text transition-colors">Exams</Link>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <Link href={`/highschool/exams/${examination.slug}`} className="hover:text-electric-text transition-colors">
            {examination.name.toUpperCase()}
          </Link>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <span className="text-slate-100 font-medium">{subjectTitle}</span>
        </nav>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-teal-300" />
            <h1 className="text-3xl md:text-4xl font-serif font-bold">{subjectTitle}</h1>
          </div>
          <span className="text-xs text-slate-400">
            {examination.name.toUpperCase()} · {subjectPapers.length} paper{subjectPapers.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Papers */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjectPapers.map((paper) => (
            <Link
              key={paper.id}
              href={paperUrl(examination.slug, paper.subject, paper.year, paper.paperNumber)}
              className="flex flex-col justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-6 transition-all group gn-motion gn-shadow"
            >
              <div>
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
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-semibold text-slate-400 group-hover:text-electric-text transition-colors">
                Open paper →
              </div>
            </Link>
          ))}
        </div>

        <Link
          href={`/highschool/exams/${examination.slug}`}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-electric-text transition-colors"
        >
          <ArrowRight className="w-4 h-4 rotate-180" />
          All {examination.name.toUpperCase()} subjects
        </Link>
      </div>
    </div>
  );
}
