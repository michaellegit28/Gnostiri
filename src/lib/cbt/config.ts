/**
 * CBT board presets — the single source of truth for the 4-step CBT flow.
 * Timing and scoring rules are OUR platform presets (informed by each board's
 * public structure) — nothing here copies any board's visual design.
 */

export type CbtMode = "simulation" | "practice";

export type ScoringModel =
  | { kind: "jamb-scale"; subjects: number; scaledPerSubject: number; maxTotal: number; passMark: number }
  | { kind: "percent"; maxTotal: number; grades: { grade: string; min: number }[] };

export interface CbtBoardPreset {
  code: string; // Examination.code
  slug: string; // Examination.slug
  name: string;
  tagline: string;
  maxSubjectSlots: number;
  /** Locked first slot (JAMB: Use of English is compulsory). */
  lockedFirstSubject?: { slug: string; title: string };
  sim: {
    questionsPerSubject: number;
    /** The locked first subject's own count (JAMB: Use of English is 60). */
    firstSubjectQuestions?: number;
    durationMinutes: number;
  } | null;
  practice: { countOptions: number[]; durationOptionsMinutes: number[] };
  scoring: ScoringModel;
  theoryCapable: boolean;
  status: "live" | "preparing";
}

export const CBT_BOARDS: Record<string, CbtBoardPreset> = {
  jamb: {
    code: "jamb",
    slug: "jamb",
    name: "GSE-JAMB",
    tagline: "Nigeria's university entrance exam — 4 subjects, one sitting.",
    maxSubjectSlots: 4,
    lockedFirstSubject: { slug: "english", title: "Use of English" },
    // Board-true: the JAMB UTME sitting is 180 questions (Use of English 60 +
    // three subjects x 40) in 120 minutes, scored out of 400.
    sim: { questionsPerSubject: 40, firstSubjectQuestions: 60, durationMinutes: 120 },
    // 60 is in the list because Use of English now carries a 300-question bank:
    // a full 60-question paper is a practice sitting in its own right, five
    // times over, with no question repeated.
    practice: { countOptions: [10, 25, 40, 60], durationOptionsMinutes: [15, 30, 45, 60] },
    scoring: { kind: "jamb-scale", subjects: 4, scaledPerSubject: 100, maxTotal: 400, passMark: 140 },
    theoryCapable: false,
    status: "live",
  },
};

/** Boards that appear on the exam-select grid, in display order. */
export const CBT_BOARD_ORDER = ["jamb"];

/**
 * The natural length of a practice sitting at the board's own pace — 180
 * questions in 120 minutes is 40 seconds a question, so a sitting of N
 * questions wants N x 40 seconds, rounded up to the nearest 5 minutes and
 * lifted to the first offered option. Used to keep a 60-question paper from
 * opening with a 15-minute timer: the timer runs once and auto-submits, so a
 * silly default costs the candidate the whole sitting.
 */
export function naturalPracticeMinutes(preset: CbtBoardPreset, count: number): number {
  const raw = Math.ceil((count * 40) / 60 / 5) * 5;
  return preset.practice.durationOptionsMinutes.find((m) => m >= raw) ?? preset.practice.durationOptionsMinutes[0];
}

export function presetFor(code: string): CbtBoardPreset | null {
  return CBT_BOARDS[code.toLowerCase()] ?? null;
}

/** Human explanation of a scoring model — rendered on the results page. */
export function scoringExplainer(model: ScoringModel): string[] {
  if (model.kind === "jamb-scale") {
    return [
      `Each subject contributes ${model.scaledPerSubject} marks: your raw percentage on that subject's questions is scaled to ${model.scaledPerSubject}.`,
      `The four subject scores are added together for a total out of ${model.maxTotal}.`,
      `A total of ${model.passMark} is the widely used minimum for university admission, so we show it as your pass line.`,
    ];
  }
  return [
    `Every correct answer earns equal marks; your score is reported as a percentage out of ${model.maxTotal}.`,
    ...(model.grades.length
      ? [`Percentages map to grades: ${model.grades.map((g) => `${g.grade} ≥ ${g.min}%`).join(" · ")}.`]
      : []),
  ];
}
