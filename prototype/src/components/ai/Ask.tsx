import { useState, type FormEvent } from "react";
import { CircleHelp, CornerDownLeft, X } from "lucide-react";
import { useStream, useTask } from "../../lib/ai";
import { announce } from "../../lib/a11y";
import { cn } from "../../lib/utils";
import { Button, Chip } from "../ui";
import { Inline } from "../Inline";
import { Anchor, Byline } from "./Cite";
import { Trace } from "./Trace";

/* ─────────────────────────────────────────────────────────────────────────────
   GROUNDED ASK
   A question box that can only answer from a named source, and says so when
   the source does not answer. Three outcomes, all named: an answer with its
   passages, an abstention, or an offline state. There is no fourth outcome
   where Gnostiri guesses.

   The matching is keyword overlap against the source's scripted questions. In
   the product this is retrieval over the document's passages; the contract is
   the same: no passage, no answer.
   ──────────────────────────────────────────────────────────────────────────── */

export type GroundedAsk = { q: string; a: string; cites?: string[] };

export type AskResult =
  | { kind: "answered"; q: string; a: string; cites: string[] }
  | { kind: "abstain"; q: string; searched: string };

const STOP = new Set([
  "the", "a", "an", "is", "are", "was", "were", "do", "does", "did", "what", "why", "how", "when", "where", "which",
  "who", "of", "in", "on", "to", "for", "and", "or", "with", "about", "from", "by", "it", "its", "this", "that",
  "these", "those", "be", "been", "can", "could", "would", "should", "i", "you", "we", "they", "me", "my", "your",
  "tell", "explain", "please", "between", "into", "than", "then", "there", "their", "has", "have", "had", "not",
]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** The scripted question that the student's question overlaps most, or null. */
export function matchAsk(question: string, asks: GroundedAsk[]): GroundedAsk | null {
  const q = tokens(question);
  if (q.length === 0) return null;
  let best: GroundedAsk | null = null;
  let bestScore = 0;
  for (const ask of asks) {
    const t = new Set(tokens(ask.q));
    const hit = q.filter((w) => t.has(w)).length;
    const score = hit / Math.max(1, Math.min(q.length, t.size));
    if (hit >= 2 && score > bestScore) {
      best = ask;
      bestScore = score;
    }
  }
  return bestScore >= 0.5 ? best : null;
}

export function useGroundedAsk(asks: GroundedAsk[], scope: string) {
  const { task, run, reset } = useTask();
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);

  const submit = (q: string) => {
    const text = q.trim();
    if (!text) return;
    // The question moves into the answer, so the box is empty for the next one.
    setQuestion("");
    setAsked(text);
    setResult(null);
    run(
      `Asking about ${scope}`,
      [
        { label: "Searching the source", detail: scope },
        { label: "Reading the passages that match" },
        { label: "Writing the answer with its passages" },
      ],
      () => {
        const hit = matchAsk(text, asks);
        setResult(
          hit
            ? { kind: "answered", q: text, a: hit.a, cites: hit.cites ?? [] }
            : { kind: "abstain", q: text, searched: scope },
        );
        announce(hit ? "Answer ready." : "The source does not answer that question.");
      },
    );
  };

  const clear = () => {
    setResult(null);
    setQuestion("");
    setAsked("");
    reset();
  };

  return { question, setQuestion, asked, result, submit, clear, task };
}

export function AskBox({
  label,
  placeholder,
  scope,
  asks,
  suggestions,
  onCite,
  citeLabel,
  className,
  inputRef,
}: {
  label: string;
  placeholder: string;
  /** What is being searched, in the student's words: "the handout". */
  scope: string;
  asks: GroundedAsk[];
  suggestions?: string[];
  onCite?: (id: string) => void;
  citeLabel?: (id: string) => string;
  className?: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const { question, setQuestion, asked, result, submit, clear, task } = useGroundedAsk(asks, scope);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(question);
  };
  const running = task.status === "running";
  const tries = suggestions ?? asks.map((a) => a.q);

  return (
    <div className={cn("space-y-3", className)}>
      <form onSubmit={onSubmit} className="space-y-1.5">
        <label htmlFor="ask-input" className="block text-body-sm font-medium text-ink">
          {label}
        </label>
        <div className="flex gap-2">
          <input
            id="ask-input"
            ref={inputRef}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            className="h-control-md min-h-[44px] min-w-0 flex-1 rounded-sm border border-line-input bg-surface-2 px-3.5 text-body text-ink placeholder:text-placeholder transition-colors duration-fast focus:border-accent"
          />
          <Button type="submit" variant="ai" icon={CornerDownLeft} loading={running} disabled={!question.trim()}>
            Ask
          </Button>
        </div>
        <p className="text-caption text-subtle">Answers come from {scope} only, and show the passages they came from.</p>
      </form>

      {tries.length > 0 && !result && (
        <div className="flex flex-wrap gap-1.5" aria-label="Questions to try">
          {tries.map((t) => (
            <Chip key={t} onClick={() => submit(t)}>
              {t}
            </Chip>
          ))}
        </div>
      )}

      {task.status !== "idle" && task.status !== "done" && (
        <Trace task={task} onCancel={clear} onRetry={() => submit(asked || question)} />
      )}

      {result?.kind === "answered" && (
        <Answered
          result={result}
          onCite={onCite}
          citeLabel={citeLabel}
          onClear={clear}
        />
      )}
      {result?.kind === "abstain" && (
        <Abstain
          title={`${scope[0].toUpperCase()}${scope.slice(1)} does not answer that`}
          detail={`I looked through ${scope} for “${result.q}” and found no passage that answers it. I would rather say so than guess. Try another wording, or a different source.`}
          action={
            <Button size="sm" variant="secondary" onClick={clear}>
              Ask something else
            </Button>
          }
        />
      )}
    </div>
  );
}

function Answered({
  result,
  onCite,
  citeLabel,
  onClear,
}: {
  result: Extract<AskResult, { kind: "answered" }>;
  onCite?: (id: string) => void;
  citeLabel?: (id: string) => string;
  onClear: () => void;
}) {
  const { shown, done } = useStream(result.a, true);
  return (
    <article className="ai-surface lens overflow-hidden">
      <header className="flex items-start gap-3 px-4 pt-3.5">
        <p className="min-w-0 flex-1 text-body-sm font-medium text-ink"><Inline text={result.q} /></p>
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear this answer"
          className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-xs text-subtle hover:bg-wash-hover hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>
      <div className="px-4 py-3">
        <p className="scholar"><Inline text={shown} /></p>
        {done && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Byline>from</Byline>
            {result.cites.map((id) => (
              <Anchor key={id} text={citeLabel?.(id) ?? id} onClick={() => onCite?.(id)} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/* ── Abstain ─────────────────────────────────────────────────────────────────
   The named state for "I do not know". It says what was searched, why there
   is no answer, and what to do next.                                         */

export function Abstain({
  title,
  detail,
  action,
  className,
}: {
  title: string;
  detail: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" className={cn("ai-surface flex gap-3 px-4 py-4", className)}>
      <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden />
      <div className="min-w-0">
        <h3 className="font-sans text-body font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-body-sm text-muted">{detail}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
