import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Award, Check, Flame, SkipForward, Trophy, Users, Zap, type LucideIcon } from "lucide-react";
import type { Cup, Question } from "../../data/types";
import { BRACKET, CUPS, CUP_TONE, STANDINGS, TIERS, tierFor } from "../../data/highschool";
import { HS_QUESTIONS } from "../../data/questions";
import { USER } from "../../data/user";
import { announce } from "../../lib/a11y";
import { usePageTitle, useRoute } from "../../lib/router";
import { useMotionOK, useStore } from "../../lib/store";
import { cn, fmtInt } from "../../lib/utils";
import { TabPanel, Tabs } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { QuestionCard } from "../../components/QuestionCard";
import { Badge, Button, Countdown, EmptyState, Meridian } from "../../components/ui";

/* ── High School · League ──────────────────────────────────────────────────
   Four competitions with different shapes: a sixty-second sprint, an adaptive
   paper, a knockout bracket and a season measured in days. One table.        */

const CUP_ICON: Record<Cup["id"], LucideIcon> = { speed: Zap, mastery: Award, bracket: Users, endurance: Flame };

function startsIn(min: number) {
  if (min < 60) return `${min} min`;
  if (min < 1_440) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  return "tomorrow";
}

export function League() {
  usePageTitle("League");
  const route = useRoute();
  const { state } = useStore();
  const [tab, setTab] = useState(route.query.get("tab") ?? "cups");
  const [playing, setPlaying] = useState<Cup | null>(null);

  if (playing) return <CupPlay cup={playing} onExit={() => setPlaying(null)} />;

  const tier = tierFor(state.points);
  const bracketCup = CUPS.find((c) => c.id === "bracket")!;

  return (
    <div>
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">High School · Competitions</p>
        <h1 className="text-display-lg text-ink">League</h1>
        <p className="mt-2 max-w-measure text-body text-muted">
          Free to enter. Points raise your tier; cups are where you earn them. Every competition is a different test, so they never feel like the same round twice.
        </p>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={Trophy}
            title="The season has not started"
            description="Cups appear here when the season opens."
          />
        }
      >
        <Tabs
          label="League sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: "cups", label: "Cups", count: CUPS.length },
            { id: "standings", label: "Standings", count: STANDINGS.length },
            { id: "bracket", label: "Bracket" },
          ]}
        />

        {tab === "cups" && (
          <TabPanel id="cups" className="pt-6">
            <section className="plate mb-6 p-5" aria-labelledby="tier-title">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Your tier</p>
                  <h2 id="tier-title" className="mt-1 text-display-md text-ink">
                    {tier.current.name}
                  </h2>
                </div>
                <p className="font-mono text-body-sm text-muted">
                  {fmtInt(state.points)} points{tier.next ? ` · ${fmtInt(tier.toNext)} to ${tier.next.name}` : ""}
                </p>
              </div>
              <Meridian
                value={tier.within * 100}
                color="rgb(var(--gold))"
                label={`${tier.current.name}: ${Math.round(tier.within * 100)}% of the way to ${tier.next?.name ?? "the top"}`}
                className="mt-4"
              />
              <ol className="mt-4 flex flex-wrap justify-between gap-x-3 gap-y-1" aria-label="Tiers">
                {TIERS.map((t, i) => (
                  <li key={t.name} className={cn("text-caption", i <= tier.index ? "font-medium text-ink" : "text-subtle")}>
                    {t.name}
                    {i === tier.index && <span className="sr-only"> (current)</span>}
                  </li>
                ))}
              </ol>
            </section>

            <ul className="grid gap-4 @tablet:grid-cols-2">
              {CUPS.map((cup) => {
                const Icon = CUP_ICON[cup.id];
                const tone = CUP_TONE[cup.id];
                return (
                  <li key={cup.id}>
                    <article className="plate flex h-full flex-col p-5">
                      <div className="flex items-start gap-3">
                        <span
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-sm"
                          style={{ color: tone, background: `color-mix(in srgb, ${tone} 16%, transparent)` }}
                        >
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="eyebrow">
                            {cup.format} · starts in {startsIn(cup.startsInMin)}
                          </p>
                          <h3 className="mt-1 text-title text-ink">{cup.name}</h3>
                          <p className="mt-1 text-body-sm text-muted">{cup.tagline}</p>
                        </div>
                      </div>
                      <ul className="mt-4 space-y-1.5 text-body-sm text-muted">
                        {cup.rules.map((rule) => (
                          <li key={rule} className="flex gap-2">
                            <span className="text-subtle" aria-hidden>
                              ·
                            </span>
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-caption text-subtle">{cup.prize}</p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        <span className="text-caption text-subtle">
                          {fmtInt(cup.entrants)} entrants
                          {state.bests[cup.id] !== undefined ? ` · your best ${state.bests[cup.id]}` : ""}
                        </span>
                        {cup.id === "endurance" ? (
                          <Button to="/highschool/practice" variant="secondary" size="sm">
                            Practise today
                          </Button>
                        ) : (
                          <Button size="sm" onClick={() => setPlaying(cup)}>
                            Play
                          </Button>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </TabPanel>
        )}

        {tab === "standings" && (
          <TabPanel id="standings" className="pt-6">
            <p className="mb-4 max-w-measure text-body-sm text-muted">
              This week’s table, by points earned in the last seven days. Your tier is based on your total, which is higher.
            </p>
            <div className="plate overflow-hidden">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Weekly league table</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="eyebrow px-4 py-3">
                      #
                    </th>
                    <th scope="col" className="eyebrow px-4 py-3">
                      Student
                    </th>
                    <th scope="col" className="eyebrow hidden px-4 py-3 @tablet:table-cell">
                      State
                    </th>
                    <th scope="col" className="eyebrow hidden px-4 py-3 @tablet:table-cell">
                      Tier
                    </th>
                    <th scope="col" className="eyebrow px-4 py-3 text-right">
                      Points
                    </th>
                    <th scope="col" className="eyebrow px-4 py-3 text-right">
                      Move
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {STANDINGS.map((row) => (
                    <tr key={row.rank} className={cn(row.you && "bg-wash-selected")}>
                      <td className="px-4 py-3 font-mono text-body-sm text-muted">{row.rank}</td>
                      <th scope="row" className="px-4 py-3 font-medium text-ink">
                        {row.name}
                        {row.you && (
                          <span className="ml-2 align-middle">
                            <Badge tone="accent">You</Badge>
                          </span>
                        )}
                      </th>
                      <td className="hidden px-4 py-3 text-body-sm text-muted @tablet:table-cell">{row.state}</td>
                      <td className="hidden px-4 py-3 text-body-sm text-muted @tablet:table-cell">{row.tier}</td>
                      <td className="px-4 py-3 text-right font-mono text-body-sm text-ink">{fmtInt(row.points)}</td>
                      <td
                        className={cn(
                          "px-4 py-3 text-right font-mono text-caption",
                          row.delta > 0 ? "text-success-text" : row.delta < 0 ? "text-danger-text" : "text-subtle",
                        )}
                      >
                        {row.delta > 0 ? `+${row.delta}` : row.delta < 0 ? row.delta : "–"}
                        <span className="sr-only">
                          {row.delta > 0 ? ` up ${row.delta}` : row.delta < 0 ? ` down ${-row.delta}` : " no change"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabPanel>
        )}

        {tab === "bracket" && (
          <TabPanel id="bracket" className="pt-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-measure text-body-sm text-muted">
                Cohort Bracket: eight students, three rounds. You are through to the semi-final.
              </p>
              <Button size="sm" onClick={() => setPlaying(bracketCup)}>
                Play your semi-final
              </Button>
            </div>
            <div className="grid gap-6 @tablet:grid-cols-3">
              {(
                [
                  { id: "qf", label: "Quarter-finals" },
                  { id: "sf", label: "Semi-finals" },
                  { id: "f", label: "Final" },
                ] as const
              ).map((round) => (
                <section key={round.id} aria-labelledby={`round-${round.id}`}>
                  <h2 id={`round-${round.id}`} className="eyebrow mb-3">
                    {round.label}
                  </h2>
                  <ul className="space-y-3">
                    {BRACKET.filter((m) => m.round === round.id).map((match) => (
                      <li key={match.id}>
                        <div className={cn("plate p-3", match.you && "border-accent")}>
                          {[match.a, match.b].map((name) => (
                            <div
                              key={name}
                              className={cn(
                                "flex items-center justify-between gap-2 rounded-xs px-2 py-1.5 text-body-sm",
                                match.winner === name ? "font-medium text-ink" : "text-muted",
                              )}
                            >
                              <span className="truncate">{name}</span>
                              {match.winner === name && <Check className="h-4 w-4 shrink-0 text-success-text" aria-label="Winner" />}
                              {name === USER.name && !match.winner && <Badge tone="accent">You</Badge>}
                            </div>
                          ))}
                          {!match.winner && (
                            <p className="mt-1 px-2 text-caption text-subtle">{match.you ? "Your next match" : "To be played"}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </TabPanel>
        )}
      </DataStates>
    </div>
  );
}

/* ── Playing a cup ──────────────────────────────────────────────────────── */

type LogEntry = { q: Question; chosen: number | undefined; points: number };

function shuffle<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let s = seed + 7;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The unused question whose difficulty is closest to the target. */
function pick(pool: Question[], used: string[], target: number): Question | undefined {
  return pool
    .filter((q) => !used.includes(q.id))
    .sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target))[0];
}

const OPPONENT = { name: "Chinedu Okafor" };
const DIFFICULTY = ["", "easy", "medium", "hard"];

function CupPlay({ cup, onExit }: { cup: Cup; onExit: () => void }) {
  const { state, recordResult } = useStore();
  const motionOK = useMotionOK();
  const [seed, setSeed] = useState(1);
  const pool = useMemo(() => shuffle(HS_QUESTIONS, seed), [seed]);
  const total = cup.id === "speed" ? pool.length : cup.questions;

  const [adaptive, setAdaptive] = useState<Question[]>(() => (cup.id === "mastery" ? [pick(pool, [], 2)!] : []));
  const fixed = cup.id === "mastery" ? null : cup.id === "bracket" ? pool.slice(0, cup.questions) : pool;
  const queue = fixed ?? adaptive;

  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | undefined>();
  const [locked, setLocked] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [streak, setStreak] = useState(0);
  const [target, setTarget] = useState(2);
  const [status, setStatus] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const prevBest = useRef(state.bests[cup.id] ?? 0);
  const logRef = useRef(log);
  logRef.current = log;

  const current = queue[index];
  const score = log.reduce((n, e) => n + e.points, 0);

  const finish = () => {
    const points = logRef.current.reduce((n, e) => n + e.points, 0);
    recordResult(cup.id, points, Math.max(0, points));
    setDone(true);
    announce(`${cup.name} finished. ${points} points.`);
  };

  const advance = () => {
    setChosen(undefined);
    setLocked(false);
    if (index + 1 >= total) {
      finish();
      return;
    }
    if (cup.id === "mastery") {
      const next = pick(pool, queue.map((q) => q.id), target);
      if (next) setAdaptive((prev) => [...prev, next]);
    }
    setIndex((i) => i + 1);
  };

  const commit = (choice: number | undefined) => {
    if (locked || !current) return;
    const correct = choice !== undefined && choice === current.answer;
    let points = 0;
    if (correct) {
      points = cup.pointsPerCorrect;
      if (cup.id === "speed" && streak >= 5) points *= 2;
    } else if (choice !== undefined) {
      points = -cup.penaltyPerWrong;
    }
    setLog((prev) => [...prev, { q: current, chosen: choice, points }]);
    setChosen(choice);
    setLocked(true);
    setStreak(correct ? (cup.id === "speed" && streak >= 5 ? 0 : streak + 1) : 0);
    if (cup.id === "mastery") setTarget((t) => (correct ? Math.min(3, t + 1) : Math.max(1, t - 1)));
    if (cup.id === "speed") {
      const text = choice === undefined ? "Skipped" : correct ? `Correct +${points}` : `Wrong ${points}`;
      setStatus(text);
      announce(text);
    }
  };

  // In the speed cup a choice is final at once. In the other cups the student
  // can change the selection until they lock it in.
  const choose = (n: number) => {
    if (locked) return;
    setChosen(n);
    if (cup.id === "speed") commit(n);
  };

  // The speed cup moves on by itself: in sixty seconds there is no time for a
  // second tap. Reduced motion shortens the pause to nothing.
  useEffect(() => {
    if (cup.id !== "speed" || !locked || done) return;
    const t = window.setTimeout(advance, motionOK ? 420 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cup.id, locked, done, index, motionOK]);

  const reset = () => {
    setSeed((s) => s + 1);
    setAdaptive([]);
    setIndex(0);
    setChosen(undefined);
    setLocked(false);
    setLog([]);
    setStreak(0);
    setTarget(2);
    setStatus(null);
    setDone(false);
    prevBest.current = state.bests[cup.id] ?? 0;
  };

  if (done) {
    const correct = log.filter((e) => e.chosen === e.q.answer).length;
    const wrong = log.filter((e) => e.chosen !== undefined && e.chosen !== e.q.answer).length;
    const skipped = log.filter((e) => e.chosen === undefined).length;
    const opponentCorrect = 2 + (seed % 3);
    const opponentScore = opponentCorrect * cup.pointsPerCorrect;
    return (
      <div className="mx-auto max-w-measure animate-fade-up">
        <header className="mb-6">
          <p className="eyebrow mb-2">{cup.name} · result</p>
          <h1 className="text-display-lg text-ink">{score} points</h1>
          <p className="mt-2 text-body text-muted">
            {correct} correct, {wrong} wrong{skipped ? `, ${skipped} skipped` : ""}.
            {score > prevBest.current ? " A new best for you." : prevBest.current ? ` Your best is ${prevBest.current}.` : ""}
          </p>
          {cup.id === "bracket" && (
            <p className="mt-2 text-body text-ink">
              You {score} – {opponentScore} {OPPONENT.name}.{" "}
              {score > opponentScore
                ? "You advance to the final."
                : score === opponentScore
                  ? "A tie goes to the faster total answer time, which was yours. You advance to the final."
                  : `${OPPONENT.name} advances. You can enter the next bracket.`}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={reset}>Play again</Button>
            <Button variant="secondary" onClick={onExit}>
              Back to the league
            </Button>
          </div>
        </header>
        <h2 className="mb-3 text-title text-ink">Review</h2>
        <ol className="space-y-4">
          {log.map((entry, i) => (
            <li key={`${entry.q.id}-${i}`}>
              <QuestionCard question={entry.q} index={i + 1} total={log.length} chosen={entry.chosen} reveal />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-measure">
      <header className="plate mb-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">
            {cup.name} · question {index + 1}
            {cup.id === "speed" ? "" : ` of ${total}`}
          </p>
          {cup.durationSec > 0 ? (
            <Countdown seconds={cup.durationSec} onDone={finish} announceAt={[30, 10]} className="font-mono text-body font-medium text-ink" />
          ) : (
            <span className="text-caption text-subtle">Untimed</span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-body-sm text-ink">
            {score} points
            {cup.id === "speed" && streak > 0 ? ` · streak ${streak}` : ""}
          </p>
          {status && (
            <p className="text-body-sm text-muted" aria-live="polite">
              {status}
            </p>
          )}
        </div>
      </header>

      {current && (
        <QuestionCard
          question={current}
          chosen={chosen}
          onChoose={choose}
          reveal={locked && cup.id !== "speed"}
          flagged={state.flagged.includes(current.id)}
        />
      )}

      <div className="mt-4 flex items-center justify-between gap-2">
        {cup.id === "speed" ? (
          <Button variant="ghost" size="sm" disabled={locked} onClick={() => commit(undefined)}>
            <SkipForward className="h-4 w-4" aria-hidden />
            Skip
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={onExit}>
            Leave
          </Button>
        )}
        {cup.id !== "speed" && !locked && (
          <Button size="sm" disabled={chosen === undefined} onClick={() => commit(chosen)}>
            Lock answer
          </Button>
        )}
        {cup.id !== "speed" && locked && (
          <Button size="sm" onClick={advance} iconRight={ArrowRight}>
            {index + 1 >= total ? "Finish" : "Next question"}
          </Button>
        )}
      </div>

      {cup.id === "mastery" && (
        <p className="mt-3 text-caption text-subtle">
          Questions adapt to you; the next one will be {DIFFICULTY[target]}. You can change your answer until you lock it in.
        </p>
      )}
    </div>
  );
}
