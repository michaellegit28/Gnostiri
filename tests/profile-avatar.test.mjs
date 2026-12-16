// Contract tests for the profile picture and the new brand mark.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const AVATAR = "src/components/ui/Avatar.tsx";
const ROUTE = "src/app/api/profile/avatar/route.ts";
const MARKS = "src/components/brand/marks.tsx";
const LOGO = "src/components/brand/Logo.tsx";
const PROFILE = "src/app/profile/page.tsx";

test("the picture URL is validated by the server, not trusted from the body", () => {
  const route = q(ROUTE);
  assert.match(route, /getCurrentUser\(\)/, "a signed-in user is required");
  assert.match(route, /allowed\.origin/, "only our storage origin is accepted");
  assert.match(route, /pathname\.startsWith\(allowed\.pathname\)/, "and only the avatars bucket");
  assert.match(route, /\/\$\{user\.id\}\//, "and only your own folder — no hotlinking someone else's picture");
});

test("the avatar never shows a generic placeholder for a real person", () => {
  const src = q(AVATAR);
  assert.match(src, /initialsOf/, "initials stand in when there is no picture");
  assert.match(src, /email\?\.split\("@"\)\[0\]/, "derived from the email's local part when there is no name");
  assert.match(src, /hueOf/, "and the colour is stable per person");
  // what we forbid is an ICON standing in for a person: a lucide person import
  // or a hand-drawn silhouette. (The prose in the doc comment says why, so the
  // check is on the import line and the elements, not the words.)
  assert.doesNotMatch(src, /from "lucide-react"[\s\S]*?\b(User|UserCircle|CircleUser|UserRound)\b/, "no person icon stands in for a person");
  assert.doesNotMatch(src, /<svg[\s\S]{0,200}?(circle|head)[\s\S]{0,120}?(shoulders|body)/i, "and no hand-drawn silhouette");
});

test("the upload is honest: it validates, reports progress and says what failed", () => {
  const src = q(AVATAR);
  assert.match(src, /file\.type\.startsWith\("image\/"\)/, "type is checked");
  assert.match(src, /file\.size > 5 \* 1024 \* 1024/, "and size, before anything is sent");
  assert.match(src, /setError\(/, "failures are stated, not swallowed");
  assert.match(src, /setUploading\(/, "and the upload is visible while it runs");
  assert.match(src, /getPublicUrl/, "the URL comes from our own storage, not a guess");
});

test("the profile page makes the picture editable and shows the real identity", () => {
  const page = q(PROFILE);
  assert.match(page, /<Avatar[\s\S]*?editable/, "the camera affordance is on the profile");
  assert.match(page, /src=\{user\.avatar\}/, "and it shows the stored picture when there is one");
});

test("the picture reaches every signed-in surface without a new endpoint", () => {
  // The upload mirrors into auth metadata, so AuthContext (which already
  // listens for auth-state changes) picks it up in the menu and the tab bar.
  const avatar = q(AVATAR);
  assert.match(avatar, /supabase\.auth\.updateUser\(\{ data: \{ avatar_url/, "the upload is mirrored into the session");
  const shell = q("src/components/chrome/AppShell.tsx");
  assert.match(shell, /<Avatar/, "the menu renders the avatar");
  assert.match(shell, /href="\/profile"/, "and it goes to the profile");
  assert.match(shell, /user\.user_metadata\?\.avatar_url/, "reading the metadata the upload wrote");
});

test("one image mark and three vector alternates, one deployed, and one constant moves the whole product", () => {
  const marks = q(MARKS);
  for (const dir of ["Terminal", "Levels", "Codex"]) {
    assert.match(marks, new RegExp(`export function ${dir}Mark`), `${dir} is authored`);
  }
  assert.match(marks, /export function AccretionMark/, "the image mark is authored");
  assert.match(marks, /export const ACTIVE_MARK: MarkId = "accretion";/, "Accretion is deployed");
  assert.match(marks, /export function ActiveMark/, "and it resolves through one function");
  // the deployed mark is a raster, so it has no path to scale: it must be the
  // image itself, and it must ship a tight crop for the 16px tab
  assert.match(marks, /<image href=\{src\}/, "the deployed mark is the image, not a redraw of it");
  assert.match(marks, /gnostiri-mark-small\.webp/, "and a tight crop serves the 16px tab");
  // the vector alternates stay solid fills, not thin strokes
  assert.match(marks, /fillRule="evenodd"/, "the vector alternates are drawn solid");
  assert.ok(!/strokeWidth="5"/.test(marks), "no thin-stroke mark that dies at 16px");
  // and every caller still imports from one place
  assert.match(q(LOGO), /export \{ MARKS, ACTIVE_MARK, MARK_INK, type MarkId \} from "\.\/marks";/, "Logo stays the import surface");
});

test("the icon and the component are the same mark (they used to disagree)", () => {
  // public/icon.svg once drew a different design from the component. The icons
  // are now rendered from the mark's master by tools/build-brand-assets.mjs, so
  // the contract is the files themselves: PNGs of the declared size, a component
  // that points at assets that exist, and a tab that points at the rendered icon.
  const pngSize = (rel) => {
    const buf = readFileSync(join(ROOT, rel));
    assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${rel} is a PNG`);
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  };
  assert.deepEqual(pngSize("public/icon-32.png"), { width: 32, height: 32 }, "the tab icon is 32px");
  assert.deepEqual(pngSize("public/icon-192.png"), { width: 192, height: 192 }, "the installed icon is 192px");
  assert.deepEqual(pngSize("public/icon-512.png"), { width: 512, height: 512 }, "and 512px");
  assert.deepEqual(pngSize("public/icon-maskable-512.png"), { width: 512, height: 512 }, "the maskable icon is 512px");
  assert.deepEqual(pngSize("public/apple-touch-icon.png"), { width: 180, height: 180 }, "the Apple touch icon is 180px");
  const marks = q(MARKS);
  const sources = [...new Set(marks.match(/\/logo\/gnostiri-mark[\w-]*\.webp/g) ?? [])];
  assert.equal(sources.length, 2, "the component draws the two optical sizes of one image");
  for (const src of sources) {
    const buf = readFileSync(join(ROOT, "public" + src));
    assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF", `${src} exists`);
    assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP", `${src} is a WebP`);
  }
  assert.match(q("src/app/layout.tsx"), /url: "\/icon-32\.png"/, "the tab points at the rendered icon");
});

test("the product has ONE mark — the logo system can't draw a second one", () => {
  // The repo briefly carried two faces: the brand G (brand/Logo.tsx) and an orbit
  // ring drawn in logo/GnostiriLogo.tsx. The login page drew the orbit while the
  // header drew the G. One now, and the second cannot come back unnoticed.
  const logo = q("src/components/logo/GnostiriLogo.tsx");
  assert.match(logo, /import \{ ActiveMark \} from "@\/components\/brand\/marks"/, "the lockup renders the deployed mark");
  assert.match(logo, /<ActiveMark size="100%"/, "sized by the caller's classes, as the old orbit was");
  assert.doesNotMatch(logo, /Array\.from\(\{ length: 12 \}/, "the orbit ring's dots are gone");
  assert.doesNotMatch(logo, /cx=\{12\} cy=\{12\} r=\{2\.4\}/, "and its nucleus with them — no second mark is drawn here");
  assert.match(logo, /export function GnostiriMark/, "the NAME survives, so no caller had to change");
  // every lockup caller still compiles against the same props — which is exactly
  // one page today (login). The rest import the module for SectionMarks.
  assert.match(q("src/app/login/page.tsx"), /<GnostiriLogo/, "login uses the one lockup");
  for (const page of ["src/app/launch/page.tsx", "src/app/discovery/page.tsx", "src/app/study-plan/page.tsx", "src/app/highschool/exams/[exam]/page.tsx"]) {
    const src = q(page);
    assert.match(src, /<SectionMark/, `${page} draws section glyphs, not the logo`);
    assert.doesNotMatch(src, /<GnostiriLogo/, `${page} needs no lockup change`);
  }
});

test("a caller may size the mark by CSS class, not only by number", () => {
  const marks = q(MARKS);
  // every mark, and the ActiveMark wrapper that feeds them
  for (const fn of ["TerminalMark", "LevelsMark", "CodexMark", "AccretionMark", "ActiveMark"]) {
    assert.match(marks, new RegExp(`export function ${fn}\\(\\{ size = 32, className \\}: \\{ size\\?: number \\| string;`), `${fn} accepts a CSS length`);
  }
  // and the SVG width/height pass the value straight through
  assert.match(marks, /<svg width=\{size\} height=\{size\}/, "a string size lands on the element unharmed");
});