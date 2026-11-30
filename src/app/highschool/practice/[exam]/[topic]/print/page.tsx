import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/db";
import { buildRenderManifest } from "@/lib/exam-manifest";
import { SUBJECTS, topicBySlug } from "@/lib/curriculum";
import { ChevronRight, Download } from "lucide-react";
import QuestionFigure from "@/components/exam/QuestionFigure";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

interface PracticePageProps {
  params: { exam: string; topic: string };
  searchParams?: { subject?: string };
}

const EXAM_CODE_PREFIXES = ["jamb"];

function fallbackSubject(topicId: string): string | null {
  for (const subject of SUBJECTS) {
    for (const prefix of EXAM_CODE_PREFIXES) {
      if (topicId.startsWith(`${prefix}-${subject.slug}-`)) return subject.slug;
    }
  }
  return null;
}

/**
 * Download / print view for a practice set — the question set on paper.
 *
 * Answers and marking schemes stay in the app (revealed after you submit);
 * a downloaded key would be spoofable by URL. Printing this page to PDF is
 * the download — no fake file endpoint, no answer leak.
 */
export default async function PracticePrintPage({ params, searchParams }: PracticePageProps) {
  const boardSlug = params.exam.toLowerCase();
  const topicParam = params.topic;

  const topicRow = await prisma.topic.findFirst({
    where: { OR: [{ id: topicParam }, { slug: topicParam }] },
    select: { id: true, slug: true },
  });
  if (!topicRow) notFound();

  const subjectSlug =
    searchParams?.subject?.toLowerCase() ??
    (topicRow.slug ? topicBySlug(topicRow.slug)?.subject.slug ?? null : null) ??
    fallbackSubject(topicRow.id);

  const manifest = await buildRenderManifest(boardSlug, subjectSlug ?? "all", topicRow.id);
  if (!manifest) notFound();

  const questionCount = manifest.sections.reduce((sum, section) => sum + section.questions.length, 0);
  const totalMarks = manifest.sections.reduce((sum, section) => sum + section.marks, 0);

  return (
    <div className="min-h-screen bg-transparent text-slate-100 p-4 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <nav className="print:hidden flex flex-wrap items-center gap-2 text-sm text-slate-400">
          <Link href="/highschool/exams" className="hover:text-electric-text transition-colors">Exams</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href={`/highschool/practice/${manifest.boardId}`} className="hover:text-electric-text transition-colors">
            {manifest.board} practice
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-slate-100 font-medium">{manifest.topic} — download</span>
        </nav>

        <header className="print:border-0 space-y-3 border-b border-white/10 pb-5">
          <p className="print:hidden text-slate-400 text-xs font-semibold uppercase tracking-[0.25em]">
            {manifest.board} · downloadable question set
          </p>
          <h1 className="font-serif text-2xl md:text-3xl font-bold">
            {manifest.topic} <span className="text-electric-text">— {manifest.board} format</span>
          </h1>
          <p className="text-sm text-slate-400">
            {questionCount} question{questionCount === 1 ? "" : "s"}
            {totalMarks > 0 ? ` · ${totalMarks} marks` : ""} · answers and marking schemes are revealed in-app
            after you submit.
          </p>
          <div className="print:hidden">
            <PrintButton />
          </div>
        </header>

        {manifest.sections.map((section) => (
          <section key={section.sectionId} className="space-y-4 break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <h2 className="font-serif text-lg font-bold">{section.sectionName}</h2>
              <p className="text-xs text-slate-400">
                {section.questionType} · {section.durationMinutes} min · {section.marks} marks
              </p>
            </div>
            {section.instructions ? (
              <p className="text-sm text-slate-400 italic">{section.instructions}</p>
            ) : null}
            <ol className="space-y-5">
              {section.questions.map((question, index) => (
                <li key={question.id} className="space-y-2">
                  <p className="text-sm font-semibold text-slate-100">
                    {index + 1}. {question.questionText}
                  </p>
                  <QuestionFigure
                    imageUrl={(question as { imageUrl?: string | null }).imageUrl}
                    alt={question.questionText}
                    className="mt-2"
                  />
                  {question.options.length > 0 ? (
                    <ul className="ml-5 space-y-1 text-sm text-slate-300">
                      {question.options.map((option, optionIndex) => (
                        <li key={optionIndex}>
                          {String.fromCharCode(65 + optionIndex)}. {option}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}