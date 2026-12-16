import { useRef, type KeyboardEvent } from "react";
import { Flag } from "lucide-react";
import type { Question } from "../data/types";
import { cn } from "../lib/utils";
import { Inline } from "./Rich";
import { IconButton } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   QUESTION
   One question, four options, used everywhere a question appears: practice,
   mock sittings, exam halls, lesson checks and the Tutor's quiz card.
   Options are a radio group: one tab stop, arrow keys move and choose.
   ──────────────────────────────────────────────────────────────────────────── */

export const LETTERS = ["A", "B", "C", "D"] as const;

export function Options({
  question,
  chosen,
  onChoose,
  reveal = false,
  disabled = false,
}: {
  question: Question;
  /** Index of the chosen option, if any. */
  chosen: number | undefined;
  onChoose?: (index: number) => void;
  /** Show which option is right and why. */
  reveal?: boolean;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const locked = disabled || reveal || !onChoose;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = question.options.length - 1;
    let next = index;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else return;
    e.preventDefault();
    if (locked) {
      refs.current[next]?.focus();
      return;
    }
    onChoose?.(next);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={`Options for: ${question.stem}`} className="mt-4 space-y-2">
      {question.options.map((option, i) => {
        const isCorrect = i === question.answer;
        const isChosen = i === chosen;
        return (
          <button
            key={option}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isChosen}
            aria-disabled={locked || undefined}
            tabIndex={isChosen || (chosen === undefined && i === 0) ? 0 : -1}
            onClick={() => !locked && onChoose?.(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex w-full items-start gap-3 rounded-sm border px-3 py-2.5 text-left text-body transition-colors duration-fast",
              !reveal && !isChosen && "border-line bg-surface-2 hover:border-line-strong hover:bg-wash-hover",
              !reveal && isChosen && "border-accent bg-wash-selected text-ink",
              reveal && isCorrect && "border-success bg-success/10 text-ink",
              reveal && isChosen && !isCorrect && "border-danger bg-danger/10 text-ink",
              reveal && !isCorrect && !isChosen && "border-line bg-surface-2 opacity-60",
              locked && "cursor-default",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-caption",
                !reveal && isChosen && "border-accent bg-accent text-accent-on",
                !reveal && !isChosen && "border-line-strong text-muted",
                reveal && isCorrect && "border-success text-success-text",
                reveal && isChosen && !isCorrect && "border-danger text-danger-text",
                reveal && !isCorrect && !isChosen && "border-line-strong text-subtle",
              )}
              aria-hidden
            >
              {LETTERS[i]}
            </span>
            <span className="min-w-0 flex-1">
              <Inline text={option} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

const DIFFICULTY = ["", "Easy", "Medium", "Hard"];

export function QuestionCard({
  question,
  chosen,
  onChoose,
  reveal = false,
  flagged = false,
  onFlag,
  index,
  total,
  className,
}: {
  question: Question;
  chosen?: number;
  onChoose?: (index: number) => void;
  reveal?: boolean;
  flagged?: boolean;
  onFlag?: () => void;
  /** 1-based position, shown as "3 of 10". */
  index?: number;
  total?: number;
  className?: string;
}) {
  const correct = chosen === question.answer;
  return (
    <article className={cn("plate p-4 @tablet:p-5", className)} aria-label={`${question.subject}: ${question.topic}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">
          {index !== undefined && total !== undefined ? `${index} of ${total} · ` : ""}
          {question.subject} · {question.topic}
          {question.exam ? ` · ${question.exam}${question.year ? ` ${question.year}` : ""}` : ""}
          {` · ${DIFFICULTY[question.difficulty]}`}
        </p>
        {onFlag && (
          <IconButton
            label={flagged ? "Remove flag" : "Flag for review"}
            size="sm"
            aria-pressed={flagged}
            onClick={onFlag}
            className={cn("-mr-1 -mt-1", flagged && "text-gold-text")}
          >
            <Flag className="h-4 w-4" aria-hidden />
          </IconButton>
        )}
      </div>
      <p className="mt-2 text-body-lg text-ink">
        <Inline text={question.stem} />
      </p>
      <Options question={question} chosen={chosen} onChoose={onChoose} reveal={reveal} />
      {reveal && (
        <p className={cn("mt-4 border-t border-line pt-3 text-body-sm", correct ? "text-success-text" : "text-ink")}>
          <span className="font-semibold">
            {chosen === undefined ? `Answer: ${LETTERS[question.answer]}. ` : correct ? "Correct. " : "Not quite. "}
          </span>
          <span className="text-muted">
            <Inline text={question.explanation} />
          </span>
        </p>
      )}
    </article>
  );
}
