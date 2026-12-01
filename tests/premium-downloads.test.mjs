// Contract test for the premium download gate (owner requirement: "premium
// students will be able to download board questions" — the entitlement model
// already priced downloads at 0 on the free plan; this wires that gate).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const PRINT = "src/app/highschool/practice/[exam]/[topic]/print/page.tsx";

test("the download route is gated on the High School premium entitlement", () => {
  const src = q(PRINT);
  assert.match(src, /getCurrentUser\(\)/, "it resolves the session");
  assert.match(src, /if \(!user\) redirect\("\/login"\)/, "signed-out visitors go to login, not a dead end");
  assert.match(src, /hasPremiumAccess\(\{ id: user\.id, email: user\.email \}, "highschool"\)/, "the gate is the highschool premium plan");
  // the gate must come BEFORE the manifest build — a free user never costs the
  // expensive reads, and the paper is never even fetched for them
  const gateAt = src.indexOf('if (!premium)');
  const manifestAt = src.indexOf("buildRenderManifest(");
  assert.ok(gateAt > 0 && manifestAt > gateAt, "the gate runs before the manifest is built");
});

test("the free tier gets an honest panel, not a dead end or a fake file", () => {
  const src = q(PRINT);
  assert.match(src, /Downloads are part of Premium/, "the panel names what is gated");
  assert.match(src, /href="\/pricing"/, "and offers a real next step");
  assert.match(src, /href="\/highschool\/practice"/, "and a way back");
  // the answer key must still never be downloadable — the reason the route is
  // a print view rather than a file endpoint
  assert.match(src, /answer key stays in the app/i, "the panel explains why there is no answer key");
});

test("no banned marketing copy in the gate panel", () => {
  const raw = q(PRINT);
  // only the panel region matters — the rest of the file is pre-existing copy
  const panel = raw.slice(raw.indexOf("if (!premium)"), raw.indexOf("const boardSlug = params.exam"));
  const BAN = /\b(unleash|embark|seamless(ly)?|elevate\w*|cutting-edge|your potential|next level)\b/i;
  assert.doesNotMatch(panel, BAN, "no banned hype in the upsell");
});

test("the entitlement model still prices downloads as a paid feature", () => {
  const src = q("src/lib/entitlements.ts");
  assert.match(src, /downloadsPerMonth: paid \? null : 0/, "0 on free, unlimited on paid");
});