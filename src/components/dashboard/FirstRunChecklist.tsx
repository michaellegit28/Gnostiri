import Link from "next/link";
import { ArrowRight, Check, Circle } from "lucide-react";
import prisma from "@/lib/db";
import { buildChecklistSteps, checklistProgress, type ChecklistDomain } from "@/lib/onboarding/checklist";

/**
 * Today's first-run checklist — the learner's next step, derived from real
 * state (board or programme chosen, exam date set, plan built, first
 * practice). One 44px door per unfinished step; nothing at all once the
 * learner is set up, because a command-centre screen carries no noise.
 */
export default async function FirstRunChecklist({ userId, domain }: { userId: string; domain: ChecklistDomain }) {
  const [profile, studyPlan, battlePlan, practiceCount, enrolmentCount] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { preferredExam: true } }),
    prisma.studyPlan.findFirst({ where: { userId, domain, isActive: true }, select: { examDate: true } }),
    prisma.battlePlan.findFirst({ where: { userId, domain }, orderBy: { createdAt: "desc" }, select: { examDate: true } }),
    prisma.progress.count({ where: { userId, domain, status: { in: ["in_progress", "completed", "mastered"] } } }),
    domain === "university" ? prisma.enrollment.count({ where: { userId, status: "active" } }) : Promise.resolve(0),
  ]);

  const steps = buildChecklistSteps({
    domain,
    preferredExam: profile?.preferredExam ?? null,
    examDate: studyPlan?.examDate ?? battlePlan?.examDate ?? null,
    hasPlan: Boolean(studyPlan),
    hasEnrolment: enrolmentCount > 0,
    hasPractice: practiceCount > 0,
  });

  const progress = checklistProgress(steps);
  if (!steps.length) return null;
  if (progress.complete) return null;

  return (
    <section aria-labelledby="first-run-checklist" className="gn-shadow rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="first-run-checklist" className="font-serif text-base font-bold text-slate-100">
          Get set up
        </h2>
        <p className="text-xs text-muted">
          {progress.done} of {progress.total} done
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">
        A few short steps and Gnostiri starts working for you — each one takes a minute.
      </p>

      <ol className="mt-4 space-y-2">
        {steps.map((step) => (
          <li
            key={step.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/40 px-4 py-3"
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  step.done ? "bg-emerald-500/20 text-emerald-300" : "bg-primary/10 text-primary"
                }`}
                aria-hidden
              >
                {step.done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2.5 w-2.5" />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-100">
                  {step.label}
                  <span className="sr-only">{step.done ? " — done" : " — not done yet"}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted">{step.detail}</p>
              </div>
            </div>
            {step.done ? (
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-emerald-300">Done</span>
            ) : (
              <Link
                href={step.href}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-primary/60 hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {step.cta} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
