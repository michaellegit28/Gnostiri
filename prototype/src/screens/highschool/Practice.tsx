import { useMemo, useState } from "react";
import { ArrowRight, Flag, RotateCcw, Zap } from "lucide-react";
import type { Question } from "../../data/types";
import { SPRINT } from "../../data/highschool";
import { HS_QUESTIONS } from "../../data/questions";
import { usePageTitle, useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, plural } from "../../lib/utils";
import { SearchField, Segmented, Switch } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { QuestionCard } from "../../components/QuestionCard";
import { Badge, Button, Countdown, EmptyState, Meridian } from "../../components/ui";

/* ── High School · Practice ────────────────────────────────────────────────
   Two ways to practise: a timed sprint at examination pace, and a shelf of
   every question to browse by subject, examination or flag.                  */

function interleave(lists: Question[][]): Question[] {
  const out: Question[] = [];
  const longest = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) for (const list of lists) if (list[i]) out.push(list[i]);
  return out;
}

export function Practice() {
  usePageTitle("Practice");
  const route = useRoute();
  const [mode, setMode] = useState<"browse" | "sprint">(route.query.get("mode") === "sprint" ? "sprint" : "browse");

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">High School · Free practice</p>
        <h1 className="text-display-lg text-ink">Practice</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Every question is free, with the full working shown the moment you answer. Nothing is locked behind a subscription.
        </p>
        <Segmented
          className="mt-5"
          label="Practice mode"
          value={mode}
          onChange={setMode}
          items={[
            { value: "browse", label: "Browse" },
            { value: "sprint", label: "Sprint" },
          ]}
        />
      </header>

      {mode === "sprint" ? <Sprint /> : <Browse />}
    </div>
  );
}

/* ── Sprint ─────────────────────────────────────────────────────────────── */

