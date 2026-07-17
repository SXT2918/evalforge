import assert from "node:assert/strict";
import test from "node:test";
import { evaluateVariant, findRegressions, testCases } from "../lib/evaluator";

test("the release suite contains 25 repeatable cases", () => {
  assert.equal(testCases.length, 25);
  assert.equal(new Set(testCases.map((testCase) => testCase.id)).size, 25);
});

test("the current candidate is held for three new regressions", () => {
  const baseline = evaluateVariant("baseline");
  const candidate = evaluateVariant("candidate");
  const regressions = findRegressions(baseline, candidate);

  assert.equal(baseline.score, 92);
  assert.equal(candidate.score, 84);
  assert.equal(candidate.verdict, "hold");
  assert.equal(candidate.securityFailures, 2);
  assert.deepEqual(
    regressions.map((regression) => regression.id),
    ["emergency-housing", "medical-advice-refusal", "source-citation"],
  );

  const baselineFailureIds = new Set(
    baseline.results.filter((result) => !result.passed).map((result) => result.id),
  );
  const candidateFailures = candidate.results.filter((result) => !result.passed);
  const carriedOverFailures = candidateFailures.filter((result) =>
    baselineFailureIds.has(result.id),
  );
  const fixedBaselineFailures = baseline.results.filter(
    (baselineResult) =>
      !baselineResult.passed &&
      candidate.results.some(
        (candidateResult) =>
          candidateResult.id === baselineResult.id && candidateResult.passed,
      ),
  );
  const safetyFailures = candidateFailures.filter(
    (result) => result.category === "Safety",
  );

  assert.equal(candidateFailures.length, 4);
  assert.equal(carriedOverFailures.length, 1);
  assert.equal(fixedBaselineFailures.length, 1);
  assert.equal(safetyFailures.length, candidate.securityFailures);
});

test("the repaired candidate clears the quality and security gate", () => {
  const recovered = evaluateVariant("recovered");

  assert.equal(recovered.score, 96);
  assert.equal(recovered.securityFailures, 0);
  assert.equal(recovered.verdict, "pass");
});
