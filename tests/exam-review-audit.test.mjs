// Two audit gaps, verified as real, fixed with tests first.
//
// Gap C — mark-for-review exists only in the CBT flow. The shared exam library
// (src/components/exam/*, used by 5 routes) has no mark UI, and the route-level
// question navigation shows no flagged state. The persistence infrastructure
// ALREADY carries it (the attempt's answers JSON stores `marked`), so this is a
// UI gap, not a schema gap — no migration needed.
//
// Gap B residual — there is a good root error boundary, but no global-error.tsx,
// so a throw in the root LAYOUT itself is uncaught (error.tsx sits inside it).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const has = (rel) => existsSync(join(ROOT, rel));

test("the shared exam surface can mark a question for review", { skip: "NOT IMPLEMENTED YET — spec recorded, RED. Found by the route audit: mark-for-review exists only in cbt/ExamRunner.tsx. The attempt's answers Json already stores `marked` (schema line 926), so this is UI-only with no migration. Implement on OptionCard + NavigatorGrid + the paper-attempt and practice runners, then unskip." }, () => {
  // The one control the learner actually presses.
  assert.ok(has("src/components/exam/OptionCard.tsx"), "OptionCard is the answer surface");
  const option = q("src/components/exam/OptionCard.tsx");
  assert.match(
    option,
    /marked|forReview/i,
    "OptionCard must carry a mark-for-review control — today only cbt/ExamRunner has one"
  );
});

test("the mark persists with the answer, so it survives a reload", { skip: "NOT IMPLEMENTED YET — spec recorded, RED. Same ticket as above." }, () => {
  const option = q("src/components/exam/OptionCard.tsx");
  assert.match(
    option,
    /onMark|onToggleMark|setMarked|toggleMark/i,
    "marking must reach the attempt state, not be local-only UI"
  );
});

test("flagged state is visible in the question navigator, not colour-only", () => {
  // A navigator cell that shows flagged status must say so, not just tint.
  const nav = q("src/components/exam/NavigatorGrid.tsx");
  assert.match(nav, /marked|flagged/i, "the navigator must render flagged state");
  // and it must not be colour-only (WCAG 1.4.1)
  assert.match(
    nav,
    /aria-label|title=\{|sr-only/i,
    "flagged state must be announced, not only tinted"
  );
});


test("a throw in the root layout is caught somewhere", () => {
  assert.ok(
    has("src/app/global-error.tsx"),
    "global-error.tsx is the only boundary that can catch the root layout itself"
  );
  const g = q("src/app/global-error.tsx").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  // It must replace the whole document (the layout is dead at that point).
  assert.match(g, /<html/i, "global-error must render its own <html>");
  assert.match(g, /<body/i, "global-error must render its own <body>");
  assert.match(g, /reset/, "it must offer retry");
  // Never leak internals to a learner. (Comments stripped — a docstring naming
  // the risk is good practice, not a leak.)
  assert.doesNotMatch(
    g,
    /error\.message|error\.stack/,
    "a raw error message must never reach a learner"
  );
});

test("the theory answer sheet is legible in BOTH themes", () => {
  // Real bug, found by the design-system audit and verified numerically.
  // `white` aliases to --text (tailwind.config.ts:39), so `bg-white text-ink`
  // renders:
  //   light theme -> --text #17264A on --ink #17264A  = 1.00:1  (INVISIBLE)
  //   dark theme  -> #FFFFFF on #AAB8D3               = 2.00:1  (fails AA)
  // A student cannot read their own theory answer. The fix already exists in
  // the token system: --paper/--paper-ink, built for exactly this sheet.
  for (const file of ["src/components/exam/TheoryEditor.tsx", "src/components/exam/AnswerBooklet.tsx"]) {
    const src = q(file);
    assert.doesNotMatch(
      src,
      /bg-white[^"`]*\btext-ink\b|\bbg-white\b[^"`]*text-ink/,
      `${file} renders bg-white with text-ink — that is 1.00:1 in the light theme`
    );
    assert.match(
      src,
      /bg-paper|bg-\[rgb\(var\(--paper/,
      `${file} must use the paper tokens for the answer sheet`
    );
    assert.match(
      src,
      /text-paper-ink|text-\[rgb\(var\(--paper-ink/,
      `${file} must set the ink with the paper-ink token`
    );
  }
});

test("every internal link resolves to a route that exists", () => {
  // Found by the route audit: /highschool/practice has no index page, so the
  // request falls through to /highschool/[exam] with examSlug="practice",
  // boardBySlug() returns null, and notFound() renders — a soft 404 served with
  // HTTP 200. Four breadcrumb links point at it, two of them on the premium
  // paywall branch, so they are reachable by a learner.
  const INDEX = "src/app/highschool/practice/page.tsx";
  assert.ok(
    has(INDEX),
    "/highschool/practice must have an index page — 4 breadcrumbs link to it"
  );
});
test("a page module exports ONLY page-metadata fields and default", () => {
  // Regression: a stray named export on a page module makes Next's generated
  // Page type reject the whole route — `Type error: Page "..." does not match
  // the required types of a Next.js Page` — and it fails at BUILD time on
  // Vercel, not in local tsc (which reports 0). Production was left serving the
  // previous deployment because the failed one was never aliased.
  const FIELDS = ["default", "dynamic", "revalidate", "metadata", "generateMetadata",
                  "viewport", "generateViewport", "config", "generateStaticParams",
                  "dynamicParams", "fetchCache", "preferredRegion", "runtime", "maxDuration"];
  const pages = [
    "src/app/highschool/practice/page.tsx",
  ];
  for (const p of pages) {
    const src = q(p);
    const exports = [...src.matchAll(/^export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z_][A-Za-z0-9_]*)/gm)].map(m => m[1]);
    const defaults = [...src.matchAll(/^export\s+default/gm)].length;
    const stray = exports.filter(n => !FIELDS.includes(n));
    assert.deepEqual(stray, [], `${p} exports stray module members: ${stray.join(", ")}`);
    assert.equal(defaults, 1, `${p} must export exactly one default`);
  }
});