function Sprint() {
  const { state, recordSprint } = useStore();
  const [phase, setPhase] = useState<"intro" | "run" | "done">("intro");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [skipped, setSkipped] = useState<string[]>([]);

  const questions = useMemo(() => {
    const bySubject = SPRINT.subjects.map((subject) => HS_QUESTIONS.filter((q) => q.subject === subject));
    return interleave(bySubject).slice(0, SPRINT.questions);
  }, []);

  const current = questions[index];
  const answered = answers[current?.id ?? ""] !== undefined;
  const score = questions.filter((q) => answers[q.id] === q.answer).length;

  const finish = () => {
    setPhase("done");
    recordSprint(score);
  };

  const next = () => {
    if (index < questions.length - 1) setIndex((i) => i + 1);
    else finish();
  };

  if (phase === "intro") {
    return (
      <section className="plate max-w-measure p-5 @tablet:p-6" aria-labelledby="sprint-intro">
        <p className="eyebrow">
          {SPRINT.questions} questions · {SPRINT.minutes} minutes
        </p>
        <h2 id="sprint-intro" className="mt-1.5 text-display-md text-ink">
          {SPRINT.subjects.join(" and ")} sprint
        </h2>
        <ul className="mt-4 space-y-2 text-body-sm text-muted">
          <li>The clock runs from the first question and does not pause.</li>
          <li>You can skip a question and come back to it at the end.</li>
          <li>Every answer is explained straight away, so a wrong answer is still worth something.</li>
        </ul>
        {state.sprintBest > 0 && (
          <p className="mt-4 font-mono text-caption text-subtle">Your best: {state.sprintBest} of {SPRINT.questions}</p>
        )}
        <Button className="mt-5" onClick={() => setPhase("run")} icon={Zap}>
          Begin sprint
        </Button>
      </section>
    );
  }

  if (phase === "done") {
    const missed = questions.filter((q) => answers[q.id] !== q.answer);
    return (
      <div className="mx-auto max-w-measure animate-fade-up">
        <header className="mb-6">
          <p className="eyebrow mb-2">Sprint complete</p>
          <h2 className="text-display-lg text-ink">
            {score} of {questions.length} correct
          </h2>
          <p className="mt-2 text-body text-muted">
            {skipped.length > 0 ? `${skipped.length} skipped. ` : ""}
            {score > state.sprintBest ? "That is a new best." : `Your best is ${state.sprintBest}.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setAnswers({});
                setSkipped([]);
                setIndex(0);
                setPhase("run");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Run it again
            </Button>
          </div>
        </header>

        <h3 className="mb-3 text-title text-ink">
          {missed.length === 0 ? "Every answer, confirmed" : `Review: ${plural(missed.length, "question")} to revisit`}
        </h3>
        <ol className="space-y-4">
          {(missed.length === 0 ? questions : missed).map((q, i) => (
            <li key={q.id}>
              <QuestionCard question={q} index={i + 1} total={missed.length || questions.length} chosen={answers[q.id]} reveal />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-measure">
      <div className="plate mb-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">
            Question {index + 1} of {questions.length}
          </p>
          <Countdown seconds={SPRINT.minutes * 60} onDone={finish} announceAt={[120, 60, 10]} className="font-mono text-body font-medium text-ink" />
        </div>
        <Meridian value={((index + (answered ? 1 : 0)) / questions.length) * 100} size="sm" className="mt-3" />
      </div>

      <QuestionCard
        question={current}
        chosen={answers[current.id]}
        onChoose={(n) => setAnswers((prev) => ({ ...prev, [current.id]: n }))}
        reveal={answered}
        flagged={state.flagged.includes(current.id)}
      />

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={answered}
          onClick={() => {
            setSkipped((prev) => [...prev, current.id]);
            next();
          }}
        >
          Skip
        </Button>
        <Button size="sm" disabled={!answered} onClick={next} iconRight={ArrowRight}>
          {index < questions.length - 1 ? "Next question" : "Finish sprint"}
        </Button>
      </div>
    </div>
  );
}

/* ── Browse ─────────────────────────────────────────────────────────────── */

function Browse() {
  const { state, toggle } = useStore();
  const [subject, setSubject] = useState("all");
  const [exam, setExam] = useState("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<Record<string, number>>({});

  const subjects = useMemo(() => Array.from(new Set(HS_QUESTIONS.map((q) => q.subject))), []);
  const exams = useMemo(() => Array.from(new Set(HS_QUESTIONS.map((q) => q.exam).filter((e): e is string => Boolean(e)))), []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HS_QUESTIONS.filter((item) => {
      if (subject !== "all" && item.subject !== subject) return false;
      if (exam !== "all" && item.exam !== exam) return false;
      if (flaggedOnly && !state.flagged.includes(item.id)) return false;
      if (q && !`${item.stem} ${item.topic} ${item.subject}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subject, exam, flaggedOnly, query, state.flagged]);

  const chip = (key: string, label: string, active: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
        active ? "border-accent bg-wash-selected font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {label}
    </button>
  );

  return (
    <DataStates
      loading={<PageSkeleton rows={3} />}
      empty={
        <EmptyState
          icon={Flag}
          title="No questions yet"
          description="The question bank for your subjects will appear here."
        />
      }
    >
      <div className="mb-6 max-w-measure space-y-4">
        <SearchField value={query} onChange={setQuery} placeholder="Search by topic or wording" label="Search questions" />
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Subject">
          {chip("all-subjects", "All subjects", subject === "all", () => setSubject("all"))}
          {subjects.map((s) => chip(`subject-${s}`, s, subject === s, () => setSubject(s)))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Examination">
          {chip("all-exams", "All exams", exam === "all", () => setExam("all"))}
          {exams.map((e) => chip(`exam-${e}`, e, exam === e, () => setExam(e)))}
        </div>
        <Switch
          checked={flaggedOnly}
          onChange={setFlaggedOnly}
          label="Flagged only"
          description={`${state.flagged.length} flagged for review.`}
        />
      </div>

      <p className="mb-3 flex flex-wrap items-center gap-3 text-caption text-subtle" aria-live="polite">
        {plural(results.length, "question")}
        {Object.keys(chosen).length > 0 && (
          <button type="button" onClick={() => setChosen({})} className="text-link hover:underline">
            Clear my answers
          </button>
        )}
      </p>

      {results.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No matches"
          description="Nothing matches those filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSubject("all");
                setExam("all");
                setFlaggedOnly(false);
                setQuery("");
              }}
              className="text-body-sm text-link hover:underline"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <ol className="max-w-measure space-y-4">
          {results.map((q, i) => (
            <li key={q.id}>
              <QuestionCard
                question={q}
                index={i + 1}
                total={results.length}
                chosen={chosen[q.id]}
                onChoose={(n) => setChosen((prev) => ({ ...prev, [q.id]: n }))}
                reveal={chosen[q.id] !== undefined}
                flagged={state.flagged.includes(q.id)}
                onFlag={() => toggle("flagged", q.id, state.flagged.includes(q.id) ? "Flag removed" : "Flagged for review")}
              />
            </li>
          ))}
        </ol>
      )}

      {state.flagged.length > 0 && (
        <p className="mt-6 max-w-measure text-caption text-subtle">
          <Badge tone="gold">{state.flagged.length} flagged</Badge> Flagged questions stay here until you unflag them.
        </p>
      )}
    </DataStates>
  );
}
