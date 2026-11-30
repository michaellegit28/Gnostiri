import { unstable_cache } from "next/cache";
import prisma from "@/lib/db";

/**
 * src/lib/board-bank.ts — the ONE definition of a board's question bank.
 *
 * A board's bank is every Question inside its own `{code}-*` topic tree:
 * root `{code}` -> `{code}-{subject}` -> `{code}-{subject}-{topic}`. That is
 * the same tree /cbt serves, the same tree the board page's subject grid is
 * computed from, and the same tree /api/questions has served since round 3
 * (31a9fd8). The tag engine is layered ON TOP of the tree for blueprint paper
 * structure — it is never the bank definition, because a missing tag must not
 * be able to hide a question that the board's own syllabus tree contains.
 *
 * Every counting surface (exams hub chip, board-page hero + practice-engine
 * sentence, practice picker total and per-topic cards) derives its numbers
 * from THIS file, so no two surfaces can disagree about a board again.
 *
 * RULE 4 applies to the bank too: a question this board marks NOT_EXAMINED is
 * never part of its bank, on any surface.
 */

/** Per-question-type counts inside a topic — the picker's card breakdown. */
export interface TopicTypeCounts {
  mcq: number;
  theory: number;
  practical: number;
}

const ZERO_COUNTS: TopicTypeCounts = { mcq: 0, theory: 0, practical: 0 };

export function zeroCounts(): TopicTypeCounts {
  return { mcq: ZERO_COUNTS.mcq, theory: ZERO_COUNTS.theory, practical: ZERO_COUNTS.practical };
}

export function totalOf(counts: TopicTypeCounts): number {
  return counts.mcq + counts.theory + counts.practical;
}

/**
 * Every topic id inside the board's own tree, via the parent edges
 * (root -> subjects -> topics). Returns null when the board has no tree.
 */
/**
 * Cached for 5 minutes: a board's topic tree changes on transcription, not per request.
 */
export const boardTreeTopicIds = unstable_cache(
  boardTreeTopicIdsDirect as typeof boardTreeTopicIdsDirect,
  ["boardTreeTopicIds"],
  { revalidate: 300, tags: ["board-bank"] }
);

export async function boardTreeTopicIdsDirect(boardCode: string): Promise<string[] | null> {
  const code = boardCode.toLowerCase();
  const root = await prisma.topic.findFirst({
    where: { domain: "highschool", id: code },
    select: { id: true },
  });
  if (!root) return null;

  const subjects = await prisma.topic.findMany({
    where: { domain: "highschool", parentId: root.id },
    orderBy: { orderIndex: "asc" },
    select: { id: true },
  });
  const subjectIds = subjects.map((s) => s.id);

  const children = subjectIds.length
    ? await prisma.topic.findMany({
        where: { parentId: { in: subjectIds } },
        select: { id: true },
      })
    : [];

  return [root.id, ...subjectIds, ...children.map((c) => c.id)];
}

/**
 * Per-topic question counts across a board's whole tree, keyed by topicId.
 * Topics whose count is zero are absent from the map — callers read a
 * missing entry as zero. Returns null when the board has no tree.
 */
/**
 * Cached for 5 minutes — the heaviest read on the public surfaces.
 */
export const boardTopicQuestionCounts = unstable_cache(
  boardTopicQuestionCountsDirect as typeof boardTopicQuestionCountsDirect,
  ["boardTopicQuestionCounts"],
  { revalidate: 300, tags: ["board-bank"] }
);

export async function boardTopicQuestionCountsDirect(
  boardCode: string,
  examinationId: string
): Promise<Map<string, TopicTypeCounts> | null> {
  const topicIds = await boardTreeTopicIdsDirect(boardCode);
  if (!topicIds) return null;

  const rows = await prisma.question.groupBy({
    by: ["topicId", "type"],
    where: {
      topicId: { in: topicIds },
      // RULE 4 — a question this board excludes never counts as bank content.
      NOT: { boardTags: { some: { examinationId, tier: "NOT_EXAMINED" } } },
    },
    _count: { _all: true },
  });

  const counts = new Map<string, TopicTypeCounts>();
  for (const row of rows) {
    const entry = counts.get(row.topicId) ?? zeroCounts();
    if (row.type === "theory") entry.theory += row._count._all;
    else if (row.type === "practical") entry.practical += row._count._all;
    else entry.mcq += row._count._all;
    counts.set(row.topicId, entry);
  }
  return counts;
}

/**
 * The board's ACTUAL difficulty distribution — measured from its own bank
 * (Questions tagged with this board's tiers), never an invented target. Boards
 * examine at their own difficulty; the honest answer is what the bank really
 * contains, so practice sessions inherit the board's shape rather than a
 * platform default.
 */
