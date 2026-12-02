// Contract tests for Scholar Gold — the navy + gold accent option, shipped as a
// selectable theme so it can be A/B'd against Midnight Scholar without moving
// anyone's default. The design claim it protects: gold is not a mood board, it
// is the MORE accessible accent on this ground, and the theme must keep one
// cool utility accent (links) so gold does not end up meaning everything.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const CSS = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const THEMES = readFileSync(join(ROOT, "src/lib/themes.ts"), "utf8");
const LAYOUT = readFileSync(join(ROOT, "src/app/layout.tsx"), "utf8");

const BLOCK = CSS.match(/\[data-theme="scholar-gold"\][\s\S]*?color-scheme: dark;/)[0];

const hex = (name) => {
  const m = new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(BLOCK);
  assert.ok(m, `the theme defines --${name}`);
  return "#" + [m[1], m[2], m[3]].map((c) => Number(c).toString(16).padStart(2, "0")).join("");
};

const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (h) => { const [r, g, b] = h.replace("#", "").match(/../g).map((p) => parseInt(p, 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

test("the theme is registered, free, and sits beside Midnight Scholar", () => {
  assert.match(THEMES, /\|\s*"scholar-gold"/, "the id is in the ThemeId union");
  assert.match(THEMES, /\{ id: "scholar-gold", name: "Scholar Gold", mode: "dark", metaColor: "#0a0f1e", premium: false, swatch: \{ bg: "#0A0F1E", accent: "#F5C452", ink: "#E2E8F0" \} \}/, "and it is a free dark theme whose swatch names gold");
});

test("the pre-paint script knows the theme (a returning user is not silently reset)", () => {
  assert.match(LAYOUT, /"scholar-gold":"#0a0f1e"/, "the theme-colour map carries the id");
});

test("gold is the more accessible accent on this navy ground", () => {
  const bg = hex("bg");
  const surface2 = hex("surface-2");
  // text tokens: AA (4.5) everywhere the accent is used as text
  assert.ok(contrast(hex("electric-text"), bg) >= 4.5, "accent text clears AA on bg");
  assert.ok(contrast(hex("electric-text"), surface2) >= 4.5, "and on surface-2, the worst case");
  // the primary fill is a UI element (3:1) and its label is text (4.5)
  assert.ok(contrast(hex("primary"), bg) >= 3, "the button fill clears UI contrast on bg");
  assert.ok(contrast(hex("primary"), surface2) >= 3, "and on surface-2");
  assert.ok(contrast(hex("on-primary"), hex("primary")) >= 4.5, "the CTA label clears AA on the gold fill");
  // the gold accent beats the electric blue it replaces, on this exact ground
  const midnight = CSS.match(/\[data-theme="midnight-scholar"\][\s\S]*?color-scheme: dark;/)[0];
  const mElectric = /--electric-text:\s*(\d+)\s+(\d+)\s+(\d+)/.exec(midnight).slice(1).map((c) => Number(c).toString(16).padStart(2, "0")).join("");
  const mHex = "#" + mElectric;
  assert.ok(contrast(hex("electric-text"), bg) > contrast(mHex, bg), "gold out-contrasts electric on the navy ground");
});

test("the light partner is the BRONZE path — raw gold cannot carry a light theme", () => {
  // gold on white is 1.43:1, so the light theme must step the accent down to
  // bronze. This is the rule the whole light partner exists to satisfy.
  const leaf = CSS.match(/\[data-theme="gold-leaf"\][\s\S]*?color-scheme: light;/);
  assert.ok(leaf, "the light theme exists");
  const tok = (block, name) => {
    const m = new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(block);
    return m ? "#" + [m[1], m[2], m[3]].map((c) => Number(c).toString(16).padStart(2, "0")).join("") : null;
  };
  const bg = tok(leaf[0], "bg");
  const accent = tok(leaf[0], "primary");
  const accentText = tok(leaf[0], "electric-text");
  const label = tok(leaf[0], "on-primary");
  assert.equal(bg.toUpperCase(), "#FAFAFA");
  // the DARK partner's gold is the thing that cannot go on white
  assert.ok(contrast(hex("primary"), "#FFFFFF") < 4.5, "raw gold on white would fail AA — which is why this theme is bronze");
  assert.ok(contrast(label, accent) >= 4.5, `the white label on the bronze fill clears AA (${contrast(label, accent).toFixed(2)}:1)`);
  assert.ok(contrast(accentText, bg) >= 4.5, `bronze accent text clears AA on white (${contrast(accentText, bg).toFixed(2)}:1)`);
  assert.ok(contrast(accent, bg) >= 3, "and the fill clears UI contrast");
  // it must still read as the same family as the dark partner, not a new colour
  const darkAccent = hex("primary").toUpperCase();
  const lightAccent = accent.toUpperCase();
  const hue = (h) => { const [r, g, b] = h.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255); const max = Math.max(r, g, b), min = Math.min(r, g, b); if (max === min) return 0; const d = max - min; const h0 = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h0 * 60) % 360; };
  assert.ok(Math.abs(hue(darkAccent) - hue(lightAccent)) < 25, `same hue family (${hue(darkAccent).toFixed(0)}° vs ${hue(lightAccent).toFixed(0)}°)`);
});

test("links stay blue: one warm identity accent, one cool utility accent", () => {
  const link = hex("link");
  const electric = hex("electric");
  // the link must not have become gold — the whole point of the two-accent split
  assert.notEqual(link, electric, "links keep their own hue");
  assert.ok(contrast(link, hex("bg")) >= 4.5, "and they still clear AA");
  // while gold stays gold everywhere it appears
  assert.equal(hex("gold"), hex("gold-text"), "the reward accent and the accent text are one family");
});

test("the selector's swatches match the tokens they claim to show", () => {
  // every theme in themes.ts must carry a swatch, and that swatch must equal
  // the bg / primary / ink of its own CSS block — a preview that drifts from
  // the palette is worse than no preview
  const entries = [...THEMES.matchAll(/\{ id: "([a-z-]+)",[^}]*?swatch: \{ bg: "(#[0-9A-Fa-f]{6})", accent: "(#[0-9A-Fa-f]{6})", ink: "(#[0-9A-Fa-f]{6})" \}/g)];
  // a real token definition declares --primary; the trailing group selectors
  // that share cup/subject accents do not, so this is the discriminator
  const blocks = [...CSS.matchAll(/\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\n\}/g)]
    .filter((m) => m[1] !== "dark" && m[1] !== "light" && /--primary:/.test(m[2]));
  assert.equal(entries.length, blocks.length, "one swatch entry per CSS theme block");
  for (const [, id, bg, accent, ink] of entries) {
    const block = blocks.find((m) => m[1] === id);
    assert.ok(block, `${id} has a CSS block`);
    const tok = (name) => {
      const m = new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(block[2]);
      return m ? "#" + [m[1], m[2], m[3]].map((c) => Number(c).toString(16).padStart(2, "0")).join("").toUpperCase() : null;
    };
    assert.equal(bg.toUpperCase(), tok("bg"), `${id} swatch bg matches --bg`);
    assert.equal(accent.toUpperCase(), tok("primary"), `${id} swatch accent matches --primary`);
    assert.equal(ink.toUpperCase(), (tok("ink") ?? tok("text")), `${id} swatch ink matches --ink/--text`);
  }
  // and the selector actually renders them
  const selector = readFileSync(join(ROOT, "src/components/settings/ThemeSelector.tsx"), "utf8");
  assert.match(selector, /theme\.swatch\.bg/, "the selector shows the ground");
  assert.match(selector, /theme\.swatch\.accent/, "the accent");
  assert.match(selector, /theme\.swatch\.ink/, "and the ink");
});
