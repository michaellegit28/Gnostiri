// First-run checklist — the learner's next step, derived from real state.
//
// The audit's IA verdict: a new learner lands on Today with nothing chosen,
// nothing scheduled and nothing built, and the app never says so. This module
// turns that silence into four honest steps, each with exactly one door.
//
// Rules this keeps:
// 1. HONEST. A step is done only when the learner really did it (board chosen,
//    exam date set, plan built, first practice). It never invents progress and
//    never nags a learner who is already set up.
// 2. BOTH TRACKS. The high-school lane starts at the board; the university
//    lane starts at the programme (owner directive: every feature plans for
//    both tracks).
// 3. ONE DOOR PER STEP. Each incomplete step points at the single surface that
//    resolves it — no duplicate entrances to the same destination.

export type ChecklistDomain = "highschool" | "university";

export type ChecklistStepId = "board" | "enrolment" | "plan" | "practice";

export interface ChecklistStep {
  id: ChecklistStepId;
  /** What the step is, in the learner's words. */
  label: string;
  /** Why it matters — one sentence that teaches, it does not just label. */
  detail: string;
  /** The one surface that resolves this step. */
  href: string;
  /** What the door does. */
  cta: string;
  /** True only when the learner really did it. */
  done: boolean;
}

export interface ChecklistInput {
  domain: ChecklistDomain;
  /** The board the learner sits (Profile.preferredExam). */
  preferredExam?: string | null;
  /** The exam date from the study plan or the battle plan. */
  examDate?: Date | string | null;
  /** An active study plan exists for this lane. */
  hasPlan?: boolean;
  /** An active programme enrolment exists (university lane). */
  hasEnrolment?: boolean;
  /** The learner has practised at least one topic in this lane. */
  hasPractice?: boolean;
}

function hasDate(value: Date | string | null | undefined): boolean {
  if (!value) return false;
  const time = typeof value === "string" ? Date.parse(value) : value.getTime();
  return Number.isFinite(time) && time > 0;
}

/** The steps, in order, with their real completion state. */
export function buildChecklistSteps(input: ChecklistInput): ChecklistStep[] {
  const steps: ChecklistStep[] = [];

  if (input.domain === "university") {
    steps.push({
      id: "enrolment",
      label: "Join a programme",
      detail: "Your courses, level and course exams all follow your programme.",
      href: "/university",
      cta: "Choose programme",
      done: Boolean(input.hasEnrolment),
    });
  } else {
    steps.push({
      id: "board",
      label: "Pick your board",
      detail: "JAMB, WAEC or another board — every drill follows the board you actually sit.",
      href: "/cbt",
      cta: "Choose board",
      done: Boolean(input.preferredExam),
    });
  }

  steps.push({
    id: "plan",
    label: "Set your exam date and build your plan",
    detail: "Your countdown and your day-by-day plan both come from the exam date — set it once and the plan builds itself.",
    href: "/study-plan",
    cta: "Set up your plan",
    done: Boolean(input.hasPlan) && hasDate(input.examDate),
  });

  steps.push({
    id: "practice",
    label: "Practise your first topic",
    detail: "One topic is enough to start; the app learns from what you answer.",
    href: "/study",
    cta: "Start studying",
    done: Boolean(input.hasPractice),
  });

  return steps;
}

export interface ChecklistProgress {
  done: number;
  total: number;
  /** True when there is nothing left to do — the card then renders nothing. */
  complete: boolean;
}

export function checklistProgress(steps: ChecklistStep[]): ChecklistProgress {
  const total = steps.length;
  const done = steps.filter((step) => step.done).length;
  return { done, total, complete: total > 0 && done === total };
}
