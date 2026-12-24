import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseTools, type Project } from "../../src/lib/or/tools.ts";

test("every project gets a full answer, and only paid projects a paid engine", () => {
  for (const model of ["straight", "whole", "bowl", "valleys", "jobs", "routes"] as Project["model"][])
    for (const size of ["usual", "large"] as const)
      for (const use of ["study", "sell"] as const)
        for (const pay of ["no", "yes"] as const) {
          const tools = chooseTools({ model, size, use, pay });
          for (const text of [tools.language, tools.engine, tools.next, tools.license]) assert.ok(text.length > 3);
          assert.ok(tools.why.length >= 1);
          if (pay === "no") assert.doesNotMatch(tools.engine, /commercial/);
        }
  assert.equal(chooseTools({ model: "jobs", size: "usual", use: "sell", pay: "no" }).engine, "CP-SAT");
  assert.equal(chooseTools({ model: "bowl", size: "usual", use: "study", pay: "no" }).language, "CVXPY");
});
