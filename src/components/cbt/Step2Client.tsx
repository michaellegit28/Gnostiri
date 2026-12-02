"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Timer } from "lucide-react";
import { CBT } from "@/lib/cbt/ui";
import { naturalPracticeMinutes, presetFor } from "@/lib/cbt/config";
import type { CbtSubjectOption } from "@/lib/cbt/data";
import {
  BAND_NOTES,
  COMBINATION_DISCLAIMER,
  JAMB_COURSES,
  JAMB_DEPARTMENTS,
  resolveCombination,
  SUBJECT_BAND_ORDER,
  subjectSlugOf,
  titleCaseSlug,
  type DepartmentId,
} from "@/lib/cbt/jamb-combinations";

interface Props {
  boardCode: string;
  boardName: string;
  subjects: CbtSubjectOption[];
  maxSlots: number;
  lockedFirst: { slug: string; title: string } | null;
  simRules: { questionsPerSubject: number; durationMinutes: number; firstSubjectQuestions?: number } | null;
  practiceRules: { countOptions: number[]; durationOptionsMinutes: number[] };
  scoringSummary: string;
  hasContent: boolean;
}

type Mode = "simulation" | "practice";

/**
 * Step 2 — choose the paper.
 *
 * Redesigned around how a JAMB candidate actually builds a sitting: the
 * compulsory subject is locked in (Use of English), and the candidate picks
 * their combination from a grid of every subject the board has content for.
 * Everything that was previously buried in dropdowns or auto-selected is now
 * visible and explicit:
 *
 *   - the subject grid (locked subject pinned first, then a card per subject
 *     with its bank coverage and a clear selected state)
 *   - the mode (a complete simulation vs single-subject practice) as a
 *     prominent segmented control, not a section at the bottom
 *   - a live paper summary in the sticky bar — subjects, total questions,
 *     minutes — that updates as the candidate chooses, so the paper is known
 *     before it starts
 */
