import { useMemo, useState } from "react";
import { ArrowRight, History } from "lucide-react";
import { Segmented } from "../components/controls";
import { Badge, EmptyState, PageHeader, PlateLink } from "../components/ui";
import { CAPABILITIES, capPath, capabilityById, divisionById } from "../data/registry";
import type { DestId } from "../data/types";
import { usePageTitle } from "../lib/router";

/* ─────────────────────────────────────────────────────────────────────────────
   SESSIONS — recent work across all nine capabilities.
   The phone's Sessions tab and the sidebar's Sessions row both land here:
   one list, filterable by division, each row opening the workspace it
   belongs to. It answers "what was I doing?" — nothing more.
   ──────────────────────────────────────────────────────────────────────────── */

type SessionRow = {
  id: string;
  dest: DestId;
  cap: (typeof CAPABILITIES)[number]["id"];
  title: string;
  context: string;
  at: string;
};

const SESSIONS: SessionRow[] = [
  { id: "s-01", dest: "university", cap: "tutor", title: "Sign of the induced current", context: "PHY 204 · Electromagnetism", at: "Today · 18:42" },
  { id: "s-02", dest: "university", cap: "pdf", title: "Chapter 3 — Maxwell's equations", context: "PHY 204 · Course pack", at: "Today · 16:05" },
  { id: "s-03", dest: "highschool", cap: "tutor", title: "JAMB past question 14 — circuit diagram", context: "JAMB · Physics", at: "Today · 12:30" },
  { id: "s-04", dest: "discovery", cap: "tutor", title: "Why does the tide follow the moon?", context: "Sky · Tides", at: "Today · 09:15" },
  { id: "s-05", dest: "university", cap: "lecture", title: "Lecture 06 · Induction and motional emf", context: "PHY 204 · Recording", at: "Yesterday · 17:20" },
  { id: "s-06", dest: "university", cap: "notes", title: "Flux, Lenz and the transformer rule", context: "PHY 204 · Electromagnetism", at: "Yesterday · 14:02" },
  { id: "s-07", dest: "highschool", cap: "lecture", title: "Biology · Cell respiration", context: "WAEC · Biology", at: "Yesterday · 10:47" },
  { id: "s-08", dest: "discovery", cap: "pdf", title: "The sound of storms — field paper", context: "Sound · Reading", at: "Yesterday · 08:12" },
  { id: "s-09", dest: "university", cap: "questions", title: "Question set · Faraday's law", context: "PHY 204 · Practice", at: "Mon · 19:30" },
  { id: "s-10", dest: "university", cap: "assess", title: "Mock midterm · CSC 201", context: "CSC 201 · Data structures", at: "Mon · 11:00" },
  { id: "s-11", dest: "highschool", cap: "notes", title: "Newton's laws — class notes", context: "JAMB · Physics", at: "Sun · 16:44" },
  { id: "s-12", dest: "highschool", cap: "assess", title: "Weekly mock · Physics", context: "JAMB · Physics", at: "Sun · 09:00" },
  { id: "s-13", dest: "discovery", cap: "knowledge", title: "Constellation · bridges I crossed", context: "Sky · Map", at: "Sat · 20:10" },
  { id: "s-14", dest: "university", cap: "research", title: "Bridges: induction → electric motors", context: "CSC 201 · Project", at: "Sat · 13:25" },
  { id: "s-15", dest: "university", cap: "knowledge", title: "Skill map update · 4 concepts", context: "PHY 204 · Map", at: "Fri · 18:03" },
  { id: "s-16", dest: "discovery", cap: "notes", title: "Field notes · The bridge at dusk", context: "Sky · Journal", at: "Fri · 07:55" },
];

type Filter = "all" | DestId;

export function Sessions() {
  usePageTitle("Sessions");
  const [filter, setFilter] = useState<Filter>("all");
  const rows = useMemo(() => (filter === "all" ? SESSIONS : SESSIONS.filter((s) => s.dest === filter)), [filter]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Gnostiri"
        title="Sessions"
        description="Everything you have opened, across all nine workspaces. Pick one up where you left it."
      />

      <Segmented
        items={[
          { value: "all", label: "All" },
          { value: "highschool", label: "High School" },
          { value: "university", label: "University" },
          { value: "discovery", label: "Discovery" },
        ]}
        value={filter}
        onChange={setFilter}
        label="Filter sessions by division"
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nothing here yet"
          description="No sessions in this division yet. Start from Home or the ⊕ button and it will show up here."
        />
      ) : (
        <ol className="space-y-2">
          {rows.map((s) => {
            const cap = capabilityById(s.cap);
            const division = divisionById(s.dest);
            return (
              <li key={s.id} className="flex">
                <PlateLink
                  to={capPath(s.dest, s.cap)}
                  className="group flex w-full items-center gap-3.5 p-4 transition-colors hover:border-line-strong"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-surface-2 text-muted transition-colors group-hover:text-accent-text">
                    <cap.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-body font-medium text-ink">{s.title}</span>
                      <Badge tone="neutral">{cap.name[s.dest]}</Badge>
                    </span>
                    <span className="mt-1 block truncate text-caption text-subtle">
                      {division.name} · {s.context} · {s.at}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
                </PlateLink>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
