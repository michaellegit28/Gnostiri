import { useMemo, useState } from "react";
import { Check, Download, Pencil, RotateCcw, Search, X } from "lucide-react";
import { Byline, Cited } from "../../components/ai/Cite";
import { Trace } from "../../components/ai/Trace";
import { Segmented, Textarea } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Chip, Plate } from "../../components/ui";
import { NoSample, Split, WorkspaceHeader, useWorkspaceContext } from "../../components/workspace/Workspace";
import { RESEARCH } from "../../data/research";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, Research, ResearchClaim, ResearchSource, Stance } from "../../data/types";
import { announce } from "../../lib/a11y";
import { useTask } from "../../lib/ai";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, useFrame } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   RESEARCH ASSISTANT — the evidence desk
   The matrix is the workspace: every claim against every source, with
   Gnostiri's reading of each cell and the sentence behind it. Any cell can be
   overruled. The draft is a draft: Gnostiri writes it with citations, the
   student edits it, and disagreement is flagged rather than averaged away.
   ──────────────────────────────────────────────────────────────────────────── */

type RS = { question: string; excluded: string[]; stances: Record<string, Stance>; draft: string };

const STANCE: Record<Stance, { label: string; glyph: string; cls: string }> = {
  supports: { label: "Supports", glyph: "✓", cls: "border-success/40 bg-success/10 text-success-text" },
  contradicts: { label: "Contradicts", glyph: "✕", cls: "border-danger/40 bg-danger/10 text-danger-text" },
  mentions: { label: "Mentions", glyph: "·", cls: "border-line bg-surface-2 text-muted" },
  silent: { label: "Silent", glyph: "–", cls: "border-line bg-transparent text-subtle" },
};

const QUALITY: Record<ResearchSource["quality"], { label: string; tone: "success" | "warning" | "neutral" }> = {
  reviewed: { label: "Reviewed", tone: "success" },
  "not-reviewed": { label: "Not reviewed", tone: "warning" },
  opinion: { label: "Opinion", tone: "neutral" },
};

const STOP = new Set(["the", "a", "an", "and", "or", "of", "in", "on", "to", "for", "with", "what", "did", "is", "are", "it", "its", "other", "that", "this", "from", "by"]);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

export function ResearchWorkspace({ dest }: { dest: DestId }) {
  const research = RESEARCH[dest];
  const ws = useWorkspaceContext(dest, "research");
  usePageTitle(capabilityById("research").name[dest]);
  return (
    <>
      <WorkspaceHeader
        dest={dest}
        cap="research"
        context={ws.context}
        contexts={ws.contexts}
        onContext={ws.setContext}
        sampleId={ws.sample.id}
        meta={ws.hasSample ? <Badge tone="neutral">Sample library · {research.sources.length} sources</Badge> : undefined}
      />
      {ws.hasSample ? (
        <Desk key={research.id} dest={dest} research={research} />
      ) : (
        <NoSample dest={dest} cap="research" context={ws.context} sample={ws.sample} onSwitch={ws.setContext} />
      )}
    </>
  );
}

