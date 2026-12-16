"use client";

import { Bookmark } from "lucide-react";

// MarkForReviewButton — ONE control for ONE question.
//
// Not one per option. The flag belongs to the question, so it sits beside the
// question's options, never beside each option: four duplicated buttons for the
// same action is a dead giveaway that the mark was bolted on to the answer
// surface.
//
// The icon is the same Bookmark the navigator and the CBT runner use, so the
// symbol means one thing everywhere on the exam surface. The control is never
// colour-only: aria-pressed plus the label carries the state, and the title
// repeats it for pointer users.

type MarkForReviewButtonProps = {
  questionNumber?: number;
  marked: boolean;
  onToggle: () => void;
  className?: string;
};

export default function MarkForReviewButton({
  questionNumber,
  marked,
  onToggle,
  className = "",
}: MarkForReviewButtonProps) {
  const where = questionNumber ? `question ${questionNumber}` : "this question";
  const label = marked
    ? `Remove the review mark from ${where}`
    : `Mark ${where} for review`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={marked}
      aria-label={label}
      title={marked ? "Marked for review" : "Mark for review"}
      className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        marked
          ? "border-gold/60 bg-gold/15 text-gold-text"
          : "border-line bg-surface text-muted hover:border-slate-500 hover:text-slate-100"
      } ${className}`}
    >
      <Bookmark
        aria-hidden="true"
        className="h-5 w-5"
        fill={marked ? "currentColor" : "none"}
      />
    </button>
  );
}