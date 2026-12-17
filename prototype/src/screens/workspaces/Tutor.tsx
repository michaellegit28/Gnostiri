import { useState } from "react";
import { ArrowRight, Check, CircleHelp, Eye, Lightbulb, Lock, Network, RotateCcw } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { Trace } from "../../components/ai/Trace";
import { Diagram } from "../../components/Blocks";
import { Inline } from "../../components/Inline";
import { Textarea } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Badge, Button, Plate, Progress } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { GRAPHS, nodeById } from "../../data/knowledge";
import { capPath, capabilityById, divisionById } from "../../data/registry";
import { TUTOR_PROBLEMS } from "../../data/tutor";
import type { DestId, NodeState, TutorProblem } from "../../data/types";
import { useTask } from "../../lib/ai";
import { NODE_STATE } from "../../lib/knowledge";
import { usePageTitle } from "../../lib/router";
import { useStore, type TutorState, type TutorStepEntry } from "../../lib/store";
import { HINTS, judge } from "../../lib/tutor";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR — the problem board
   The student's working is the document. The tutor writes in the margin: one
   note per attempt, a hint ladder the student climbs on purpose, and nothing
   else. It never marks a step wrong for being thin; it asks. It never gives
   the step away until the student asks for the last hint, and when it does it
   says so in the record.
   ──────────────────────────────────────────────────────────────────────────── */

const EMPTY: TutorState = { current: 0, attempts: {}, hints: {}, solved: false };

const VERDICT: Record<TutorStepEntry["verdict"], { icon: typeof Check; cls: string; label: string }> = {
  good: { icon: Check, cls: "text-success-text", label: "Right" },
  retry: { icon: CircleHelp, cls: "text-muted", label: "Not yet" },
  unsure: { icon: CircleHelp, cls: "text-gold-text", label: "Say more" },
  revealed: { icon: Eye, cls: "text-muted", label: "Revealed" },
};

