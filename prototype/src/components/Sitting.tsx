import { useState } from "react";
import { ArrowLeft, ArrowRight, Flag, Send } from "lucide-react";
import type { Question } from "../data/types";
import { announce } from "../lib/a11y";
import { cn, fmtClock } from "../lib/utils";
import { Dialog } from "./overlay";
import { Options } from "./QuestionCard";
import { Inline } from "./Rich";
import { Badge, Button, Countdown, Meridian, Ring } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   SITTING
   A timed examination: one question at a time, a question palette, flags, a
   countdown, a submit step that names what is unanswered, and a review that
   shows every answer with its explanation. Mock exams and exam halls are the
   same component with different papers.
   ──────────────────────────────────────────────────────────────────────────── */

export type SittingResult = {
  answers: Record<string, number>;
  correct: number;
  total: number;
  secondsUsed: number;
};

export function Sitting({
  title,
  subtitle,
  questions,
  seconds,
  onExit,
  onFinish,
  finishLabel = "Submit paper",
}: {
  title: string;
  subtitle: string;
  questions: Question[];
  seconds: number;
  /** Called when the student leaves, from the review or by choice. */
  onExit: () => void;
  onFinish?: (result: SittingResult) => void;
  finishLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<null | "unanswered" | "leave">(null);
  const [result, setResult] = useState<SittingResult | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const current = questions[index];
  const answeredCount = Object.keys(answers).length;
  const unanswered = questions.length - answeredCount;

  const finish = () => {
    const correct = questions.filter((q) => answers[q.id] === q.answer).length;
    const r: SittingResult = {
      answers,
      correct,
      total: questions.length,
      secondsUsed: Math.min(seconds, Math.round((Date.now() - startedAt) / 1000)),
    };
    setResult(r);
    setConfirm(null);
    announce(`Paper submitted. ${correct} of ${questions.length} correct.`);
    onFinish?.(r);
  };

  const restart = () => {
    setAnswers({});
    setFlagged([]);
    setIndex(0);
    setResult(null);
    setStartedAt(Date.now());
  };

  if (result) {
    const pct = Math.round((result.correct / result.total) * 100);
    return (
      <div className="animate-fade-up">
        <header className="mb-6">
          <p className="eyebrow mb-2">{title} · result</p>
          <h1 className="text-display-lg text-ink">
            {result.correct} of {result.total} correct
          </h1>
          <p className="mt-2 text-body text-muted">
            {pct}% · {fmtClock(result.secondsUsed)} used · {result.total - result.correct} to review
          </p>
        </header>

        <div className="mb-8 grid gap-4 @tablet:grid-cols-3">
          <div className="plate flex items-center gap-4 p-4">
            <Ring value={result.correct / result.total} size={72} label={`${pct}% correct`}>
              <span className="font-mono text-body font-semibold text-ink">{pct}%</span>
            </Ring>
            <div>
              <p className="text-body-sm font-medium text-ink">Score</p>
              <p className="text-caption text-muted">
                {result.correct} right, {result.total - result.correct} wrong or blank
              </p>
            </div>
          </div>
          <div className="plate p-4">
            <p className="eyebrow">Time used</p>
            <p className="mt-1 font-mono text-mono-lg text-ink">{fmtClock(result.secondsUsed)}</p>
            <p className="text-caption text-muted">of {fmtClock(seconds)} allowed</p>
          </div>
          <div className="plate flex flex-col justify-between gap-3 p-4">
            <p className="text-body-sm text-muted">Every answer is shown below with the reason it is right.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={restart}>
                Sit again
              </Button>
              <Button size="sm" onClick={onExit}>
                Done
              </Button>
            </div>
          </div>
        </div>

        <h2 className="mb-4 text-title text-ink">Review</h2>
        <ol className="space-y-4">
          {questions.map((q, i) => {
            const chosen = result.answers[q.id];
            const right = chosen === q.answer;
            return (
              <li key={q.id}>
                <article className="plate p-4 @tablet:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="eyebrow">
                      {i + 1} · {q.subject} · {q.topic}
                    </p>
                    <Badge tone={chosen === undefined ? "neutral" : right ? "success" : "danger"}>
                      {chosen === undefined ? "Not answered" : right ? "Correct" : "Wrong"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-body-lg text-ink">
                    <Inline text={q.stem} />
                  </p>
                  <Options question={q} chosen={chosen} reveal />
                  <p className="mt-4 border-t border-line pt-3 text-body-sm text-muted">
                    <Inline text={q.explanation} />
                  </p>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const toggleFlag = (id: string) =>
    setFlagged((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div>
      <header className="plate mb-4 p-4 @tablet:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">{subtitle}</p>
            <h1 className="mt-1 text-title text-ink">{title}</h1>
          </div>
          <div className="text-right">
            <p className="eyebrow">Time left</p>
            <Countdown seconds={seconds} onDone={finish} announceAt={[300, 60, 10]} className="text-mono-lg font-medium text-ink" />
          </div>
        </div>
        <div className="mt-4">
          <Meridian value={(answeredCount / questions.length) * 100} label={`${answeredCount} of ${questions.length} answered`} />
          <p className="mt-2 text-caption text-muted">
            {answeredCount} of {questions.length} answered
            {flagged.length > 0 ? ` · ${flagged.length} flagged` : ""}
          </p>
        </div>
      </header>

      <div className="grid gap-4 @laptop:grid-cols-[minmax(0,1fr)_15rem]">
        <article className="plate p-4 @tablet:p-5" aria-label={`Question ${index + 1} of ${questions.length}`}>
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">
              Question {index + 1} of {questions.length} · {current.subject} · {current.topic}
            </p>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={flagged.includes(current.id)}
              onClick={() => toggleFlag(current.id)}
              className={cn(flagged.includes(current.id) && "text-gold-text")}
            >
              <Flag className="h-4 w-4" aria-hidden />
              {flagged.includes(current.id) ? "Flagged" : "Flag"}
            </Button>
          </div>
          <p className="mt-3 text-body-lg text-ink">
            <Inline text={current.stem} />
          </p>
          <Options
            question={current}
            chosen={answers[current.id]}
            onChoose={(i) => setAnswers((prev) => ({ ...prev, [current.id]: i }))}
          />
          <div className="mt-6 flex items-center justify-between gap-2 border-t border-line pt-4">
            <Button variant="secondary" size="sm" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Previous
            </Button>
            {index < questions.length - 1 ? (
              <Button size="sm" onClick={() => setIndex((i) => i + 1)}>
                Next
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            ) : (
              <Button size="sm" onClick={() => (unanswered > 0 ? setConfirm("unanswered") : finish())}>
                <Send className="h-4 w-4" aria-hidden />
                {finishLabel}
              </Button>
            )}
          </div>
        </article>

        <nav aria-label="Questions" className="plate h-fit p-4">
          <p className="eyebrow mb-3">Questions</p>
          <ol className="grid grid-cols-5 gap-2 @laptop:grid-cols-4">
            {questions.map((q, i) => {
              const answered = answers[q.id] !== undefined;
              const isFlagged = flagged.includes(q.id);
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-current={i === index ? "true" : undefined}
                    aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${isFlagged ? ", flagged" : ""}`}
                    className={cn(
                      "grid h-10 w-full place-items-center rounded-xs border font-mono text-caption transition-colors duration-fast",
                      answered ? "border-accent/40 bg-accent/15 text-ink" : "border-line bg-surface-2 text-muted",
                      isFlagged && "border-gold",
                      i === index && "ring-2 ring-accent",
                    )}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <Button variant="secondary" size="sm" block className="mt-4" onClick={() => (unanswered > 0 ? setConfirm("unanswered") : finish())}>
            {finishLabel}
          </Button>
          <Button variant="ghost" size="sm" block className="mt-1" onClick={() => setConfirm("leave")}>
            Leave without submitting
          </Button>
        </nav>
      </div>

      {confirm === "unanswered" && (
        <Dialog
          title={`Submit with ${unanswered} unanswered?`}
          description="Unanswered questions are marked wrong. You can go back and finish them."
          onClose={() => setConfirm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Keep working
              </Button>
              <Button onClick={finish}>Submit anyway</Button>
            </>
          }
        >
          <p className="text-body-sm text-muted">
            Answered: {answeredCount} of {questions.length}. Flagged for review: {flagged.length}.
          </p>
        </Dialog>
      )}
      {confirm === "leave" && (
        <Dialog
          title="Leave this sitting?"
          description="Your answers will not be saved."
          onClose={() => setConfirm(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Stay
              </Button>
              <Button variant="danger" onClick={onExit}>
                Leave
              </Button>
            </>
          }
        >
          <p className="text-body-sm text-muted">The clock is still running.</p>
        </Dialog>
      )}
    </div>
  );
}
