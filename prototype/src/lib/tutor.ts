import type { TutorStep } from "../data/types";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR ENGINE
   How a step is judged. The rule is deliberately simple and visible: a step is
   right when the student's words show every part of what the step is about.
   A specific mistake gets a specific reply. An answer too thin to read gets a
   question back, not a mark.
   ──────────────────────────────────────────────────────────────────────────── */

export type Verdict = { verdict: "good" | "retry" | "unsure"; note: string };

export function judge(step: TutorStep, text: string): Verdict {
  const t = text.toLowerCase();
  const matched = step.expect.map((group) => group.some((k) => t.includes(k)));
  if (matched.every(Boolean)) return { verdict: "good", note: step.good };

  const trap = step.traps.find((tr) => tr.match.some((k) => t.includes(k)));
  if (trap) return { verdict: "retry", note: trap.reply };

  if (matched.some(Boolean)) return { verdict: "retry", note: `Part of it is there. ${step.nudge}` };

  if (t.split(/\s+/).filter(Boolean).length < 4) {
    return {
      verdict: "unsure",
      note: "I am not sure what you mean yet. Say a little more, in your own words, and I will pick it up from there.",
    };
  }
  return { verdict: "retry", note: step.nudge };
}

export const HINTS = [
  { level: 1, name: "Nudge", button: "Give me a nudge", text: (s: TutorStep) => s.nudge },
  { level: 2, name: "Scaffold", button: "Show the scaffold", text: (s: TutorStep) => s.scaffold },
  { level: 3, name: "Reveal", button: "Reveal this step", text: (s: TutorStep) => s.reveal },
];
