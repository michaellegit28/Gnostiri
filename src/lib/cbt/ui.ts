/**
 * CBT design tokens — every visual role used by the CBT flow, in ONE place.
 * Values reference the app's global Tailwind tokens (gold, slate, font-serif),
 * so re-skinning the CBT screens is a change to this file + tailwind.config,
 * never to the components.
 */
export const CBT = {
  card: "gn-shadow rounded-2xl border border-line bg-surface",
  cardHover: "gn-motion gn-lift hover:border-primary/40 transition-colors hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]",
  cardActive: "border-primary/60 bg-primary/10",
  panel: "gn-shadow rounded-2xl border border-line bg-surface",
  primaryBtn:
    "gn-motion inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
  ghostBtn:
    "gn-motion inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line px-4 font-semibold text-slate-200 transition-colors hover:border-primary/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
  chip: "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-slate-300",
  eyebrow: "text-[11px] font-semibold uppercase tracking-[0.3em] text-electric-text",
  heading: "font-serif font-bold tracking-tight text-slate-100",
  muted: "text-slate-400",
  faint: "text-slate-500",
  optionBase:
    "gn-motion flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-4 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98]",
  optionIdle: "border-line bg-surface-2 text-slate-200 hover:border-primary/50",
  optionPicked: "border-primary bg-primary/15 text-slate-100",
  optionLetter:
    "gn-motion flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-xs font-bold",
  gridCell:
    "flex h-10 w-full items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
  stickyBar: "sticky bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
  timerLow: "border-rose-500/40 bg-rose-500/20 text-rose-200",
} as const;

/**
 * Learner-facing copy for a sitting that could not be built.
 *
 * `buildCbtSession` answers in codes ("subjects required for practice") that
 * are useful to the API and useless to a learner — those strings were being
 * rendered verbatim as a sentence on /cbt/session, so a learner who arrived
 * without subjects was told "subjects required for practice." and nothing
 * about what to do.
 *
 * Every code the builder can return is mapped here, and an unmapped one still
 * gets an honest sentence rather than a blank line. Pure, so it is testable
 * without the DB.
 */
export interface SittingErrorCopy {
  title: string;
  body: string;
  hint?: string;
  cta: string;
  ctaHref: string;
}

const PRACTICE_SUBJECTS: SittingErrorCopy = {
  title: "Pick the subjects you want to practise",
  body: "Choose at least one subject and we'll build a paper from it.",
  hint: "Everything you answer is kept on your profile, so your weak topics show up on Today.",
  cta: "Choose subjects",
  ctaHref: "/cbt/setup",
};

export function sittingErrorCopy(code: string, mode: "practice" | "simulation" = "practice"): SittingErrorCopy {
  switch (code) {
    case "subjects required for practice":
      return PRACTICE_SUBJECTS;
    case "not enough subjects with content for a simulation":
      return {
        title: "This board needs more subjects for a full exam",
        body: "A simulation runs the board's real subject combination, and not enough of them have questions yet.",
        hint: "Practise a single subject now, or check back once more questions land.",
        cta: "Choose subjects",
        ctaHref: "/cbt/setup",
      };
    case "no questions available for the selected subjects":
      return {
        title: "No questions in those subjects yet",
        body: "We couldn't find questions for the subjects you picked, so there is nothing to ask.",
        hint: "Try another subject — the bank grows every week.",
        cta: "Choose subjects",
        ctaHref: "/cbt/setup",
      };
    case "none of the focus topics belong to the selected subjects":
      return {
        title: "Those review topics aren't part of this practice",
        body: "The topics we would have drilled belong to different subjects, so a drill here would ask you about something else.",
        cta: "Back to exam select",
        ctaHref: "/cbt",
      };
    case "simulation not available for this board yet":
      return {
        title: "No full exam for this board yet",
        body: "We can't run a timed simulation on this board until its papers are complete.",
        hint: "Practice sittings work now.",
        cta: "Practise instead",
        ctaHref: "/cbt/setup",
      };
    case "unknown or unavailable board":
      return {
        title: "That exam board isn't available",
        body: "This board isn't served yet — pick from the ones we have.",
        cta: "Choose an exam board",
        ctaHref: "/cbt",
      };
    default:
      return mode === "simulation"
        ? {
            title: "This exam couldn't be set up right now",
            body: "Something went wrong putting the paper together. Nothing was saved, so you can start again.",
            cta: "Back to exam select",
            ctaHref: "/cbt",
          }
        : PRACTICE_SUBJECTS;
  }
}
