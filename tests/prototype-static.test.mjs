// The Arena prototype ships as static files under public/prototype.
//
// The prototype is a standalone Vite app (base "./", hash routing). When its
// dist/ is copied into public/prototype, the main Next.js app serves it at
// /prototype/ without touching src/, APIs, auth or schema. These tests pin the
// contract that makes that safe: relative asset paths (absolute /assets would
// 404 under the sub-path), a real entry document, and no dev-server leakage.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const PROTO = join(ROOT, "public", "prototype");

test("the built prototype is committed under public/prototype", () => {
  assert.ok(existsSync(join(PROTO, "index.html")), "public/prototype/index.html must exist");
  assert.ok(existsSync(join(PROTO, "assets")), "built assets must be present");
});

test("the entry document uses sub-path-safe relative asset paths", () => {
  const html = readFileSync(join(PROTO, "index.html"), "utf8");
  assert.match(html, /src="\.\/assets\//, "the module script must be relative (./assets/)");
  assert.doesNotMatch(html, /src="\/assets\//, "absolute /assets paths would 404 under /prototype/");
  assert.match(html, /<title>/i, "the entry document has a real title");
});

test("the built bundle is present and not a dev-server artefact", () => {
  const assets = join(PROTO, "assets");
  const files = readdirSync(assets);
  assert.ok(files.some((f) => /\.js$/.test(f)), "a built JS bundle exists");
  assert.ok(files.some((f) => /\.css$/.test(f)), "a built CSS bundle exists");
  for (const file of files) {
    if (!file.endsWith(".js")) continue;
    const src = readFileSync(join(assets, file), "utf8");
    assert.doesNotMatch(src, /localhost:5173/, "no dev-server URL may ship in the bundle");
  }
});

test("the prototype stays app-independent: no prisma, no env, no API fetches to the host", () => {
  const assets = join(PROTO, "assets");
  for (const file of readdirSync(assets)) {
    if (!file.endsWith(".js")) continue;
    const src = readFileSync(join(assets, file), "utf8");
    assert.doesNotMatch(src, /\/api\/university|\/api\/admin|\/api\/tutor/, "the prototype must not call app APIs");
    assert.doesNotMatch(src, /NEXT_PUBLIC_[A-Z_]+/, "no app env names may ship in the bundle");
  }
});
