// Contract tests for the load-time work (owner: "why does the site take time
// to load? can we make it fast?").
//
// The diagnosis: 62 of 73 pages are force-dynamic, so public content re-queried
// the DB on every hit. The board-bank reads — the heaviest on the public
// surfaces — are now data-cached (args are part of the key, so each board gets
// its own entry), and the client warms its connection to Supabase.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

test("the bank reads are data-cached with a revalidate window", () => {
  const src = q("src/lib/board-bank.ts");
  assert.match(src, /import \{ unstable_cache \} from "next\/cache";/, "the data cache is used");
  for (const fn of ["boardTreeTopicIds", "boardTopicQuestionCounts", "countBoardQuestions", "boardDifficultyMix"]) {
    assert.match(src, new RegExp(`export const ${fn} = unstable_cache\\(`), `${fn} is cached`);
  }
  assert.match(src, /revalidate: 300/, "with a 5-minute window — banks change on transcription, not per request");
  assert.match(src, /tags: \["board-bank"\]/, "and a tag so a transcription run can bust it");
});

test("the cache keeps each board separate (arguments are part of the key)", () => {
  // Next's unstable_cache keys on the arguments + the function source; the
  // wrappers must still take their arguments, never a closure over them.
  const src = q("src/lib/board-bank.ts");
  for (const fn of ["boardTreeTopicIds", "boardTopicQuestionCounts", "countBoardQuestions", "boardDifficultyMix"]) {
    const block = src.slice(src.indexOf(`export async function ${fn}Direct(`), src.indexOf("\n}", src.indexOf(`export async function ${fn}Direct(`)));
    assert.match(block, /\(boardCode|\{ boardCode|\{ boardCode, examinationId/, `${fn} takes its arguments explicitly`);
  }
  assert.doesNotMatch(src, /unstable_cache\(\s*async \(\)/, "no zero-arg cache that would collapse every board into one entry");
});

test("the client warms its Supabase connection", () => {
  const layout = q("src/app/layout.tsx");
  assert.match(layout, /rel="preconnect" href=\{process\.env\.NEXT_PUBLIC_SUPABASE_URL\}/, "preconnect to Supabase");
  assert.match(layout, /rel="dns-prefetch"/, "plus DNS prefetch");
});

test("the personalized reads stay uncached (auth data never goes in the data cache)", () => {
  // The cache wrappers only ever take board identifiers — never user identity.
  const src = q("src/lib/board-bank.ts");
  const cached = src.slice(0, src.indexOf("async function boardTreeTopicIds_raw"));
  assert.doesNotMatch(cached, /userId|getCurrentUser/, "no user identity anywhere near the cache");
});