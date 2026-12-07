import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { getTopicReviewQueue } from "@/lib/review/topics";
import { reviewReasonLabel } from "@/lib/review/queue";
import { presetFor } from "@/lib/cbt/config";
import { boardSubjects } from "@/lib/cbt/data";
import { resolveDrillBoard } from "@/lib/cbt/drill-board";
import { CBT } from "@/lib/cbt/ui";
import {
  DEFAULT_LEARNING_DOMAIN,
  normalizeLearningDomain,
} from "@/lib/learning-domain";
import { learningDomainFromCookies } from "@/lib/learning-domain-server";

export const dynamic = "force-dynamic";

export const metadata = { title: "Review drill — Gnostiri CBT" };

/**
 * /cbt/drill — the "review what needs another look" door. Server-computed from
 * the student's own rows (below 60%, or not practised for a week): it lists the
 * review queue and starts a practice sitting sampled STRICTLY within those
 * topics (the `topics` param reaches buildCbtSession, which narrows the
 * sampler — never the whole subject).
 *
 * It is the same queue Today shows, so the card and the drill can never
 * promise different things.
 */
export default async function CbtDrillPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { currentDomain: true, preferredExam: true },
  });
  const domain =
    normalizeLearningDomain(profile?.currentDomain) ??
    learningDomainFromCookies() ??
    DEFAULT_LEARNING_DOMAIN;

  if (domain !== "highschool") {
    return (
      <main className="min-h-screen bg-transparent pb-28 text-slate-100">
        <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
          <p className={CBT.eyebrow}>Review drill</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>Drills run on exam boards</h1>
          <p className={`mt-3 text-sm ${CBT.muted}`}>
            The review queue is built from exam-board practice. Switch to the High School lane to drill
            your weak topics.
          </p>
          <Link href="/university" className={`${CBT.primaryBtn} mt-6 max-w-xs`}>
            Go to University
          </Link>
        </div>
      </main>
    );
  }

  // The review queue: weak topics and topics not practised for a week.
  const review = await getTopicReviewQueue(user.id, "highschool", 40);
  // The drill follows the board the topics belong to (their ids carry it),
  // then the board the learner last sat, then JAMB.
  const boardCode = resolveDrillBoard(
    review.map((item) => item.examCode),
    profile?.preferredExam
  );
  const preset = presetFor(boardCode) ?? presetFor("jamb");
  if (!preset || preset.status !== "live") {
    return (
      <main className="min-h-screen bg-transparent pb-28 text-slate-100">
        <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
          <h1 className={`${CBT.heading} text-2xl md:text-4xl`}>No board is live for drills yet</h1>
          <Link href="/cbt" className={`${CBT.ghostBtn} mt-8`}>Back to exam select</Link>
        </div>
      </main>
    );
  }

  if (!review.length) {
    return (
      <main className="min-h-screen bg-transparent pb-28 text-slate-100">
        <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
          <p className={CBT.eyebrow}>Review drill</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>Nothing to review yet</h1>
          <p className={`mt-3 text-sm ${CBT.muted}`}>
            Sit a paper or finish a topic quiz and the topics you need to revisit will appear here —
            with a drill scoped to exactly those.
          </p>
          <Link href={`/cbt/setup?board=${preset.code}`} className={`${CBT.primaryBtn} mt-6 max-w-xs`}>
            Start a sitting
          </Link>
        </div>
      </main>
    );
  }

  // Map each topic to its subject root so the drill only asks for subjects the
  // board actually serves, and only for topics that still have questions.
  const topics = await prisma.topic.findMany({
    where: { id: { in: review.map((item) => item.topicId) } },
    select: { id: true, parentId: true },
  });
  const parentOf = new Map(topics.map((t) => [t.id, t.parentId ?? ""]));
  const subjects = await boardSubjects(preset.code);
  const subjectIds = new Set(subjects.map((s) => s.topicId));
  const candidates = review.filter(
    (item) => parentOf.get(item.topicId) && subjectIds.has(parentOf.get(item.topicId) ?? "")
  );
  const candidateIds = candidates.map((item) => item.topicId);

  // A topic with no questions cannot be drilled — asking for one would hand the
  // learner a paper the sampler cannot fill.
  const questionCounts = candidateIds.length
    ? await prisma.question.groupBy({
        by: ["topicId"],
        where: { topicId: { in: candidateIds }, type: "mcq" },
        _count: { _all: true },
      })
    : [];
  const availableByTopic = new Map(questionCounts.map((q) => [q.topicId, q._count._all]));
  const drillable = candidates.filter((item) => (availableByTopic.get(item.topicId) ?? 0) > 0);

  if (!drillable.length) {
    return (
      <main className="min-h-screen bg-transparent pb-28 text-slate-100">
        <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
          <p className={CBT.eyebrow}>Review drill</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>No questions in these topics yet</h1>
          <p className={`mt-3 text-sm ${CBT.muted}`}>
            The topics you need to revisit have no questions on {preset.name} yet. A full sitting covers
            the whole board instead.
          </p>
          <Link href="/cbt" className={`${CBT.primaryBtn} mt-6 max-w-xs`}>
            Pick a full sitting
          </Link>
        </div>
      </main>
    );
  }

  const drillSubjects = [...new Set(drillable.map((item) => parentOf.get(item.topicId) ?? ""))];
  const topicIds = drillable.map((item) => item.topicId);
  const count = preset.practice.countOptions[0];
  // The honest size of the sitting: a subject never promises more questions
  // than its review topics actually hold.
  const totalQuestions = drillSubjects.reduce((sum, subjectId) => {
    const available = topicIds
      .filter((id) => parentOf.get(id) === subjectId)
      .reduce((n, id) => n + (availableByTopic.get(id) ?? 0), 0);
    return sum + Math.min(count, available);
  }, 0);

  const params = new URLSearchParams({
    board: preset.code,
    mode: "practice",
    subjects: drillSubjects.join(","),
    topics: topicIds.join(","),
    count: String(count),
  });

  return (
    <main className="min-h-screen bg-transparent pb-28 text-slate-100">
      <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/cbt" className="hover:text-electric-text">CBT</Link>
          <span className="text-slate-400">/</span>
          <span className="text-slate-100">Review drill</span>
        </nav>
        <header className="mt-5">
          <p className={CBT.eyebrow}>{preset.name}</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>
            {drillable.length} {drillable.length === 1 ? "topic" : "topics"} to review
          </h1>
          <p className={`mt-2 text-sm ${CBT.muted}`}>
            Drawn from your own results — below 60%, or not practised for a week. The sitting samples
            only these topics — {totalQuestions} questions across {drillSubjects.length}{" "}
            {drillSubjects.length === 1 ? "subject" : "subjects"}.
          </p>
        </header>

        <ul className="mt-6 space-y-2">
          {drillable.slice(0, 12).map((item) => (
            <li key={item.topicId} className={`${CBT.card} flex items-center justify-between gap-3 p-3`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">{item.topicTitle}</p>
                {item.subjectTitle && <p className={`text-xs ${CBT.muted}`}>{item.subjectTitle}</p>}
              </div>
              <span className={`${CBT.chip} shrink-0`}>{reviewReasonLabel(item)}</span>
            </li>
          ))}
          {drillable.length > 12 && (
            <li className={`p-2 text-xs ${CBT.muted}`}>…and {drillable.length - 12} more, all included in the drill.</li>
          )}
        </ul>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={`/cbt/session?${params.toString()}`} className={CBT.primaryBtn}>
            Start review drill ({totalQuestions} Q)
          </Link>
          <Link href="/cbt" className={CBT.ghostBtn}>Full sitting instead</Link>
        </div>
      </div>
    </main>
  );
}
