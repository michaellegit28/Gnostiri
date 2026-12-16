// Every admin server action must actually CHECK the gate it calls.
//
// `requireAdmin()` returns `{ user, authorized, reason }`. Destructuring only
// `user` is the classic way to turn a gate into decoration: the code reads like
// it checked admin authority, and any signed-in user can walk straight through.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const ADMIN_ACTIONS = [
  "src/app/admin/alignments/actions.ts",
  "src/app/admin/content-reports/actions.ts",
];

function stripComments(source) {
  // Comments are stripped before indexing so a docstring cannot shift every
  // export offset and make this test silently check the wrong function.
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function exportedActions(source) {
  const body = stripComments(source);
  return [...body.matchAll(/^export\s+async\s+function\s+([A-Za-z_][A-Za-z0-9_]*)/gm)].map((m) => ({
    name: m[1],
    index: m.index,
  }));
}

function actionSource(strippedSource, startIndex) {
  const next = strippedSource.slice(startIndex + 1).search(/^export\s+(?:async\s+)?function\s/m);
  return next === -1 ? strippedSource.slice(startIndex) : strippedSource.slice(startIndex, startIndex + 1 + next);
}

test("every admin server action checks the authorized flag, not only the user", () => {
  for (const file of ADMIN_ACTIONS) {
    const raw = q(file);
    const src = stripComments(raw);
    for (const action of exportedActions(raw)) {
      const fn = actionSource(src, action.index);
      const callsGate = /await\s+requireAdmin\s*\(/.test(fn);
      if (!callsGate) continue;

      const destructuresAuthorized = /const\s*\{[^}]*\bauthorized\b[^}]*\}\s*=\s*await\s+requireAdmin/.test(fn);
      const checksGate = destructuresAuthorized && /\bif\s*\(\s*!authorized\b/.test(fn);

      assert.ok(
        destructuresAuthorized,
        `${file}:${action.name} calls requireAdmin() but never reads 'authorized'`,
      );
      assert.ok(
        checksGate,
        `${file}:${action.name} reads 'authorized' but never fails closed on it`,
      );
    }
  }
});

test("no admin action writes an audit row for an unauthenticated actor", () => {
  for (const file of ADMIN_ACTIONS) {
    const src = stripComments(q(file));
    assert.doesNotMatch(
      src,
      /anonymous/,
      `${file} records 'anonymous' as an audit actor — an action must be authenticated or admin-only`,
    );
  }
});