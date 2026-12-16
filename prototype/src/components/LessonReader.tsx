import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Clock } from "lucide-react";
import type { Lesson } from "../data/types";
import { getQuestions } from "../data/questions";
import { Link, usePageTitle } from "../lib/router";
import { cn, plural } from "../lib/utils";
import { Blocks } from "./Blocks";
import { QuestionCard } from "./QuestionCard";
import { Inline } from "./Rich";
import { TutorPromptCard } from "./tutor/TutorPanel";
import { Badge, Button } from "./ui";

/* ─────────────────────────────────────────────────────────────────────────────
   LESSON READER
   One reading experience for course lessons and Discovery topics: a progress
   hairline, the text, the key terms, a check for understanding and a way
   forward. What differs between the two destinations is the breadcrumb and
   the list of siblings, which the caller supplies.
   ──────────────────────────────────────────────────────────────────────────── */

type Sibling = { id: string; title: string; minutes: number };

export function LessonReader({
  eyebrow,
  lesson,
  siblings,
  pathFor,
  backTo,
  backLabel,
  done,
  onToggleDone,
  tutorPrompts,
  aside,
  siblingLabel = "course",
}: {
  eyebrow: string;
  lesson: Lesson;
  /** Every lesson in this course or topic, in order. */
  siblings: Sibling[];
  pathFor: (id: string) => string;
  backTo: string;
  backLabel: string;
  done: boolean;
  onToggleDone: () => void;
  tutorPrompts: string[];
  aside?: React.ReactNode;
  /** What the list of sibling lessons is called: "course" or "topic". */
  siblingLabel?: "course" | "topic";
}) {
  usePageTitle(lesson.title);
  const [progress, setProgress] = useState(0);
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const checks = getQuestions(lesson.check);
  const position = siblings.findIndex((s) => s.id === lesson.id);
  const prev = position > 0 ? siblings[position - 1] : null;
  const next = position >= 0 && position < siblings.length - 1 ? siblings[position + 1] : null;

  // Reading progress follows the scroll of the reading region, not the window.
  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    const update = () => {
      const range = main.scrollHeight - main.clientHeight;
      setProgress(range > 0 ? Math.min(1, Math.max(0, main.scrollTop / range)) : 0);
    };
    update();
    main.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      main.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [lesson.id]);

  return (
    <div>
      <div className="sticky top-0 z-rail -mx-4 mb-3 h-0.5 @tablet:-mx-6 @laptop:-mx-8" aria-hidden>
        <div className="h-full bg-accent transition-[width] duration-micro" style={{ width: `${progress * 100}%` }} />
      </div>

      <Link
        to={backTo}
        className="mb-4 inline-flex min-h-[36px] items-center gap-1.5 text-body-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {backLabel}
      </Link>

      <header className="mb-8 max-w-measure">
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="text-display-lg text-ink">{lesson.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-subtle">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {plural(lesson.minutes, "minute")}
          </span>
          {position >= 0 && (
            <span>
              Lesson {position + 1} of {siblings.length}
            </span>
          )}
          {done && <Badge tone="success">Completed</Badge>}
        </p>
        <p className="mt-4 text-body-lg text-muted">{lesson.summary}</p>
      </header>

      <div className="grid gap-10 @laptop:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 max-w-measure">
          <Blocks blocks={lesson.body} />

          {lesson.keyTerms.length > 0 && (
            <section className="mt-10" aria-labelledby="key-terms">
              <h2 id="key-terms" className="mb-3 text-title text-ink">
                Key terms
              </h2>
              <dl className="divide-y divide-line rounded-sm border border-line bg-surface">
                {lesson.keyTerms.map((t) => (
                  <div key={t.term} className="p-4">
                    <dt className="text-body-sm font-semibold text-ink">{t.term}</dt>
                    <dd className="mt-1 text-body-sm text-muted">
                      <Inline text={t.def} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {checks.length > 0 && (
            <section className="mt-10" aria-labelledby="check">
              <h2 id="check" className="mb-1 text-title text-ink">
                Check your understanding
              </h2>
              <p className="mb-4 text-body-sm text-muted">
                {plural(checks.length, "question")}. Choose an answer to see why it is right.
              </p>
              <ol className="space-y-4">
                {checks.map((q, i) => (
                  <li key={q.id}>
                    <QuestionCard
                      question={q}
                      index={i + 1}
                      total={checks.length}
                      chosen={chosen[q.id]}
                      onChoose={(n) => setChosen((prev) => ({ ...prev, [q.id]: n }))}
                      reveal={chosen[q.id] !== undefined}
                    />
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <Button variant={done ? "secondary" : "primary"} onClick={onToggleDone} aria-pressed={done}>
              {done ? <CheckCircle2 className="h-4 w-4 text-success-text" aria-hidden /> : <Circle className="h-4 w-4" aria-hidden />}
              {done ? "Completed" : "Mark as complete"}
            </Button>
            <span className="text-caption text-subtle">Your progress is saved on this device.</span>
          </div>

          <nav aria-label="Lesson navigation" className="mt-6 grid gap-3 @tablet:grid-cols-2">
            {prev ? (
              <Link to={pathFor(prev.id)} className="plate plate-interactive block p-4">
                <span className="flex items-center gap-1 text-caption text-subtle">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                  Previous
                </span>
                <span className="mt-1 block text-body-sm font-medium text-ink">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={pathFor(next.id)} className="plate plate-interactive block p-4 @tablet:text-right">
                <span className="flex items-center gap-1 text-caption text-subtle @tablet:justify-end">
                  Next
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
                <span className="mt-1 block text-body-sm font-medium text-ink">{next.title}</span>
              </Link>
            )}
          </nav>
        </div>

        <aside className="min-w-0 space-y-4 @laptop:sticky @laptop:top-6 @laptop:h-fit">
          <TutorPromptCard
            title="Ask about this lesson"
            detail="The Tutor has read this page and can explain, quiz or question you."
            prompts={tutorPrompts}
          />

          <section className="plate p-4" aria-labelledby="siblings">
            <h2 id="siblings" className="eyebrow mb-3">
              In this {siblingLabel}
            </h2>
            <ol className="space-y-1">
              {siblings.map((s) => {
                const active = s.id === lesson.id;
                return (
                  <li key={s.id}>
                    <Link
                      to={pathFor(s.id)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xs px-2 py-2 text-body-sm transition-colors duration-fast",
                        active ? "bg-wash-selected font-medium text-ink" : "text-muted hover:bg-wash-hover hover:text-ink",
                      )}
                    >
                      <Check className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-accent-text" : "text-transparent")} aria-hidden />
                      <span className="min-w-0 flex-1">{s.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-subtle">{s.minutes}m</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          {aside}
        </aside>
      </div>
    </div>
  );
}
