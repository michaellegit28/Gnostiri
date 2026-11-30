import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/db";
import { SUBJECTS, topicBySlug } from "@/lib/curriculum";
import { ChevronRight, ClipboardCheck, HelpCircle, FlaskConical } from "lucide-react";
import { boardTopicQuestionCountsDirect, totalOf, type TopicTypeCounts } from "@/lib/board-bank";
import { boardBySlug } from "@/lib/exam-bank";

// Public content: revalidated every 5 minutes (banks change on
// transcription, not per request) — the bank-bank data cache holds the
// heavy reads, this caches the rendered page.
// force-static: a dynamic-segment route must opt in for runtime ISR
// (otherwise every unlisted path re-renders per request).
export const dynamic = "force-static";
export const revalidate = 300;

interface PickerPageProps {
  params: { exam: string };
}

const EXAM_CODE_PREFIXES = ["jamb"];

interface SubjectRoot {
  /** subject slug inside the board tree (id minus the board-code prefix) */
  slug: string;
  title: string;
  id: string;
}

/** Group a topic under its subject, preferring the board's own topic tree. */
function resolveSubject(
  topicId: string,
  topicSlug: string | null,
  boardCode: string,
  treeRoots: SubjectRoot[]
): { slug: string; title: string } | null {
  // 1. the board's own tree — {code}-{subject}[-{topic}]
  let best: SubjectRoot | null = null;
  for (const root of treeRoots) {
    if (topicId === root.id || topicId.startsWith(`${root.id}-`)) {
      if (!best || root.id.length > best.id.length) best = root;
    }
  }
  if (best) return { slug: best.slug, title: best.title };

  // 2. curriculum registry slug (the master-* curriculum tree)
  const bySlug = topicSlug ? topicBySlug(topicSlug) : null;
  if (bySlug) return { slug: bySlug.subject.slug, title: bySlug.subject.name };

  // 3. constructed-id convention — {board}-{subject}-{topic}
  for (const subject of SUBJECTS) {
    for (const prefix of EXAM_CODE_PREFIXES) {
      if (topicId.startsWith(`${prefix}-${subject.slug}-`)) return { slug: subject.slug, title: subject.name };
    }
  }
  return null;
}

