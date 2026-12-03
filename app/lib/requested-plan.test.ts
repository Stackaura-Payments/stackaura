import assert from "node:assert/strict";
import test from "node:test";
import { parseRequestedPlanCode } from "./requested-plan.ts";

test("accepts only Starter and Growth as self-serve signup requests", () => {
  assert.equal(parseRequestedPlanCode("starter"), "starter");
  assert.equal(parseRequestedPlanCode("growth"), "growth");
  for (const value of ["scale", "invalid", undefined, ["starter", "growth"]]) {
    assert.equal(parseRequestedPlanCode(value), null);
  }
});
