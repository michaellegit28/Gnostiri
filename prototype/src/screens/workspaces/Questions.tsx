import { useMemo, useState } from "react";
import { Check, ListChecks, Pencil, Play, Sparkles, Trash2, X } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { Trace } from "../../components/ai/Trace";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Chip, IconButton, Plate } from "../../components/ui";
import { Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { candidatesFor } from "../../data/questions";
import { sourcesFor } from "../../data/corpus";
import { capPath, capabilityById } from "../../data/registry";
import type { Candidate, DestId, Source } from "../../data/types";
import { announce } from "../../lib/a11y";
import { useTask } from "../../lib/ai";
import { usePageTitle } from "../../lib/router";
import { useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   QUESTION GENERATOR — the bench
   Choose a source and the mix you want. Gnostiri drafts candidates with their
   keys, the reasoning behind the key, and where in the source each came from.
   Nothing enters a set until the student accepts it, and a key the model could
   not check is labelled as needing review rather than dressed up as verified.
   ──────────────────────────────────────────────────────────────────────────── */

const LEVELS: { value: Candidate["level"]; label: string }[] = [
  { value: "recall", label: "Recall" },
  { value: "apply", label: "Apply" },
  { value: "analyse", label: "Analyse" },
];
const DIFFICULTY = [1, 2, 3].map((n) => ({ value: n, label: ["Easy", "Medium", "Hard"][n - 1] }));
const TYPES: { value: Candidate["type"]; label: string }[] = [
  { value: "mcq", label: "Multiple choice" },
  { value: "short", label: "Short answer" },
  { value: "structured", label: "Structured" },
];
const SOURCE_ICON = { document: "Document", lecture: "Lecture", note: "Notes" };

export function QuestionsWorkspace({ dest }: { dest: DestId }) {
  const { state } = useStore();
  const route = useRoute();
  const ws = useWorkspaceContext(dest, "questions");
  usePageTitle(capabilityById("questions").name[dest]);
  const sources = sourcesFor(dest, state.uploaded[dest]).filter((s) => s.contextId === ws.context.id);
  const wanted = route.query.get("source");
  const [sourceId, setSourceId] = useState<string>(sources.find((s) => s.id === wanted)?.id ?? sources[0]?.id ?? "");
  const source = sources.find((s) => s.id === sourceId) ?? sources[0];

  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="questions"
        context={ws.context}
        contexts={ws.contexts}
        onContext={(id) => {
          ws.setContext(id);
          setSourceId("");
        }}
        sampleId={ws.sample.id}
        meta={source ? <Badge tone="neutral">{source.title}</Badge> : undefined}
      />
      {source ? (
        <Bench key={source.id} dest={dest} source={source} sources={sources} onSource={setSourceId} />
      ) : (
        <EmptyState
          icon={ListChecks}
          title={`Nothing to generate from in ${ws.context.title}`}
          description="The generator works from material you have: a document, a recording or your notes. Add a PDF, or open a context that has material."
          action={
            <Button to={capPath(dest, "pdf")} iconRight={Sparkles}>
              Open PDF Intelligence
            </Button>
          }
        />
      )}
    </>
  );
}

function Bench({ dest, source, sources, onSource }: { dest: DestId; source: Source; sources: Source[]; onSource: (id: string) => void }) {
  const { state, update, log } = useStore();
  const { task, run, cancel } = useTask();
  const [levels, setLevels] = useState<Candidate["level"][]>([]);
  const [difficulty, setDifficulty] = useState<number[]>([]);
  const [types, setTypes] = useState<Candidate["type"][]>([]);
  const [generated, setGenerated] = useState(false);
  const [pane, setPane] = useState("bench");

  const all = useMemo(() => candidatesFor(dest, source.id), [dest, source.id]);
  const candidates = all.filter(
    (c) =>
      (levels.length === 0 || levels.includes(c.level)) &&
      (difficulty.length === 0 || difficulty.includes(c.difficulty)) &&
      (types.length === 0 || types.includes(c.type)) &&
      state.decisions[`q:${c.id}`] !== "rejected",
  );
  const set = all.filter((c) => state.setQuestions.includes(c.id));

  const toggle = <T,>(list: T[], v: T, setList: (l: T[]) => void) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const generate = () => {
    setGenerated(false);
    run(
      "Generating questions",
      [
        { label: `Reading ${source.title}`, detail: source.meta },
        { label: "Drafting questions at the levels you chose" },
        { label: "Checking each key" },
        { label: "Marking what still needs a human" },
      ],
      () => {
        setGenerated(true);
        announce(`${candidates.length} candidates ready for review.`);
        log({ dest, cap: "questions", title: `Generated questions from ${source.title}`, detail: `${candidates.length} candidates`, to: capPath(dest, "questions") });
      },
    );
  };

  const benchPane = (
    <div className="space-y-4">
      <Plate className="p-5">
        <fieldset>
          <legend className="eyebrow">Source</legend>
          <div className="mt-2 grid gap-2 @tablet:grid-cols-2">
            {sources.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === source.id}
                onClick={() => {
                  onSource(s.id);
                  setGenerated(false);
                }}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-sm border px-3.5 py-2.5 text-left transition-colors",
                  s.id === source.id ? "border-accent bg-wash-selected" : "border-line bg-surface-2 hover:border-line-strong",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium text-ink">{s.title}</span>
                  <span className="block text-caption text-subtle">
                    {SOURCE_ICON[s.kind]} · {s.meta} · {s.origin}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Level">
            <span className="mr-1 text-caption text-subtle">Level</span>
            {LEVELS.map((l) => (
              <Chip key={l.value} pressed={levels.includes(l.value)} onClick={() => toggle(levels, l.value, setLevels)}>
                {l.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Difficulty">
            <span className="mr-1 text-caption text-subtle">Difficulty</span>
            {DIFFICULTY.map((d) => (
              <Chip key={d.value} pressed={difficulty.includes(d.value)} onClick={() => toggle(difficulty, d.value, setDifficulty)}>
                {d.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Type">
            <span className="mr-1 text-caption text-subtle">Type</span>
            {TYPES.map((t) => (
              <Chip key={t.value} pressed={types.includes(t.value)} onClick={() => toggle(types, t.value, setTypes)}>
                {t.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Button variant="ai" icon={Sparkles} onClick={generate} loading={task.status === "running"}>
            Generate
          </Button>
          <p className="min-w-0 flex-1 text-caption text-subtle">
            Nothing is added to a set until you accept it. Keys the model cannot check are labelled.
          </p>
        </div>
        {task.status !== "idle" && task.status !== "done" && <Trace task={task} onCancel={cancel} onRetry={generate} className="mt-3" />}
      </Plate>

      {!generated ? (
        <Plate variant="quiet" className="p-6 text-center">
          <p className="text-body-sm text-muted">Choose your mix and generate. Candidates appear here for review.</p>
        </Plate>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No candidates match that mix"
          description="This source has nothing at that combination of level, difficulty and type. Widen the mix, or choose another source."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setLevels([]);
                setDifficulty([]);
                setTypes([]);
              }}
            >
              Clear the mix
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {candidates.map((c) => (
            <li key={c.id}>
              <CandidateCard dest={dest} candidate={c} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const setPaneContent = (
    <div className="space-y-4">
      {set.length === 0 ? (
        <Plate variant="quiet" className="p-6 text-center">
          <h2 className="text-title text-ink">Your set is empty</h2>
          <p className="mt-1 text-body-sm text-muted">Accept a candidate on the bench and it joins the set.</p>
        </Plate>
      ) : (
        <>
          <Practice dest={dest} items={set} />
          <ol className="space-y-2">
            {set.map((c, i) => (
              <li key={c.id}>
                <Plate className="flex items-start gap-3 p-3.5">
                  <span className="mt-0.5 font-mono text-caption text-subtle">{i + 1}</span>
                  <p className="min-w-0 flex-1 text-body-sm text-ink"><Inline text={state.candidateEdits[c.id]?.stem ?? c.stem} /></p>
                  <IconButton
                    label="Remove from the set"
                    size="sm"
                    onClick={() => update((s) => ({ ...s, setQuestions: s.setQuestions.filter((x) => x !== c.id) }))}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </IconButton>
                </Plate>
              </li>
            ))}
          </ol>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              const text = set
                .map((c, i) => `${i + 1}. ${state.candidateEdits[c.id]?.stem ?? c.stem}\n   Key: ${state.candidateEdits[c.id]?.key ?? c.key}`)
                .join("\n\n");
              try {
                await navigator.clipboard.writeText(text);
                announce("Set copied.");
              } catch {
                announce("Copy is not available in this browser.");
              }
            }}
          >
            Copy the set
          </Button>
        </>
      )}
    </div>
  );

  const rolePane = (
    <div className="space-y-3">
      <Plate className="p-4">
        <h3 className="eyebrow">What Gnostiri does here</h3>
        <p className="mt-2 text-body-sm text-muted">{capabilityById("questions").role}</p>
      </Plate>
      <Plate className="p-4">
        <h3 className="eyebrow">What the labels mean</h3>
        <dl className="mt-2 space-y-3 text-body-sm">
          <div>
            <dt className="font-medium text-ink">Machine-checked</dt>
            <dd className="text-muted">The key was computed or matched against the source, so it can be trusted as far as the source can be.</dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Needs review</dt>
            <dd className="text-muted">The key is prose. A model cannot verify prose, so a person has to read it before the question is used.</dd>
          </div>
        </dl>
      </Plate>
    </div>
  );

  return (
    <DataStates
      empty={
        <EmptyState
          icon={ListChecks}
          title="No questions yet"
          description="Choose a source and generate. Every candidate is reviewed by you before it becomes a question."
        />
      }
    >
      <Split
        label="Questions"
        active={pane}
        onActive={setPane}
        main={{ id: "bench", label: "Bench", content: benchPane }}
        aside={[
          { id: "set", label: `Your set (${set.length})`, content: setPaneContent },
          { id: "about", label: "About", content: rolePane },
        ]}
      />
    </DataStates>
  );
}

/* ── One candidate ───────────────────────────────────────────────────────── */

function CandidateCard({ dest, candidate: c }: { dest: DestId; candidate: Candidate }) {
  const { state, update, log } = useStore();
  const [editing, setEditing] = useState(false);
  const edit = state.candidateEdits[c.id];
  const stem = edit?.stem ?? c.stem;
  const key = edit?.key ?? c.key;
  const inSet = state.setQuestions.includes(c.id);
  const needsReview = c.check === "needs-review";

  const save = (patch: { stem?: string; key?: string }) =>
    update((s) => ({ ...s, candidateEdits: { ...s.candidateEdits, [c.id]: { stem, key, ...patch } } }));

  const accept = () => {
    update((s) => ({ ...s, setQuestions: s.setQuestions.includes(c.id) ? s.setQuestions : [...s.setQuestions, c.id] }));
    log({ dest, cap: "questions", title: "Accepted a question", detail: c.anchor, to: capPath(dest, "questions") });
    announce("Added to your set.");
  };

  return (
    <Plate className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{c.level}</Badge>
        <Badge tone="neutral">
          <span className="flex gap-0.5" aria-hidden>
            {[1, 2, 3].map((n) => (
              <span key={n} className={cn("h-1.5 w-1.5 rounded-full", n <= c.difficulty ? "bg-current" : "bg-line-strong/50")} />
            ))}
          </span>
          {DIFFICULTY[c.difficulty - 1].label}
        </Badge>
        <Badge tone="neutral">{TYPES.find((t) => t.value === c.type)?.label}</Badge>
        <Badge tone={needsReview ? "warning" : "success"} icon={needsReview ? undefined : Check}>
          {needsReview ? "Needs review" : "Machine-checked"}
        </Badge>
        <span className="font-mono text-caption text-subtle">{c.anchor}</span>
      </div>

      {editing ? (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor={`${c.id}-stem`} className="block text-caption text-subtle">
              Question
            </label>
            <textarea
              id={`${c.id}-stem`}
              rows={3}
              value={stem}
              onChange={(e) => save({ stem: e.target.value })}
              className="mt-1 w-full rounded-sm border border-line-input bg-surface-2 px-3 py-2 text-body text-ink"
            />
          </div>
          <div>
            <label htmlFor={`${c.id}-key`} className="block text-caption text-subtle">
              Key
            </label>
            <input
              id={`${c.id}-key`}
              type="text"
              value={key}
              onChange={(e) => save({ key: e.target.value })}
              className="mt-1 h-control-md min-h-[44px] w-full rounded-sm border border-line-input bg-surface-2 px-3 text-body text-ink"
            />
          </div>
        </div>
      ) : (
        <>
          <p className="mt-3 text-body text-ink"><Inline text={stem} /></p>
          {c.options && (
            <ul className="mt-2 space-y-1">
              {c.options.map((o, i) => (
                <li key={i} className={cn("flex gap-2 text-body-sm", o === key ? "font-medium text-ink" : "text-muted")}>
                  <span className="font-mono text-caption text-subtle">{String.fromCharCode(65 + i)}</span>
                  <Inline text={o} />
                  {o === key && <span className="text-caption text-success-text">· key</span>}
                </li>
              ))}
            </ul>
          )}
          {!c.options && (
            <p className="mt-2 text-body-sm text-muted">
              <span className="font-medium text-ink">Key:</span> <Inline text={key} />
            </p>
          )}
        </>
      )}

      <div className="ai-edge mt-3 bg-gold/5 py-1 pl-3">
        <Byline>why this is the key</Byline>
        <p className="scholar-sm mt-1"><Inline text={c.rationale} /></p>
      </div>

      {needsReview && (
        <p className="mt-3 text-caption text-warning-text">
          This key is prose, so it has not been verified. Read it against the source before you use the question.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {inSet ? (
          <>
            <Badge tone="success" icon={Check}>
              In your set
            </Badge>
            <Button size="sm" variant="ghost" onClick={() => update((s) => ({ ...s, setQuestions: s.setQuestions.filter((x) => x !== c.id) }))}>
              Remove
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={accept}>
            Accept
          </Button>
        )}
        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(!editing)}>
          {editing ? "Done" : "Edit"}
        </Button>
        {!inSet && (
          <Button
            size="sm"
            variant="ghost"
            icon={X}
            onClick={() => update((s) => ({ ...s, decisions: { ...s.decisions, [`q:${c.id}`]: "rejected" } }))}
          >
            Reject
          </Button>
        )}
      </div>
    </Plate>
  );
}

/* ── Try the set ─────────────────────────────────────────────────────────── */

function Practice({ dest, items }: { dest: DestId; items: Candidate[] }) {
  const { state, log } = useStore();
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const c = items[index];
  const key = state.candidateEdits[c.id]?.key ?? c.key;
  const stem = state.candidateEdits[c.id]?.stem ?? c.stem;
  const selfMarked = c.type !== "mcq";
  const right = selfMarked ? false : answer === key;

  const next = (got: boolean) => {
    if (got) setScore((s) => s + 1);
    if (index + 1 >= items.length) {
      setFinished(true);
      log({ dest, cap: "questions", title: "Went through a question set", detail: `${items.length} questions`, to: capPath(dest, "questions") });
    } else {
      setIndex((i) => i + 1);
      setAnswer("");
      setChecked(false);
    }
  };

  if (!started) {
    return (
      <Plate variant="ai" className="p-5">
        <h2 className="text-title text-ink">Try the set</h2>
        <p className="mt-1 text-body-sm text-muted">
          {items.length} question{items.length === 1 ? "" : "s"}. Prose answers are marked by you, against the key.
        </p>
        <Button
          className="mt-3"
          icon={Play}
          onClick={() => {
            setStarted(true);
            setIndex(0);
            setScore(0);
            setFinished(false);
            setAnswer("");
            setChecked(false);
          }}
        >
          Start
        </Button>
      </Plate>
    );
  }

  if (finished) {
    return (
      <Plate variant="ai" className="p-5">
        <h2 className="text-title text-ink">Done</h2>
        <p className="scholar mt-2">
          {score} of {items.length} right. {score === items.length ? "The set is solid." : "The ones you missed are worth another look."}
        </p>
        <Button className="mt-3" variant="secondary" onClick={() => setStarted(false)}>
          Back to the set
        </Button>
      </Plate>
    );
  }

  return (
    <Plate className="p-5">
      <p className="eyebrow">
        Question {index + 1} of {items.length}
      </p>
      <p className="mt-2 text-body text-ink"><Inline text={stem} /></p>
      {c.options ? (
        <div role="radiogroup" aria-label={stem} className="mt-3 space-y-2">
          {c.options.map((o) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={answer === o}
              disabled={checked}
              onClick={() => setAnswer(o)}
              className={cn(
                "flex min-h-[44px] w-full items-center gap-3 rounded-sm border px-3.5 py-2 text-left text-body transition-colors",
                answer === o ? "border-accent bg-wash-selected" : "border-line bg-surface-2 hover:border-line-strong",
              )}
            >
              <Inline text={o} />
            </button>
          ))}
        </div>
      ) : (
        <textarea
          rows={3}
          value={answer}
          disabled={checked}
          onChange={(e) => setAnswer(e.target.value)}
          aria-label="Your answer"
          className="mt-3 w-full rounded-sm border border-line-input bg-surface-2 px-3 py-2 text-body text-ink"
        />
      )}

      {!checked ? (
        <Button className="mt-4" onClick={() => setChecked(true)} disabled={!answer.trim()}>
          {selfMarked ? "Show the key" : "Check"}
        </Button>
      ) : (
        <div className="mt-4">
          <p className="scholar-sm">
            <span className="font-sans font-semibold text-ink">Key.</span> <Inline text={key} />
          </p>
          <p className="mt-1 text-body-sm text-muted"><Inline text={c.rationale} /></p>
          {selfMarked ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 basis-full text-caption text-subtle @tablet:basis-0">Mark yourself against the key.</p>
              <Button size="sm" onClick={() => next(true)}>
                I had it
              </Button>
              <Button size="sm" variant="secondary" onClick={() => next(false)}>
                I missed it
              </Button>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 text-body-sm text-ink">{right ? "Right." : "Not quite."}</p>
              <Button size="sm" onClick={() => next(right)}>
                {index + 1 >= items.length ? "Finish" : "Next"}
              </Button>
            </div>
          )}
        </div>
      )}
    </Plate>
  );
}
