import { useState, type ReactNode } from "react";
import { Check, Undo2, X } from "lucide-react";
import { announce } from "../../lib/a11y";
import { useStore, type Decision } from "../../lib/store";
import { cn } from "../../lib/utils";
import { Orbit } from "../brand";
import { Button } from "../ui";

/* ─────────────────────────────────────────────────────────────────────────────
   PROPOSAL
   The unit of AI work that needs a decision. A proposal shows what Gnostiri
   wants to do, what will happen if it is accepted, and two buttons. Once
   decided it collapses to one line with Undo, so a decision is never a
   one-way door and never leaves a stale card on the page.

   The decision is stored by id, so it survives a reload and the same proposal
   is never asked twice.
   ──────────────────────────────────────────────────────────────────────────── */

export function useDecision(id: string) {
  const { state, decide } = useStore();
  const decision = state.decisions[id];
  return {
    decision,
    accept: (said?: string) => decide(id, "accepted", said),
    reject: (said?: string) => decide(id, "rejected", said),
    undo: () => decide(id, null, "Undone"),
  };
}

export function Proposal({
  id,
  title,
  next,
  children,
  onAccept,
  onReject,
  onUndo,
  acceptLabel = "Accept",
  rejectLabel = "Not now",
  className,
  local = false,
}: {
  id: string;
  title: string;
  /** What happens if it is accepted, in one line. */
  next?: string;
  children: ReactNode;
  onAccept?: () => void;
  onReject?: () => void;
  onUndo?: () => void;
  acceptLabel?: string;
  rejectLabel?: string;
  className?: string;
  /** Keep the decision in this component only: for demonstrations, not for real proposals. */
  local?: boolean;
}) {
  const stored = useDecision(id);
  const [localDecision, setLocalDecision] = useState<Decision | undefined>(undefined);
  const decision = local ? localDecision : stored.decision;
  const accept = (said?: string) => (local ? (setLocalDecision("accepted"), announce(said ?? "Accepted")) : stored.accept(said));
  const reject = (said?: string) => (local ? (setLocalDecision("rejected"), announce(said ?? "Declined")) : stored.reject(said));
  const undo = () => (local ? (setLocalDecision(undefined), announce("Undone")) : stored.undo());

  if (decision) {
    return (
      <div className={cn("flex items-center gap-2.5 rounded-sm border border-line bg-surface px-3 py-1.5 text-body-sm", className)}>
        {decision === "accepted" ? (
          <Check className="h-4 w-4 shrink-0 text-success-text" aria-hidden />
        ) : (
          <X className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
        )}
        <span className="min-w-0 flex-1 truncate text-muted">
          <span className="font-medium text-ink">{decision === "accepted" ? "Accepted" : "Declined"}</span> · {title}
        </span>
        <button
          type="button"
          onClick={() => {
            undo();
            onUndo?.();
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xs px-2 text-body-sm text-link hover:underline @laptop:min-h-[32px]"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden />
          Undo
        </button>
      </div>
    );
  }

  return (
    <section aria-label={`Gnostiri's proposal: ${title}`} className={cn("ai-surface lens overflow-hidden", className)}>
      <header className="flex items-center gap-2 px-4 pt-3.5">
        <Orbit size={15} className="text-gold" />
        <p className="eyebrow text-gold-text">Gnostiri proposes</p>
      </header>
      <div className="px-4 py-3">
        <h3 className="font-sans text-body font-semibold text-ink">{title}</h3>
        <div className="mt-2">{children}</div>
      </div>
      <footer className="flex flex-wrap items-center gap-2 border-t border-gold/15 px-4 py-3">
        {next && (
          <p className="min-w-0 basis-full text-caption text-subtle @tablet:flex-1 @tablet:basis-0">
            <span className="font-medium text-muted">Next:</span> {next}
          </p>
        )}
        <Button
          size="sm"
          onClick={() => {
            accept(`Accepted: ${title}`);
            onAccept?.();
          }}
        >
          {acceptLabel}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            reject(`Declined: ${title}`);
            onReject?.();
          }}
        >
          {rejectLabel}
        </Button>
      </footer>
    </section>
  );
}

/* ── Diff ───────────────────────────────────────────────────────────────────
   A change, shown as a change. Lines the student wrote are never touched:
   they appear as context, and only what Gnostiri would add or remove is
   marked. Nothing is applied until the proposal is accepted.                  */

export type DiffLine = { kind: "same" | "add" | "remove"; text: ReactNode };

export function Diff({ lines, className }: { lines: DiffLine[]; className?: string }) {
  return (
    <ul className={cn("overflow-hidden rounded-sm border border-line bg-bg text-body-sm", className)}>
      {lines.map((l, i) => (
        <li
          key={i}
          className={cn(
            "flex gap-2.5 border-b border-line px-3 py-1.5 last:border-b-0",
            l.kind === "add" && "bg-success/10",
            l.kind === "remove" && "bg-danger/10",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "w-3 shrink-0 select-none font-mono",
              l.kind === "add" ? "text-success-text" : l.kind === "remove" ? "text-danger-text" : "text-subtle",
            )}
          >
            {l.kind === "add" ? "+" : l.kind === "remove" ? "−" : " "}
          </span>
          <span className={cn("min-w-0", l.kind === "remove" && "text-muted line-through")}>
            {l.text}
            {l.kind === "add" && <span className="sr-only"> (added)</span>}
            {l.kind === "remove" && <span className="sr-only"> (removed)</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
