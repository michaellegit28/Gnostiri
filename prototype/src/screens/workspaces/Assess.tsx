import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Flag, Maximize2, Network, RotateCcw } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { Trace } from "../../components/ai/Trace";
import { Segmented, Textarea } from "../../components/controls";
import { Dialog } from "../../components/overlay";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Countdown, IconButton, Plate } from "../../components/ui";
import { NoSample, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { SITTINGS, sittingTotal } from "../../data/assess";
import { GRAPHS, nodeById } from "../../data/knowledge";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, RubricCriterion, Sitting } from "../../data/types";
import { announce } from "../../lib/a11y";
import { useTask } from "../../lib/ai";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, fmtClock } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   ASSESSMENTS — the sitting room
   Quiet while the student works: one item at a time, the rubric in plain sight
   before the written answer, and a clock that keeps its own counsel. The
   marking is where the AI is most accountable: every criterion shows the words
   it accepted as evidence, every mark is a proposal, and any mark can be
   challenged.
   ──────────────────────────────────────────────────────────────────────────── */

type AS = {
  answers: Record<string, number>;
  confidence: Record<string, "sure" | "unsure">;
  flagged: string[];
  written: string;
  challenges: Record<string, string>;
  submitted: boolean;
};

const EMPTY: AS = { answers: {}, confidence: {}, flagged: [], written: "", challenges: {}, submitted: false };

