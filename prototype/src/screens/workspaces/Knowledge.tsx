import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Network } from "lucide-react";
import { Byline } from "../../components/ai/Cite";
import { Segmented, TabPanel, Tabs } from "../../components/controls";
import { DataStates, EmptyState } from "../../components/DataStates";
import { Inline } from "../../components/Inline";
import { Badge, Button, Chip, Plate, Progress, subjectColor } from "../../components/ui";
import { WorkspaceHeader } from "../../components/workspace/Workspace";
import { GRAPHS, bridgeNodes } from "../../data/knowledge";
import { capPath, capabilityById } from "../../data/registry";
import type { DestId, KEdge, KNode, NodeState } from "../../data/types";
import { NODE_STATE, stateCounts, withMastery, workspaceFor } from "../../lib/knowledge";
import { usePageTitle, useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, useFrame } from "../../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   KNOWLEDGE CONNECTIONS — the map
   A map you can walk with the keyboard, and a list that says the same thing.
   Every state has a word and a mark, never a colour alone. The map is where
   Gnostiri's recommendations come from, so it is also where they can be
   checked: select any concept and the evidence is listed with a link to the
   work that produced it.
   ──────────────────────────────────────────────────────────────────────────── */

const STATE_TONE: Record<NodeState, "success" | "accent" | "warning" | "neutral"> = {
  mastered: "success",
  learning: "accent",
  due: "warning",
  new: "neutral",
};