/**
 * Cached for 5 minutes: the measured mix follows the bank.
 */
export const boardDifficultyMix = unstable_cache(
  boardDifficultyMixDirect as typeof boardDifficultyMixDirect,
  ["boardDifficultyMix"],
  { revalidate: 300, tags: ["board-bank"] }
);

export async function boardDifficultyMixDirect(
  boardCode: string,
  examinationId: string
): Promise<{ easy: number; medium: number; hard: number; total: number } | null> {
  const topicIds = await boardTreeTopicIdsDirect(boardCode);
  if (!topicIds) return null;

  const rows = await prisma.question.groupBy({
    by: ["difficulty"],
    where: {
      topicId: { in: topicIds },
      // RULE 4 — an excluded question never counts as bank content.
      NOT: { boardTags: { some: { examinationId, tier: "NOT_EXAMINED" } } },
    },
    _count: { _all: true },
  });

  let easy = 0;
  let medium = 0;
  let hard = 0;
  for (const row of rows) {
    if (row.difficulty === "easy") easy += row._count._all;
    else if (row.difficulty === "hard") hard += row._count._all;
    else medium += row._count._all;
  }
  const total = easy + medium + hard;
  return { easy, medium, hard, total };
}

/**
 * The board's total bank size — ONE number, computed the same way everywhere.
 * A board with no topic tree has no bank (0), which is the honest answer.
 */
/**
 * Cached for 5 minutes: the bank size is the same everywhere, so one cache serves all of them.
 */
export const countBoardQuestions = unstable_cache(
  countBoardQuestionsDirect as typeof countBoardQuestionsDirect,
  ["countBoardQuestions"],
  { revalidate: 300, tags: ["board-bank"] }
);

export async function countBoardQuestionsDirect(
  boardCode: string,
  examinationId: string
): Promise<number> {
  const counts = await boardTopicQuestionCountsDirect(boardCode, examinationId);
  if (!counts) return 0;
  let total = 0;
  counts.forEach((entry) => {
    total += totalOf(entry);
  });
  return total;
}

export interface BoardPaperRow {
  id: string;
  subject: string;
  year: number;
  paperNumber: string;
  durationMinutes: number;
  totalMarks: number;
}

export interface BoardBlueprintRow {
  paperId: string;
  paperName: string;
  questionTypes: unknown;
  durationMinutes: number;
  marks: number;
}

export interface BoardPageSnapshot {
  examination: {
    id: string;
    name: string;
    code: string;
    country: string | null;
    slug: string;
    papers: BoardPaperRow[];
  } | null;
  blueprintPapers: BoardBlueprintRow[];
  subjectTopics: { id: string; title: string }[];
  childTopics: { id: string; title: string; parentId: string | null }[];
}

/**
 * Everything the board page reads structurally — the examination with its
 * published papers, the blueprint papers, and the board's subject/topic tree.
 * One cached unit (5 minutes, same tag as the counts) so a stale-revalidation
 * render is a cache read, not five round trips. Returns a null examination
 * when the slug isn't a live board.
 */
export async function boardPageFallback(examSlug: string): Promise<BoardPageSnapshot> {
    const examination = await prisma.examination.findFirst({
      where: {
        domain: "highschool",
        slug: { equals: examSlug, mode: "insensitive" },
      },
      include: {
        papers: {
          where: { isPublished: true },
          orderBy: [{ subject: "asc" }, { year: "desc" }, { paperNumber: "asc" }],
          select: { id: true, subject: true, year: true, paperNumber: true, durationMinutes: true, totalMarks: true },
        },
      },
    });
    if (!examination) {
      return { examination: null, blueprintPapers: [], subjectTopics: [], childTopics: [] };
    }

    const [blueprintPapers, rootTopic] = await Promise.all([
      prisma.examinationPaper.findMany({
        where: { examinationId: examination.id },
        orderBy: { sequence: "asc" },
        select: { paperId: true, paperName: true, questionTypes: true, durationMinutes: true, marks: true },
      }),
      prisma.topic.findFirst({
        where: { domain: "highschool", id: examination.code.toLowerCase() },
        select: { id: true },
      }),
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

    return {
      examination: {
        id: examination.id,
        name: examination.name,
        code: examination.code,
        country: examination.country,
        slug: examination.slug,
        papers: examination.papers,
      },
      blueprintPapers,
      subjectTopics,
      childTopics,
    };
  }

/** Cached read of the same snapshot — the page falls back to the uncached twin on any cache failure. */
export const boardPageSnapshot = unstable_cache(
  boardPageFallback as typeof boardPageFallback,
  ["board-page-snapshot"],
  { revalidate: 300, tags: ["board-bank"] }
);
