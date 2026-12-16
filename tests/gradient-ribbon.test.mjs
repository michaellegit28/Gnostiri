// The hero's accent phrase must read as ONE ribbon of colour, even when the
// phrase wraps across two lines.
//
// The old implementation painted a `repeating-linear-gradient` across the
// element's BOX. A wrapped phrase is a box with two line boxes in it, so each
// line sampled the same left-to-right ramp from the same origin: "Prove" and
// "everything." both started at the first stop and neither knew it was the
// second word. The colours had no relationship to reading order, and the
// animation drifted them further out of step.
//
// The fix is to give the phrase a VIRTUAL AXIS: a horizontal coordinate that
// runs through the words in reading order, regardless of how they wrap. Each
// word is drawn as its own slice of one shared ramp, positioned by its offset
// on that axis. These tests pin the geometry that makes the ribbon continuous.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  planRibbon,
  ribbonGradient,
  sliceCoverage,
} from "../src/lib/gradient-ribbon.ts";

/** @param {string} text @param {number} width */
const W = (text, width) => ({ text, width });

test("a phrase's slices run along one axis in reading order", () => {
  const plan = planRibbon([W("Prove", 120), W("everything.", 241)], 12);

  assert.equal(plan.slices.length, 2);
  assert.equal(plan.slices[0].offset, 0, "the first word starts the axis");
  assert.equal(plan.slices[1].offset, 120 + 12, "the second word follows the first, plus the gap");
  assert.equal(plan.total, 120 + 12 + 241, "the axis is the phrase plus its inner gaps, with no trailing gap");
});

test("offsets keep increasing even when the phrase WRAPS to a second line", () => {
  // "Prove" / "everything." at 390px: two lines, second line restarting at the
  // left edge of the screen. The old box-gradient could not express this — the
  // second line's origin was the left margin again.
  const plan = planRibbon([W("Prove", 120), W("everything.", 241)], 12);
  const offsets = plan.slices.map((s) => s.offset);

  assert.ok(offsets[1] > offsets[0], "the axis advances with reading order, not with screen x");
  assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b), "offsets are monotonic");
});

test("the slices cover the axis contiguously, with no gaps in the colour", () => {
  const plan = planRibbon([W("Prove", 120), W("everything.", 241)], 12);
  const cover = sliceCoverage(plan, 0);

  assert.equal(cover[0].from, 0);
  assert.equal(cover[0].to, 120);
  assert.equal(cover[1].from, 132, "the gap between words is part of the axis");
  assert.equal(cover[1].to, 373);

  // every slice starts where the axis expects it — the ribbon has no breaks
  for (let i = 1; i < cover.length; i += 1) {
    assert.ok(
      cover[i].from >= cover[i - 1].to,
      `slice ${i} must not start before slice ${i - 1} ends`
    );
  }
});

test("drifting the ribbon moves every slice by the same amount, so the colours stay in step", () => {
  const plan = planRibbon([W("Prove", 120), W("everything.", 241)], 12);
  const still = sliceCoverage(plan, 0);
  const drifted = sliceCoverage(plan, 37);

  for (let i = 0; i < still.length; i += 1) {
    assert.equal(drifted[i].from - still[i].from, 37, "slice " + i + " moved by the drift");
    assert.equal(drifted[i].to - still[i].to, 37, "slice " + i + " kept its width");
  }
});

test("an empty phrase plans to nothing rather than to NaN", () => {
  const plan = planRibbon([], 12);
  assert.equal(plan.total, 0);
  assert.deepEqual(plan.slices, []);
  assert.deepEqual(sliceCoverage(plan, 0), []);
});

test("the ramp is built from the stops and repeats seamlessly", () => {
  const three = ribbonGradient(["red", "green", "blue"]);
  assert.match(three, /^repeating-linear-gradient\(90deg,/);
  assert.match(three, /red 0%/);
  assert.match(three, /green 50%/);
  assert.match(three, /blue 100%/);

  // a two-stop ramp still works
  const two = ribbonGradient(["red", "blue"]);
  assert.match(two, /red 0%/);
  assert.match(two, /blue 100%/);

  // one stop degrades to a flat colour rather than an invalid gradient
  const one = ribbonGradient(["red"]);
  assert.match(one, /red 0%/);
  assert.match(one, /red 100%/);
});
