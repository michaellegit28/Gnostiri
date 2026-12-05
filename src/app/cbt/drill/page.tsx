import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { getWeakTopics } from "@/lib/progress";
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

export const metadata = { title: "Weak-topic drill — Gnostiri CBT" };

/**
 * /cbt/drill — the "practice your weak spots" door. Server-computed from the
 * student's own progress rows (accuracy < 60%): lists the weak topics and
 * starts a practice sitting sampled STRICTLY within them (the `topics` param
 * reaches buildCbtSession, which narrows the sampler — never the whole subject).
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
          <p className={CBT.eyebrow}>Weak-topic drill</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>Drills run on exam boards</h1>
          <p className={`mt-3 text-sm ${CBT.muted}`}>
            Your university revision queue lives with your courses — spaced repetition
            keeps those concepts sharp.
          </p>
          <Link href="/university/revision" className={`${CBT.primaryBtn} mt-6 max-w-xs`}>
            Open my revision queue
          </Link>
        </div>
      </main>
    );
  }

  const weak = await getWeakTopics(user.id, "highschool");
  // The drill follows the board the weak topics actually belong to (their
  // topic ids carry it), then the board the learner last sat, then JAMB.
  const boardCode = resolveDrillBoard(
    weak.map((w) => w.examCode),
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

  if (!weak.length) {
    return (
      <main className="min-h-screen bg-transparent pb-28 text-slate-100">
        <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
          <p className={CBT.eyebrow}>Weak-topic drill</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>No weak spots yet</h1>
          <p className={`mt-3 text-sm ${CBT.muted}`}>
            Finish a sitting or two and your weak topics will surface here — then you can
            drill exactly those.
          </p>
          <Link href={`/cbt/setup?board=${preset.code}`} className={`${CBT.primaryBtn} mt-6 max-w-xs`}>
            Start a sitting
          </Link>
        </div>
      </main>
    );
  }

  // Map each weak topic to its subject root so the drill only asks for
  // subjects the board actually serves.
  const topics = await prisma.topic.findMany({
    where: { id: { in: weak.map((w) => w.topicId) } },
    select: { id: true, parentId: true },
  });
  const parentOf = new Map(topics.map((t) => [t.id, t.parentId ?? ""]));
  const subjects = await boardSubjects(preset.code);
  const subjectIds = new Set(subjects.map((s) => s.topicId));
  const drillSubjects = [...new Set(weak.map((w) => parentOf.get(w.topicId) ?? "").filter((id) => subjectIds.has(id)))];
  const topicIds = weak.map((w) => w.topicId).filter((id) => parentOf.get(id) && subjectIds.has(parentOf.get(id) ?? ""));
  const count = preset.practice.countOptions[0];
  const params = new URLSearchParams({
    board: preset.code,
    mode: "practice",
    subjects: drillSubjects.join(","),
    topics: topicIds.join(","),
    count: String(count),
  });
  const totalQuestions = count * drillSubjects.length;

  return (
    <main className="min-h-screen bg-transparent pb-28 text-slate-100">
      <div className="mx-auto max-w-2xl px-4 pt-8 md:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/cbt" className="hover:text-electric-text">CBT</Link>
          <span className="text-slate-400">/</span>
          <span className="text-slate-100">Weak-topic drill</span>
        </nav>
        <header className="mt-5">
          <p className={CBT.eyebrow}>{preset.name}</p>
          <h1 className={`${CBT.heading} mt-2 text-3xl md:text-4xl`}>
            {weak.length} weak {weak.length === 1 ? "topic" : "topics"} to drill
          </h1>
          <p className={`mt-2 text-sm ${CBT.muted}`}>
            Drawn from your own results (accuracy below 60%). The sitting samples only
            these topics — {totalQuestions} questions across {drillSubjects.length}{" "}
            {drillSubjects.length === 1 ? "subject" : "subjects"}.
          </p>
        </header>

        <ul className="mt-6 space-y-2">
          {weak.slice(0, 12).map((w) => (
            <li key={w.topicId} className={`${CBT.card} flex items-center justify-between gap-3 p-3`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">{w.topicTitle}</p>
                {w.subjectTitle && <p className={`text-xs ${CBT.muted}`}>{w.subjectTitle}</p>}
              </div>
              <span className={`${CBT.chip} shrink-0`}>{Math.round(w.accuracy * 100)}%</span>
            </li>
          ))}
          {weak.length > 12 && (
            <li className={`p-2 text-xs ${CBT.muted}`}>…and {weak.length - 12} more, all included in the drill.</li>
          )}
        </ul>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={`/cbt/session?${params.toString()}`} className={CBT.primaryBtn}>
            Start weak-topic drill ({totalQuestions} Q)
          </Link>
          <Link href="/cbt" className={CBT.ghostBtn}>Full sitting instead</Link>
        </div>
      </div>
    </main>
  );
}
