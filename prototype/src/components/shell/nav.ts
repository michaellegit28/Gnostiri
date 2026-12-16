import {
  BookOpen,
  Compass,
  FileText,
  Home,
  Landmark,
  Library,
  Palette,
  Route,
  School,
  Search,
  Settings,
  Timer,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { DestId } from "../../data/types";
import { daysUntil, nextAnnual } from "../../lib/utils";

/* ── The navigation model ───────────────────────────────────────────────────
   Three destinations. Each owns its own navigation; nothing is duplicated
   across them. Where a capability exists in more than one destination (a
   library, a competition, the Tutor) it is ONE component with a different
   collection or context, not a second feature.                                  */

export type NavItem = {
  label: string;
  /** Label for the phone tab bar, where space is tight. */
  short: string;
  to: string;
  icon: LucideIcon;
  active: (path: string) => boolean;
  badge?: string;
};

const exact = (to: string) => (path: string) => path === to;
const under = (prefix: string) => (path: string) => path === prefix || path.startsWith(`${prefix}/`);

export type Destination = {
  id: DestId;
  name: string;
  home: string;
  icon: LucideIcon;
  /** CSS colour token, e.g. "--uni-accent". */
  token: string;
  promise: string;
  /** What the student has going on here, in a few words. */
  status: () => string;
  highlights: string[];
};

export const DESTINATIONS: Destination[] = [
  {
    id: "highschool",
    name: "High School",
    home: "/highschool",
    icon: School,
    token: "--hs-accent",
    promise: "Free examinations and competitions. Practise past questions, sit timed mocks, climb the league.",
    status: () => `${daysUntil(nextAnnual(4, 24))} days to JAMB`,
    highlights: ["JAMB, WAEC, NECO and GCE practice", "Timed mock sittings", "Four league cups"],
  },
  {
    id: "university",
    name: "University",
    home: "/university",
    icon: Landmark,
    token: "--uni-accent",
    promise: "Your courses, with an AI tutor, a course library, study groups and examination halls.",
    status: () => "2 due this week",
    highlights: ["Five courses with lessons", "Tutor that knows your course", "Exam halls and study groups"],
  },
  {
    id: "discovery",
    name: "Discovery",
    home: "/discovery",
    icon: Compass,
    token: "--disc-accent",
    promise: "Open learning, free for ever. Short lessons built around one question, and an open library.",
    status: () => "1 topic in progress",
    highlights: ["Eight topics, sixteen lessons", "Five guided paths", "Open-licence library"],
  },
];

export const NAV: Record<DestId, NavItem[]> = {
  highschool: [
    { label: "Home", short: "Home", to: "/highschool", icon: Home, active: exact("/highschool") },
    { label: "Practice", short: "Practice", to: "/highschool/practice", icon: Zap, active: under("/highschool/practice") },
    { label: "Mock exam", short: "Mock", to: "/highschool/mock", icon: FileText, active: under("/highschool/mock") },
    { label: "League", short: "League", to: "/highschool/league", icon: Trophy, active: under("/highschool/league") },
    { label: "Past questions", short: "Past papers", to: "/highschool/library", icon: Library, active: under("/highschool/library") },
  ],
  university: [
    { label: "Today", short: "Today", to: "/university", icon: Home, active: exact("/university") },
    { label: "Courses", short: "Courses", to: "/university/courses", icon: BookOpen, active: under("/university/course") },
    { label: "Library", short: "Library", to: "/university/library", icon: Library, active: under("/university/library") },
    { label: "Study groups", short: "Groups", to: "/university/community", icon: Users, active: under("/university/community") },
    { label: "Exam Hall", short: "Hall", to: "/university/hall", icon: Timer, active: under("/university/hall"), badge: "Live" },
  ],
  discovery: [
    { label: "Home", short: "Home", to: "/discovery", icon: Home, active: exact("/discovery") },
    { label: "Explore", short: "Explore", to: "/discovery/explore", icon: Search, active: (p) => under("/discovery/explore")(p) || under("/discovery/topic")(p) },
    { label: "Paths", short: "Paths", to: "/discovery/paths", icon: Route, active: under("/discovery/paths") },
    { label: "Open library", short: "Library", to: "/discovery/library", icon: Library, active: under("/discovery/library") },
  ],
};

export const GLOBAL_NAV: NavItem[] = [
  { label: "Settings", short: "Settings", to: "/settings", icon: Settings, active: under("/settings") },
  { label: "Design system", short: "System", to: "/system", icon: Palette, active: under("/system") },
];

export function destFromPath(path: string): DestId | null {
  if (path === "/highschool" || path.startsWith("/highschool/")) return "highschool";
  if (path === "/university" || path.startsWith("/university/")) return "university";
  if (path === "/discovery" || path.startsWith("/discovery/")) return "discovery";
  return null;
}

export const destinationById = (id: DestId) => DESTINATIONS.find((d) => d.id === id)!;