export function AssessWorkspace({ dest }: { dest: DestId }) {
  const sitting = SITTINGS[dest];
  const ws = useWorkspaceContext(dest, "assess");
  usePageTitle(capabilityById("assess").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="assess"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={
          ws.hasSample ? (
            <>
              <Badge tone="neutral">{sitting.mode === "timed" ? `Timed · ${fmtClock(sitting.duration)}` : "Untimed"}</Badge>
              <Badge tone="neutral">{sittingTotal(sitting)} marks</Badge>
            </>
          ) : undefined
        }
      />
      {ws.hasSample ? (
        <SittingRoom key={sitting.id} dest={dest} sitting={sitting} />
      ) : (
        <NoSample dest={dest} cap="assess" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function SittingRoom({ dest, sitting }: { dest: DestId; sitting: Sitting }) {
  const { state, update, log, setFocus } = useStore();
  const { task, run, cancel } = useTask();
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0); // 0..items.length-1 = MCQ, items.length = written
  const [confirm, setConfirm] = useState(false);
  const [clock, setClock] = useState(sitting.duration);
  const as: AS = state.assess[sitting.id] ?? EMPTY;
  const total = sitting.items.length + 1;
  const unanswered = sitting.items.filter((i) => as.answers[i.id] === undefined).length + (as.written.trim() ? 0 : 1);

  const setAs = (fn: (prev: AS) => AS) =>
    update((s) => ({
      ...s,
      assess: { ...s.assess, [sitting.id]: fn(s.assess[sitting.id] ?? EMPTY) },
    }));

  const submit = () => {
    setConfirm(false);
    run(
      "Marking your sitting",
      [
        { label: "Marking the multiple-choice items" },
        { label: "Reading your written answer" },
        { label: "Checking each criterion against your words" },
        { label: "Writing the feedback" },
      ],
      () => {
        setAs((prev) => ({ ...prev, submitted: true }));
        log({ dest, cap: "assess", title: `Marked: ${sitting.title}`, detail: "Every mark can be challenged", to: capPath(dest, "assess") });
        announce("Marking finished.");
      },
    );
  };

  const retake = () => {
    update((s) => {
      const assess = { ...s.assess };
      delete assess[sitting.id];
      return { ...s, assess };
    });
    setStarted(false);
    setIndex(0);
    setClock(sitting.duration);
  };

  if (as.submitted) return <Results dest={dest} sitting={sitting} as={as} onRetake={retake} />;

  if (!started) {
    return (
      <DataStates
        empty={
          <EmptyState
            icon={capabilityById("assess").icon}
            title="No assessment here yet"
            description="An assessment appears here when you start one from your briefing, or when a teacher sets one."
          />
        }
      >
        <Plate className="mx-auto max-w-3xl p-6">
          <p className="eyebrow">{sitting.title}</p>
          <h2 className="mt-2 text-display-md text-ink">Before you begin</h2>
          <ul className="mt-4 space-y-2 text-body-sm text-muted">
            <li>
              {sitting.items.length} multiple-choice items and one written answer, {sittingTotal(sitting)} marks in all.
            </li>
            <li>{sitting.mode === "timed" ? `The clock runs for ${fmtClock(sitting.duration)} and does not pause.` : "There is no clock on this sitting."}</li>
            <li>You will be asked how sure you are of each answer. It is for you, not for the mark.</li>
            <li>The written answer is marked against a rubric you can read before you write. Every mark can be challenged.</li>
          </ul>
          <p className="mt-4 text-body-sm text-muted">{capabilityById("assess").role}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              onClick={() => {
                setStarted(true);
                announce(sitting.mode === "timed" ? `Started. ${fmtClock(sitting.duration)} on the clock.` : "Started.");
              }}
            >
              Begin
            </Button>
            <Button variant="ghost" icon={Maximize2} onClick={() => setFocus(true)}>
              Turn on focus mode
            </Button>
          </div>
        </Plate>
      </DataStates>
    );
  }

  const isWritten = index === sitting.items.length;
  const item = sitting.items[index];
  const flagged = as.flagged.includes(isWritten ? sitting.written.id : item.id);

  const palette = (
    <nav aria-label="Questions" className="flex flex-wrap gap-1.5">
      {sitting.items.map((it, i) => {
        const answered = as.answers[it.id] !== undefined;
        const flag = as.flagged.includes(it.id);
        return (
          <button
            key={it.id}
            type="button"
            aria-current={index === i ? "step" : undefined}
            aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${flag ? ", flagged" : ""}`}
            onClick={() => setIndex(i)}
            className={cn(
              "relative grid h-11 w-11 place-items-center rounded-sm border font-mono text-caption transition-colors",
              index === i ? "border-accent bg-wash-selected text-ink" : answered ? "border-line-strong bg-surface-2 text-ink" : "border-line text-subtle",
            )}
          >
            {i + 1}
            {flag && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warning" aria-hidden />}
          </button>
        );
      })}
      <button
        type="button"
        aria-current={isWritten ? "step" : undefined}
        aria-label={`Written answer${as.written.trim() ? ", answered" : ", not answered"}`}
        onClick={() => setIndex(sitting.items.length)}
        className={cn(
          "relative grid h-11 w-11 place-items-center rounded-sm border font-mono text-caption transition-colors",
          isWritten ? "border-accent bg-wash-selected text-ink" : as.written.trim() ? "border-line-strong bg-surface-2 text-ink" : "border-line text-subtle",
        )}
      >
        W
        {as.flagged.includes(sitting.written.id) && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warning" aria-hidden />}
      </button>
    </nav>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {palette}
        {sitting.mode === "timed" && <Countdown seconds={clock} onDone={submit} className="text-title text-ink" />}
      </div>

      {task.status !== "idle" && task.status !== "done" && <Trace task={task} onCancel={cancel} onRetry={submit} />}

      {isWritten ? (
        <Plate className="p-5">
          <div className="flex items-center gap-2">
            <p className="eyebrow">Written answer · {sitting.written.marks} marks</p>
            <Badge tone="neutral">{sitting.written.topic}</Badge>
          </div>
          <p className="mt-2 text-body text-ink"><Inline text={sitting.written.stem} /></p>

          <div className="mt-4 rounded-sm border border-line bg-bg px-4 py-3">
            <p className="eyebrow">The rubric</p>
            <ul className="mt-2 space-y-1.5">
              {sitting.written.rubric.map((c) => (
                <li key={c.id} className="flex gap-2 text-body-sm text-muted">
                  <span className="shrink-0 font-mono text-caption text-subtle">{c.marks}</span>
                  <Inline text={c.text} />
                </li>
              ))}
            </ul>
          </div>

          <Textarea
            label="Your answer"
            rows={8}
            value={as.written}
            onChange={(e) => setAs((prev) => ({ ...prev, written: e.target.value }))}
            hint="Gnostiri awards a criterion only when your words show it. Write in your own words."
            className="mt-4"
          />
        </Plate>
      ) : (
        <Plate className="p-5">
          <div className="flex items-center gap-2">
            <p className="eyebrow">
              Question {index + 1} of {sitting.items.length} · {item.marks} mark{item.marks === 1 ? "" : "s"}
            </p>
            <Badge tone="neutral">{item.topic}</Badge>
          </div>
          <p className="mt-2 text-body text-ink"><Inline text={item.stem} /></p>
          <div role="radiogroup" aria-label={item.stem} className="mt-4 space-y-2">
            {item.options.map((o, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={as.answers[item.id] === i}
                onClick={() => setAs((prev) => ({ ...prev, answers: { ...prev.answers, [item.id]: i } }))}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-3 rounded-sm border px-3.5 py-2 text-left text-body transition-colors",
                  as.answers[item.id] === i ? "border-accent bg-wash-selected text-ink" : "border-line bg-surface-2 text-ink hover:border-line-strong",
                )}
              >
                <span className="font-mono text-caption text-subtle">{String.fromCharCode(65 + i)}</span>
                <Inline text={o} />
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-body-sm text-muted">How sure are you?</span>
            <Segmented
              items={[
                { value: "sure", label: "Sure" },
                { value: "unsure", label: "Unsure" },
              ]}
              value={as.confidence[item.id] ?? "unsure"}
              onChange={(v) => setAs((prev) => ({ ...prev, confidence: { ...prev.confidence, [item.id]: v } }))}
              label="How sure are you?"
            />
          </div>
        </Plate>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={ArrowLeft} onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
          Previous
        </Button>
        {index + 1 < total ? (
          <Button iconRight={ArrowRight} onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        ) : (
          <Button onClick={() => setConfirm(true)}>Submit</Button>
        )}
        <IconButton
          label={flagged ? "Remove the flag" : "Flag for review"}
          variant={flagged ? "secondary" : "ghost"}
          onClick={() => {
            const id = isWritten ? sitting.written.id : item.id;
            setAs((prev) => ({ ...prev, flagged: prev.flagged.includes(id) ? prev.flagged.filter((x) => x !== id) : [...prev.flagged, id] }));
          }}
          className="ml-auto"
        >
          <Flag className="h-4 w-4" aria-hidden />
        </IconButton>
        {flagged && <span className="text-caption text-subtle">Flagged for review</span>}
      </div>

      {confirm && (
        <Dialog
          title="Submit this sitting?"
          description={
            unanswered > 0
              ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered. You can still go back.`
              : "Everything is answered. Marking takes a few seconds."
          }
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Keep working
              </Button>
              <Button onClick={submit}>Submit</Button>
            </>
          }
        >
          <p className="text-body-sm text-muted">Once submitted, the sitting is marked and you will see every mark with its reason.</p>
        </Dialog>
      )}
    </div>
  );
}

/* ── Marking ─────────────────────────────────────────────────────────────── */

function evidence(c: RubricCriterion, answer: string): { hit: boolean; sentence?: string; word?: string } {
  const lower = answer.toLowerCase();
  const word = c.lookFor.find((w) => lower.includes(w.toLowerCase()));
  if (!word) return { hit: false };
  const sentences = answer.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
  const sentence = sentences.find((s) => s.toLowerCase().includes(word.toLowerCase()));
  return { hit: true, sentence, word };
}

function Results({ dest, sitting, as, onRetake }: { dest: DestId; sitting: Sitting; as: AS; onRetake: () => void }) {
  const { update } = useStore();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [text, setText] = useState("");
  const mcqMarks = sitting.items.reduce((n, i) => n + (as.answers[i.id] === i.key ? i.marks : 0), 0);
  const mcqTotal = sitting.items.reduce((n, i) => n + i.marks, 0);
  const marked = sitting.written.rubric.map((c) => ({ c, ...evidence(c, as.written) }));
  const writtenMarks = marked.reduce((n, m) => n + (m.hit ? m.c.marks : 0), 0);
  const sureRight = sitting.items.filter((i) => as.confidence[i.id] === "sure" && as.answers[i.id] === i.key).length;
  const sureWrong = sitting.items.filter((i) => as.confidence[i.id] === "sure" && as.answers[i.id] !== undefined && as.answers[i.id] !== i.key);
  const toRevise = Array.from(
    new Set([
      ...sitting.items.filter((i) => as.answers[i.id] !== i.key).map((i) => i.nodeId),
      ...marked.filter((x) => !x.hit).map(() => sitting.written.nodeId),
    ]),
  ).filter((id): id is string => Boolean(id));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Plate variant="ai" className="lens p-6">
        <p className="eyebrow text-gold-text">Marked</p>
        <h2 className="mt-2 text-scholar-lg text-ink">
          {mcqMarks + writtenMarks} of {sittingTotal(sitting)} marks.
        </h2>
        <p className="mt-2 text-body-sm text-muted">
          Multiple choice: {mcqMarks} of {mcqTotal}. Written answer: {writtenMarks} of {sitting.written.marks}, marked against the rubric
          below. Every mark is a proposal.
        </p>
        <p className="mt-3 text-body-sm text-ink">
          {sureWrong.length > 0
            ? `You were sure and right on ${sureRight}, and sure and wrong on ${sureWrong.length}. The sure-and-wrong ones are the most useful to look at: they are where the gap is.`
            : `You were sure and right on ${sureRight}. Nothing you were sure about was wrong.`}
        </p>
      </Plate>

      <section aria-labelledby="written-result" className="space-y-3">
        <h3 id="written-result" className="text-title text-ink">
          Written answer, criterion by criterion
        </h3>
        <p className="text-body-sm text-muted">Your answer is quoted where it earned a mark. Where it did not, Gnostiri says what it looked for.</p>
        {marked.map(({ c, hit, sentence }) => {
          const challenged = as.challenges[c.id];
          return (
            <Plate key={c.id} className="p-5">
              <div className="flex flex-wrap items-start gap-3">
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-caption",
                    hit ? "bg-success/15 text-success-text" : "bg-surface-2 text-muted",
                  )}
                  aria-hidden
                >
                  {hit ? c.marks : 0}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink">
                    <Inline text={c.text} /> <span className="font-mono text-caption text-subtle">({hit ? c.marks : 0}/{c.marks})</span>
                  </p>
                  {hit ? (
                    <blockquote className="scholar-sm mt-2 border-l-2 border-line-strong pl-3">“{sentence ?? as.written}”</blockquote>
                  ) : (
                    <p className="scholar-sm mt-2 text-muted"><Inline text={c.feedback} /></p>
                  )}
                  {challenged ? (
                    <p className="mt-3 rounded-sm border border-gold/30 bg-gold/5 px-3 py-2 text-caption text-ink">
                      Challenge recorded: “{challenged}”. The mark stays as it is until a person reviews it. In this prototype the
                      challenge is kept in your browser only.
                    </p>
                  ) : challenge === c.id ? (
                    <div className="mt-3">
                      <Textarea label="Why should this mark be looked at again?" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            update((s) => {
                              const cur = s.assess[sitting.id] ?? EMPTY;
                              return { ...s, assess: { ...s.assess, [sitting.id]: { ...cur, challenges: { ...cur.challenges, [c.id]: text.trim() } } } };
                            });
                            setChallenge(null);
                            setText("");
                            announce("Challenge recorded.");
                          }}
                          disabled={!text.trim()}
                        >
                          Send the challenge
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setChallenge(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" className="mt-2" onClick={() => setChallenge(c.id)}>
                      Challenge this mark
                    </Button>
                  )}
                </div>
              </div>
            </Plate>
          );
        })}
      </section>

      <section aria-labelledby="mcq-result" className="space-y-3">
        <h3 id="mcq-result" className="text-title text-ink">
          Multiple choice
        </h3>
        {sitting.items.map((i, n) => {
          const picked = as.answers[i.id];
          const right = picked === i.key;
          return (
            <Plate key={i.id} className="p-5">
              <div className="flex items-start gap-3">
                <span
                  className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full", right ? "bg-success/15 text-success-text" : "bg-danger/15 text-danger-text")}
                  aria-hidden
                >
                  {right ? <Check className="h-3.5 w-3.5" /> : "✕"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm font-medium text-ink">
                    {n + 1}. <Inline text={i.stem} />
                  </p>
                  <p className="mt-1 text-body-sm text-muted">
                    {picked === undefined ? "You did not answer this." : `You chose: ${i.options[picked]}.`}{" "}
                    <span className="text-ink">Key: {i.options[i.key]}.</span>
                    {as.confidence[i.id] && <span className="text-subtle"> You said you were {as.confidence[i.id]}.</span>}
                  </p>
                  <p className="scholar-sm mt-2"><Inline text={i.why} /></p>
                </div>
              </div>
            </Plate>
          );
        })}
      </section>

      <section aria-labelledby="revise" className="space-y-3">
        <h3 id="revise" className="text-title text-ink">
          What to revise next
        </h3>
        {toRevise.length === 0 ? (
          <p className="text-body-sm text-muted">Nothing on the map was marked down. This sitting adds evidence to everything it covered.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {toRevise.map((id) => {
              const node = nodeById(GRAPHS[dest], id);
              if (!node) return null;
              return (
                <Button key={id} variant="secondary" size="sm" to={`${capPath(dest, "knowledge")}?node=${id}`} icon={Network}>
                  {node.label}
                </Button>
              );
            })}
          </div>
        )}
        <Byline>the concepts this sitting missed</Byline>
      </section>

      <Button variant="secondary" icon={RotateCcw} onClick={onRetake}>
        Sit it again
      </Button>
    </div>
  );
}