export default function Step2Client({
  boardCode, boardName, subjects, maxSlots, lockedFirst, simRules, practiceRules, scoringSummary, hasContent,
}: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(simRules ? "simulation" : "practice");
  const [picked, setPicked] = useState<string[]>([]);
  const [practiceCount, setPracticeCount] = useState(practiceRules.countOptions[0]);
  const [practiceMinutes, setPracticeMinutes] = useState(practiceRules.durationOptionsMinutes[0]);
  const [starting, setStarting] = useState(false);
  // the department band and the course chip the candidate is looking at
  const [band, setBand] = useState<DepartmentId>("science");
  const [courseId, setCourseId] = useState<string | null>(null);

  const lockedSubject = useMemo(
    () => (lockedFirst ? subjects.find((s) => /english/i.test(s.topicId)) ?? null : null),
    [lockedFirst, subjects]
  );
  const lockedCount = lockedSubject && mode === "simulation" ? 1 : 0;
  const openSlots = Math.max(maxSlots - lockedCount, 1);
  // In a simulation the compulsory subject is always in the paper; in practice
  // the paper is exactly what the candidate clicks (English included when they
  // click it).
  const chosenCount = lockedCount + picked.length;

  const totalQuestions =
    mode === "simulation" && simRules
      ? (simRules.firstSubjectQuestions ?? simRules.questionsPerSubject) +
        Math.max(chosenCount - lockedCount, 0) * simRules.questionsPerSubject
      : chosenCount * practiceCount;
  const totalMinutes = mode === "simulation" && simRules ? simRules.durationMinutes : practiceMinutes * Math.max(chosenCount, 1);

  const canStart =
    hasContent &&
    !starting &&
    (mode === "simulation" ? chosenCount >= maxSlots : chosenCount >= 1);

  function toggle(topicId: string) {
    if (subjectDisabled(topicId)) return;
    // a manual choice beats the course chip: the candidate wins
    setCourseId(null);
    setPicked((prev) =>
      prev.includes(topicId) ? prev.filter((t) => t !== topicId) : [...prev, topicId].slice(0, openSlots)
    );
  }

  function subjectDisabled(topicId: string) {
    if (mode === "simulation") return picked.length >= openSlots && !picked.includes(topicId);
    return picked.length >= maxSlots && !picked.includes(topicId);
  }

  // the subjects the chosen department shows, in registration order. The
  // compulsory subject is never filtered out of a practice sitting — English
  // is a practice subject like any other once the paper is not the board's.
  const bandSubjects = useMemo(() => {
    const order = SUBJECT_BAND_ORDER[band];
    const inBand = subjects
      .filter((s) => order.includes(subjectSlugOf(s.topicId)))
      .sort((a, b) => order.indexOf(subjectSlugOf(a.topicId)) - order.indexOf(subjectSlugOf(b.topicId)));
    if (mode === "simulation") return inBand; // English is pinned above the grid
    if (inBand.some((s) => s.topicId === lockedSubject?.topicId) || !lockedSubject) return inBand;
    return [...inBand, lockedSubject];
  }, [band, subjects, mode, lockedSubject]);

  const bandCourses = useMemo(() => JAMB_COURSES.filter((c) => c.department === band), [band]);
  const activeCourse = useMemo(() => JAMB_COURSES.find((c) => c.id === courseId) ?? null, [courseId]);
  const activeCombination = useMemo(
    () => (activeCourse ? resolveCombination(activeCourse, subjects.map((s) => s.topicId)) : null),
    [activeCourse, subjects]
  );

  /** A course chip fills the free slots; every one stays editable afterwards. */
  function applyCourse(id: string) {
    const course = JAMB_COURSES.find((c) => c.id === id);
    if (!course) return;
    const resolved = resolveCombination(course, subjects.map((s) => s.topicId));
    setCourseId(course.id);
    setPicked(resolved.ids.slice(0, openSlots));
  }

  const start = () => {
    if (!canStart) return;
    setStarting(true);
    const params = new URLSearchParams({ board: boardCode, mode });
    // The paper is exactly what was chosen: a simulation carries the locked
    // subject first (Use of English), then the picks in the order they were
    // clicked; a practice sitting carries only the picks. The session builder
    // serves this list as-is, so what is clicked is what is rendered.
    const order = mode === "simulation"
      ? [
          ...(lockedSubject ? [lockedSubject.topicId] : []),
          ...picked.filter((t) => t !== lockedSubject?.topicId),
        ].slice(0, maxSlots)
      : [...picked].slice(0, maxSlots);
    params.set("subjects", order.join(","));
    if (mode === "practice") {
      params.set("count", String(practiceCount));
      params.set("minutes", String(practiceMinutes));
    }
    router.push(`/cbt/session?${params.toString()}`);
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Mode — prominent, not buried */}
      <section className={`${CBT.panel} p-5`} aria-labelledby="mode-h">
        <h2 id="mode-h" className="font-serif text-lg font-bold text-slate-100">Exam mode</h2>
        <div role="radiogroup" aria-label="Exam mode" className="mt-3 grid gap-2 rounded-xl border border-line bg-bg p-1 sm:grid-cols-2">
          {(["simulation", "practice"] as Mode[]).map((m) => {
            const disabled = m === "simulation" && !simRules;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                disabled={disabled}
                onClick={() => setMode(m)}
                className={`min-h-[48px] rounded-lg px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  mode === m ? "bg-primary text-on-primary" : "text-slate-300 hover:text-white"
                } ${disabled ? "opacity-40" : ""}`}
              >
                {m === "simulation" ? "Complete Exam Simulation" : "Single Subject Practice"}
              </button>
            );
          })}
        </div>
        <p className={`mt-3 text-xs ${CBT.faint}`}>
          {mode === "simulation"
            ? "The board's own format, subjects and timing. The timer runs once and auto-submits at 0:00."
            : "Drill one subject at a time at your own length. The timer still auto-submits at 0:00."}
        </p>
      </section>

      {/* Course combinations — the route the candidate is aiming at */}
      <section className={`${CBT.panel} p-5`} aria-labelledby="course-h">
        <h2 id="course-h" className="font-serif text-lg font-bold text-slate-100">Course requirements</h2>
        <p className={`mt-1 text-xs ${CBT.faint}`}>
          Pick a department, then a course — its subjects fill the slots below, and you can change any of them afterwards.
        </p>

        <div role="radiogroup" aria-label="Department" className="mt-3 grid gap-2 sm:grid-cols-3">
          {JAMB_DEPARTMENTS.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={band === d.id}
              onClick={() => setBand(d.id)}
              className={`gn-motion min-h-[44px] rounded-xl border px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                band === d.id
                  ? "border-primary bg-primary/15 text-electric-text"
                  : "border-line bg-surface-2 text-slate-200 hover:border-primary/50 hover:text-white"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-xs ${CBT.faint}`}>{JAMB_DEPARTMENTS.find((d) => d.id === band)?.blurb}</p>
        {BAND_NOTES[band] && <p className={`mt-1 text-xs text-subtle`}>{BAND_NOTES[band]}</p>}

        <ul className="mt-3 flex flex-wrap gap-2">
          {bandCourses.map((c) => {
            const needsMore = resolveCombination(c, subjects.map((s) => s.topicId)).missing.length > 0;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={courseId === c.id}
                  onClick={() => applyCourse(c.id)}
                  className={`gn-motion flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] ${
                    courseId === c.id
                      ? "border-primary bg-primary/15 text-electric-text"
                      : "border-line bg-surface-2 text-slate-200 hover:border-primary/50 hover:text-white"
                  }`}
                >
                  {c.name}
                  {needsMore && <span className={CBT.faint}>· content coming</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {activeCourse && activeCombination && (
          <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2">
            <p className="text-xs leading-relaxed text-slate-300">
              <strong className="text-slate-100">{activeCourse.name}</strong> needs {activeCombination.label}.
              {activeCombination.missing.length > 0 && (
                <> We have no {activeCombination.missing.slice(0, 2).map(titleCaseSlug).join(" or ")} questions yet — choose another subject for that slot.</>
              )}
              {activeCourse.note && <span className="block mt-0.5 text-subtle">{activeCourse.note}</span>}
            </p>
            <button
              type="button"
              onClick={() => { setCourseId(null); setPicked([]); }}
              className="mt-1.5 text-xs font-semibold text-subtle underline hover:text-slate-200"
            >
              Clear the combination
            </button>
          </div>
        )}

        <p className="mt-2 text-xs text-subtle">{COMBINATION_DISCLAIMER}</p>
      </section>

      {/* The paper, live */}
      <section className={`${CBT.panel} p-5`} aria-labelledby="subjects-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="subjects-h" className="font-serif text-lg font-bold text-slate-100">
            {mode === "simulation" ? "Your exam combination" : "Subjects to practice"}
          </h2>
          <span className={CBT.chip}>
            {chosenCount}/{maxSlots} chosen · {totalQuestions} questions · {totalMinutes} min
          </span>
        </div>

        {/* the compulsory subject, pinned — a simulation only */}
        {lockedSubject && mode === "simulation" && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Lock className="h-3.5 w-3.5 text-electric-text" aria-hidden />
              1. {lockedSubject.title} <span className={CBT.faint}>(compulsory)</span>
            </span>
            <span className={CBT.chip}>
              {simRules ? `${simRules.firstSubjectQuestions ?? simRules.questionsPerSubject} questions` : `${lockedSubject.questionCount} available`}
            </span>
          </div>
        )}

        {/* the candidate's picks — a grid, not dropdowns */}
        <div className="mt-3">
          <p className={`mb-2 text-xs font-semibold uppercase tracking-wider ${CBT.faint}`}>
            {mode === "simulation"
              ? `Pick ${openSlots} more subject${openSlots === 1 ? "" : "s"} (${openSlots - picked.length} left)`
              : `Pick up to ${maxSlots} subjects (${Math.max(maxSlots - picked.length, 0)} left)`}
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {bandSubjects
              .map((s) => {
                const on = picked.includes(s.topicId);
                const off = subjectDisabled(s.topicId);
                return (
                  <li key={s.topicId}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      disabled={off}
                      onClick={() => toggle(s.topicId)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        on
                          ? "border-primary bg-primary/15 text-electric-text"
                          : off
                            ? "border-line bg-surface/50 text-slate-500 opacity-60"
                            : "border-line bg-surface-2 text-slate-200 hover:border-primary/50 hover:text-white"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{s.title}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className={`text-[10px] font-medium ${CBT.faint}`}>{s.questionCount}</span>
                        {on && <Check className="h-3.5 w-3.5" aria-hidden />}
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </div>
      </section>

      {/* Duration and length */}
      <section className={`${CBT.panel} p-5`} aria-labelledby="duration-h">
        <h2 id="duration-h" className="font-serif text-lg font-bold text-slate-100">Session duration</h2>
        {mode === "simulation" && simRules ? (
          <div className="mt-3 flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
            <Timer className="mt-0.5 h-4 w-4 shrink-0 text-electric-text" aria-hidden />
            <p className="text-sm leading-relaxed text-slate-300">
              <strong className="text-slate-100">Fixed by the board — {simRules.durationMinutes} minutes for {totalQuestions} questions.</strong>{" "}
              The timer is not editable, runs once, and auto-submits your paper at 0:00, exactly
              like the hall. {scoringSummary}
            </p>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={`mb-1 block text-xs font-semibold uppercase tracking-wider ${CBT.faint}`}>Questions per subject</span>
              <select
                value={practiceCount}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  // carry the natural duration with the count, but never
                  // overwrite one the candidate set themselves
                  setPracticeMinutes((minutes) => (minutes === naturalPracticeMinutes(presetFor(boardCode)!, practiceCount) ? naturalPracticeMinutes(presetFor(boardCode)!, next) : minutes));
                  setPracticeCount(next);
                }}
                className="min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-sm text-slate-100 focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {practiceRules.countOptions.map((n) => <option key={n} value={n}>{n} questions</option>)}
              </select>
            </label>
            <label className="block">
              <span className={`mb-1 block text-xs font-semibold uppercase tracking-wider ${CBT.faint}`}>Time limit</span>
              <select
                value={practiceMinutes}
                onChange={(e) => setPracticeMinutes(Number(e.target.value))}
                className="min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-sm text-slate-100 focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {practiceRules.durationOptionsMinutes.map((n) => <option key={n} value={n}>{n} minutes</option>)}
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Start — the paper, stated in full before it begins */}
      <div className={CBT.stickyBar}>
        <div className="mx-auto max-w-2xl">
          <button type="button" disabled={!canStart} onClick={start} className={CBT.primaryBtn}>
            {starting ? "Building your paper…" : "Start Exam"}
          </button>
          <p className={`mt-2 text-center text-xs ${CBT.faint}`}>
            {chosenCount === 0
              ? "Choose at least one subject"
              : mode === "simulation" && chosenCount < maxSlots
                ? `The board sits all ${maxSlots} subjects — pick ${maxSlots - chosenCount} more to start`
                : `${chosenCount} subject${chosenCount === 1 ? "" : "s"} · ${totalQuestions} questions · ${totalMinutes} min · answers revealed after you submit`}
          </p>
        </div>
      </div>
    </div>
  );
}