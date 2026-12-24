import { Activity as ActivityIcon, ArrowRight } from "lucide-react";
import { EmptyState, PageHeader, Plate } from "../components/ui";
import { useStore } from "../lib/store";
import { Link, usePageTitle } from "../lib/router";

/* ─────────────────────────────────────────────────────────────────────────────
   ACTIVITY — Gostiri's honest log.
   What the AI did, when it did it, and a link to where it happened. The full
   version of the popover in the top bar: same entries, no cap, newest first.
   ──────────────────────────────────────────────────────────────────────────── */

export function Activity() {
  usePageTitle("Activity");
  const { state } = useStore();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Gostiri"
        title="Activity"
        description="What Gostiri has done, in the order it did it, with a link to where it happened. A log, not a conversation."
      />

      {state.activity.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="Nothing yet"
          description="Every action Gostiri takes is listed here, with a link to where it happened. Work in any workspace and the log fills in."
        />
      ) : (
        <ol className="relative space-y-0 overflow-hidden rounded-md border border-line bg-surface">
          {state.activity.map((a, i) => (
            <li key={a.id} className={i > 0 ? "border-t border-line" : undefined}>
              {a.to ? (
                <Link to={a.to} className="group flex items-start gap-3.5 p-4 transition-colors hover:bg-wash-hover">
                  <ActivityDot />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body text-ink">{a.title}</span>
                    <span className="mt-0.5 block text-caption text-subtle">
                      {a.at}
                      {a.detail ? ` · ${a.detail}` : ""}
                    </span>
                  </span>
                  <ArrowRight
                    className="mt-1 h-4 w-4 shrink-0 text-muted opacity-0 transition-all duration-fast group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden
                  />
                </Link>
              ) : (
                <div className="flex items-start gap-3.5 p-4">
                  <ActivityDot />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body text-ink">{a.title}</span>
                    <span className="mt-0.5 block text-caption text-subtle">
                      {a.at}
                      {a.detail ? ` · ${a.detail}` : ""}
                    </span>
                  </span>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      <Plate className="p-4 text-caption text-subtle">
        The log keeps the last 40 actions in this browser. Nothing leaves this device.
      </Plate>
    </div>
  );
}

function ActivityDot() {
  return (
    <span className="relative mt-1.5 grid h-2.5 w-2.5 shrink-0 place-items-center" aria-hidden>
      <span className="h-2 w-2 rounded-full bg-gold" />
    </span>
  );
}
