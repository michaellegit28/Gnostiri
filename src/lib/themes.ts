// Gnostiri colour themes.
//
// One source of truth for theme identity, mode, ordering and the theme-color
// meta value. The actual CSS token blocks live in globals.css under
// [data-theme="<id>"] and MUST stay in sync with these names.

export type ThemeMode = "dark" | "light";

export type ThemeId =
  | "midnight-scholar"
  | "scholar-gold"
  | "deep-forest"
  | "solarized-dark"
  | "high-contrast"
  | "paper-white"
  | "gold-leaf"
  | "warm-cream"
  | "cool-slate"
  | "solarized-light";

export interface ThemeSwatch {
  /** The ground the theme sits on. */
  bg: string;
  /** The accent a candidate would actually look at. */
  accent: string;
  /** Body ink — the text step the ground is read through. */
  ink: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  mode: ThemeMode;
  /** Literal #rrggbb used for the PWA/browser theme-color meta. */
  metaColor: string;
  /** Free themes are always selectable. */
  premium: boolean;
  /**
   * The three dots the selector renders, so a palette is chosen by looking at
   * it rather than by name. Pinned against the CSS token blocks by
   * tests/theme-scholar-gold.test.mjs — a swatch that drifts from the tokens
   * is a swatch that lies.
   */
  swatch: ThemeSwatch;
}

export const THEMES: ThemeDefinition[] = [
  { id: "midnight-scholar", name: "Midnight Scholar", mode: "dark", metaColor: "#0a0f1e", premium: false, swatch: { bg: "#0A0F1E", accent: "#3B82F6", ink: "#E2E8F0" } },
  // Navy + gold: the accent swap, offered as its own theme so it can be A/B'd
  // against Midnight Scholar without changing anyone's default.
  { id: "scholar-gold", name: "Scholar Gold", mode: "dark", metaColor: "#0a0f1e", premium: false, swatch: { bg: "#0A0F1E", accent: "#F5C452", ink: "#E2E8F0" } },
  { id: "deep-forest", name: "Deep Forest", mode: "dark", metaColor: "#0a1f1a", premium: true, swatch: { bg: "#0A1F1A", accent: "#10B981", ink: "#D1FAE5" } },
  { id: "solarized-dark", name: "Solarized Dark", mode: "dark", metaColor: "#002b36", premium: true, swatch: { bg: "#002B36", accent: "#268BD2", ink: "#E4E9EC" } },
  { id: "high-contrast", name: "High Contrast", mode: "dark", metaColor: "#000000", premium: true, swatch: { bg: "#000000", accent: "#FFFFFF", ink: "#FFFFFF" } },
  { id: "paper-white", name: "Paper White", mode: "light", metaColor: "#fafafa", premium: false, swatch: { bg: "#FAFAFA", accent: "#4F46E5", ink: "#1E293B" } },
  // The light-mode partner of Scholar Gold: the bronze path, because raw gold
  // on white is 1.43:1 and cannot carry a theme on its own.
  { id: "gold-leaf", name: "Gold Leaf", mode: "light", metaColor: "#fafafa", premium: false, swatch: { bg: "#FAFAFA", accent: "#8A5A00", ink: "#1E293B" } },
  { id: "warm-cream", name: "Warm Cream", mode: "light", metaColor: "#fdf6e3", premium: true, swatch: { bg: "#FDF6E3", accent: "#C2410C", ink: "#3C3018" } },
  { id: "cool-slate", name: "Cool Slate", mode: "light", metaColor: "#f1f5f9", premium: true, swatch: { bg: "#F1F5F9", accent: "#0284C7", ink: "#0F172A" } },
  { id: "solarized-light", name: "Solarized Light", mode: "light", metaColor: "#fdf6e3", premium: true, swatch: { bg: "#FDF6E3", accent: "#268BD2", ink: "#586E75" } },
];

export const DEFAULT_THEME_ID: ThemeId = "midnight-scholar";

export const THEME_STORAGE_KEY = "gnostiri.theme";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((theme) => theme.id === value);
}

export function themeById(value: unknown): ThemeDefinition {
  return THEMES.find((theme) => theme.id === value) ?? THEMES[0];
}

export function themeMode(value: unknown): ThemeMode {
  return themeById(value).mode;
}

export function themeMetaColor(value: unknown): string {
  return themeById(value).metaColor;
}