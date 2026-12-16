import assert from "node:assert/strict";
import test from "node:test";
import { average, currentMonth, monthRange, reviewSchema, type Review } from "../lib/domain";
import { coachHistory, planSchema } from "../lib/coach";

const baseline = {
  employee_id: "9e508eca-98ee-4804-b558-39f337369d11", review_month: "2025-11",
  output_quality: "4", attendance: "5", teamwork: "3", comments: "Clear handovers and consistent updates.",
};

test("review validation accepts posted ratings and rejects invalid months, scores and feedback", () => {
  assert.equal(reviewSchema.parse(baseline).output_quality, 4);
  for (const change of [
    { employee_id: "invalid" }, { review_month: "2025-13" }, { review_month: "2999-01" },
    { output_quality: "2.5" }, { attendance: "0" }, { teamwork: "6" }, { comments: "        " },
  ]) assert.equal(reviewSchema.safeParse({ ...baseline, ...change }).success, false);
});

test("review period uses India time and crosses year boundaries", () => {
  assert.equal(currentMonth(new Date("2025-12-31T18:31:00Z")), "2026-01");
  assert.deepEqual(monthRange("2026-02-01", 4), ["2025-11", "2025-12", "2026-01", "2026-02"]);
});

test("coach input omits identifiers and calculates chronological changes", () => {
  const earlier: Review = { ...reviewSchema.parse(baseline), id: "internal-id", created_at: "2025-11-28T00:00:00Z" };
  const latest = { ...earlier, review_month: "2025-12-01", output_quality: 5 };
  assert.equal(average(earlier), 4);
  const input = coachHistory([latest, earlier]);
  assert.deepEqual(input.history.map(({ month }) => month), ["2025-11", "2025-12"]);
  assert.equal(input.firstToLastScoreChanges["Output Quality"], 1);
  assert.equal(coachHistory([earlier]).firstToLastScoreChanges.Teamwork, null);
  assert.doesNotMatch(JSON.stringify(input), /employee_id|internal-id|created_at/);
  assert.equal(planSchema.safeParse({ summary: "an incomplete plan" }).success, false);
});
