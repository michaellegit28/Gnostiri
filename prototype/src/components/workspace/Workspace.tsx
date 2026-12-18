import { useState, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { GROUPS, capabilityById, contextsFor, divisionById } from "../../data/registry";
import type { CapabilityId, Context, DestId } from "../../data/types";
import { cn } from "../../lib/utils";
import { TabPanel, Tabs, type TabItem } from "../controls";
import { Popover } from "../overlay";
import { Badge, Button, EmptyState, subjectColor } from "../ui";

/* ─────────────────────────────────────────────────────────────────────────────
   WORKSPACE
   The frame every capability shares: a header that says what this is and what
   the AI is working on, and a split that puts the student's work beside
   Gnostiri's reading of it.

   On a phone or tablet the split becomes tabs, so nothing is buried below a
   long scroll. From a laptop up, the student's work is always visible and
   Gnostiri's reading sits in a rail beside it.
   ──────────────────────────────────────────────────────────────────────────── */

/** The context each workspace has sample material for, per division. */
export const SAMPLE_CONTEXT: Record<CapabilityId, Record<DestId, string>> = {
  tutor: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sky" },
  professor: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sound" },
  pdf: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sky" },
  lecture: { highschool: "hs-bio", university: "uni-phy204", discovery: "disc-sound" },
  notes: { highschool: "hs-bio", university: "uni-chm102", discovery: "disc-sky" },
  research: { highschool: "hs-bio", university: "uni-csc201", discovery: "disc-sound" },
  questions: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sky" },
  assess: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sky" },
  knowledge: { highschool: "hs-phy", university: "uni-phy204", discovery: "disc-sky" },
};

/** The context a workspace is working on. Resets to the sample on reload. */
export function useWorkspaceContext(dest: DestId, cap: CapabilityId) {
  const contexts = contextsFor(dest);
  const sample = contexts.find((c) => c.id === SAMPLE_CONTEXT[cap][dest]) ?? contexts[0];
  const [id, setId] = useState(sample.id);
  const context = contexts.find((c) => c.id === id) ?? sample;
  return { context, contexts, sample, setContext: setId, hasSample: context.id === sample.id };
}

export function WorkspaceHeader({
  dest,
  cap,
  context,
  contexts,
  onContext,
  sampleId,
  actions,
  meta,
}: {
  dest: DestId;
  cap: CapabilityId;
  context?: Context;
  contexts?: Context[];
  onContext?: (id: string) => void;
  sampleId?: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  const c = capabilityById(cap);
  const d = divisionById(dest);
  const group = GROUPS.find((g) => g.id === c.group)!;
  return (
    <header className="mb-6 @tablet:mb-8">
      <p className="eyebrow mb-2">
        {d.name} · {group.label}
      </p>
      <div className="flex flex-col gap-4 @tablet:flex-row @tablet:items-end @tablet:justify-between">
        <div className="min-w-0">
          <h1 className="text-display-lg text-ink">{c.name[dest]}</h1>
          <p className="mt-2 max-w-measure text-body text-muted">{c.promise[dest]}</p>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {(context || meta) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {context && contexts && onContext && (
            <ContextPicker context={context} contexts={contexts} onChange={onContext} sampleId={sampleId} />
          )}
          {meta}
        </div>
      )}
    </header>
  );
}

export function ContextPicker({
  context,
  contexts,
  onChange,
  sampleId,
}: {
  context: Context;
  contexts: Context[];
  onChange: (id: string) => void;
  sampleId?: string;
}) {
  return (
    <Popover
      label="What Gnostiri is working on"
      widthClass="w-[min(24rem,calc(100cqw-2rem))]"
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface-2 px-3 text-body-sm text-ink transition-colors hover:border-line-strong @laptop:min-h-[34px]"
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: subjectColor(context.subject) }} aria-hidden />
          <span className="min-w-0 truncate">{context.line}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div className="p-2">
          <p className="px-2 pb-1.5 pt-1 text-caption text-subtle">Gnostiri works inside one context at a time.</p>
          <ul className="space-y-0.5">
            {contexts.map((c) => {
              const active = c.id === context.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => {
                      onChange(c.id);
                      close();
                    }}
                    className={cn(
                      "flex min-h-[44px] w-full items-center gap-2.5 rounded-sm px-2 text-left text-body-sm transition-colors",
                      active ? "bg-wash-selected text-ink" : "text-ink hover:bg-wash-hover",
                    )}
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: subjectColor(c.subject) }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{c.line}</span>
                    {c.id === sampleId && <Badge tone="neutral">Sample</Badge>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Popover>
  );
}

/** The designed empty state for a context the prototype has no material for. */
export function NoSample({
  dest,
  cap,
  context,
  sample,
  onSwitch,
  action,
}: {
  dest: DestId;
  cap: CapabilityId;
  context: Context;
  sample: Context;
  onSwitch: (id: string) => void;
  action?: ReactNode;
}) {
  const c = capabilityById(cap);
  return (
    <EmptyState
      icon={c.icon}
      title={`Nothing in ${context.title} yet`}
      description={`This prototype ships sample material for ${sample.line}. In the product, ${c.name[dest]} opens on what you have in ${context.code ?? context.title}: your uploads, your recordings and your notes.`}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => onSwitch(sample.id)}>Open {sample.code ?? sample.title}</Button>
          {action}
        </div>
      }
    />
  );
}

