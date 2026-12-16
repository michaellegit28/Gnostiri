import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const HOME = "src/app/page.tsx";
const TEASER = "src/components/landing/Landing.tsx";

test("the signed-in Home is action-only (no study categories, no analytics grid)", () => {
  const home = q(HOME);
  assert.doesNotMatch(home, /StudyGrid|LibraryStrip|DashboardTeaser/, "study categories are off Home");
  // IA rework: Home answers "what now" only — the kitchen-sink grid, stats,
  // league and achievements moved to Study/Progress.
  assert.doesNotMatch(home, /LeagueStatusWidget|StatsRow|LaneBoard|RecentAchievements|TutorShortcut|QuickLinks/, "Home carries no analytics/tool grid");
  assert.match(home, /Greeting/, "the greeting stays");
  assert.match(home, /BattlePlanHero|TodaysPath/, "today's plan is the Home hero");
});

test("the Home analytics moved off Home (tools→Study, analytics→Progress next slice)", () => {
  const home = q(HOME);
  assert.doesNotMatch(home, /LeagueStatusWidget|StatsRow|LaneBoard|RecentAchievements|TutorShortcut|QuickLinks/, "Home carries no analytics/tool grid");
});

test("the analytics live on Progress, not Home", () => {
  const progress = q("src/app/progress/page.tsx");
  assert.match(progress, /LeagueStatusWidget/, "league status is on Progress");
  assert.match(progress, /RecentAchievements/, "achievements are on Progress");
  assert.match(progress, /<ProgressDashboard /, "the analytics dashboard is on Progress");
});

test("the signed-out landing is numbers-first and category-free", () => {
  const band = q(TEASER);
  assert.match(band, /5,997/, "a real question count, not an adjective");
  assert.match(band, /Create your free account/, "one clear CTA");
  for (const banned of [/embark/i, /unlock/i, /journey/i, /seamless/i, /potential/i]) {
    assert.doesNotMatch(band, banned, "no AI-marketing copy");
  }
});

test("the study hub is a dedicated route carrying the lane doors and the tools", () => {
  const study = q("src/app/study/page.tsx");
  for (const href of ["/highschool", "/university", "/discovery", "/desk"]) {
    assert.match(study, new RegExp(href.replace(/\//g, "\\/")), `${href} is on /study`);
  }
  assert.match(study, /jambQuestions\.count|question\.count/, "counts come from the database");
  const grid = q("src/components/study/StudyGrid.tsx");
  assert.match(grid, /min-h-\[132px\]/, "cards keep generous touch targets");
});

test("the deployed mark is the image, and the vector alternates stay simple", () => {
  // the deployed mark is a raster on a tile, cut from one master by
  // tools/build-brand-assets.mjs; the three vector directions stay as
  // alternates and keep their guarantees — inline SVG, the shared token, the
  // gradient, and few enough paths to survive a 16px tab
  const marks = q("src/components/brand/marks.tsx");
  assert.match(marks, /export const ACTIVE_MARK: MarkId = "accretion";/, "the image mark is deployed");
  assert.match(marks, /<image href=\{src\}/, "and it is the image itself, not a redraw of it");
  assert.match(marks, /<svg/, "the alternates are inline SVG, crisp at any size");
  assert.match(marks, /BRAND_GOLD\b/, "the refined brass gold comes from the shared token");
  assert.match(marks, /linearGradient/, "the alternates carry the brand gradient");
  assert.ok((marks.match(/<path/g) ?? []).length <= 12, "no fine detail that dies at 16px");
  for (const dir of ["Terminal", "Levels", "Codex"]) {
    assert.match(marks, new RegExp(`export function ${dir}Mark`), `${dir} is authored`);
  }
  // Logo.tsx stays the single import surface for app code
  const logo = q("src/components/brand/Logo.tsx");
  assert.match(logo, /export \{ MARKS, ACTIVE_MARK, MARK_INK, type MarkId \} from "\.\/marks";/, "the catalogue is re-exported");
  assert.match(logo, /export \{ ActiveMark as LogoMark \} from "\.\/marks";/, "and LogoMark still resolves from the mark's old home");
});

test("the brand art is a lightweight animated SVG, not a video or bitmap", () => {
  const hero = q("src/components/brand/HeroVisual.tsx");
  assert.match(hero, /<svg/, "inline SVG art");
  assert.match(hero, /prefers-reduced-motion/, "the animation is silenced for reduced motion");
  assert.match(hero, /html\.reduce-motion/, "and by the in-app motion preference");
  assert.ok(!/\.(mp4|webm|png|jpg)/.test(hero), "no video or bitmap payload");
});

test("the signed-out landing is category-free with one CTA and a real hero", () => {
  const landing = q("src/components/landing/Landing.tsx");
  for (const banned of [/High School<\/a>/, /University<\/a>/, /Discovery<\/a>/]) {
    assert.ok(!banned.test(landing), "no category navigation on Home");
  }
  assert.match(landing, /HeroVisual/, "the brand art is on the landing");
  assert.match(landing, /bg-primary/, "the primary CTA uses the electric brand primary");
});

test("design tokens exist for both themes with a measured floor", () => {
  const css = q("src/app/globals.css");
  assert.match(css, /\[data-theme="light"\]/, "a light theme exists");
  assert.match(css, /--text-muted: 170 184 211/, "dark muted is #AAB8D3");
  assert.match(css, /--text-muted: 83 97 123/, "light muted is #53617B");
  assert.match(css, /--gold-text: 122 74 0/, "light-mode gold text is #7A4A00");
  assert.match(css, /:focus-visible/, "a global focus ring");
  assert.match(css, /--paper:/, "the paper medium is a token, not a hardcoded hex in components");
  assert.match(css, /gn-btn-gold/, "the gold hero button recipe exists");
  assert.match(css, /prefers-reduced-motion: no-preference/, "motion is wrapped for reduced-motion");
});

test("no backdrop blur survives anywhere", () => {
  const css = q("src/app/globals.css");
  assert.match(css, /backdrop-blur[^{]*\{[^}]*backdrop-filter: none/, "blur is neutralised globally");
});
