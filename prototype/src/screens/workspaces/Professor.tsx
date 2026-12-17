import { useState } from "react";
import { ArrowRight, Check, CircleHelp, Lock, MessageCircleQuestion, Network } from "lucide-react";
import { AskBox } from "../../components/ai/Ask";
import { Trace } from "../../components/ai/Trace";
import { Blocks } from "../../components/Blocks";
import { Segmented } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Plate } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { GRAPHS, nodeById } from "../../data/knowledge";
import { LECTURES } from "../../data/professor";
import { capPath, capabilityById, divisionById } from "../../data/registry";
import type { Block, DestId, Lecture, LectureSegment, NodeState } from "../../data/types";
import { useTask } from "../../lib/ai";
import { NODE_STATE } from "../../lib/knowledge";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   PROFESSOR — a lecture you can interrupt
   The board builds one segment at a time. The student controls three things:
   the depth (simpler, standard, deeper), the asides (ask, and the board
   answers beside itself), and whether to answer the checkpoint. The lecture
   waits for the checkpoint, but it does not trap anyone: skipping is a
   visible choice, not a hidden one.
   ──────────────────────────────────────────────────────────────────────────── */

type Depth = "simple" | "standard" | "deep";
type PS = { seg: number; depth: Depth; answered: Record<string, number>; skipped: string[] };
type Aside = { kind: "simple" | "deep" | "ask"; title: string; blocks?: Block[]; text?: string; missing?: string };

const EMPTY: PS = { seg: 0, depth: "standard", answered: {}, skipped: [] };

