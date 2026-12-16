"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import QuestionFigure from "@/components/exam/QuestionFigure";

type Mode = "timed" | "open";
type Question = { id: string; questionText: string; options: string[]; imageUrl?: string | null };
type Result = {
  questionId: string;
  selectedAnswer: string | null;
  // Whether the learner asked to come back to this question. Stored with the
  // attempt so the review screen can show what they were unsure about.
  reviewed?: boolean;
  correctAnswer: string;
  earnedMarks: number;
  marks: number;
  explanation: string | null;
  isCorrect: boolean;
};

interface AttemptClientProps {
  paperId: string;
  backUrl: string;
  examName: string;
  subjectTitle: string;
  year: number;
  paperNumber: string;
  durationMinutes: number;
  mode: Mode;
  questions: Question[];
}

function formatClock(totalSeconds: number): string {
  const m = Math.max(0, Math.floor(totalSeconds / 60));
  const s = Math.max(0, totalSeconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function AttemptClient({
  paperId,
  backUrl,
  examName,
  subjectTitle,
  year,
  paperNumber,
  durationMinutes,
  mode,
  questions,
}: AttemptClientProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Mark for review. Travels with the attempt's answers when it is submitted.
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Result[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [maxScore, setMaxScore] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(durationMinutes * 60);
  const [timeUp, setTimeUp] = useState(false);

  const startedAt = useRef(Date.now());
  const submitted = useRef(false);

  const allAnswered = Object.keys(answers).length === questions.length;
  // Every result carries the flag back, so the summary can say how many the
  // learner wanted to revisit rather than leaving them to hunt for icons.
  const reviewedCount = (results ?? []).filter((result) => result.reviewed).length;

  async function submitAnswers(auto = false) {
    if (submitted.current || busy) return;
    if (!auto && !allAnswered) return;
    submitted.current = true;
    setBusy(true);
    setError("");
    const durationSeconds = Math.round((Date.now() - startedAt.current) / 1000);
    try {
      const response = await fetch(`/api/papers/${paperId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          durationSeconds,
          answers: questions.map((q) => ({
            questionId: q.id,
            selectedAnswer: answers[q.id] ?? null,
            marked: marked[q.id] === true,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not submit attempt");
        return;
      }
      setResults(data.results);
      setScore(data.score);
      setMaxScore(data.maxScore);
      setSaved(Boolean(data.saved));
    } catch {
      setError("Could not submit attempt — check your connection");
    } finally {
      setBusy(false);
    }
  }

  // Countdown for timed attempts; auto-submits when time runs out.
  useEffect(() => {
    if (mode !== "timed" || results) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeUp(true);
          void submitAnswers(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, results]);

  const headerTitle = `${examName} · ${subjectTitle} ${year} — ${paperNumber}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{mode === "timed" ? "Timed attempt" : "Open practice"}</p>
          <h1 className="mt-1 font-serif text-2xl font-bold">{headerTitle}</h1>
        </div>
        {mode === "timed" && !results && (
          <div
            className={`px-5 py-3 rounded-xl border font-mono text-2xl font-bold tabular-nums ${
              timeUp
                ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                  : remaining <= 300
                    ? "border-amber-400/40 bg-amber-500/10 text-amber-300"
                  : "border-slate-700 bg-slate-950 text-slate-100"
            }`}
            aria-label="Time remaining"
          >
            {timeUp ? "Time's up" : formatClock(remaining)}
          </div>
        )}
      </header>

      {questions.map((question, index) => {
        const result = results?.find((r) => r.questionId === question.id);
        const selected = answers[question.id];
        return (
          <section key={question.id} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base md:text-lg font-semibold">
                <span className="text-slate-400 font-serif mr-2">Q{index + 1}.</span>
                {question.questionText}
              </h2>
              <QuestionFigure imageUrl={question.imageUrl} alt={question.questionText} className="mt-3" />
              <div className="flex shrink-0 items-center gap-2">
                {result && (
                  <>
                    {result.reviewed && (
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-gold/60 bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold-text">
                        <Bookmark aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />
                        Marked for review
                      </span>
                    )}
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
                      result.isCorrect
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    }`}>
                      {result.isCorrect ? `${result.earnedMarks}/${result.marks}` : `0/${result.marks}`}
                    </span>
                  </>
                )}
                {/* Mark for review — the same control, and the same icon, as
                    the practice runner and the CBT runner. The flag is stored
                    with the attempt's answers when it is submitted. */}
                <button
                  type="button"
                  onClick={() => setMarked((prev) => ({ ...prev, [question.id]: !prev[question.id] }))}
                  aria-pressed={marked[question.id] === true}
                  aria-label={
                    marked[question.id]
                      ? `Remove the review mark from question ${index + 1}`
                      : `Mark question ${index + 1} for review`
                  }
                  title={marked[question.id] ? "Marked for review" : "Mark for review"}
                  className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    marked[question.id]
                      ? "border-gold/60 bg-gold/15 text-gold-text"
                      : "border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-100"
                  }`}
                >
                  <Bookmark aria-hidden="true" className="h-4 w-4" fill={marked[question.id] ? "currentColor" : "none"} />
                </button>
              </div>
            </div>
            {question.options.map((option) => {
              const isCorrectOption = result?.correctAnswer === option;
              return (
                <label
                  key={option}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 transition-colors focus-within:ring-2 focus-within:ring-primary ${
                    results
                      ? isCorrectOption
                        ? "border-emerald-500/60 bg-emerald-500/10"
                        : selected === option
                          ? "border-rose-500/60 bg-rose-500/10"
                          : "border-slate-800"
                      : selected === option
                        ? "border-electric/60 bg-electric/10"
                        : "border-slate-700 hover:border-slate-600"
                  }`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option}
                    checked={selected === option}
                    disabled={results !== null}
                    onChange={() => setAnswers({ ...answers, [question.id]: option })}
                  />
                  <span>{option}</span>
                  {results && isCorrectOption && <span className="ml-auto text-emerald-400 text-xs font-semibold">Correct answer</span>}
                </label>
              );
            })}
            {result && result.explanation && (
              <p className={`rounded-lg p-4 text-sm ${result.isCorrect ? "bg-emerald-500/10 text-emerald-200" : "bg-rose-500/10 text-rose-200"}`}>
                {result.explanation}
              </p>
            )}
          </section>
        );
      })}

      {error && <p role="alert" className="text-red-300">{error}</p>}

      {!results ? (
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            disabled={!allAnswered || busy}
            onClick={() => void submitAnswers()}
            className="min-h-12 w-full sm:w-auto rounded-lg bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            {busy ? "Marking…" : "Submit attempt"}
          </button>
          <p className="text-sm text-slate-400">
            {allAnswered ? "All questions answered." : `${Object.keys(answers).length}/${questions.length} answered — answer every question to submit.`}
          </p>
        </div>
      ) : (
          <div className="space-y-5 rounded-xl border border-gold/30 bg-gradient-to-r from-gold/30 via-slate-900 to-slate-900 p-6">
          <div className="text-3xl font-serif font-bold text-gold">
            {score}/{maxScore} marks
          </div>
          <p className="text-sm text-slate-300">
            {score !== null && maxScore !== null && maxScore > 0
              ? `${Math.round((score / maxScore) * 100)}% · ${mode === "timed" ? "timed attempt" : "open practice"}`
              : ""}
          </p>
          {reviewedCount > 0 && (
            <p className="text-sm text-gold-text">
              {reviewedCount} question{reviewedCount === 1 ? "" : "s"} marked for review.
            </p>
          )}
          <p className="text-sm text-slate-400">
            {saved
              ? "Attempt saved to your account — visible in the marking scheme review."
              : "Sign in to save attempts and track your progress over time."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={`${backUrl}/review`} className="rounded-lg bg-primary px-5 py-3 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              Review marking scheme
            </Link>
            <Link href={backUrl} className="rounded-lg border border-slate-700 px-5 py-3 font-semibold text-slate-200 hover:border-slate-500">
              Back to paper
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
