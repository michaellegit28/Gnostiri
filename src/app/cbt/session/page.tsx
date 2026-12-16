import { notFound } from "next/navigation";
import Link from "next/link";
import { presetFor } from "@/lib/cbt/config";
import { buildCbtSession } from "@/lib/cbt/session";
import { rememberBoard } from "@/lib/cbt/remember-board";
import { getCurrentUser } from "@/lib/server-auth";
import { CBT, sittingErrorCopy } from "@/lib/cbt/ui";
import ExamRunner from "@/components/cbt/ExamRunner";

export const dynamic = "force-dynamic";

interface SessionPageProps {
  searchParams?: { board?: string; mode?: string; subjects?: string; count?: string; minutes?: string; topics?: string };
}

export default async function CbtSessionPage({ searchParams }: SessionPageProps) {
  const preset = presetFor(searchParams?.board ?? "");
  if (!preset) notFound();

  const mode = searchParams?.mode === "practice" ? "practice" : "simulation";
  const subjects = (searchParams?.subjects ?? "").split(",").filter(Boolean);
  const minutes = Number(searchParams?.minutes) || undefined;
  // Weak-topic drill focus: exact sub-topics to sample within the subjects.
  const topics = (searchParams?.topics ?? "").split(",").filter(Boolean);

  const result = await buildCbtSession(preset.code, mode, subjects, Number(searchParams?.count) || undefined, minutes, topics);

  // The board the learner sat is remembered on their profile — this is the
  // real path (the paper is built here, not through the API route), so this
  // is where the weak-topic drill, the checklist and the plan learn it.
  if (result.ok) {
    const user = await getCurrentUser();
    if (user) await rememberBoard(user.id, preset.code);
  }

  if (!result.ok) {
    // The builder speaks in codes; the learner needs to know what to do next.
    // These strings were rendered verbatim as a sentence — a learner landing
    // here without subjects was told "subjects required for practice."
    const copy = sittingErrorCopy(result.error, mode);
    return (
      <main className="min-h-screen bg-transparent text-slate-100">
        <div className="mx-auto max-w-2xl px-4 py-16 text-center md:px-6">
          <h1 className={`${CBT.heading} text-2xl md:text-4xl`}>{copy.title}</h1>
          <p className={`mx-auto mt-3 max-w-md text-sm ${CBT.muted}`}>{copy.body}</p>
          {copy.hint ? (
            <p className={`mx-auto mt-2 max-w-md text-xs ${CBT.muted}`}>{copy.hint}</p>
          ) : null}
          <Link href={copy.ctaHref} className={`${CBT.primaryBtn} mt-8 max-w-xs`}>
            {copy.cta}
          </Link>
        </div>
      </main>
    );
  }

  return <ExamRunner paper={result.paper} />;
}