export function ProfessorWorkspace({ dest }: { dest: DestId }) {
  const lecture = LECTURES[dest];
  const ws = useWorkspaceContext(dest, "professor");
  usePageTitle(capabilityById("professor").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="professor"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={
          ws.hasSample ? (
            <>
              <Badge tone="neutral">{lecture.course}</Badge>
              <Badge tone="neutral">{lecture.minutes} min</Badge>
              <Badge tone="neutral">{lecture.level}</Badge>
            </>
          ) : undefined
        }
      />
      {ws.hasSample ? (
        <LectureRoom dest={dest} lecture={lecture} />
      ) : (
        <NoSample dest={dest} cap="professor" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function LectureRoom({ dest, lecture }: { dest: DestId; lecture: Lecture }) {
  const { state, update, log } = useStore();
  const { task, run, cancel } = useTask();
  const [aside, setAside] = useState<Aside | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const ps = state.professor[lecture.id] ?? EMPTY;
  const seg = lecture.segments[ps.seg];
  const division = divisionById(dest);
  const last = ps.seg === lecture.segments.length - 1;
  const cp = seg.checkpoint;
  const answered = cp ? ps.answered[seg.id] : undefined;
  const correct = cp ? answered === cp.key : true;
  const skipped = ps.skipped.includes(seg.id);
  const resolved = !cp || correct || skipped;
  const done = last && resolved && ps.seg === lecture.segments.length - 1 && (correct || !cp) && !skipped;

  const setPs = (fn: (prev: PS) => PS) =>
    update((s) => ({ ...s, professor: { ...s.professor, [lecture.id]: fn(s.professor[lecture.id] ?? EMPTY) } }));

  const go = (index: number) => {
    setPs((prev) => ({ ...prev, seg: index }));
    setAside(null);
    setChoice(null);
    document.getElementById("main")?.scrollTo({ top: 0 });
  };

  const check = () => {
    if (!cp || choice === null) return;
    setPs((prev) => ({ ...prev, answered: { ...prev.answered, [seg.id]: choice } }));
  };

  const finish = () => {
    for (const id of lecture.nodeIds) {
      const node = nodeById(GRAPHS[dest], id);
      if (!node) continue;
      update((s) => {
        const base = s.mastery[id] ?? { state: node.state, score: node.mastery };
        const score = Math.min(0.95, base.score + 0.15);
        const next: NodeState = score >= 0.8 ? "mastered" : "learning";
        return { ...s, mastery: { ...s.mastery, [id]: { state: next, score } } };
      });
    }
    log({ dest, cap: "professor", title: `Finished: ${lecture.title}`, detail: "Added evidence to your map", to: capPath(dest, "knowledge") });
  };

  const interrupt = (kind: Aside["kind"], askIndex?: number) => {
    const title =
      kind === "simple" ? "Said another way" : kind === "deep" ? "Going deeper" : seg.asks[askIndex ?? 0]?.q ?? "Your aside";
    run("Answering your aside", [{ label: "Finding the part of the lecture that answers this" }], () => {
      if (kind === "ask") {
        const a = seg.asks[askIndex ?? 0];
        setAside({ kind, title, text: a?.a, missing: a ? undefined : "I do not have that in this lecture." });
      } else if (kind === "simple") {
        setAside(
          seg.simple
            ? { kind, title, blocks: seg.simple }
            : { kind, title, missing: "I do not have a simpler version of this segment. Tell me which part lost you, and I will take it from there." },
        );
      } else {
        setAside(
          seg.deep
            ? { kind, title, blocks: seg.deep }
            : { kind, title, missing: "This segment goes as deep as the lecture goes. The next one builds on it." },
        );
      }
    });
  };

  const board: Block[] =
    ps.depth === "simple" && seg.simple ? seg.simple : ps.depth === "deep" && seg.deep ? [...seg.board, ...seg.deep] : seg.board;

  const depthItems: { value: Depth; label: string }[] = [
    { value: "simple", label: "Simpler" },
    { value: "standard", label: "Standard" },
    { value: "deep", label: "Deeper" },
  ];

  return (
    <DataStates
      empty={
        <EmptyState
          icon={capabilityById("professor").icon}
          title="No lecture here yet"
          description="A lecture appears here when you choose a topic, or when Gnostiri builds one from a question you asked."
          action={
            <Button to={`/${dest}`} iconRight={ArrowRight}>
              Back to the briefing
            </Button>
          }
        />
      }
    >
      <Split
        label="Lecture"
        main={{
          id: "board",
          label: "Board",
          content: (
            <div className="space-y-4">
              <div className="board rounded-md border border-line p-5">
                <p className="eyebrow">
                  Segment {ps.seg + 1} of {lecture.segments.length} · {seg.minutes} min
                </p>
                <h2 className="mt-2 text-display-md text-ink"><Inline text={seg.title} /></h2>
                <p className="scholar mt-3 max-w-measure"><Inline text={seg.say} /></p>
                <Blocks blocks={board} className="mt-4 max-w-measure" />
              </div>

              {/* Interrupt: the board answers beside itself. */}
              <Plate className="p-4">
                <h3 className="eyebrow">Interrupt</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="ai" onClick={() => interrupt("simple")} disabled={task.status === "running"}>
                    Say it another way
                  </Button>
                  <Button size="sm" variant="ai" onClick={() => interrupt("deep")} disabled={task.status === "running"}>
                    Go deeper
                  </Button>
                  {seg.asks.map((a, i) => (
                    <Button
                      key={i}
                      size="sm"
                      variant="secondary"
                      icon={MessageCircleQuestion}
                      onClick={() => interrupt("ask", i)}
                      disabled={task.status === "running"}
                    >
                      <Inline text={a.q} />
                    </Button>
                  ))}
                </div>

                {task.status !== "idle" && task.status !== "done" && (
                  <Trace task={task} onCancel={cancel} className="mt-3" compact />
                )}

                {aside && (
                  <aside className="ai-edge mt-3 rounded-r-sm bg-gold/5 px-4 py-3" aria-label={aside.title}>
                    <p className="eyebrow text-gold-text">{aside.title}</p>
                    {aside.blocks && <Blocks blocks={aside.blocks} className="mt-2" />}
                    {aside.text && <p className="scholar-sm mt-2"><Inline text={aside.text} /></p>}
                    {aside.missing && <p className="scholar-sm mt-2 text-muted"><Inline text={aside.missing} /></p>}
                  </aside>
                )}
              </Plate>

              {/* Depth: the same segment at three levels. */}
              <Plate className="flex flex-wrap items-center gap-3 p-4">
                <Segmented items={depthItems} value={ps.depth} onChange={(depth) => setPs((prev) => ({ ...prev, depth }))} label="Depth" />
                <p className="min-w-0 flex-1 text-caption text-subtle">
                  {ps.depth === "simple"
                    ? seg.simple
                      ? "Showing the simpler version of this segment."
                      : "No simpler version for this segment: showing the standard board."
                    : ps.depth === "deep"
                      ? seg.deep
                        ? "Showing the standard board with the deeper material added."
                        : "No deeper material for this segment: showing the standard board."
                      : "The board as the lecture was written."}
                </p>
              </Plate>

              {/* Checkpoint: the lecture waits here. */}
              {cp && (
                <Plate className="p-5">
                  <p className="eyebrow">Checkpoint</p>
                  <p className="mt-2 text-body text-ink"><Inline text={cp.q} /></p>
                  <div role="radiogroup" aria-label={cp.q} className="mt-3 space-y-2">
                    {cp.options.map((o, i) => {
                      const picked = (choice ?? answered) === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          role="radio"
                          aria-checked={picked}
                          disabled={correct}
                          onClick={() => setChoice(i)}
                          className={cn(
                            "flex min-h-[44px] w-full items-center gap-3 rounded-sm border px-3.5 py-2 text-left text-body transition-colors duration-fast",
                            picked ? "border-accent bg-wash-selected text-ink" : "border-line bg-surface-2 text-ink hover:border-line-strong",
                          )}
                        >
                          <span
                            className={cn(
                              "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                              picked ? "border-accent bg-accent text-accent-on" : "border-line-strong",
                            )}
                            aria-hidden
                          >
                            {picked && <span className="h-2 w-2 rounded-full bg-current" />}
                          </span>
                          <Inline text={o} />
                        </button>
                      );
                    })}
                  </div>

                  {answered !== undefined && correct && (
                    <p className="scholar-sm mt-3 flex gap-2 text-ink">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-success-text" aria-hidden />
                      <span><Inline text={cp.why} /></span>
                    </p>
                  )}
                  {answered !== undefined && !correct && (
                    <p className="scholar-sm mt-3 flex gap-2 text-ink">
                      <CircleHelp className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden />
                      <span>Not quite. <Inline text={cp.reteach} /></span>
                    </p>
                  )}

                  {!correct && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button size="sm" onClick={check} disabled={choice === null || choice === answered}>
                        Check
                      </Button>
                      {!skipped && (
                        <Button size="sm" variant="ghost" onClick={() => setPs((prev) => ({ ...prev, skipped: [...prev.skipped, seg.id] }))}>
                          Skip for now
                        </Button>
                      )}
                      {skipped && <span className="text-caption text-subtle">You skipped this. Answer it whenever you like.</span>}
                    </div>
                  )}
                </Plate>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {last ? (
                  <Button
                    onClick={() => {
                      if (!done) finish();
                    }}
                    disabled={!resolved}
                  >
                    {done ? "Lecture finished" : "Finish the lecture"}
                  </Button>
                ) : (
                  <Button onClick={() => go(ps.seg + 1)} disabled={!resolved} iconRight={ArrowRight}>
                    Continue to {lecture.segments[ps.seg + 1].title}
                  </Button>
                )}
                {!resolved && <span className="text-caption text-subtle">The lecture waits for the checkpoint.</span>}
              </div>

              {done && (
                <Plate variant="ai" className="lens p-5">
                  <p className="eyebrow text-gold-text">{division.voice.done}</p>
                  <h2 className="mt-2 text-scholar-lg text-ink">{lecture.title}</h2>
                  <p className="scholar mt-3"><Inline text={lecture.summary} /></p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {lecture.nodeIds.map((id) => {
                      const n = nodeById(GRAPHS[dest], id);
                      if (!n) return null;
                      const now = state.mastery[id] ?? { state: n.state, score: n.mastery };
                      return (
                        <Button key={id} size="sm" variant="secondary" to={`${capPath(dest, "knowledge")}?node=${id}`} icon={Network}>
                          {n.label} · {NODE_STATE[now.state].short}
                        </Button>
                      );
                    })}
                  </div>
                </Plate>
              )}
            </div>
          ),
        }}
        aside={[
          {
            id: "segments",
            label: "Segments",
            content: (
              <div className="space-y-4">
                <Plate className="p-4">
                  <h3 className="eyebrow">What Gnostiri does here</h3>
                  <p className="mt-2 text-body-sm text-muted">{capabilityById("professor").role}</p>
                </Plate>
                <Plate className="p-2">
                  <ol className="space-y-0.5">
                    {lecture.segments.map((s, i) => {
                      const reached = i <= ps.seg;
                      const sCp = s.checkpoint;
                      const sDone = i < ps.seg || (i === ps.seg && done);
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            disabled={!reached}
                            aria-current={i === ps.seg ? "step" : undefined}
                            onClick={() => go(i)}
                            className={cn(
                              "flex min-h-[44px] w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-body-sm transition-colors",
                              i === ps.seg ? "bg-wash-selected font-medium text-ink" : reached ? "text-ink hover:bg-wash-hover" : "text-subtle",
                            )}
                          >
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line-strong font-mono text-[11px]" aria-hidden>
                              {sDone ? <Check className="h-3 w-3 text-success-text" /> : reached ? i + 1 : <Lock className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1 truncate"><Inline text={s.title} /></span>
                            <span className="shrink-0 font-mono text-[11px] text-subtle">{s.minutes}m</span>
                            {sCp && <span className="sr-only">has a checkpoint</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </Plate>
              </div>
            ),
          },
          {
            id: "ask",
            label: "Ask",
            content: (
              <AskBox
                label="Ask the lecture"
                placeholder="Why does…"
                scope="this lecture"
                asks={lecture.segments.flatMap((s: LectureSegment) => s.asks.map((a) => ({ ...a, cites: [s.id] })))}
                onCite={(id) => {
                  const i = lecture.segments.findIndex((s) => s.id === id);
                  if (i >= 0 && i <= ps.seg) go(i);
                }}
                citeLabel={(id) => {
                  const i = lecture.segments.findIndex((s) => s.id === id);
                  return `Segment ${i + 1} · ${lecture.segments[i]?.title ?? ""}`;
                }}
              />
            ),
          },
        ]}
      />
    </DataStates>
  );
}
