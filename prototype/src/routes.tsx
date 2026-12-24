import type { ComponentType, ReactNode } from "react";
import { CAPABILITIES, DIVISIONS, capPath } from "./data/registry";
import type { CapabilityId, DestId } from "./data/types";
import { match, useRoute, type Params } from "./lib/router";
import { Activity } from "./screens/Activity";
import { DivisionHome } from "./screens/DivisionHome";
import { FrontDoor } from "./screens/FrontDoor";
import { NotFound } from "./screens/NotFound";
import { Sessions } from "./screens/Sessions";
import { Settings } from "./screens/Settings";
import { System } from "./screens/System";
import { AssessWorkspace } from "./screens/workspaces/Assess";
import { KnowledgeWorkspace } from "./screens/workspaces/Knowledge";
import { LectureWorkspace } from "./screens/workspaces/Lecture";
import { NotesWorkspace } from "./screens/workspaces/Notes";
import { PdfWorkspace } from "./screens/workspaces/Pdf";
import { ProfessorWorkspace } from "./screens/workspaces/Professor";
import { QuestionsWorkspace } from "./screens/workspaces/Questions";
import { ResearchWorkspace } from "./screens/workspaces/Research";
import { TutorWorkspace } from "./screens/workspaces/Tutor";

/* ─────────────────────────────────────────────────────────────────────────────
   ROUTES
   The whole route table in one place, generated from the registry:

     /                     the front door: choose a division
     /:division            the briefing for that division
     /:division/:cap       one of the nine workspaces, in that division's voice
     /sessions             recent work across all capabilities
     /activity             Gostiri's honest log
     /settings             account, appearance, accessibility
     /system               the live design system

   A capability is the same workspace in every division, so the table is 3
   divisions × 9 capabilities rather than a list of 27 screens. In the
   production app each row maps onto a Next.js route under the same path (see
   IMPLEMENTATION_NOTES.md).
   ──────────────────────────────────────────────────────────────────────────── */

const WORKSPACES: Record<CapabilityId, ComponentType<{ dest: DestId }>> = {
  tutor: TutorWorkspace,
  professor: ProfessorWorkspace,
  pdf: PdfWorkspace,
  lecture: LectureWorkspace,
  notes: NotesWorkspace,
  research: ResearchWorkspace,
  questions: QuestionsWorkspace,
  assess: AssessWorkspace,
  knowledge: KnowledgeWorkspace,
};

type RouteDef = { pattern: string; render: () => ReactNode };

export const ROUTES: RouteDef[] = [
  { pattern: "/", render: () => <FrontDoor /> },

  ...DIVISIONS.flatMap((d): RouteDef[] => [
    { pattern: d.home, render: () => <DivisionHome dest={d.id} /> },
    ...CAPABILITIES.map((c): RouteDef => {
      const Workspace = WORKSPACES[c.id];
      return { pattern: capPath(d.id, c.id), render: () => <Workspace dest={d.id} /> };
    }),
  ]),

  { pattern: "/sessions", render: () => <Sessions /> },
  { pattern: "/activity", render: () => <Activity /> },
  { pattern: "/settings", render: () => <Settings /> },
  { pattern: "/system", render: () => <System /> },
];

export function Routes() {
  const route = useRoute();
  for (const def of ROUTES) {
    const params: Params | null = match(def.pattern, route.segments);
    if (params) return def.render();
  }
  return <NotFound />;
}
