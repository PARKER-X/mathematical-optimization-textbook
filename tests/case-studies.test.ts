import assert from "node:assert/strict";
import { test } from "node:test";
import { checkModel } from "../src/lib/cases/check-model.ts";
import { STUDIES } from "../src/lib/cases/studies.ts";
import { judge, modelText, type Plan, solveStudy, type Study } from "../src/lib/cases/study.ts";
import { bestOrder, lengthOf, routesFor } from "../src/lib/cases/studies/routes.ts";
import { solve } from "./solver/solver.ts";

const studies = Object.entries(STUDIES) as [string, Study][];
const check = (name: keyof typeof STUDIES, change: (text: string) => string) => {
  const own = modelText(STUDIES[name]);
  const text = change(own);
  assert.notEqual(text, own, "the test has to change the model");
  return checkModel(solve, STUDIES[name], text);
};

/** Tries every plan with whole numbers up to the given sizes */
function* everyPlan(sizes: Record<string, number>): Generator<Plan> {
  const [name, ...rest] = Object.keys(sizes);
  if (!name) return yield {};
  const { [name]: size, ...others } = sizes;
  for (const plan of everyPlan(others)) for (let value = 0; value <= size; value++) yield { [name]: value, ...plan };
}

function byHand(study: Study, sizes: Record<string, number>) {
  let best: number | null = null;
  for (const knobs of everyPlan(sizes)) {
    const { value, limits } = judge(study, study.hand.complete(knobs, study.data));
    if (limits.some(({ broken }) => broken)) continue;
    if (best === null || (study.value.goal === "max" ? value > best : value < best)) best = value;
  }
  return best;
}

test("each case has every part, and its best plan keeps all rules", () => {
  for (const [name, study] of studies) {
    const { x, value } = solveStudy(solve, study);
    const { value: again, limits } = judge(study, x!);
    assert.deepEqual(limits.filter(({ broken }) => broken), [], name);
    assert.ok(Math.abs(again - value!) < 1e-4, name);
    for (const { role } of study.message.parts) assert.ok(["decision", "goal", "limit", "data", "aside"].includes(role));
    for (const { role } of study.names) assert.ok(["variable", "derived", "data", "vague"].includes(role));
    assert.ok(study.challenges.length >= 3);
  }
});

test("trying every plan by hand finds the same optimum as the solver", () => {
  assert.equal(byHand(STUDIES.production, { v: 45, p: 40, m: 25 }), 2730);
  assert.equal(byHand(STUDIES.facility, { on: 1, os: 1, oc: 1 }), 163500);
  assert.equal(byHand(STUDIES.shifts, { m: 8, d: 8, a: 8 }), 1180);
  assert.equal(byHand(STUDIES.projects, { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1 }), 185);
  assert.equal(byHand(STUDIES.network, { sat: 8, sabt: 8, at: 6 }), 61);
});

test("orders in steps of ten bags reach the best cost of the month", () => {
  let best = Infinity;
  for (const { q1, q2, q3 } of everyPlan({ q1: 40, q2: 40, q3: 40 })) {
    const { value, limits } = judge(STUDIES.inventory, STUDIES.inventory.hand.complete({ q1: 10 * q1, q2: 10 * q2, q3: 10 * q3, q4: 0 }, STUDIES.inventory.data));
    if (value < best && !limits.some(({ broken }) => broken)) best = value;
  }
  assert.equal(best, 7160);
});

test("the battery in steps of half a megawatt-hour reaches the best bill", () => {
  let best = Infinity;
  for (const plan of everyPlan({ b1: 16, b2: 16, b3: 16, b4: 16 })) {
    const knobs = Object.fromEntries(Object.entries(plan).map(([name, value]) => [name, value / 2 - 4]));
    const full = STUDIES.energy.hand.complete(knobs, STUDIES.energy.data);
    if (Object.values(full).some((value) => value < 0) || full.e1 > 4 || full.e2 > 4 || full.e3 > 4 || full.e4 > 4) continue;
    best = Math.min(best, [40, 60, 120, 50].reduce((sum, price, t) => sum + price * full[`g${t + 1}`], 100 * full.peak));
  }
  assert.equal(best, 2760);
});

test("the model of each case passes its own test", () => {
  for (const [name, study] of studies.filter(([, { model }]) => model)) {
    const report = checkModel(solve, study, modelText(study));
    assert.ok(report.same, `${name}: ${report.findings.join(" ")}`);
  }
});

test("every rule matters to the test: without it, the model is not the same", () => {
  // The other limits of the workshop keep heat treatment below its 90 hours. The chapter shows it.
  const followsAnyway = ["Heat treatment hours"];
  for (const [name, study] of studies.filter(([, { model }]) => model)) {
    const { goal, rules, kinds } = study.model!(study.data);
    for (const left of rules) {
      const text = [goal, ...rules.filter((rule) => rule !== left).flatMap(({ lines }) => lines), ...kinds].join("\n");
      const report = checkModel(solve, study, text);
      if (followsAnyway.includes(left.name)) {
        assert.ok(report.same && report.notes.some((note) => note.includes(left.name)), `${name}: "${left.name}" does not follow from the other rules`);
        continue;
      }
      assert.ok(!report.same && report.missing.includes(left.name), `${name} without "${left.name}": ${JSON.stringify(report)}`);
    }
    if (kinds.length) assert.ok(checkModel(solve, study, [goal, ...rules.flatMap(({ lines }) => lines)].join("\n")).missing.includes("Whole numbers"), name);
  }
});

