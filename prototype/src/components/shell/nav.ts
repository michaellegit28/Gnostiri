import { Compass, Home, Landmark, Palette, School, Settings, type LucideIcon } from "lucide-react";
import { CAPABILITIES, GROUPS, capPath, featuredCaps, type Capability } from "../../data/registry";
import type { CapabilityId, DestId } from "../../data/types";

/* ── The navigation model ───────────────────────────────────────────────────
   One product, three divisions, nine capabilities. A capability is the same
   workspace in every division; only its name, its voice and its temper change.
   Navigation is generated from src/data/registry.ts, so a capability is named
   in one place.                                                          */

export type NavItem = {
  id: string;
  label: string;
  /** Label for the phone tab bar, where space is tight. */
  short: string;
  to: string;
  icon: LucideIcon;
  active: (path: string) => boolean;
  cap?: CapabilityId;
};

export const DIVISION_ICON: Record<DestId, LucideIcon> = {
  highschool: School,
  university: Landmark,
  discovery: Compass,
};

export function destFromPath(path: string): DestId | null {
  if (path === "/highschool" || path.startsWith("/highschool/")) return "highschool";
  if (path === "/university" || path.startsWith("/university/")) return "university";
  if (path === "/discovery" || path.startsWith("/discovery/")) return "discovery";
  return null;
}

const capItem = (dest: DestId, c: Capability): NavItem => {
  const to = capPath(dest, c.id);
  return { id: to, label: c.name[dest], short: c.short[dest], to, icon: c.icon, cap: c.id, active: (p) => p === to };
};

export const homeItem = (dest: DestId): NavItem => ({
  id: `/${dest}`,
  label: "Briefing",
  short: "Home",
  to: `/${dest}`,
  icon: Home,
  active: (p) => p === `/${dest}`,
});

/** Every capability in a division, grouped by what it helps the student do. */
export function groupedNav(dest: DestId): { id: string; label: string; items: NavItem[] }[] {
  return GROUPS.map((g) => ({
    id: g.id,
    label: g.label,
    items: CAPABILITIES.filter((c) => c.group === g.id).map((c) => capItem(dest, c)),
  })).filter((g) => g.items.length > 0);
}

/** The phone tab bar: the briefing and the three capabilities a division puts first. */
export function tabNav(dest: DestId): NavItem[] {
  return [homeItem(dest), ...featuredCaps(dest).slice(0, 3).map((c) => capItem(dest, c))];
}

/** The capability a path belongs to, if any. */
export function capFromPath(path: string): CapabilityId | null {
  const dest = destFromPath(path);
  if (!dest) return null;
  const seg = path.split("/")[2];
  return CAPABILITIES.some((c) => c.id === seg) ? (seg as CapabilityId) : null;
}

export const GLOBAL_NAV: NavItem[] = [
  { id: "/settings", label: "Settings", short: "Settings", to: "/settings", icon: Settings, active: (p) => p === "/settings" },
  { id: "/system", label: "Design system", short: "System", to: "/system", icon: Palette, active: (p) => p === "/system" },
];
