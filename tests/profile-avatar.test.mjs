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

test("three authored marks, one deployed, and one constant moves the whole product", () => {
  const marks = q(MARKS);
  for (const dir of ["Terminal", "Levels", "Codex"]) {
    assert.match(marks, new RegExp(`export function ${dir}Mark`), `${dir} is authored`);
  }
  assert.match(marks, /export const ACTIVE_MARK: MarkId = "terminal";/, "Terminal is deployed");
  assert.match(marks, /export function ActiveMark/, "and it resolves through one function");
  // solid fills, not thin strokes: a 16px tab is the floor, not the hero
  assert.match(marks, /fillRule="evenodd"/, "the deployed mark is drawn solid");
  assert.ok(!/strokeWidth="5"/.test(marks), "no thin-stroke mark that dies at 16px");
  // and every caller still imports from one place
  assert.match(q(LOGO), /export \{ MARKS, ACTIVE_MARK, MARK_INK, type MarkId \} from "\.\/marks";/, "Logo stays the import surface");
});

test("the icon and the component are the same mark (they used to disagree)", () => {
  const icon = q("public/icon.svg");
  assert.match(icon, /fill-rule="evenodd"/, "the shipped icon uses the same solid geometry");
  assert.match(icon, /#F5A623/, "the same brand gold");
  // the beaked terminal is the distinctive move; it must appear in both
  assert.match(icon, /M37\.5 14\.2a3\.4 3\.4/, "the beak is in the icon");
  const marks = q(MARKS);
  assert.match(marks, /M37\.5 14\.2a3\.4 3\.4/, "and in the component");
});