test("a model that is written in another way but means the same is accepted", () => {
  const strong = check("facility", (text) => text.replace("yesno", ["n", "s", "c"].flatMap((site) => [400, 550, 350, 450].map((demand, j) => `${site}${j + 1} <= ${demand}o${site}`)).join("\n") + "\nyesno"));
  assert.ok(strong.same, strong.findings.join(" "));
  assert.match(strong.notes.join(" "), /Yours is closer/);
  const other = check("production", (text) => text.replace(/cnc: .*/, "240 >= 4v + 2p + 6m + 8rv + 6rp + 12rm"));
  assert.ok(other.same, other.findings.join(" "));
  const loose = check("production", (text) => text.replace(/<= (\d+)r(.)/g, "<= 1000r$2").replace("whole", "v <= 45\np <= 40\nm <= 25\nwhole"));
  assert.ok(loose.same, loose.findings.join(" "));
  assert.match(loose.notes.join(" "), /Ours is closer/);
  const shifted = check("projects", (text) => text.replace("max ", "max 10 + "));
  assert.ok(shifted.same);
  assert.match(shifted.notes.join(" "), /differs from ours by the same 10/);
});

test("mistakes are explained in the words of the case", () => {
  const said = (name: keyof typeof STUDIES, change: (text: string) => string) => {
    const { headline, findings } = check(name, change);
    return [headline, ...findings].join(" ");
  };
  assert.match(said("production", () => "max 40v + 50p"), /more and more/);
  assert.match(said("production", (text) => text.replace("max", "min")), /opposite/);
  assert.match(said("production", (text) => text.replace("- 450rm", "")), /Saying yes to “manifolds run” changes your objective by 0\. In the case it changes it by −450/);
  assert.match(said("production", (text) => text.replace("+ 4rv", "")), /CNC hours: 12[1-4](\.\d+)? h needed, but there are only 120/);
  assert.match(said("production", (text) => text.replace(/least (\w+): (.) >= (\d+)r./g, "least $1: $2 >= $3")), /forbids a plan that the case allows/);
  assert.match(said("production", (text) => text.replace("<= 120", "<= 100")), /“cnc” forbids a plan/);
  assert.match(said("production", (text) => text.replace("least valves: v >= 10rv", "v >= 10")), /“v >= 10” forbids a plan/);
  assert.match(said("production", (text) => text.replace("40v", "40w")), /Unknown: w/);
  assert.match(said("production", (text) => `${text}\nv >= 60`), /allows nothing/);
  assert.match(said("shifts", (text) => text.replace("whole m, d, a", "")), /may be a fraction/);
  assert.match(said("projects", (text) => text.replace("p3 <= p1", "p1 <= p3")), /without the software/);
  assert.match(said("inventory", (text) => text.replace("s1 + q1", "s1 + q2")), /claims a stock/);
  assert.match(said("facility", (text) => text.replace("whole", "").replace("n1 + s1 + c1 = 400", "n1 + s1 + c1 >= 300")), /Customer 1 gets/);
  assert.match(said("production", () => "maximize"), /cannot be read/);
});

test("routes: the 16 groups that fit, each in its shortest order", () => {
  const all = routesFor(STUDIES.routes.data);
  assert.equal(all.length, 16);
  assert.deepEqual([bestOrder(["a", "d", "e"]).km, bestOrder(["b", "c"]).km, lengthOf(["c", "e"]) + lengthOf(["b", "a"]) + lengthOf(["d"])], [30, 20, 74]);
});

test("the texts of the challenges fit their answers", () => {
  const after = (name: keyof typeof STUDIES, challenge: string) => {
    const found = STUDIES[name].challenges.find((one) => one.name === challenge)!;
    return solveStudy(solve, STUDIES[name], found.change);
  };
  assert.equal(after("shifts", "Half shifts").x!.h, 1);
  assert.equal(after("shifts", "A busier evening").x!.d, 0);
  assert.equal(after("energy", "A larger battery").value, 2760);
  assert.equal(after("energy", "No peak charge").value, 2280 - 320);
  assert.equal(after("energy", "The same price all day").value, 70 * 28 + 1200 - 400);
  assert.equal(after("production", "More CNC hours").value, solveStudy(solve, STUDIES.production, { cnc: 123 }).value);
  assert.equal(solveStudy(solve, STUDIES.facility, { demand: [560, 770, 490, 630] }).value, 236100);
  assert.deepEqual([36999, 37001].map((lease) => solveStudy(solve, STUDIES.facility, { lease: [lease, 42000, 48000] }).x!.on), [1, 0]);
  assert.equal(after("advertising", "Half the money").x!.t, 0);
  for (const [name, study] of studies) {
    for (const { change, why } of study.challenges) assert.ok(!/NaN|undefined|null|Infinity/.test(why(solveStudy(solve, study), solveStudy(solve, study, change))), name);
  }
});
