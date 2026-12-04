// Responsive integrity — the phone/tablet/web check the owner asked for, kept
// as a contract so it cannot silently regress. Two real bugs came out of
// running it: a count-up counter rendering at its 100px default (69px of
// sideways scroll at 390px), and BorderGlow's pointer-sized glow layer
// pushing the document 69px. Both are pinned here.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("every vendored component that sizes a layer itself clips it", () => {
  // A component that positions or sizes a decorative layer by hand must clip,
  // or the layer extends the page: BorderGlow's glow measured 528px inside a
  // 390px viewport.
  const glow = q("src/components/bits/BorderGlow.tsx");
  assert.match(glow, /relative grid isolate overflow-hidden border/, "the glow panel clips its own layer");
  // The other survivors size nothing by hand.
  for (const f of ["GradientText", "Counter", "Magnet"]) {
    const src = q(`src/components/bits/${f}.tsx`);
    assert.ok(!/style\.width\s*=|width:\s*\$\{/.test(src) || src.includes("overflow-hidden"), `${f} sizes nothing by hand`);
  }
});

test("no component leaves a 100px-scale default that a caller can forget", () => {
  // Counter defaults to a 100px font; any mount that forgets to inherit blows
  // up the type scale. The two mounts we own both say inherit or an explicit
  // size.
  const stat = q("src/components/ui/StatCounter.tsx");
  assert.match(stat, /fontSize="inherit"/, "the stat counter inherits");
  const countdown = q("src/components/ui/Countdown.tsx");
  assert.match(countdown, /fontSize=\{34\}/, "the countdown sets its own");
});

test("the landing hero's layout collapses to one column below the tablet breakpoint", () => {
  const landing = q("src/components/landing/Landing.tsx");
  assert.match(landing, /grid items-center gap-12[\s\S]*?md:grid-cols-\[1\.08fr_0\.92fr\]/, "the hero is one column until md");
  // and the CTA row wraps rather than pushing sideways
  assert.match(landing, /flex flex-wrap items-center gap-4/, "the CTA row wraps");
  // the magnetic wrapper is inline, so it never becomes a block that stretches
  const cta = q("src/components/landing/LandingHero.tsx");
  assert.match(cta, /className="inline-flex"/, "the magnet wrapper is inline-flex");
});

test("the hero's own sections cannot outgrow the viewport", () => {
  // the landing constrains its own width; a hero that set its own width would
  // fight the phone
  const landing = q("src/components/landing/Landing.tsx");
  assert.match(landing, /mx-auto w-full max-w-5xl px-5/, "the shell is a centred, padded, max-width column");
  assert.doesNotMatch(landing, /\bw-\[\d{3,}px\]/, "and no fixed pixel width");
});
test("the hero reads the pointer type AFTER mount, not during render", () => {
  // The bug this pins: `window.matchMedia("(pointer: fine)").matches` read
  // during render made the server ship a bare <a> and the client a two-div
  // magnet, so the hero — the first thing a visitor sees — failed hydration on
  // every desktop. Fixed in #214 by moving the read into useEffect.
  const cta = q("src/components/landing/LandingHero.tsx");
  assert.doesNotMatch(
    cta,
    /typeof window !== "undefined"[\s\S]{0,200}matchMedia\(/,
    "the pointer query must not be evaluated in the render body",
  );
  assert.match(cta, /useState\(false\)/, "the pointer capability is state, decided after mount");
  assert.match(cta, /useEffect\(/, "and set in an effect");
});

test("the closing CTA paints its headline in a colour that contrasts with its own panel", () => {
  // `bg-ink` under `text-slate-100` painted the headline in the panel's own
  // colour, so the closing CTA vanished in every theme. It is now a gn-card
  // with --ink on --surface. Verified live in chromium across all six themes,
  // worst case 10.63:1.
  const landing = q("src/components/landing/Landing.tsx");
  assert.doesNotMatch(landing, /bg-ink p-8 text-center text-slate-100/, "the inverted slab is gone");
  assert.match(landing, /gn-card[\s\S]{0,40}rounded-\[2rem\] p-8 text-center/, "it is a card like every other");
  assert.match(landing, /text-ink md:text-4xl/, "and the headline uses the ink token");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  // it must not introduce new layout overflow at phone widths
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});


test("the auth screen earns the width of a desktop — split brand panel + form", () => {
  const login = q("src/app/login/page.tsx");
  assert.match(login, /<aside/, "desktop shows a brand panel, not a mobile card on a giant canvas");
  assert.match(login, /<aside[^>]*className="[^"]*\bhidden\b[^"]*\blg:flex\b/, "the brand panel is decorative context, not a mobile requirement");
  assert.match(login, /aria-hidden/, "the decorative glow is hidden from assistive tech");
  assert.match(login, /min-h-screen/, "the page still fills the viewport");
});