export function KnowledgeWorkspace({ dest }: { dest: DestId }) {
  const { state, update, log } = useStore();
  const route = useRoute();
  const frame = useFrame();
  usePageTitle(capabilityById("knowledge").name[dest]);
  const graph = useMemo(() => withMastery(GRAPHS[dest], state.mastery), [dest, state.mastery]);
  const [selected, setSelected] = useState<string>(() => route.query.get("node") ?? graph.next[0]?.nodeId ?? graph.nodes[0].id);
  const [view, setView] = useState<"map" | "list">(frame.isMobile ? "list" : "map");
  const [bridge, setBridge] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [tab, setTab] = useState("next");
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const detailRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const n = route.query.get("node");
    if (n && graph.nodes.some((x) => x.id === n)) setSelected(n);
  }, [route.query, graph.nodes]);

  /* The map is wider than a phone. Say so, and keep the selected concept in view. */
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const check = () => setOverflowing(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [view, dest]);

  useEffect(() => {
    if (view !== "map") return;
    const scroller = scrollerRef.current;
    const el = nodeRefs.current[selected];
    if (!scroller || !el) return;
    const s = scroller.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.left < s.left) scroller.scrollLeft -= s.left - r.left + 8;
    else if (r.right > s.right) scroller.scrollLeft += r.right - s.right + 8;
  }, [selected, view, frame.width, dest]);

  const counts = stateCounts(graph);
  const subjects = Array.from(new Set(graph.nodes.map((n) => n.subject)));
  const node = graph.nodes.find((n) => n.id === selected) ?? graph.nodes[0];
  const activeBridge = graph.bridges.find((b) => b.id === bridge) ?? null;
  const onBridge = new Set(activeBridge?.nodes ?? []);

  const select = (id: string, focusDetail = false) => {
    setSelected(id);
    if (focusDetail && !frame.isDesktop) window.setTimeout(() => detailRef.current?.focus(), 40);
  };

  const move = (e: KeyboardEvent, from: KNode) => {
    const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[e.key];
    if (!d) return;
    e.preventDefault();
    let best: KNode | null = null;
    let bestScore = Infinity;
    for (const n of graph.nodes) {
      if (n.id === from.id) continue;
      const dx = n.x - from.x;
      const dy = n.y - from.y;
      const along = dx * d[0] + dy * d[1];
      if (along <= 0) continue;
      const across = Math.abs(dx * d[1] - dy * d[0]);
      if (across > along * 1.2) continue;
      const score = along + across * 2;
      if (score < bestScore) {
        best = n;
        bestScore = score;
      }
    }
    if (best) {
      select(best.id);
      nodeRefs.current[best.id]?.focus();
    }
  };

  const edgeTone = (e: KEdge) => {
    const touches = e.from === node.id || e.to === node.id;
    if (activeBridge && onBridge.has(e.from) && onBridge.has(e.to)) return "bridge";
    if (touches) return "near";
    return "far";
  };

  const setNodeState = (value: NodeState) => {
    update((s) => {
      const cur = s.mastery[node.id] ?? { state: node.state, score: node.mastery };
      const score = value === "mastered" ? Math.max(0.85, cur.score) : value === "learning" ? Math.min(0.7, Math.max(0.3, cur.score)) : 0;
      return { ...s, mastery: { ...s.mastery, [node.id]: { state: value, score } } };
    });
    log({ dest, cap: "knowledge", title: `You set ${node.label} to ${NODE_STATE[value].label.toLowerCase()}`, to: capPath(dest, "knowledge") });
  };

  const dimmed = (n: KNode) => (subject && n.subject !== subject) || (activeBridge && !onBridge.has(n.id));

  return (
    <DataStates
      empty={
        <EmptyState
          icon={Network}
          title="Your map is empty"
          description="The map is built from what you do. Answer a question, finish a lecture or write a note, and the concepts appear here."
          action={
            <Button to={`/${dest}`} iconRight={ArrowRight}>
              Back to the briefing
            </Button>
          }
        />
      }
    >
      <WorkspaceHeader
        dest={dest}
        cap="knowledge"
        meta={
          <>
            <Badge tone="neutral">{graph.nodes.length} concepts</Badge>
            <Badge tone="success">{counts.mastered} mastered</Badge>
            <Badge tone="accent">{counts.learning} learning</Badge>
            {counts.due > 0 && <Badge tone="warning">{counts.due} due</Badge>}
            <Badge tone="neutral">{counts.new} new</Badge>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          items={[
            { value: "map", label: "Map" },
            { value: "list", label: "List" },
          ]}
          value={view}
          onChange={setView}
          label="View"
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by subject">
          <Chip pressed={subject === null} onClick={() => setSubject(null)}>
            All subjects
          </Chip>
          {subjects.map((s) => (
            <Chip key={s} pressed={subject === s} onClick={() => setSubject(subject === s ? null : s)}>
              {s}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 @desktop:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {view === "map" ? (
            <Plate className="mx-auto max-w-[44rem] p-3">
              <div ref={scrollerRef} className="overflow-x-auto">
                <div className="relative aspect-[1000/620] min-w-[32rem]">
                  <svg viewBox="0 0 1000 620" className="absolute inset-0 h-full w-full" aria-hidden>
                    <defs>
                      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M0 0 10 5 0 10z" fill="rgb(var(--border-strong))" />
                      </marker>
                    </defs>
                    {graph.edges.map((e, i) => {
                      const a = graph.nodes.find((n) => n.id === e.from);
                      const b = graph.nodes.find((n) => n.id === e.to);
                      if (!a || !b) return null;
                      const tone = edgeTone(e);
                      const dim = subject && (a.subject !== subject || b.subject !== subject);
                      return (
                        <line
                          key={i}
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke={tone === "bridge" ? "rgb(var(--gold))" : "rgb(var(--border-strong))"}
                          strokeWidth={tone === "bridge" ? 3 : tone === "near" ? 2.2 : 1.4}
                          strokeDasharray={e.kind === "prereq" ? undefined : e.kind === "related" ? "6 6" : "2 7"}
                          opacity={dim ? 0.2 : tone === "far" ? 0.55 : 1}
                          markerEnd={e.kind === "prereq" ? "url(#arrow)" : undefined}
                        />
                      );
                    })}
                  </svg>

                  {graph.nodes.map((n) => {
                    const isSelected = n.id === node.id;
                    return (
                      <button
                        key={n.id}
                        ref={(el) => {
                          nodeRefs.current[n.id] = el;
                        }}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => select(n.id, true)}
                        onKeyDown={(e) => move(e, n)}
                        style={{ left: `${n.x / 10}%`, top: `${(n.y / 620) * 100}%` }}
                        className={cn(
                          "absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-sm px-1.5 py-1 transition-opacity",
                          dimmed(n) && "opacity-30",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-8 w-8 place-items-center rounded-full border-2 bg-surface transition-shadow",
                            isSelected && "ring-2 ring-accent ring-offset-2 ring-offset-surface",
                          )}
                          style={{ borderColor: subjectColor(n.subject) }}
                        >
                          <StateMark state={n.state} />
                        </span>
                        <span className={cn("max-w-[6.5rem] text-center text-caption leading-tight", isSelected ? "font-semibold text-ink" : "text-muted")}>
                          {n.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3">
                {(["mastered", "learning", "due", "new"] as NodeState[]).map((s) => (
                  <span key={s} className="flex items-center gap-1.5 text-caption text-subtle">
                    <span className="grid h-5 w-5 place-items-center rounded-full border border-line-strong" aria-hidden>
                      <StateMark state={s} />
                    </span>
                    {NODE_STATE[s].label}
                  </span>
                ))}
                <span className="text-caption text-subtle">
                  {overflowing && "Scroll sideways to see the whole map. "}
                  {!frame.isMobile && "Arrow keys move between concepts."}
                </span>
              </div>
            </Plate>
          ) : (
            <Plate>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">Every concept on the map, with its state and how well it is known.</caption>
                  <thead>
                    <tr className="border-b border-line">
                      <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">Concept</th>
                      <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">State</th>
                      <th scope="col" className="px-4 py-3 text-caption font-medium text-subtle">Known</th>
                      <th scope="col" className="hidden px-4 py-3 text-caption font-medium text-subtle @tablet:table-cell">Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {graph.nodes
                      .filter((n) => !subject || n.subject === subject)
                      .map((n) => (
                        <tr key={n.id} className={cn("border-b border-line last:border-b-0", n.id === node.id && "bg-wash-selected")}>
                          <th scope="row" className="px-4 py-2">
                            <button
                              type="button"
                              aria-pressed={n.id === node.id}
                              onClick={() => select(n.id, true)}
                              className="min-h-[44px] text-left text-body-sm font-medium text-ink hover:underline"
                            >
                              {n.label}
                              {n.course && <span className="block font-mono text-caption font-normal text-subtle">{n.course}</span>}
                            </button>
                          </th>
                          <td className="px-4 py-2">
                            <Badge tone={STATE_TONE[n.state]}>{NODE_STATE[n.state].short}</Badge>
                          </td>
                          <td className="px-4 py-2 font-mono text-caption text-muted">{Math.round(n.mastery * 100)}%</td>
                          <td className="hidden px-4 py-2 text-caption text-subtle @tablet:table-cell">{n.evidence.length ? n.evidence[0].label : "None yet"}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Plate>
          )}

          <p className="mt-3 text-caption text-subtle">
            A line with an arrow is a prerequisite. A dashed line is a related idea. A dotted line is a bridge to another subject.
          </p>
        </div>

        <aside className="min-w-0 space-y-4 @desktop:sticky @desktop:top-4" aria-label="The selected concept and what to do next">
          <div ref={detailRef} tabIndex={-1} className="focus:outline-none">
            <Plate className="p-5">
              <p className="eyebrow">
                {node.course ? `${node.course} · ` : ""}
                {node.subject}
              </p>
              <h2 className="mt-1.5 text-display-md text-ink">{node.label}</h2>
              <p className="mt-2 text-body-sm text-muted"><Inline text={node.blurb} /></p>

              <div className="mt-4">
                <Progress value={node.mastery * 100} label={`${node.label}: ${Math.round(node.mastery * 100)}% known`} />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge tone={STATE_TONE[node.state]}>{NODE_STATE[node.state].label}</Badge>
                  <span className="font-mono text-caption text-subtle">{Math.round(node.mastery * 100)}%</span>
                </div>
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <p className="eyebrow">Evidence</p>
                {node.evidence.length === 0 ? (
                  <p className="mt-2 text-body-sm text-muted">Nothing yet. This concept is on the map because the course expects it.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {node.evidence.map((e, i) => (
                      <li key={i}>
                        {e.to ? (
                          <a href={`#${e.to}`} className="text-body-sm text-link hover:underline">
                            {e.label}
                          </a>
                        ) : (
                          <span className="text-body-sm text-muted">{e.label}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                <Button size="sm" className="mt-3" to={workspaceFor(node, dest)} iconRight={ArrowRight}>
                  Work on this
                </Button>
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <p className="mb-2 text-body-sm text-muted">Where are you with this? Your answer overrides the estimate.</p>
                <Segmented
                  items={[
                    { value: "new", label: "Not started" },
                    { value: "learning", label: "Learning" },
                    { value: "mastered", label: "Mastered" },
                  ]}
                  value={node.state === "due" ? "learning" : node.state}
                  onChange={setNodeState}
                  label="Where are you with this?"
                />
              </div>
            </Plate>
          </div>

          <div>
            <Tabs
              items={[
                { id: "next", label: "Next" },
                { id: "bridges", label: "Bridges" },
                { id: "gaps", label: "Gaps" },
              ]}
              value={tab}
              onChange={setTab}
              label="What Gnostiri noticed"
            />
            <TabPanel id={tab} className="pt-4">
              {tab === "next" && (
                <div className="space-y-3">
                  {graph.next.map((r) => {
                    const n = graph.nodes.find((x) => x.id === r.nodeId);
                    if (!n) return null;
                    return (
                      <Plate key={r.nodeId} className="p-4">
                        <p className="text-title text-ink">{n.label}</p>
                        <p className="scholar-sm mt-1.5"><Inline text={r.why} /></p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Badge tone={STATE_TONE[n.state]}>{NODE_STATE[n.state].label}</Badge>
                          <Button size="sm" variant="secondary" onClick={() => select(n.id, true)}>
                            Show on the map
                          </Button>
                          <Button size="sm" variant="ghost" to={workspaceFor(n, dest)} iconRight={ArrowRight}>
                            Open
                          </Button>
                        </div>
                      </Plate>
                    );
                  })}
                  <Byline>the two steps with the best case on your map</Byline>
                </div>
              )}
              {tab === "bridges" && (
                <div className="space-y-3">
                  {graph.bridges.map((b) => {
                    const on = bridge === b.id;
                    const nodes = bridgeNodes(graph, b.id);
                    return (
                      <Plate key={b.id} className={cn("p-4", on && "border-gold")}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            setBridge(on ? null : b.id);
                            setView("map");
                          }}
                          className="text-left"
                        >
                          <p className="text-title text-ink">{b.label}</p>
                        </button>
                        <p className="scholar-sm mt-1.5"><Inline text={b.why} /></p>
                        <ol className="mt-3 flex flex-wrap items-center gap-1.5">
                          {nodes.map((n, i) => (
                            <li key={n.id} className="flex items-center gap-1.5">
                              {i > 0 && <ArrowRight className="h-3 w-3 text-subtle" aria-hidden />}
                              <button
                                type="button"
                                onClick={() => select(n.id, true)}
                                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-caption text-ink hover:border-line-strong"
                              >
                                {n.label}
                              </button>
                            </li>
                          ))}
                        </ol>
                      </Plate>
                    );
                  })}
                  <p className="text-caption text-subtle">Select a bridge to light its path on the map.</p>
                </div>
              )}
              {tab === "gaps" && (
                <div className="space-y-3">
                  {graph.gaps.map((g) => {
                    const n = graph.nodes.find((x) => x.id === g.nodeId);
                    if (!n) return null;
                    return (
                      <Plate key={g.nodeId} className="p-4">
                        <p className="text-title text-ink">{n.label}</p>
                        <p className="scholar-sm mt-1.5"><Inline text={g.why} /></p>
                        <Button size="sm" variant="secondary" className="mt-3" onClick={() => select(n.id, true)}>
                          Show on the map
                        </Button>
                      </Plate>
                    );
                  })}
                  <Byline>things the map expects that nothing has touched</Byline>
                </div>
              )}
            </TabPanel>
          </div>
        </aside>
      </div>
    </DataStates>
  );
}

/* ── The mark for a state: a shape, not a colour ─────────────────────────── */

function StateMark({ state }: { state: NodeState }) {
  if (state === "mastered") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="rgb(var(--success))" />
        <path d="M6.5 10.5l2.4 2.4 4.6-5" fill="none" stroke="rgb(var(--bg))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "learning") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgb(var(--text-muted))" strokeWidth="1.5" />
        <path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="rgb(var(--text-muted))" />
      </svg>
    );
  }
  if (state === "due") {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgb(var(--warning))" strokeWidth="1.5" />
        <path d="M10 6v4.5l3 1.5" fill="none" stroke="rgb(var(--warning))" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgb(var(--text-subtle))" strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  );
}
