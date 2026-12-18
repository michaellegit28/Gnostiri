// Publishing approved corrections — pure rules.
//
// The publish step is where "humans govern, Gnostiri delivers" gets real: an
// APPROVED correction is applied through the append-only revision system, the
// published text is always the proposal's own, and identity/field/target come
// from the server-resolved plan, never the raw request.

import { test } from "node:test";
import assert from "node:assert/strict";

const { planProposalPublication, parsePublishTargetRef, PUBLISHABLE_FIELDS } =
  await import("../src/lib/content-apply.ts");

const base = {
  id: "contrib_1",
  kind: "correction",
  status: "approved",
  title: "Calvin cycle placement",
  targetRef: "question:ckb1x2y3z4a5b6",
  proposedCorrection: "The Calvin cycle occurs in the stroma.",
  publishedAt: null,
};

test("an approved correction plans a publication onto an explicit question field", () => {
  const verdict = planProposalPublication({ contribution: base, field: "explanation" });
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
  assert.equal(verdict.plan.targetType, "question");
  assert.equal(verdict.plan.targetId, "ckb1x2y3z4a5b6");
  assert.equal(verdict.plan.field, "explanation");
  assert.equal(verdict.plan.value, base.proposedCorrection, "the published text IS the approved proposal");
  assert.match(verdict.plan.revisionReason, /contrib_1/);
});

test("only approved corrections publish — nothing else, never twice", () => {
  assert.equal(planProposalPublication({ contribution: { ...base, kind: "study-material" }, field: "questionText" }).ok, false);
  assert.equal(planProposalPublication({ contribution: { ...base, status: "submitted" }, field: "questionText" }).ok, false);
  assert.equal(planProposalPublication({ contribution: { ...base, status: "under-review" }, field: "questionText" }).ok, false);
  const twice = planProposalPublication({ contribution: { ...base, publishedAt: new Date() }, field: "questionText" });
  assert.equal(twice.ok, false);
  assert.equal(twice.code, "already-published");
});

test("the target must be explicit and the field must be publishable", () => {
  const noRef = planProposalPublication({ contribution: { ...base, targetRef: "lesson:photosynthesis" }, field: "questionText" });
  assert.equal(noRef.ok, false);
  assert.equal(noRef.code, "bad-target", "free text a student typed is not publishable");

  const badField = planProposalPublication({ contribution: base, field: "correctAnswer" });
  assert.equal(badField.ok, false);
  assert.equal(badField.code, "bad-field", "answer keys are never auto-applied — verifier-first");
  assert.deepEqual([...PUBLISHABLE_FIELDS.question], ["questionText", "explanation"]);
});

test("a client-supplied value is ignored — the approved text is the only text", () => {
  const verdict = planProposalPublication({
    contribution: base,
    field: "questionText",
    // An attacker (or a sloppy admin form) tries to smuggle different text.
    value: "totally different text",
  });
  assert.equal(verdict.ok, true);
  assert.equal(verdict.plan.value, base.proposedCorrection);
});

test("a correction with no proposed text cannot publish", () => {
  const empty = planProposalPublication({ contribution: { ...base, proposedCorrection: "   " }, field: "questionText" });
  assert.equal(empty.ok, false);
  assert.equal(empty.code, "no-value");
});

test("target refs are parsed strictly", () => {
  assert.deepEqual(parsePublishTargetRef("question:abc123"), { type: "question", id: "abc123" });
  assert.equal(parsePublishTargetRef("lesson:abc123"), null);
  assert.equal(parsePublishTargetRef("question:"), null);
  assert.equal(parsePublishTargetRef(null), null);
});
