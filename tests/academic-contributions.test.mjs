// Academic Contributions — the governance foundation.
//
// Directive §5: university students may PROPOSE courses, subjects, modules,
// topics, study materials and corrections. Submissions are PRIVATE to the
// platform administration until a human administrator decides. Students never
// approve, publish or modify official academic content — not in the UI, not in
// the API, not by crafting a payload.

import { test } from "node:test";
import assert from "node:assert/strict";

const lib = await import("../src/lib/academic-contributions.ts");
const {
  CONTRIBUTION_KINDS,
  CONTRIBUTION_KIND_LABELS,
  CONTRIBUTION_TRANSITIONS,
  canTransitionContribution,
  canDecideContribution,
  validateContributionDraft,
  evaluateContributionSubmission,
  isContributionVisibleTo,
} = lib;

test("the six directive contribution kinds exist with human labels", () => {
  assert.deepEqual(
    [...CONTRIBUTION_KINDS].sort(),
    ["correction", "course-proposal", "module-proposal", "study-material", "subject-proposal", "topic-proposal"],
  );
  for (const kind of CONTRIBUTION_KINDS) {
    assert.equal(typeof CONTRIBUTION_KIND_LABELS[kind], "string");
    assert.ok(CONTRIBUTION_KIND_LABELS[kind].length > 0);
  }
});

test("the state machine keeps decisions with humans and never reopens an approval", () => {
  assert.ok(canTransitionContribution("submitted", "under-review"));
  assert.ok(canTransitionContribution("under-review", "approved"));
  assert.ok(canTransitionContribution("under-review", "rejected"));
  assert.ok(canTransitionContribution("under-review", "submitted"), "an admin may send work back");
  assert.ok(!canTransitionContribution("approved", "rejected"), "a decision is not silently flipped");
  assert.ok(!canTransitionContribution("rejected", "approved"), "a rejection is not silently flipped");
  assert.ok(!canTransitionContribution("submitted", "approved".toLowerCase() === "approved" ? "published" : "published"), "no self-publish transition exists");
});

test("only waiting work can be decided, and approval is an explicit human act", () => {
  assert.ok(canDecideContribution("submitted"));
  assert.ok(canDecideContribution("under-review"));
  assert.ok(!canDecideContribution("approved"));
  assert.ok(!canDecideContribution("rejected"));
});

test("every kind demands its own evidence and caps length", () => {
  // A correction without the proposed correction is noise, not governance.
  const correction = validateContributionDraft("correction", {
    targetRef: "lesson:photosynthesis-light-reactions",
    currentExcerpt: "The Calvin cycle occurs in the thylakoid membrane.",
    proposedCorrection: "The Calvin cycle occurs in the stroma.",
    justification: "Textbook placement of the Calvin cycle is the stroma.",
  });
  assert.equal(correction.ok, true, JSON.stringify(correction.errors));

  const missing = validateContributionDraft("correction", {
    targetRef: "lesson:photosynthesis",
    currentExcerpt: "something",
    justification: "why",
  });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((e) => /proposedCorrection/i.test(e)));

  // Proposals need a title AND a justification an admin can act on.
  const proposal = validateContributionDraft("course-proposal", {
    title: "Introduction to Medical Biochemistry",
    justification: "Our faculty teaches this in year one; it is missing from the catalogue.",
    payload: { department: "Biochemistry", level: 100 },
  });
  assert.equal(proposal.ok, true, JSON.stringify(proposal.errors));

  const thin = validateContributionDraft("course-proposal", { title: "x".repeat(300) });
  assert.equal(thin.ok, false);
  assert.ok(thin.errors.some((e) => /justification/i.test(e)));
  assert.ok(thin.errors.some((e) => /title/i.test(e)));

  // Study material must carry actual content or a source.
  const material = validateContributionDraft("study-material", {
    title: "Glycolysis summary sheet",
    body: "Step 1: Hexokinase phosphorylates glucose…",
    justification: "Covers the examinable steps with the regulation notes.",
  });
  assert.equal(material.ok, true, JSON.stringify(material.errors));

  const empty = validateContributionDraft("study-material", { title: "Empty", justification: "why" });
  assert.equal(empty.ok, false);
});

test("client-controlled identity and status fields are stripped, never trusted", () => {
  const verdict = validateContributionDraft("correction", {
    title: "Sneaky",
    justification: "why",
    targetRef: "lesson:photosynthesis",
    proposedCorrection: "x",
    // A hostile client tries to approve itself and impersonate an admin.
    status: "approved",
    reviewedByEmail: "gnostiri.team@gmail.com",
    proposedByEmail: "attacker@example.com",
  });
  assert.equal(verdict.ok, true, JSON.stringify(verdict.errors));
  assert.equal(verdict.value.status, undefined, "status is server-owned");
  assert.equal(verdict.value.reviewedByEmail, undefined, "reviewer identity is server-owned");
  assert.equal(verdict.value.proposedByEmail, undefined, "contributor identity is server-owned");
});

test("submission is allowed for a resolved signed-in learner and stores their identity", () => {
  const decision = evaluateContributionSubmission({
    user: { id: "user_1", email: "student@university.edu" },
    kind: "study-material",
    draft: { title: "Notes", body: "content", justification: "why" },
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.record.status, "submitted", "everything starts private, waiting for a human");
  assert.equal(decision.record.proposedById, "user_1", "the server records the caller, not the client's claim");
  assert.equal(decision.record.proposedByEmail, "student@university.edu");
});

test("an anonymous or unresolved caller can never submit", () => {
  const decision = evaluateContributionSubmission({
    user: null,
    kind: "study-material",
    draft: { title: "Notes", body: "content", justification: "why" },
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.record, null);
});

test("submissions are private: only the author and admins may read a contribution", () => {
  const row = { id: "c1", proposedById: "user_1", status: "submitted" };
  assert.equal(isContributionVisibleTo(row, { id: "user_1", isAdmin: false }), true, "the author sees their own");
  assert.equal(isContributionVisibleTo(row, { id: "user_2", isAdmin: false }), false, "another student does not");
  assert.equal(isContributionVisibleTo(row, { id: "admin_1", isAdmin: true }), true, "administration does");
});
