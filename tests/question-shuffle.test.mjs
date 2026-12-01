// Behavioral tests for the shuffle engine (owner directive: every student sees
// their own order; downloaded sets keep the official order; live pods share one
// order per match).
//
// These are RUNTIME tests, not source pins: the shipped TypeScript is compiled
// with tsc into a temp dir and the real module is exercised. A regex pin could
// never catch a shuffle that drops an item or repeats a seed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = "src/lib/question-shuffle.ts";
const OUT_DIR = mkdtempSync(join(tmpdir(), "gnostiri-shuffle-"));

// Compile once (the module is dependency-free, so a single file is enough).
execFileSync(
  process.platform === "win32" ? "npx.cmd" : "npx",
  ["tsc", SOURCE, "--outDir", OUT_DIR, "--module", "esnext", "--target", "es2020", "--moduleResolution", "bundler", "--skipLibCheck"],
  { cwd: ROOT, stdio: "pipe" }
);
const compiled = join(OUT_DIR, "question-shuffle.js");
assert.ok(existsSync(compiled), "the module compiled");
const mod = await import(pathToFileURL(compiled).href);
const { hashSeed, seededShuffle, shuffleForSession, shuffleForMatch, canonicalOrder } = mod;

test.after(() => rmSync(OUT_DIR, { recursive: true, force: true }));

const IDS = Array.from({ length: 40 }, (_, i) => `q-${i}`);

test("the same session id always produces the same order (a retake replays)", () => {
  const a = shuffleForSession(IDS, "session-alpha");
  const b = shuffleForSession(IDS, "session-alpha");
  assert.deepEqual(a, b, "same seed → same order");
  assert.notDeepEqual(a, IDS, "and it is actually shuffled, not the canonical order");
});

test("two sessions never share an order — that is the whole point", () => {
  const orders = new Set();
  for (const id of ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"]) {
    orders.add(shuffleForSession(IDS, id).join(","));
  }
  // 40 items over 8 sessions — the chance of any collision is negligible; if one
  // ever appeared, a pair of students would be sitting the identical sequence.
  assert.equal(orders.size, 8, "every session got its own order");
});

test("a shuffle is a bijection: nothing dropped, nothing duplicated", () => {
  for (const id of ["s1", "s2", "s3"]) {
    const shuffled = shuffleForSession(IDS, id);
    assert.equal(shuffled.length, IDS.length, "same length");
    assert.deepEqual([...shuffled].sort(), [...IDS].sort(), "same elements — a bijection");
  }
});

test("the input is never mutated — the bank's canonical order survives", () => {
  const frozen = Object.freeze([...IDS]);
  shuffleForSession(frozen, "session-alpha");
  assert.deepEqual(frozen, IDS, "the canonical order is untouched");
  assert.deepEqual(canonicalOrder(IDS), IDS, "and canonicalOrder() is the identity-by-copy");
});

test("a live pod shares ONE order; the next pod gets another", () => {
  const podA = ["p1", "p2", "p3"].map((p) => shuffleForMatch(IDS, `match-1`).join(","));
  assert.equal(new Set(podA).size, 1, "every participant of match-1 sees the same order");
  const match2 = shuffleForMatch(IDS, "match-2");
  assert.notEqual(match2.join(","), shuffleForMatch(IDS, "match-1").join(","), "match-2 differs");
  // A match seed must never collide with a session seed namespace.
  assert.notEqual(shuffleForMatch(IDS, "x").join(","), shuffleForSession(IDS, "x").join(","), "match and session namespaces are salted apart");
});

test("the hash never returns 0 (a zero seed would freeze the draw)", () => {
  for (const s of ["", "a", "0", "\u0000", "session", "match"]) {
    assert.notEqual(hashSeed(s), 0, `seed for ${JSON.stringify(s)} is non-zero`);
  }
  assert.equal(hashSeed("a", "b"), hashSeed("a", "b"), "the hash is deterministic");
  assert.notEqual(hashSeed("a", "b"), hashSeed("b", "a"), "and order-sensitive");
});

test("the shipped module matches the contract the surface relies on", () => {
  const src = readFileSync(join(ROOT, SOURCE), "utf8");
  assert.match(src, /export function seededShuffle/, "a named export the surfaces import");
  assert.match(src, /const out = \[\.\.\.items\]/, "copies before shuffling — never mutates");
  assert.doesNotMatch(src, /Math\.random\(\)/, "no ambient randomness — every order must be reproducible");
  assert.match(src, /Fisher-Yates/, "the algorithm is named for reviewers");
});