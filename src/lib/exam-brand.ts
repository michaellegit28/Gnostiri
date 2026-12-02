// Exam-system names — one source each so the nav, hubs, practice, tour and docs
// never drift.
//   High School exam = GSE (Gnostiri Senior Examination) — the past-papers exam.
//   University exam = GPE (Gnostiri Proficiency Exam) — the university exam system;
//     its course-level halls are GC-(course name & code).
export const GSE = "GSE";
export const GSE_NAME = "Gnostiri Senior Examination";
/**
 * The launch moment, or null when none is announced.
 *
 * Read from NEXT_PUBLIC_LAUNCH_AT (an ISO date-time). The launch strip renders
 * only when this is set AND still in the future: a countdown to a date we
 * invented would be a public lie, so the default is no strip at all.
 */
export const LAUNCH_AT = (() => {
  const raw = process.env.NEXT_PUBLIC_LAUNCH_AT;
  if (!raw) return null;
  const at = new Date(raw);
  return Number.isFinite(at.getTime()) ? at.toISOString() : null;
})();
export const GPE = "GPE";
export const GPE_NAME = "Gnostiri Proficiency Exam";
/** Alias for code referencing the University exam by its full name. */
export const GNOSTIRI_PROFICIENCY_EXAM = GPE_NAME;