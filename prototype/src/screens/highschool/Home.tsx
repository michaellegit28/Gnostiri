import { useState } from "react";
import { ArrowRight, Calendar, Trophy, Zap } from "lucide-react";
import { CUPS, EXAMS, MOCK_HISTORY, READINESS, SPRINT, tierFor } from "../../data/highschool";
import { getQuestion } from "../../data/questions";
import { USER } from "../../data/user";
import { Link, usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { daysUntil, fmtInt, nextAnnual, plural } from "../../lib/utils";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { QuestionCard } from "../../components/QuestionCard";
import { useAskTutor } from "../../components/tutor/useAskTutor";
import { Badge, Button, EmptyState, Meridian, SectionHeader, Sparkline } from "../../components/ui";

/* ── High School · Home ────────────────────────────────────────────────────
   Built around one date: the examination. Everything here either raises the
   score (practice, mocks, readiness) or keeps the student in the competition
   (the league).                                                               */

export function HSHome() {
  usePageTitle("High School");
  const { state } = useStore();
  const ask = useAskTutor();
  const [chosen, setChosen] = useState<number | undefined>();

  const jamb = EXAMS[0];
  const days = daysUntil(nextAnnual(jamb.month, jamb.day));
  const composite = Math.round(READINESS.reduce((n, r) => n + r.score, 0) / READINESS.length);
  const target = Math.round(READINESS.reduce((n, r) => n + r.target, 0) / READINESS.length);
  const tier = tierFor(state.points);
  const qotd = getQuestion(SPRINT.questionOfTheDay);
  const nextCup = CUPS[0];

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">
          High School · {USER.highschool.klass} {USER.highschool.track} · {USER.highschool.exam} · {USER.highschool.target}
        </p>
        <div className="flex flex-col gap-3 @tablet:flex-row @tablet:items-end @tablet:justify-between">
          <div className="min-w-0">
            <h1 className="text-display-lg text-ink">
              {jamb.name} in {plural(days, "day")}
            </h1>
            <p className="mt-2 max-w-measure text-body text-muted">
              Your mock composite is {composite}, against your own target of {target}. English and Chemistry are where the marks are.
            </p>
          </div>
          <Badge tone="accent" className="self-start @tablet:self-auto">
            Composite {composite} / {target}
          </Badge>
        </div>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={Zap}
            title="No practice yet"
            description="Take a short sprint and your readiness by subject will appear here."
            action={
              <Button to="/highschool/practice" variant="secondary">
                Start practising
              </Button>
            }
          />
        }
      >
        <div className="grid gap-8 @laptop:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            <section className="plate p-5 @tablet:p-6" aria-labelledby="sprint-title">
              <p className="eyebrow">
                {SPRINT.title} · {SPRINT.questions} questions · {SPRINT.minutes} minutes
              </p>
              <h2 id="sprint-title" className="mt-1.5 text-display-md text-ink">
                {SPRINT.subjects.join(" and ")}
              </h2>
              <p className="mt-2 max-w-measure text-body text-muted">
                A short, mixed set at examination pace. Every wrong answer comes with the working, which is where the marks come from.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button to="/highschool/practice?mode=sprint" iconRight={ArrowRight}>
                  Start sprint
                </Button>
                <Button to="/highschool/practice" variant="secondary">
                  Browse questions
                </Button>
                {state.sprintBest > 0 && (
                  <span className="self-center font-mono text-caption text-subtle">Best: {state.sprintBest}/10</span>
                )}
              </div>
            </section>

            {qotd && (
              <section aria-labelledby="qotd">
                <SectionHeader id="qotd" title="Question of the day" description="One question, every day, free." />
                <QuestionCard
                  question={qotd}
                  chosen={chosen}
                  onChoose={setChosen}
                  reveal={chosen !== undefined}
                  flagged={state.flagged.includes(qotd.id)}
                />
              </section>
            )}

            <section aria-labelledby="readiness">
              <SectionHeader
                id="readiness"
                title="Readiness by subject"
                description="The bar is your last mock; the gold tick is your target."
                action={
                  <Button variant="ghost" size="sm" onClick={() => ask("How do I improve my weakest subject?")}>
                    Ask how to improve
                  </Button>
                }
              />
              <ul className="space-y-4">
                {READINESS.map((r) => (
                  <li key={r.key} className="plate p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-body font-medium text-ink">{r.name}</h3>
                      <p className="font-mono text-body-sm text-ink">
                        {r.score}
                        <span className="text-subtle"> / {r.target}</span>
                        <span className="ml-2 text-caption text-success-text">+{r.delta}</span>
                      </p>
                    </div>
                    <Meridian
                      value={r.score}
                      target={r.target}
                      color={`rgb(var(--subj-${r.key}))`}
                      label={`${r.name}: ${r.score} out of a target of ${r.target}`}
                      className="mt-3"
                    />
                    <p className="mt-2 text-caption text-muted">
                      {r.score >= r.target
                        ? "At target. Keep it warm with mixed sprints."
                        : `${r.target - r.score} marks to target`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="min-w-0 space-y-4">
            <section className="plate p-4" aria-labelledby="mock-title">
              <h2 id="mock-title" className="eyebrow mb-3">
                Mock sittings
              </h2>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-mono-lg text-ink">{MOCK_HISTORY[MOCK_HISTORY.length - 1].score}%</p>
                  <p className="text-caption text-muted">Last mock, up {MOCK_HISTORY[MOCK_HISTORY.length - 1].score - MOCK_HISTORY[0].score} since the first</p>
                </div>
                <Sparkline
                  values={MOCK_HISTORY.map((m) => m.score)}
                  label={`Mock scores: ${MOCK_HISTORY.map((m) => m.score).join(", ")}`}
                  color="rgb(var(--accent))"
                />
              </div>
              <Button to="/highschool/mock" variant="secondary" size="sm" block className="mt-4">
                Sit a mock
              </Button>
            </section>

            <section className="plate p-4" aria-labelledby="league-title">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="league-title" className="eyebrow">
                  League
                </h2>
                <Trophy className="h-4 w-4 text-gold-text" aria-hidden />
              </div>
              <p className="text-title text-ink">{tier.current.name}</p>
              <p className="mt-0.5 font-mono text-body-sm text-muted">
                {fmtInt(state.points)} pts{tier.next ? ` · ${fmtInt(tier.toNext)} to ${tier.next.name}` : ""}
              </p>
              <Meridian value={tier.within * 100} color="rgb(var(--gold))" size="sm" className="mt-3" />
              <p className="mt-3 text-body-sm text-muted">
                {nextCup.name} starts in {nextCup.startsInMin} minutes.
              </p>
              <Link to="/highschool/league" className="mt-2 inline-flex items-center gap-1 text-body-sm text-link hover:underline">
                Open the league
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </section>

            <section className="plate p-4" aria-labelledby="exams-title">
              <h2 id="exams-title" className="eyebrow mb-3">
                Examination dates
              </h2>
              <ul className="space-y-2.5">
                {EXAMS.map((exam) => {
                  const left = daysUntil(nextAnnual(exam.month, exam.day));
                  return (
                    <li key={exam.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-body-sm font-medium text-ink">{exam.name}</p>
                        <p className="flex items-center gap-1 text-caption text-subtle">
                          <Calendar className="h-3 w-3" aria-hidden />
                          {nextAnnual(exam.month, exam.day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-caption text-muted">{left}d</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        </div>
      </DataStates>
    </div>
  );
}