/* ── Split ───────────────────────────────────────────────────────────────── */

export type Pane = { id: string; label: string; icon?: LucideIcon; content: ReactNode };

export function Split({
  main,
  aside,
  label,
  active: activeProp,
  onActive,
}: {
  main: Pane;
  aside: Pane[];
  label: string;
  /** Controlled mode: the screen decides which pane is showing. */
  active?: string;
  onActive?: (id: string) => void;
}) {
  const [internal, setInternal] = useState(main.id);
  const active = activeProp ?? internal;
  const setActive = onActive ?? setInternal;
  const asideActive = active === main.id ? aside[0].id : active;
  const toItem = (p: Pane): TabItem => ({ id: p.id, label: p.label, icon: p.icon });

  // One DOM for every width. Below a laptop the panes are tabs; from a laptop
  // up the work stays on the left and Gnostiri's reading sits beside it. The
  // panes are never unmounted to change the layout, so a half-written answer
  // survives a window resized across the breakpoint.
  return (
    <div className="grid items-start gap-6 @desktop:gap-8 @laptop:grid-cols-[minmax(0,1fr)_var(--aside-w)]">
      <Tabs prefix="all-" className="@laptop:hidden" items={[main, ...aside].map(toItem)} value={active} onChange={setActive} label={label} />
      <div className={cn("min-w-0", active !== main.id && "hidden @laptop:block")}>{main.content}</div>
      <aside
        aria-label={`${label}: Gnostiri's reading`}
        className={cn("min-w-0 @laptop:sticky @laptop:top-4", active === main.id && "hidden @laptop:block")}
      >
        <Tabs
          prefix="aside-"
          className="hidden @laptop:flex"
          items={aside.map(toItem)}
          value={asideActive}
          onChange={setActive}
          label={`${label}: Gnostiri's reading`}
        />
        {aside.map((p) => (
          <TabPanel key={p.id} id={p.id} prefix="aside-" className={cn(active !== p.id && "hidden")}>
            {p.content}
          </TabPanel>
        ))}
      </aside>
    </div>
  );
}

/* ── Workspace skeleton ──────────────────────────────────────────────────── */

export function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <span className="sr-only">Loading…</span>
      <div className="animate-shimmer h-3 w-32 rounded-xs bg-surface-2" />
      <div className="animate-shimmer mt-3 h-9 w-2/3 max-w-md rounded-xs bg-surface-2" />
      <div className="animate-shimmer mt-3 h-4 w-full max-w-xl rounded-xs bg-surface-2" />
      <div className="mt-8 grid gap-6 @laptop:grid-cols-[minmax(0,1fr)_var(--aside-w)]">
        <div className="space-y-4">
          <div className="animate-shimmer h-40 w-full rounded-md bg-surface-2" />
          <div className="animate-shimmer h-28 w-full rounded-md bg-surface-2" />
          <div className="animate-shimmer h-28 w-full rounded-md bg-surface-2" />
        </div>
        <div className="space-y-4">
          <div className="animate-shimmer h-10 w-full rounded-sm bg-surface-2" />
          <div className="animate-shimmer h-56 w-full rounded-md bg-surface-2" />
        </div>
      </div>
    </div>
  );
}
