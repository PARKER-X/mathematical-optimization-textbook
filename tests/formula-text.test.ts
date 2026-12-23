import assert from "node:assert/strict";
import { test } from "node:test";
import { formulaText, writeOutFormulas } from "../src/lib/formula-text.mjs";

test("a formula reads well as plain text", () => {
  for (const [tex, text] of [
    ["x_B = B^{-1} b", "x_B = B^(−1) b"],
    ["\\sum_{i=1}^n c_i x_i \\le b", "∑_(i=1)^n c_i x_i ≤ b"],
    ["\\frac{a+b}{2}", "(a + b)/2"],
    ["\\sqrt{2KD/h}", "√(2KD/h)"],
    ["-x \\leq -3", "−x ≤ −3"],
    ["f'(x^*) = 0", "f′(x^*) = 0"],
    ["\\hat{x} \\in \\{0, 1\\}", "x\u0302 ∈ {0,1}"],
    ["\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}", "[1, 2; 3, 4]"],
    ["\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}", "a = b; c = d"],
    ["\\max_{x \\ge 0} \\; c^T x \\quad \\text{s.t.} \\quad Ax \\le b", "max_(x≥0) c^T x s.t. Ax ≤ b"],
    ["a < b", "a < b"],
  ]) {
    assert.equal(formulaText(tex), text, tex);
  }
});

test("the text around formulas stays", () => {
  assert.equal(writeOutFormulas("Big-$M$ and $x^2$ for 5 USD"), "Big-M and x^2 for 5 USD");
});
