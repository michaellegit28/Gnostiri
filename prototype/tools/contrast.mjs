#!/usr/bin/env node
// Contrast audit for the Accretion token file.
//   node tools/contrast.mjs            → prints a report, exits 1 on any failure
//   node tools/contrast.mjs --markdown → prints the table used in DESIGN_SYSTEM.md
//
// It reads src/styles/tokens.css, resolves the dark and light blocks (plus each
// destination accent) and measures every pair the components are allowed to use.
// A pair that must be AA text fails below 4.5:1; a pair that must be a UI
// boundary fails below 3:1.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "src", "styles", "tokens.css"), "utf8");
const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Parse `--name: r g b;` from the first block whose selector list contains `selector`. */
function block(selector) {
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[1].includes(selector)) continue;
    const out = {};
    for (const d of m[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      const nums = d[2].trim().match(/^(\d+)\s+(\d+)\s+(\d+)$/);
      if (nums) out[d[1].slice(2)] = [Number(nums[1]), Number(nums[2]), Number(nums[3])];
    }
    return out;
  }
  throw new Error(`token block not found: ${selector}`);
}

const lum = ([r, g, b]) => {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hex = ([r, g, b]) => "#" + [r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase();

const DARK = '[data-theme="dark"]';
const LIGHT = '[data-theme="light"]';
const themes = {
  dark: { ...block(DARK), ...block('[data-dest="university"]') },
  light: { ...block(LIGHT), ...block(LIGHT + '[data-dest="university"]') },
};
const accents = {
  dark: {
    highschool: block('[data-dest="highschool"]'),
    university: block('[data-dest="university"]'),
    discovery: block('[data-dest="discovery"]'),
  },
  light: {
    highschool: block(LIGHT + '[data-dest="highschool"]'),
    university: block(LIGHT + '[data-dest="university"]'),
    discovery: block(LIGHT + '[data-dest="discovery"]'),
  },
};

const TEXT = 4.5;
const UI = 3;
const rows = [];
const add = (theme, group, label, fg, bg, floor, fgc, bgc) => {
  const r = ratio(fgc, bgc);
  rows.push({ theme, group, label, fg, bg, ratio: r, floor, pass: r >= floor });
};
function check(theme, label, fg, bg, floor, group) {
  const t = themes[theme];
  if (!t[fg] || !t[bg]) throw new Error(`unknown token ${fg} or ${bg}`);
  add(theme, group, label, fg, bg, floor, t[fg], t[bg]);
}

for (const theme of ["dark", "light"]) {
  const g = "Text";
  // ai-surface and ai-surface-2 are opaque, so text is measured against them too.
  for (const bg of ["bg", "surface", "surface-2", "ai-surface", "ai-surface-2"]) {
    check(theme, "Primary text", "text", bg, 7, g);
    check(theme, "Secondary text", "text-muted", bg, TEXT, g);
    check(theme, "Lowest text step", "text-subtle", bg, TEXT, g);
    check(theme, "Placeholder", "text-placeholder", bg, TEXT, g);
    check(theme, "Link", "link", bg, TEXT, g);
    check(theme, "Gold text", "gold-text", bg, TEXT, g);
    check(theme, "Success text", "success-text", bg, TEXT, g);
    check(theme, "Warning text", "warning-text", bg, TEXT, g);
    check(theme, "Danger text", "danger-text", bg, TEXT, g);
    check(theme, "Info text", "info-text", bg, TEXT, g);
    for (const s of ["physics", "chem", "bio", "math", "cs", "econ", "english"])
      check(theme, `Subject · ${s}`, `subj-${s}`, bg, TEXT, g);
  }
  const u = "UI boundaries";
  for (const bg of ["bg", "surface"]) {
    check(theme, "Strong border", "border-strong", bg, UI, u);
    check(theme, "Input border", "input-border", bg, TEXT, u);
    check(theme, "Focus ring", "focus", bg, UI, u);
    check(theme, "Gold fill", "gold", bg, UI, u);
    check(theme, "Success fill", "success", bg, UI, u);
    check(theme, "Warning fill", "warning", bg, UI, u);
    check(theme, "Danger fill", "danger", bg, UI, u);
  }
  check(theme, "Ink on gold", "on-gold", "gold", TEXT, "Buttons");
  check(theme, "Ink on Solar Gold", "on-gold", "gold-fill", TEXT, "Buttons");
  for (const dest of ["highschool", "university", "discovery"]) {
    const a = accents[theme][dest];
    const g2 = `Accent · ${dest}`;
    for (const bg of ["bg", "surface", "surface-2"])
      add(theme, g2, "Accent text", "--accent-text", bg, TEXT, a["accent-text"], themes[theme][bg]);
    add(theme, g2, "Ink on accent", "--on-accent", "--accent", TEXT, a["on-accent"], a["accent"]);
    for (const bg of ["bg", "surface"])
      add(theme, g2, "Accent fill", "--accent", bg, UI, a["accent"], themes[theme][bg]);
  }
}

const fails = rows.filter((r) => !r.pass);
const fmt = (n) => n.toFixed(2) + ":1";
const floorText = (f) => (f === 7 ? "7:1" : f === TEXT ? "4.5:1" : "3:1");

if (process.argv.includes("--markdown")) {
  const d = themes.dark, l = themes.light;
  const out = ["| Pair | Foreground | Background | Midnight | Paper | Floor |", "| --- | --- | --- | --- | --- | --- |"];
  const seen = new Set();
  for (const r of rows) {
    if (r.fg.startsWith("--") || r.bg.startsWith("--")) continue;
    const key = `${r.label}|${r.fg}|${r.bg}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(`| ${r.label} | \`${r.fg}\` | \`${r.bg}\` | ${fmt(ratio(d[r.fg], d[r.bg]))} | ${fmt(ratio(l[r.fg], l[r.bg]))} | ${floorText(r.floor)} |`);
  }
  for (const dest of ["highschool", "university", "discovery"]) {
    const a = accents.dark[dest], b = accents.light[dest];
    for (const bg of ["bg", "surface-2"])
      out.push(`| Accent text · ${dest} | \`--accent-text\` | \`${bg}\` | ${fmt(ratio(a["accent-text"], d[bg]))} | ${fmt(ratio(b["accent-text"], l[bg]))} | 4.5:1 |`);
    out.push(`| Ink on accent · ${dest} | \`--on-accent\` | \`--accent\` | ${fmt(ratio(a["on-accent"], a["accent"]))} | ${fmt(ratio(b["on-accent"], b["accent"]))} | 4.5:1 |`);
    out.push(`| Accent fill · ${dest} | \`--accent\` | \`surface\` | ${fmt(ratio(a["accent"], d.surface))} | ${fmt(ratio(b["accent"], l.surface))} | 3:1 |`);
  }
  console.log(out.join("\n"));
} else {
  let group = "";
  for (const r of rows) {
    const head = `${r.theme} · ${r.group}`;
    if (head !== group) {
      group = head;
      console.log(`\n${group}`);
    }
    console.log(`  ${r.pass ? "ok  " : "FAIL"} ${r.label.padEnd(26)} ${r.fg.padEnd(18)} on ${r.bg.padEnd(11)} ${fmt(r.ratio).padStart(8)}  (floor ${r.floor}:1)`);
  }
  console.log(`\n${rows.length} pairs checked · ${fails.length} below floor`);
  for (const r of fails) console.log(`  FAIL ${r.theme} ${r.label}: ${r.fg} on ${r.bg} = ${fmt(r.ratio)} (floor ${r.floor}:1)`);
  for (const theme of ["dark", "light"])
    console.log(`\n${theme} palette: ` + Object.entries(themes[theme]).map(([k, v]) => `${k} ${hex(v)}`).join(" · "));
}
process.exit(fails.length ? 1 : 0);
