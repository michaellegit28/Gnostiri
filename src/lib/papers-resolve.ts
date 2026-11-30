import prisma from "@/lib/db";
import { boardBySlug } from "@/lib/exam-bank";
import { paperSlugOf, subjectSlugOf } from "@/lib/papers";

// Paper resolution (the only DB-touching part of the papers helpers).
// Kept apart from papers.ts so importing the URL helpers never pulls an
// async server function into a page's module graph.

interface ResolvedPaper {
  examination: { id: string; name: string; slug: string; code: string; country: string | null };
  paper: {
    id: string;
    subject: string;
    year: number;
    paperNumber: string;
    durationMinutes: number;
    totalMarks: number;
    markingSchemeUrl: string | null;
  };
}

// Resolve /highschool/exams/[exam]/[subject]/[paper] params to a published
// paper. Exam slug comes from Examination.slug; subject and paper slugs are
// derived from paper data, so no extra columns or lookups are needed.
export async function resolvePaper(
  examSlugParam: string,
  subjectSlugParam: string,
  paperSlugParam: string
): Promise<ResolvedPaper | null> {
  const examSlug = examSlugParam.toLowerCase();

  // Registry check FIRST — retired boards (WAEC/NECO) return null so pages 404 properly.
  const registryBoard = boardBySlug(examSlug);
  if (!registryBoard) return null;

  const examination = await prisma.examination.findFirst({
    where: {
      domain: "highschool",
      slug: { equals: examSlug, mode: "insensitive" },
    },
  });
  if (!examination) return null;

  const subjectSlugWanted = subjectSlugParam.toLowerCase();
  const paperSlugWanted = paperSlugParam.toLowerCase();

  const papers = await prisma.examPaper.findMany({
    where: { examinationId: examination.id, isPublished: true },
    orderBy: [{ subject: "asc" }, { year: "desc" }, { paperNumber: "asc" }],
  });
  const paper = papers.find(
    (p) =>
      subjectSlugOf(p.subject) === subjectSlugWanted &&
      paperSlugOf(p.year, p.paperNumber) === paperSlugWanted
  );
  if (!paper) return null;

  return { examination, paper };
}