function Desk({ dest, research }: { dest: DestId; research: Research }) {
  const { state, update, log } = useStore();
  const { task, run, cancel } = useTask();
  const frame = useFrame();
  const rs: RS = state.research[research.id] ?? {
    question: research.question,
    excluded: [],
    stances: {},
    draft: research.synthesis,
  };
  const [thread, setThread] = useState<string | null>(null);
  const [cell, setCell] = useState<{ claimId: string; sourceId: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [noResults, setNoResults] = useState<string | null>(null);
  const [pane, setPane] = useState("matrix");

  const setRs = (fn: (prev: RS) => RS) =>
    update((s) => ({
      ...s,
      research: {
        ...s.research,
        [research.id]: fn(s.research[research.id] ?? { question: research.question, excluded: [], stances: {}, draft: research.synthesis }),
      },
    }));

  const number = (id: string) => research.sources.findIndex((s) => s.id === id) + 1;
  const visible = research.sources.filter((s) => !rs.excluded.includes(s.id));
  const shown = useMemo(() => {
    if (!thread) return visible;
    const t = new Set(words(thread));
    return visible.filter((s) => words(`${s.title} ${s.snippet}`).some((w) => t.has(w)));
  }, [thread, visible]);
  const edited = rs.draft !== research.synthesis;

  const search = () => {
    const q = rs.question.trim();
    if (!q) return;
    setNoResults(null);
    run(
      "Searching for evidence",
      [
        { label: "Searching the threads", detail: `${research.threads.length} threads` },
        { label: "Reading the sources", detail: `${research.sources.length} sources` },
        { label: "Reading each source for stance" },
        { label: "Drafting with citations" },
      ],
      () => {
        if (q.toLowerCase() === research.question.toLowerCase()) {
          announce(`Up to date: ${research.sources.length} sources and ${research.claims.length} claims.`);
          log({ dest, cap: "research", title: "Re-ran the search", detail: `${research.sources.length} sources, no new ones`, to: capPath(dest, "research") });
        } else {
          setNoResults(q);
          announce("No sources for that question in this sample library.");
        }
      },
    );
  };

  const stanceOf = (claim: ResearchClaim, sourceId: string): Stance => rs.stances[`${claim.id}:${sourceId}`] ?? claim.cells[sourceId] ?? "silent";
  const overruled = (claim: ResearchClaim, sourceId: string) => rs.stances[`${claim.id}:${sourceId}`] !== undefined;

  const setStance = (claim: ResearchClaim, sourceId: string, value: Stance) => {
    const key = `${claim.id}:${sourceId}`;
    setRs((prev) => {
      const stances = { ...prev.stances };
      if (value === (claim.cells[sourceId] ?? "silent")) delete stances[key];
      else stances[key] = value;
      return { ...prev, stances };
    });
    log({ dest, cap: "research", title: "You changed a reading", detail: `${claim.text} · source [${number(sourceId)}]`, to: capPath(dest, "research") });
  };

  const toggleSource = (id: string) =>
    setRs((prev) => ({ ...prev, excluded: prev.excluded.includes(id) ? prev.excluded.filter((x) => x !== id) : [...prev.excluded, id] }));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rs.draft);
      announce("Draft copied.");
    } catch {
      announce("Copy is not available in this browser. Select the draft and copy it by hand.");
    }
  };

  const download = () => {
    const text = `# ${rs.question}\n\n${rs.draft}\n\n## Sources\n${visible
      .map((s) => `[${number(s.id)}] ${s.authors} (${s.year}). ${s.title}. ${s.venue}.`)
      .join("\n")}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "gnostiri-research-draft.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeCell = cell ? { claim: research.claims.find((c) => c.id === cell.claimId)!, source: research.sources.find((s) => s.id === cell.sourceId)! } : null;
  const citedButExcluded = research.sources.filter((s) => rs.excluded.includes(s.id) && rs.draft.includes(`[${number(s.id)}]`));

  const matrixPane = (
    <div className="space-y-4">
      <Plate className="p-5">
        <label htmlFor="research-q" className="eyebrow block">
          Your question
        </label>
        <div className="mt-2 flex flex-col gap-2 @tablet:flex-row">
          <input
            id="research-q"
            type="text"
            value={rs.question}
            onChange={(e) => setRs((prev) => ({ ...prev, question: e.target.value }))}
            className="h-control-md min-h-[44px] min-w-0 flex-1 rounded-sm border border-line-input bg-surface-2 px-3.5 text-body text-ink"
          />
          <Button variant="ai" icon={Search} onClick={search} loading={task.status === "running"}>
            Search
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Threads">
          <Chip pressed={thread === null} onClick={() => setThread(null)} count={visible.length}>
            All sources
          </Chip>
          {research.threads.map((t) => (
            <Chip key={t} pressed={thread === t} onClick={() => setThread(thread === t ? null : t)}>
              {t}
            </Chip>
          ))}
        </div>
        {task.status !== "idle" && task.status !== "done" && <Trace task={task} onCancel={cancel} onRetry={search} className="mt-3" />}
        {noResults && (
          <p role="status" className="mt-3 rounded-sm border border-line bg-bg px-3.5 py-3 text-body-sm text-muted">
            No sources for “{noResults}” in this sample library. The matrix still shows the {research.sources.length} sources for the
            original question.{" "}
            <button type="button" onClick={() => setRs((prev) => ({ ...prev, question: research.question }))} className="text-link hover:underline">
              Restore the original question
            </button>
          </p>
        )}
      </Plate>

      <Plate className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-title text-ink">What each source says about each claim</h2>
          <p className="text-caption text-subtle">Select a cell to see the sentence behind it, or to overrule the reading.</p>
        </div>

        {shown.length === 0 ? (
          <p className="mt-4 text-body-sm text-muted">No source in this view matches that thread. Choose “All sources” to see everything.</p>
        ) : frame.isLaptop ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Claims by sources. Each cell is Gnostiri's reading of what the source says about the claim.</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[38%] pb-2 pr-3 align-bottom text-caption font-medium text-subtle">
                    Claim
                  </th>
                  {shown.map((s) => (
                    <th key={s.id} scope="col" className="px-1 pb-2 text-center align-bottom">
                      <span className="block font-mono text-caption text-ink">[{number(s.id)}]</span>
                      <span className="mt-0.5 block truncate text-[11px] font-normal text-subtle" title={s.title}>
                        {s.authors.split(",")[0]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {research.claims.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <th scope="row" className="py-3 pr-3 align-top text-body-sm font-medium text-ink">
                      <Inline text={c.text} />
                    </th>
                    {shown.map((s) => {
                      const st = stanceOf(c, s.id);
                      const picked = cell?.claimId === c.id && cell?.sourceId === s.id;
                      return (
                        <td key={s.id} className="p-1 text-center align-middle">
                          <button
                            type="button"
                            aria-pressed={picked}
                            aria-label={`${c.text}. Source ${number(s.id)}, ${s.title}: ${STANCE[st].label}${overruled(c, s.id) ? " (your reading)" : ""}. Change the reading.`}
                            onClick={() => setCell(picked ? null : { claimId: c.id, sourceId: s.id })}
                            className={cn(
                              "mx-auto grid h-11 w-11 place-items-center rounded-sm border text-body transition-colors",
                              STANCE[st].cls,
                              picked && "ring-2 ring-accent",
                            )}
                          >
                            <span aria-hidden>{STANCE[st].glyph}</span>
                            {overruled(c, s.id) && <span className="h-1 w-1 rounded-full bg-current" aria-hidden />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {research.claims.map((c) => (
              <li key={c.id} className="rounded-sm border border-line bg-bg p-3.5">
                <p className="text-body-sm font-medium text-ink"><Inline text={c.text} /></p>
                <ul className="mt-2 space-y-1">
                  {shown.map((s) => {
                    const st = stanceOf(c, s.id);
                    const picked = cell?.claimId === c.id && cell?.sourceId === s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          aria-pressed={picked}
                          onClick={() => setCell(picked ? null : { claimId: c.id, sourceId: s.id })}
                          className={cn(
                            "flex min-h-[44px] w-full items-center gap-2 rounded-sm px-2 text-left text-body-sm transition-colors hover:bg-wash-hover",
                            picked && "bg-wash-selected",
                          )}
                        >
                          <span className="font-mono text-caption text-subtle">[{number(s.id)}]</span>
                          <span className="min-w-0 flex-1 truncate text-muted">{s.title}</span>
                          <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-caption", STANCE[st].cls)}>
                            {STANCE[st].glyph} {STANCE[st].label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3">
          {(Object.keys(STANCE) as Stance[]).map((k) => (
            <span key={k} className="text-caption text-subtle">
              <span aria-hidden className="font-mono">
                {STANCE[k].glyph}
              </span>{" "}
              {STANCE[k].label}
            </span>
          ))}
        </div>
      </Plate>

      {activeCell && (
        <Plate variant="ai" className="p-5" aria-label="The reading behind a cell">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-gold-text">
                Source [{number(activeCell.source.id)}] · {activeCell.source.authors} ({activeCell.source.year})
              </p>
              <p className="mt-1 text-body-sm font-medium text-ink"><Inline text={activeCell.claim.text} /></p>
              {activeCell.claim.quotes[activeCell.source.id] ? (
                <blockquote className="scholar-sm mt-3 border-l-2 border-line-strong pl-3">
                  “<Inline text={activeCell.claim.quotes[activeCell.source.id]} />”
                </blockquote>
              ) : (
                <p className="scholar-sm mt-3 text-muted">This source does not address the claim, so there is no sentence to quote.</p>
              )}
              <div className="mt-4">
                <p className="mb-2 text-body-sm text-muted">
                  {overruled(activeCell.claim, activeCell.source.id) ? "Your reading:" : "Gnostiri reads this as:"}
                </p>
                <Segmented
                  items={(Object.keys(STANCE) as Stance[]).map((k) => ({ value: k, label: STANCE[k].label }))}
                  value={stanceOf(activeCell.claim, activeCell.source.id)}
                  onChange={(v) => setStance(activeCell.claim, activeCell.source.id, v)}
                  label="Reading of this source"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCell(null)}
              aria-label="Close"
              className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-xs text-subtle hover:bg-wash-hover hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </Plate>
      )}

      <Plate className="ai-edge p-5">
        <p className="eyebrow">Where the evidence disagrees</p>
        <p className="scholar-sm mt-2"><Inline text={research.tension.text} /></p>
      </Plate>
    </div>
  );

  const sourcesPane = (
    <div className="space-y-3">
      <p className="text-body-sm text-muted">
        Every source is a sample, written for this prototype. The quality label is part of the evidence: weigh it.
      </p>
      <ol className="space-y-3">
        {research.sources.map((s) => {
          const off = rs.excluded.includes(s.id);
          const q = QUALITY[s.quality];
          return (
            <li key={s.id}>
              <Plate className={cn("p-4", off && "opacity-60")}>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0 font-mono text-caption text-ink">[{number(s.id)}]</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body-sm font-medium text-ink"><Inline text={s.title} /></p>
                    <p className="mt-0.5 text-caption text-subtle">
                      {s.authors} ({s.year}) · {s.venue}
                    </p>
                    <p className="mt-2 text-body-sm text-muted"><Inline text={s.snippet} /></p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone={q.tone}>{q.label}</Badge>
                      <Badge tone="neutral">{s.kind}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => toggleSource(s.id)} className="ml-auto">
                        {off ? "Include again" : "Exclude"}
                      </Button>
                    </div>
                  </div>
                </div>
              </Plate>
            </li>
          );
        })}
      </ol>
      <Button
        size="sm"
        variant="secondary"
        icon={Search}
        onClick={() => {
          setPane("matrix");
          search();
        }}
      >
        Look for more sources
      </Button>
    </div>
  );

  const draftPane = (
    <div className="space-y-3">
      <div className="ai-surface p-4">
        <Byline>{edited ? "draft, edited by you" : "draft, from the matrix"}</Byline>
        {editing ? (
          <Textarea
            label="Your draft"
            rows={10}
            value={rs.draft}
            onChange={(e) => setRs((prev) => ({ ...prev, draft: e.target.value }))}
            hint="Citation markers like [2] stay live: they link to the source."
            className="mt-2 font-scholar"
          />
        ) : (
          <p className="scholar-sm mt-2">
            <Cited text={rs.draft} onCite={() => setPane("sources")} label={(n) => research.sources[n - 1]?.title} />
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={editing ? Check : Pencil} onClick={() => setEditing(!editing)}>
            {editing ? "Done editing" : "Edit"}
          </Button>
          <Button size="sm" variant="ghost" onClick={copy}>
            Copy
          </Button>
          <Button size="sm" variant="ghost" icon={Download} onClick={download}>
            Download .md
          </Button>
          {edited && (
            <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setRs((prev) => ({ ...prev, draft: research.synthesis }))}>
              Restore Gnostiri's draft
            </Button>
          )}
        </div>
      </div>

      {citedButExcluded.length > 0 && (
        <p role="status" className="rounded-sm border border-line bg-bg px-3.5 py-3 text-body-sm text-muted">
          The draft still cites {citedButExcluded.map((s) => `[${number(s.id)}]`).join(", ")}, which you excluded.{" "}
          {citedButExcluded.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setRs((prev) => ({ ...prev, draft: prev.draft.split(`[${number(s.id)}]`).join("") }))}
              className="text-link hover:underline"
            >
              Remove [{number(s.id)}]
            </button>
          ))}
        </p>
      )}
    </div>
  );

  return (
    <DataStates
      empty={
        <EmptyState
          icon={capabilityById("research").icon}
          title="No research question yet"
          description="Start with a question. Gnostiri finds sources, reads each one for where it stands, and drafts with citations you can check."
        />
      }
    >
      <Split
        label="Research"
        active={pane}
        onActive={setPane}
        main={{ id: "matrix", label: "Matrix", content: matrixPane }}
        aside={[
          { id: "sources", label: "Sources", content: sourcesPane },
          { id: "draft", label: "Draft", content: draftPane },
        ]}
      />
    </DataStates>
  );
}
