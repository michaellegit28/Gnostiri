import type { ReactNode } from "react";
import { ParamsProvider, match, useRoute, type Params } from "./lib/router";
import { Home } from "./screens/Home";
import { HSLibrary, HSLibraryItem, DiscoveryLibrary, DiscoveryLibraryItem, UniversityLibrary, UniversityLibraryItem } from "./screens/Library";
import { NotFound } from "./screens/NotFound";
import { Settings } from "./screens/Settings";
import { System } from "./screens/System";
import { DiscoveryHome } from "./screens/discovery/Home";
import { Explore } from "./screens/discovery/Explore";
import { Paths } from "./screens/discovery/Paths";
import { Topic, TopicLesson } from "./screens/discovery/Topic";
import { HSHome } from "./screens/highschool/Home";
import { League } from "./screens/highschool/League";
import { Mock } from "./screens/highschool/Mock";
import { Practice } from "./screens/highschool/Practice";
import { Community } from "./screens/university/Community";
import { Course } from "./screens/university/Course";
import { Courses } from "./screens/university/Courses";
import { Hall } from "./screens/university/Hall";
import { Lesson } from "./screens/university/Lesson";
import { Today } from "./screens/university/Today";

/* ─────────────────────────────────────────────────────────────────────────────
   ROUTES
   The whole route table in one place. Each entry maps one-to-one onto a
   Next.js route in the production app (see IMPLEMENTATION_NOTES.md), so the
   prototype's URLs are the URLs the product would ship with.
   ──────────────────────────────────────────────────────────────────────────── */

type RouteDef = { pattern: string; render: () => ReactNode };

export const ROUTES: RouteDef[] = [
  { pattern: "/", render: () => <Home /> },

  { pattern: "/highschool", render: () => <HSHome /> },
  { pattern: "/highschool/practice", render: () => <Practice /> },
  { pattern: "/highschool/mock", render: () => <Mock /> },
  { pattern: "/highschool/league", render: () => <League /> },
  { pattern: "/highschool/library", render: () => <HSLibrary /> },
  { pattern: "/highschool/library/:id", render: () => <HSLibraryItem /> },

  { pattern: "/university", render: () => <Today /> },
  { pattern: "/university/courses", render: () => <Courses /> },
  { pattern: "/university/course/:code", render: () => <Course /> },
  { pattern: "/university/course/:code/lesson/:id", render: () => <Lesson /> },
  { pattern: "/university/library", render: () => <UniversityLibrary /> },
  { pattern: "/university/library/:id", render: () => <UniversityLibraryItem /> },
  { pattern: "/university/community", render: () => <Community /> },
  { pattern: "/university/hall", render: () => <Hall /> },

  { pattern: "/discovery", render: () => <DiscoveryHome /> },
  { pattern: "/discovery/explore", render: () => <Explore /> },
  { pattern: "/discovery/topic/:slug", render: () => <Topic /> },
  { pattern: "/discovery/topic/:slug/lesson/:id", render: () => <TopicLesson /> },
  { pattern: "/discovery/paths", render: () => <Paths /> },
  { pattern: "/discovery/library", render: () => <DiscoveryLibrary /> },
  { pattern: "/discovery/library/:id", render: () => <DiscoveryLibraryItem /> },

  { pattern: "/settings", render: () => <Settings /> },
  { pattern: "/system", render: () => <System /> },
];

export function Routes() {
  const route = useRoute();
  for (const def of ROUTES) {
    const params: Params | null = match(def.pattern, route.segments);
    if (params) return <ParamsProvider value={params}>{def.render()}</ParamsProvider>;
  }
  return <NotFound />;
}
