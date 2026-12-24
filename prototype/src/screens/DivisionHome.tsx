import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Flame, Network } from "lucide-react";
import { Byline } from "../components/ai/Cite";
import { Segmented } from "../components/controls";
import { Orbit } from "../components/brand";
import { Badge, Button, Plate, PlateLink, SectionHeader } from "../components/ui";
import { DataStates } from "../components/DataStates";
import { Inline } from "../components/Inline";
import { GRAPHS } from "../data/knowledge";
import { CAPABILITIES, GROUPS, capPath, divisionById } from "../data/registry";
import type { DestId } from "../data/types";
import { USER } from "../data/user";
import { GOALS, NODE_STATE, recommend, stateCounts, withMastery, workspaceFor, type Goal } from "../lib/knowledge";
import { usePageTitle } from "../lib/router";
import { useStore } from "../lib/store";
import { fmtLongDate } from "../lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   DIVISION HOME — the briefing
   Not a dashboard. One page that answers three questions in order: what should
   I do now, why, and what else is here. The "why" is Gnostiri's own sentence,
   in its own typeface, with the evidence one click away and the aim the
   student chooses, not the one the system guesses.
   ──────────────────────────────────────────────────────────────────────────── */

export function DivisionHome({ dest }: { dest: DestId }) {
  const division = divisionById(dest);
  const { state } = useStore();
  const [goal, setGoal] = useState<Goal>("exam");
  const [why, setWhy] = useState(false);
  const graph = useMemo(() => withMastery(GRAPHS[dest], state.mastery), [dest, state.mastery]);
  const recs = useMemo(() => recommend(graph, goal), [graph, goal]);
  const counts = stateCounts(graph);
  const recent = state.activity.find((a) => a.dest === dest && a.to);
  usePageTitle(division.name);
  const goalHint = GOALS.find((g) => g.id === goal)!.hint;

  return (
    <DataStates
      empty={
        <Plate className="p-8 text-center">
          <h1 className="text-display-md text-ink">{division.voice.hello}</h1>
          <p className="mx-auto mt-2 max-w-md text-body-sm text-muted">
            Nothing is in {division.name} yet. Start with the {division.voice.tutor.toLowerCase()}, and Gnostiri will build your
            briefing from what you do.
          </p>
          <Button className="mt-5" to={capPath(dest, "tutor")}>
            Open the {division.voice.tutor}
          </Button>
        </Plate>
      }
    >
      <div className="space-y-10 @tablet:space-y-12">
        <header className="relative">
          {dest === "discovery" && <div className="field pointer-events-none absolute -inset-x-4 -inset-y-6 -z-10" aria-hidden />}
          <p className="eyebrow">
            {fmtLongDate(new Date())} · {division.status()}
          </p>
          <h1 className="mt-2 text-display-xl text-ink">
            {division.voice.hello}
            {dest !== "discovery" && `, ${USER.first}`}
          </h1>
          <p className="mt-3 max-w-measure text-body text-muted">{division.promise}</p>
          {dest === "highschool" && (
            <p className="mt-4">
              <Badge tone="gold" icon={Flame}>
                {USER.streak}-day streak
              </Badge>
            </p>
          )}
        </header>

        {/* The briefing: Gnostiri's sentence, the evidence, and one action. */}
        {/* Continue first — the mock's "what was I doing?" — then the grid of
            every capability, so Home is the one place that answers "where is
            everything?" before anything else. */}
        {recent && (
          <section aria-labelledby="continue-heading">
            <SectionHeader id="continue-heading" title="Pick up where you left off" />
            <PlateLink to={recent.to!} className="flex items-center gap-4 p-4 transition-colors hover:border-line-strong">
              <span className="min-w-0 flex-1">
                <span className="block text-body font-medium text-ink">{recent.title}</span>
                <span className="block text-caption text-subtle">
                  {recent.at}
                  {recent.detail ? ` · ${recent.detail}` : ""}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
            </PlateLink>
          </section>
        )}

        {/* The nine workspaces, grouped by what they help the student do. */}
        <section aria-labelledby="workspaces-heading">
          <SectionHeader id="workspaces-heading" title="Workspaces" description="Every capability, in every division." />
          <div className="space-y-6">
            {GROUPS.map((g) => (
              <div key={g.id}>
                <h3 className="eyebrow mb-2">{g.label}</h3>
                <ul className="grid gap-3 @tablet:grid-cols-2 @desktop:grid-cols-3">
                  {CAPABILITIES.filter((c) => c.group === g.id).map((c) => (
                    <li key={c.id} className="flex">
                      <PlateLink
                        to={capPath(dest, c.id)}
                        className="group flex w-full flex-col p-4 transition-colors hover:border-line-strong"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-surface-2 text-muted transition-colors group-hover:text-accent-text">
                            <c.icon className="h-4 w-4" aria-hidden />
                          </span>
                          <span className="text-title text-ink">{c.name[dest]}</span>
                        </span>
                        <span className="mt-2.5 flex-1 text-body-sm text-muted">{c.promise[dest]}</span>
                      </PlateLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="briefing-heading" className="ai-surface lens overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
            <Orbit size={16} className="text-gold" />
            <h2 id="briefing-heading" className="eyebrow text-gold-text">
              Your briefing
            </h2>
          </div>

          <div className="px-5 py-4">
            {recs.length > 0 ? (
              <p className="scholar max-w-measure"><Inline text={recs.map((r) => r.why).join(" ")} /></p>
            ) : (
              <p className="scholar max-w-measure">
                Everything on your map is in good shape. This is a good moment to follow a bridge to something new.
              </p>
            )}

            <div className="mt-5 grid gap-3 @tablet:grid-cols-2">
              {recs.map((r, i) => (
                <Plate key={r.node.id} variant="inset" className="flex flex-col p-4">
                  <p className="eyebrow">{i === 0 ? "Start here" : "Then"}</p>
                  <p className="mt-1.5 text-title text-ink">{r.node.label}</p>
                  <p className="mt-1 flex-1 text-body-sm text-muted"><Inline text={r.node.blurb} /></p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge tone={r.node.state === "due" ? "warning" : r.node.state === "new" ? "neutral" : "accent"}>
                      {NODE_STATE[r.node.state].label}
                    </Badge>
                    <Button size="sm" to={workspaceFor(r.node, dest)} iconRight={ArrowRight}>
                      {i === 0 ? "Start" : "Open"}
                    </Button>
                  </div>
                </Plate>
              ))}
            </div>

            {why && (
              <div className="mt-4 space-y-3 rounded-sm border border-line bg-bg px-4 py-3">
                <p className="text-body-sm font-medium text-ink">What this is based on</p>
                {recs.map((r) => (
                  <div key={r.node.id}>
                    <p className="text-body-sm text-muted">
                      <span className="font-medium text-ink">{r.node.label}.</span> <Inline text={r.why} />
                    </p>
                    {r.node.evidence.length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {r.node.evidence.map((e, j) => (
                          <li key={j} className="text-caption text-subtle">
                            · {e.label}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <Byline>your concept map, your answers and your notes</Byline>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-gold/15 px-5 py-3">
            <button
              type="button"
              onClick={() => setWhy((v) => !v)}
              aria-expanded={why}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xs px-2 text-body-sm text-link hover:underline @laptop:min-h-[32px]"
            >
              {why ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
              {why ? "Hide the evidence" : "Why this?"}
            </button>
            <Button variant="ghost" size="sm" to={capPath(dest, "knowledge")} icon={Network}>
              Open the map
            </Button>
          </div>
        </section>

        {/* Shared control: the student sets the aim; the recommendation follows. */}
        <section aria-labelledby="aim-heading">
          <SectionHeader
            id="aim-heading"
            title="What are you aiming for?"
            description="The briefing follows your aim. Change it whenever your plans change."
          />
          <Segmented
            items={GOALS.map((g) => ({ value: g.id, label: g.label }))}
            value={goal}
            onChange={setGoal}
            label="What are you aiming for?"
          />
          <p className="mt-2 text-body-sm text-muted" aria-live="polite">
            {goalHint}
          </p>
        </section>

        <section aria-labelledby="map-heading">
          <SectionHeader
            id="map-heading"
            title="Your map"
            action={
              <Button variant="secondary" size="sm" to={capPath(dest, "knowledge")} icon={Network}>
                Open
              </Button>
            }
          />
          <Plate className="p-4">
            <p className="text-body text-ink">
              {graph.nodes.length} concepts:{" "}
              {(["mastered", "learning", "due", "new"] as const)
                .filter((s) => counts[s] > 0)
                .map((s) => `${counts[s]} ${NODE_STATE[s].short.toLowerCase()}`)
                .join(", ")}
              .
            </p>
            <p className="mt-1 text-body-sm text-muted">
              The map is where Gnostiri's recommendations come from. Every workspace adds evidence to it.
            </p>
          </Plate>
        </section>
      </div>
    </DataStates>
  );
}