export function TutorWorkspace({ dest }: { dest: DestId }) {
  const problem = TUTOR_PROBLEMS[dest];
  const ws = useWorkspaceContext(dest, "tutor");
  usePageTitle(capabilityById("tutor").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="tutor"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={ws.hasSample ? <Badge tone="neutral">{problem.source}</Badge> : undefined}
      />
      {ws.hasSample ? (
        <TutorBoard dest={dest} problem={problem} />
      ) : (
        <NoSample dest={dest} cap="tutor" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function TutorBoard({ dest, problem }: { dest: DestId; problem: TutorProblem }) {
  const { state, update, log } = useStore();
  const { task, run, cancel } = useTask();
  const [draft, setDraft] = useState("");
  const [ask, setAsk] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const ts = state.tutor[problem.id] ?? EMPTY;
  const step = problem.steps[ts.current];
  const node = nodeById(GRAPHS[dest], problem.nodeId);
  const division = divisionById(dest);
  const running = task.status === "running";

  const setTs = (fn: (prev: TutorState) => TutorState) =>
    update((s) => ({ ...s, tutor: { ...s.tutor, [problem.id]: fn(s.tutor[problem.id] ?? EMPTY) } }));

  const finish = () => {
    if (node) {
      update((s) => {
        const base = s.mastery[node.id] ?? { state: node.state, score: node.mastery };
        const score = Math.min(0.95, base.score + 0.25);
        const next: NodeState = score >= 0.8 ? "mastered" : "learning";
        return { ...s, mastery: { ...s.mastery, [node.id]: { state: next, score } } };
      });
    }
    log({
      dest,
      cap: "tutor",
      title: `Solved: ${problem.title}`,
      detail: node ? `Added evidence to ${node.label}` : undefined,
      to: `${capPath(dest, "knowledge")}?node=${problem.nodeId}`,
    });
  };

  const check = () => {
    const text = draft.trim();
    if (!text || !step || running) return;
    run(
      "Reading your step",
      [{ label: "Reading your working" }, { label: "Comparing it with what this step needs" }],
      () => {
        const v = judge(step, text);
        const last = ts.current === problem.steps.length - 1;
        setTs((prev) => {
          const attempts = { ...prev.attempts, [step.id]: [...(prev.attempts[step.id] ?? []), { text, ...v }] };
          if (v.verdict !== "good") return { ...prev, attempts };
          const next = prev.current + 1;
          const solved = next >= problem.steps.length;
          return { ...prev, attempts, current: solved ? prev.current : next, solved };
        });
        if (v.verdict === "good") {
          setDraft("");
          if (last) finish();
        }
      },
    );
  };

  const showHint = () => {
    if (!step) return;
    setTs((prev) => ({ ...prev, hints: { ...prev.hints, [step.id]: Math.min(3, (prev.hints[step.id] ?? 0) + 1) } }));
  };

  const acceptReveal = () => {
    if (!step) return;
    const last = ts.current === problem.steps.length - 1;
    setTs((prev) => {
      const attempts = {
        ...prev.attempts,
        [step.id]: [...(prev.attempts[step.id] ?? []), { text: "Read the reveal.", verdict: "revealed" as const, note: step.reveal }],
      };
      const next = prev.current + 1;
      const solved = next >= problem.steps.length;
      return { ...prev, attempts, current: solved ? prev.current : next, solved };
    });
    setDraft("");
    if (last) finish();
  };

  const reset = () => {
    update((s) => {
      const tutor = { ...s.tutor };
      delete tutor[problem.id];
      return { ...s, tutor };
    });
    setDraft("");
    setConfirmReset(false);
  };

  const route = problem.steps.map((s, i) => {
    const a = ts.attempts[s.id] ?? [];
    const h = ts.hints[s.id] ?? 0;
    const done = ts.solved || i < ts.current;
    if (!done) return { label: "Not yet", tone: "neutral" as const };
    if (a.some((x) => x.verdict === "revealed")) return { label: "Needed the reveal", tone: "warning" as const };
    const tries = a.filter((x) => x.verdict !== "revealed").length;
    if (tries <= 1 && h === 0) return { label: "First try", tone: "success" as const };
    return { label: h ? `After ${h} hint${h > 1 ? "s" : ""}` : `After ${tries} tries`, tone: "accent" as const };
  });

  const nodeNow = node ? state.mastery[node.id] ?? { state: node.state, score: node.mastery } : null;

  return (
    <DataStates
      empty={
        <EmptyState
          icon={Lightbulb}
          title="No problem here yet"
          description="A problem appears here when you start one from your briefing, or when Gnostiri builds one from what you are reading."
          action={
            <Button to={`/${dest}`} iconRight={ArrowRight}>
              Back to the briefing
            </Button>
          }
        />
      }
    >
      <Split
        label="Tutor"
        main={{
          id: "problem",
          label: "Problem",
          content: (
            <div className="space-y-4">
              <Plate className="p-5">
                <p className="eyebrow">{problem.source}</p>
                <h2 className="mt-2 text-display-md text-ink">{problem.title}</h2>
                <p className="prose mt-3"><Inline text={problem.stem} /></p>
                <h3 className="eyebrow mt-5">Given</h3>
                <ul className="mt-1.5 space-y-1">
                  {problem.given.map((g, i) => (
                    <li key={i} className="flex gap-2 text-body-sm text-muted">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-subtle" aria-hidden />
                      <Inline text={g} />
                    </li>
                  ))}
                </ul>
                <h3 className="eyebrow mt-4">Goal</h3>
                <p className="mt-1 text-body text-ink"><Inline text={problem.goal} /></p>
                {problem.diagram && <Diagram id={problem.diagram.id} caption={problem.diagram.caption} />}
              </Plate>

              <div className="flex items-center gap-3">
                <Progress
                  value={(problem.steps.filter((_, i) => ts.solved || i < ts.current).length / problem.steps.length) * 100}
                  label={`${problem.steps.filter((_, i) => ts.solved || i < ts.current).length} of ${problem.steps.length} steps done`}
                  className="flex-1"
                />
                <span className="shrink-0 font-mono text-caption text-subtle">
                  {problem.steps.filter((_, i) => ts.solved || i < ts.current).length}/{problem.steps.length}
                </span>
              </div>

              <ol className="space-y-3">
                {problem.steps.map((s, i) => {
                  const done = ts.solved || i < ts.current;
                  const active = !ts.solved && i === ts.current;
                  const attempts = ts.attempts[s.id] ?? [];

                  if (!done && !active) {
                    return (
                      <li key={s.id} className="flex items-center gap-3 rounded-md border border-dashed border-line px-4 py-3 text-body-sm text-subtle">
                        <Lock className="h-4 w-4 shrink-0" aria-hidden />
                        Step {i + 1} opens when step {i} is done.
                      </li>
                    );
                  }

                  if (done) {
                    const lastAttempt = attempts[attempts.length - 1];
                    return (
                      <li key={s.id}>
                        <Plate variant="quiet" className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success/15 text-success-text" aria-hidden>
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <p className="min-w-0 flex-1 text-body-sm font-medium text-ink">
                              Step {i + 1} · <Inline text={s.ask} />
                            </p>
                            <Badge tone={route[i].tone}>{route[i].label}</Badge>
                          </div>
                          {lastAttempt && (
                            <div className="mt-2.5 space-y-2 pl-8">
                              <p className="text-body-sm text-muted">“{lastAttempt.text}”</p>
                              <p className="scholar-sm ai-edge pl-3 text-muted"><Inline text={lastAttempt.note} /></p>
                            </div>
                          )}
                        </Plate>
                      </li>
                    );
                  }

                  const level = ts.hints[s.id] ?? 0;
                  return (
                    <li key={s.id}>
                      <Plate className="p-5">
                        <p className="eyebrow">Step {i + 1} of {problem.steps.length}</p>
                        <p className="scholar mt-2 text-ink"><Inline text={s.ask} /></p>

                        {attempts.length > 0 && (
                          <ul className="mt-4 space-y-2" aria-label="Your attempts and the tutor's notes">
                            {attempts.map((a, j) => {
                              const V = VERDICT[a.verdict];
                              return (
                                <li key={j} className="rounded-sm border border-line bg-bg px-3 py-2.5">
                                  <p className="text-body-sm text-ink">“{a.text}”</p>
                                  <p className={cn("mt-1.5 flex items-start gap-2", V.cls)}>
                                    <V.icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                                    <span className="sr-only">{V.label}. </span>
                                    <span className="scholar-sm text-ink"><Inline text={a.note} /></span>
                                  </p>
                                </li>
                              );
                            })}
                          </ul>
                        )}

                        <form
                          className="mt-4"
                          onSubmit={(e) => {
                            e.preventDefault();
                            check();
                          }}
                        >
                          <Textarea
                            label={`Your ${division.voice.working.toLowerCase()} for this step`}
                            rows={3}
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                                e.preventDefault();
                                check();
                              }
                            }}
                            hint="Write it as you would to a friend. Gnostiri reads your reasoning, not only your answer."
                            placeholder="Type your answer for this step…"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Button type="submit" loading={running} disabled={!draft.trim()}>
                              Check this step
                            </Button>
                            <span className="text-caption text-subtle">Ctrl or ⌘ + Enter</span>
                          </div>
                        </form>

                        {task.status !== "idle" && task.status !== "done" && (
                          <Trace task={task} onCancel={cancel} onRetry={check} className="mt-3" />
                        )}

                        <div className="mt-5 border-t border-line pt-4">
                          <div className="flex items-center gap-2">
                            <p className="eyebrow">Hints</p>
                            <span className="flex gap-1" aria-hidden>
                              {[1, 2, 3].map((n) => (
                                <span key={n} className={cn("h-1.5 w-5 rounded-full", n <= level ? "bg-gold" : "bg-line-strong/40")} />
                              ))}
                            </span>
                            <span className="text-caption text-subtle">{level} of 3 used</span>
                          </div>

                          {level > 0 && (
                            <ol className="mt-2 space-y-2">
                              {HINTS.filter((h) => h.level <= level).map((h) => (
                                <li
                                  key={h.level}
                                  className={cn(
                                    "rounded-sm px-3 py-2.5",
                                    h.level === 3 ? "ai-edge bg-gold/5" : "border border-line bg-bg",
                                  )}
                                >
                                  <p className={cn("eyebrow", h.level === 3 && "text-gold-text")}>{h.name}</p>
                                  <p className="scholar-sm mt-1"><Inline text={h.text(s)} /></p>
                                </li>
                              ))}
                            </ol>
                          )}

                          {level < 3 ? (
                            <Button size="sm" variant="ai" icon={Lightbulb} onClick={showHint} className="mt-3">
                              {HINTS[level].button}
                            </Button>
                          ) : (
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              <p className="min-w-0 flex-1 basis-full text-caption text-subtle @tablet:basis-0">
                                You can still write the step in your own words, or mark it as read and move on.
                              </p>
                              <Button size="sm" variant="secondary" onClick={acceptReveal}>
                                Mark as read and move on
                              </Button>
                            </div>
                          )}
                        </div>
                      </Plate>
                    </li>
                  );
                })}
              </ol>

              {ts.solved && (
                <Plate variant="ai" className="lens p-5">
                  <p className="eyebrow text-gold-text">{division.voice.done}</p>
                  <h2 className="mt-2 text-scholar-lg text-ink"><Inline text={problem.takeaway} /></h2>
                  <p className="scholar mt-3"><Inline text={problem.answer} /></p>
                  {node && nodeNow && (
                    <div className="mt-4 rounded-sm border border-line bg-bg px-4 py-3">
                      <p className="text-body-sm text-ink">
                        <span className="font-medium">Added to your map.</span> {node.label} is now{" "}
                        {NODE_STATE[nodeNow.state].label.toLowerCase()} ({Math.round(nodeNow.score * 100)}%).
                      </p>
                      <Button
                        size="sm"
                        variant="ghost"
                        to={`${capPath(dest, "knowledge")}?node=${node.id}`}
                        icon={Network}
                        className="mt-2"
                      >
                        See it on the map
                      </Button>
                    </div>
                  )}
                </Plate>
              )}
            </div>
          ),
        }}
        aside={[
          {
            id: "notes",
            label: "Notes",
            content: (
              <div className="space-y-4">
                <Plate className="p-4">
                  <h3 className="eyebrow">What Gnostiri does here</h3>
                  <p className="mt-2 text-body-sm text-muted">{capabilityById("tutor").role}</p>
                </Plate>

                {node && nodeNow && (
                  <Plate className="p-4">
                    <h3 className="eyebrow">This problem belongs to</h3>
                    <p className="mt-2 text-title text-ink">{node.label}</p>
                    <p className="mt-1 text-body-sm text-muted"><Inline text={node.blurb} /></p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone={nodeNow.state === "mastered" ? "success" : "accent"}>{NODE_STATE[nodeNow.state].label}</Badge>
                      <Button size="sm" variant="ghost" to={`${capPath(dest, "knowledge")}?node=${node.id}`} icon={Network}>
                        Map
                      </Button>
                    </div>
                  </Plate>
                )}

                <Plate className="p-4">
                  <h3 className="eyebrow">Your route through it</h3>
                  <ol className="mt-2 space-y-2">
                    {problem.steps.map((s, i) => (
                      <li key={s.id} className="flex items-center gap-2 text-body-sm">
                        <span className="font-mono text-caption text-subtle">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-muted"><Inline text={s.ask} /></span>
                        <Badge tone={route[i].tone}>{route[i].label}</Badge>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 border-t border-line pt-3">
                    {confirmReset ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="min-w-0 flex-1 basis-full text-caption text-subtle @tablet:basis-0">Clear your working and hints for this problem?</p>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                          Keep
                        </Button>
                        <Button size="sm" variant="danger" onClick={reset}>
                          Start again
                        </Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setConfirmReset(true)}>
                        Start this problem again
                      </Button>
                    )}
                  </div>
                </Plate>
              </div>
            ),
          },
          {
            id: "asks",
            label: "Ask",
            content: (
              <div className="space-y-3">
                <p className="text-body-sm text-muted">
                  Questions people usually ask about this problem. Ask one and Gnostiri answers from its notes on the problem.
                </p>
                {problem.asks.map((a, i) => (
                  <Plate key={i} className="overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={ask === i}
                      onClick={() => setAsk(ask === i ? null : i)}
                      className="flex min-h-[44px] w-full items-center gap-2 px-4 py-3 text-left text-body-sm font-medium text-ink transition-colors hover:bg-wash-hover"
                    >
                      <span className="min-w-0 flex-1"><Inline text={a.q} /></span>
                    </button>
                    {ask === i && (
                      <div className="border-t border-line px-4 py-3">
                        <p className="scholar-sm"><Inline text={a.a} /></p>
                        <Byline className="mt-2">its notes on this problem</Byline>
                      </div>
                    )}
                  </Plate>
                ))}
              </div>
            ),
          },
        ]}
      />
    </DataStates>
  );
}
