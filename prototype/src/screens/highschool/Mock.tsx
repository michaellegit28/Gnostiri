import { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { EXAMS } from "../../data/highschool";
import { HS_QUESTIONS } from "../../data/questions";
import { usePageTitle } from "../../lib/router";
import { cn, plural } from "../../lib/utils";
import { Segmented } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { Sitting } from "../../components/Sitting";
import { Badge, Button, EmptyState } from "../../components/ui";

/* ── High School · Mock examination ────────────────────────────────────────
   A full sitting under examination conditions: choose the examination, sit
   against the clock, then read every answer with its explanation.           */

const SECONDS_PER_QUESTION = 72;

export function Mock() {
  usePageTitle("Mock exam");
  const [started, setStarted] = useState(false);
  const [examId, setExamId] = useState(EXAMS[0].id);
  const [count, setCount] = useState(10);

  const exam = EXAMS.find((e) => e.id === examId) ?? EXAMS[0];
  const available = useMemo(() => HS_QUESTIONS.filter((q) => exam.subjects.includes(q.subject)), [exam]);
  const questions = available.slice(0, count);
  const seconds = count * SECONDS_PER_QUESTION;

  if (started) {
    return (
      <Sitting
        title={`${exam.name} mock`}
        subtitle={`${plural(count, "question")} · ${exam.mode}`}
        questions={questions}
        seconds={seconds}
        onExit={() => setStarted(false)}
      />
    );
  }

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">High School · Free mock sittings</p>
        <h1 className="text-display-lg text-ink">Mock exam</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          The same conditions as the examination: a clock that does not pause, no hints while you work, and a full explanation of every answer afterwards.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={FileText}
            title="No mock papers yet"
            description="Pick an examination and a paper appears here."
          />
        }
      >
        <div className="space-y-8">
          <fieldset>
            <legend className="eyebrow mb-3">Examination</legend>
            <div className="grid gap-3 @tablet:grid-cols-2">
              {EXAMS.map((item) => {
                const active = item.id === examId;
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition-colors duration-fast",
                      active ? "border-accent bg-wash-selected" : "border-line bg-surface hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="exam"
                      className="mt-1 h-4 w-4 accent-[rgb(var(--accent))]"
                      checked={active}
                      onChange={() => {
                        setExamId(item.id);
                        if (HS_QUESTIONS.filter((q) => item.subjects.includes(q.subject)).length < count) setCount(10);
                      }}
                    />
                    <span className="min-w-0">
                      <span className="block text-body font-semibold text-ink">{item.name}</span>
                      <span className="mt-0.5 block text-body-sm text-muted">{item.full}</span>
                      <span className="mt-1 block text-caption text-subtle">{item.mode}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <p className="eyebrow mb-3" id="count-label">
              Length
            </p>
            <Segmented
              label="Number of questions"
              value={String(count)}
              onChange={(value) => setCount(Number(value))}
              items={[
                { value: "10", label: "10 questions" },
                { value: "20", label: "20 questions" },
              ]}
            />
            {available.length < 20 && count === 20 && (
              <p className="mt-2 text-caption text-warning-text">
                This prototype holds {available.length} questions for {exam.name}; the paper will use all of them.
              </p>
            )}
          </div>

          <section className="plate p-5" aria-labelledby="paper">
            <h2 id="paper" className="text-title text-ink">
              Your paper
            </h2>
            <p className="mt-1 text-body-sm text-muted">
              {plural(questions.length, "question")} · {Math.round(seconds / 60)} minutes · {exam.subjects.join(", ")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {exam.subjects.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
            <Button className="mt-5" onClick={() => setStarted(true)}>
              Begin mock
            </Button>
          </section>
        </div>
      </DataStates>
    </div>
  );
}
