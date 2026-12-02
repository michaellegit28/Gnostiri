// Gradient-filled text is invisible to a contrast checker and can silently
// fail: the fill is a background image clipped to the glyphs, so the worst
// stop is what a reader actually sees. This pins every stop we use, in every
// theme, against that theme's own ground.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const CSS = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const USAGE = readFileSync(join(ROOT, "src/app/highschool/exams/page.tsx"), "utf8");

const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (hex) => { const [r, g, b] = hex.replace("#", "").match(/../g).map((p) => parseInt(p, 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

test("every gradient stop we use clears AA on its own theme's ground", () => {
  // the stops at the call site
  const m = USAGE.match(/colors=\{\[([^\]]+)\]\}/);
  assert.ok(m, "the hero passes its gradient stops");
  const vars = [...m[1].matchAll(/var\((--[a-z-]+)\)/g)].map((x) => x[1]);
  assert.ok(vars.length >= 3, "at least three stops");

  // every theme block that defines them (the `:root,[data-theme="dark"]` base
  // plus each named palette)
  const blocks = [...CSS.matchAll(/(?::root,\s*)?\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\n\}/g)]
    .map((x) => ({ id: x[1], body: x[2] }))
    .filter((b) => b.id !== "dark" && b.id !== "light");
  const rootBlock = CSS.match(/:root,[\s\S]*?color-scheme: dark;/)[0];

  // the shared cup/subject accent groups: a palette inherits from the group it
  // is listed in, then from :root — real CSS resolution, not just the one block
  const groups = [...CSS.matchAll(/((?:\[data-theme="[a-z-]+"\],?\s*)+)\{([\s\S]*?)\n\}/g)]
    .map((x) => ({ ids: [...x[1].matchAll(/\[data-theme="([a-z-]+)"\]/g)].map((m) => m[1]), body: x[2] }));

  const sourcesFor = (id) => {
    const own = blocks.find((b) => b.id === id);
    const inherited = groups.filter((g) => g.ids.includes(id)).map((g) => g.body);
    return [...(own ? [own.body] : []), ...inherited, rootBlock];
  };

  const themes = ["base", ...blocks.map((b) => b.id)];
  for (const theme of themes) {
    const sources = theme === "base" ? [rootBlock] : sourcesFor(theme);
    const tok = (name) => {
      for (const body of sources) {
        const t = new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(body);
        if (t) return "#" + [t[1], t[2], t[3]].map((c) => Number(c).toString(16).padStart(2, "0")).join("");
      }
      return null;
    };
    const bg = tok("bg");
    assert.ok(bg, `${theme} defines --bg`);
    for (const v of vars) {
      const hex = tok(v.replace(/^--/, ""));
      assert.ok(hex, `${theme} defines ${v} (directly or through its group)`);
      const ratio = contrast(hex, bg);
      assert.ok(
        ratio >= 4.5,
        `${theme}: the gradient stop ${v} (${hex}) is ${ratio.toFixed(2)}:1 on ${bg} — below AA, so the hero would be unreadable in that theme`
      );
    }
  }
});

test("the gradient keeps the text as real DOM (SEO and screen readers)", () => {
  // GradientText paints with background-clip:text; the words must still be
  // text in the document, not an image
  assert.match(USAGE, /<GradientText[^>]*>\s*board by board\s*<\/GradientText>/, "the accent words are real text");
  const component = readFileSync(join(ROOT, "src/components/bits/GradientText.tsx"), "utf8");
  assert.match(component, /bg-clip-text/, "and the fill is clipped to the glyphs, not an <img>");
});