// Board practice picker: every topic in the board's own {code}-* topic tree
// with questions, grouped by subject, with per-type counts. Counts come from
// the ONE shared bank definition (src/lib/board-bank.ts), so this picker, the
// board page, the exams hub, /api/questions and the blueprint manifest always
// agree. Tags are no longer the bank source.
export default async function BoardPracticePickerPage({ params }: PickerPageProps) {
  const examSlug = params.exam.toLowerCase();

  // Registry check FIRST — retired boards return proper 404.
  const registryBoard = boardBySlug(examSlug);
  if (!registryBoard) notFound();

  const examination = await prisma.examination.findFirst({
    where: {
      domain: "highschool",
      slug: { equals: examSlug, mode: "insensitive" },
    },
  });
  if (!examination) notFound();

  const boardCode = examination.code.toLowerCase();

  // ONE bank definition (src/lib/board-bank.ts): the board's own {code}-*
  // topic tree IS the bank — the same helper the board page and the exams hub
  // read, the same tree /cbt serves. Board tags are no longer the bank source:
  // before the unification this picker served only the ~340 tag-tagged subset
  // and hid the other 5,661 tree questions from JAMB practice.
  const countsByTopic = await boardTopicQuestionCountsDirect(boardCode, examination.id);

  const countedTopicIds = countsByTopic ? Array.from(countsByTopic.keys()) : [];
  const topics = countedTopicIds.length
    ? await prisma.topic.findMany({
        where: { id: { in: countedTopicIds } },
        orderBy: { id: "asc" },
        select: { id: true, title: true, slug: true, parentId: true },
      })
    : [];

  // The board's own topic tree: {code} root -> {code}-{subject} subjects.
  const rootTopic = await prisma.topic.findFirst({
    where: { domain: "highschool", id: boardCode },
    select: { id: true },
  });
  const subjectRoots: SubjectRoot[] = rootTopic
    ? (
        await prisma.topic.findMany({
          where: { domain: "highschool", parentId: rootTopic.id },
          orderBy: { orderIndex: "asc" },
          select: { id: true, title: true },
        })
      ).map((t) => ({ slug: t.id.slice(boardCode.length + 1), title: t.title, id: t.id }))
    : [];

  const groups = new Map<string, { title: string; topics: { id: string; title: string; counts: TopicTypeCounts }[] }>();
  const order: string[] = [];
  for (const root of subjectRoots) {
    if (!groups.has(root.slug)) {
      groups.set(root.slug, { title: root.title, topics: [] });
      order.push(root.slug);
    }
  }
  for (const subject of SUBJECTS) {
    if (!groups.has(subject.slug)) {
      groups.set(subject.slug, { title: subject.name, topics: [] });
      order.push(subject.slug);
    }
  }

  let totalQuestions = 0;
  for (const topic of topics) {
    const counts = countsByTopic?.get(topic.id);
    if (!counts) continue;
    // The topic's PARENT edge is the authoritative subject link — legacy ids do
    // not always extend their parent id (jamb-agriculture-full-syllabus hangs
    // off jamb-agricultural-science), which is how 500 questions once fell out
    // of a subject grouping. resolveSubject stays as the fallback for topics
    // that live outside the board tree.
    const parentRoot = topic.parentId ? subjectRoots.find((root) => root.id === topic.parentId) : null;
    const subject = parentRoot
      ? { slug: parentRoot.slug, title: parentRoot.title }
      : resolveSubject(topic.id, topic.slug, boardCode, subjectRoots);
    if (!subject) continue;
    let group = groups.get(subject.slug);
    if (!group) {
      group = { title: subject.title, topics: [] };
      groups.set(subject.slug, group);
      order.push(subject.slug);
    }
    group.topics.push({ id: topic.id, title: topic.title, counts });
    // the stated total is the sum of the rendered cards, so the two can never
    // drift apart (the audit's PICKER_SELF check reads exactly this pair)
    totalQuestions += totalOf(counts);
  }

  const subjectOrder = order.filter((slug) => (groups.get(slug)?.topics.length ?? 0) > 0);

  return (
    <div className="min-h-screen bg-transparent text-slate-100 p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-8">
        <nav className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/highschool/exams" className="rounded hover:text-gold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">Exams</Link>
          <ChevronRight className="w-4 h-4 text-slate-400" />
          <Link href={`/highschool/exams/${examination.slug}`} className="hover:text-gold transition-colors">
            {examination.name.toUpperCase()}
          </Link>
          <ChevronRight className="w-4 h-4 text-slate-400" />
          <span className="text-slate-100 font-medium">Practice</span>
        </nav>

        <header className="space-y-3">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-[0.25em]">Board-format practice</p>
          <h1 className="text-3xl md:text-4xl font-serif font-bold">
            Practice {examination.name.toUpperCase()} in the <span className="text-gold">real format</span>
          </h1>
          <p className="text-slate-400 text-sm max-w-2xl">
            Sessions follow the board&apos;s real paper structure — objectives, theory, practicals — with
            the exact durations and marks of each section.
            {examination.lastVerified ? " Board format verified." : ""}
          </p>
          {totalQuestions > 0 && (
            <p className="text-xs text-slate-400">
              {totalQuestions.toLocaleString()} question{totalQuestions === 1 ? "" : "s"} tagged to this board&apos;s papers across{" "}
              {subjectOrder.length} subject{subjectOrder.length === 1 ? "" : "s"}.
            </p>
          )}
        </header>

        {subjectOrder.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center space-y-3">
            <ClipboardCheck className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-slate-400 text-sm">
              {examination.name.toUpperCase()} has no practice questions in its topic tree yet — they
              land here as the board&apos;s syllabus tree is built and tagged.
            </p>
          </section>
        ) : (
          subjectOrder.map((subjectSlug) => {
            const group = groups.get(subjectSlug)!;
            return (
              <section key={subjectSlug} className="space-y-3">
                <h2 className="text-xl font-serif font-bold">{group.title}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.topics.map((topic) => (
                    <Link
                      key={topic.id}
                      href={`/highschool/practice/${examination.slug}/${topic.id}?subject=${subjectSlug}`}
                      className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5 hover:border-gold/40 transition-all group focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <div>
                        <div className="font-semibold text-slate-100 group-hover:text-gold transition-colors">{topic.title}</div>
                        <div className="mt-2 flex items-center gap-4 text-xs text-slate-400">
                          {topic.counts.mcq > 0 && (
                            <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5 text-slate-400" /> {topic.counts.mcq} objective</span>
                          )}
                          {topic.counts.theory > 0 && (
                            <span className="flex items-center gap-1"><ClipboardCheck className="w-3.5 h-3.5 text-gold" /> {topic.counts.theory} theory</span>
                          )}
                          {topic.counts.practical > 0 && (
                            <span className="flex items-center gap-1"><FlaskConical className="w-3.5 h-3.5 text-slate-400" /> {topic.counts.practical} practical</span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all shrink-0" />
                    </Link>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
