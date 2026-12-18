import { Check, Loader2, Square, WifiOff } from "lucide-react";
import type { Task } from "../../lib/ai";
import { cn } from "../../lib/utils";
import { Orbit } from "../brand";
import { Button } from "../ui";

/* ─────────────────────────────────────────────────────────────────────────────
   TRACE
   What Gnostiri is doing, shown next to the thing it is doing it to. A trace
   is not a chat bubble and not a spinner: it names the steps, shows which one
   is running, and can be stopped. Stopping is honest — nothing is changed.
   ──────────────────────────────────────────────────────────────────────────── */

export function Trace({
  task,
  onCancel,
  onRetry,
  className,
  compact = false,
}: {
  task: Task;
  onCancel?: () => void;
  onRetry?: () => void;
  className?: string;
  /** One line: the label and the stop control, without the steps. */
  compact?: boolean;
}) {
  if (task.status === "idle") return null;

  if (task.status === "offline") {
    return (
      <div role="alert" className={cn("ai-surface flex flex-wrap items-center gap-3 px-4 py-3", className)}>
        <WifiOff className="h-4 w-4 shrink-0 text-danger-text" aria-hidden />
        <p className="min-w-0 flex-1 text-body-sm text-ink">
          <span className="font-medium">Gnostiri is offline.</span>{" "}
          <span className="text-muted">{task.label} did not run, and nothing was changed.</span>
        </p>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const done = task.status === "done";
  return (
    <div className={cn("ai-surface lens overflow-hidden", className)} role="status" aria-live="off">
      <div className="flex items-center gap-2.5 px-4 py-2.5">
        {done ? (
          <Check className="h-4 w-4 shrink-0 text-success-text" aria-hidden />
        ) : (
          <Orbit size={16} busy className="text-gold" />
        )}
        <p className="min-w-0 flex-1 truncate text-body-sm font-medium text-ink">
          {task.label}
          {done && <span className="font-normal text-muted"> · done</span>}
        </p>
        {!done && onCancel && (
          <Button size="sm" variant="ghost" icon={Square} onClick={onCancel}>
            Stop
          </Button>
        )}
      </div>
      {!done && !compact && (
        <ol className="space-y-1.5 border-t border-gold/15 px-4 py-3">
          {task.steps.map((s, i) => (
            <li key={i} className={cn("flex items-start gap-2.5 text-body-sm", s.state === "pending" ? "text-subtle" : "text-muted")}>
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center" aria-hidden>
                {s.state === "done" ? (
                  <Check className="h-3.5 w-3.5 text-success-text" />
                ) : s.state === "running" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
                )}
              </span>
              <span className="min-w-0">
                <span className={cn(s.state === "running" && "text-ink")}>{s.label}</span>
                {s.detail && <span className="block text-caption text-subtle">{s.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
