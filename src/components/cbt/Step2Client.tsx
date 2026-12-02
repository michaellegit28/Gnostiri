"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Timer } from "lucide-react";
import { CBT } from "@/lib/cbt/ui";
import type { CbtSubjectOption } from "@/lib/cbt/data";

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
    setPicked((prev) =>
      prev.includes(topicId) ? prev.filter((t) => t !== topicId) : [...prev, topicId].slice(0, openSlots)
    );
  }

  function subjectDisabled(topicId: string) {
    if (mode === "simulation") return picked.length >= openSlots && !picked.includes(topicId);
    return picked.length >= maxSlots && !picked.includes(topicId);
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
            {subjects
              // in a simulation the compulsory subject is pinned above, so it
              // is not repeated in the grid; in practice every subject —
              // English included — is fair game
              .filter((s) => mode !== "simulation" || !lockedSubject || s.topicId !== lockedSubject.topicId)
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
                onChange={(e) => setPracticeCount(Number(e.target.value))}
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