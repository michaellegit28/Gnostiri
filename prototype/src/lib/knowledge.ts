import { capPath } from "../data/registry";
import type { KGraph, KNode, NodeState } from "../data/types";
import type { DestId } from "../data/types";

/* ─────────────────────────────────────────────────────────────────────────────
   KNOWLEDGE LOGIC
   The rules that turn a concept map into a recommendation. They are ordinary
   functions over the map, so the same node always gets the same reason, and
   the student can check the reasoning against the map itself.
   ──────────────────────────────────────────────────────────────────────────── */

export const NODE_STATE: Record<NodeState, { label: string; short: string }> = {
  mastered: { label: "Mastered", short: "Mastered" },
  learning: { label: "Still learning", short: "Learning" },
  due: { label: "Due for review", short: "Due" },
  new: { label: "Not started", short: "New" },
};

/** The map as the student has changed it: overrides from other workspaces. */
export function withMastery(graph: KGraph, overrides: Record<string, { state: NodeState; score: number }>): KGraph {
  if (Object.keys(overrides).length === 0) return graph;
  return {
    ...graph,
    nodes: graph.nodes.map((n) => {
      const o = overrides[n.id];
      return o ? { ...n, state: o.state, mastery: o.score } : n;
    }),
  };
}

export type Goal = "exam" | "understand" | "catchup";

export const GOALS: { id: Goal; label: string; hint: string }[] = [
  { id: "exam", label: "Pass the exam", hint: "What is most likely to come up, soonest." },
  { id: "understand", label: "Understand it", hint: "The ideas that other ideas rest on." },
  { id: "catchup", label: "Catch up", hint: "Whatever is weakest right now." },
];

export type Recommendation = { node: KNode; why: string };

/** What to do next, given what the student says they are aiming for. */
export function recommend(graph: KGraph, goal: Goal): Recommendation[] {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));

  if (goal === "exam") {
    return graph.next
      .map((r) => ({ node: byId.get(r.nodeId), why: r.why }))
      .filter((r): r is Recommendation => Boolean(r.node));
  }

  if (goal === "understand") {
    // The unmastered ideas that the most other unmastered ideas depend on.
    const open = new Set(graph.nodes.filter((n) => n.state !== "mastered").map((n) => n.id));
    const out = graph.nodes
      .filter((n) => n.state !== "mastered")
      .map((n) => {
        const unlocks = graph.edges
          .filter((e) => e.from === n.id && e.kind !== "related" && open.has(e.to))
          .map((e) => byId.get(e.to)?.label)
          .filter((l): l is string => Boolean(l));
        return { node: n, unlocks };
      })
      .filter((r) => r.unlocks.length > 0)
      .sort((a, b) => b.unlocks.length - a.unlocks.length || a.node.mastery - b.node.mastery)
      .slice(0, 2);
    return out.map((r) => ({
      node: r.node,
      why:
        r.unlocks.length === 1
          ? `${r.node.label} is what ${r.unlocks[0]} rests on. Get it clear and the rest follows.`
          : `${r.node.label} is the foundation for ${r.unlocks.slice(0, 2).join(" and ")}${r.unlocks.length > 2 ? ` and ${r.unlocks.length - 2} more` : ""}.`,
    }));
  }

  // Catch up: the weakest ideas that have already been started.
  const started = graph.nodes
    .filter((n) => n.state === "learning" || n.state === "due")
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 2);
  return started.map((n) => ({
    node: n,
    why:
      n.state === "due"
        ? `${n.label} is due for review, and it is the weakest thing you have already started.`
        : `${n.label} is at ${Math.round(n.mastery * 100)}%, the lowest of anything you have started.`,
  }));
}

/** The workspace that has evidence for a concept. */
export function workspaceFor(node: KNode, dest: DestId): string {
  const cap = { tutor: "tutor", lecture: "professor", pdf: "pdf", note: "notes", question: "questions" } as const;
  for (const e of node.evidence) {
    if (e.to) return e.to;
    const c = cap[e.kind];
    if (c) return capPath(dest, c);
  }
  return `${capPath(dest, "knowledge")}?node=${node.id}`;
}

export function stateCounts(graph: KGraph): Record<NodeState, number> {
  const counts: Record<NodeState, number> = { mastered: 0, learning: 0, due: 0, new: 0 };
  for (const n of graph.nodes) counts[n.state] += 1;
  return counts;
}
