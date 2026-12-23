import assert from "node:assert/strict";
import { test } from "node:test";
import { longRun, RunningQueue, visits, waitsLonger } from "../../src/lib/or/queue.ts";
import { close, trusted } from "./trusted.ts";

test("queues of every kind agree with NumPy", () => {
  for (const { empty, inSystem, waiting, full, ...queue } of trusted("queue")) {
    const result = longRun(queue)!;
    const label = JSON.stringify(queue);
    assert.ok(close(result.present[0], empty), label);
    assert.ok(close(result.inSystem, inSystem), label);
    assert.ok(close(result.waiting, waiting), label);
    assert.ok(close(result.turnedAway, full), label);
    // Whoever comes in is served or gives up, and the servers do the work of those who are served
    const served = queue.arrivals * (1 - result.turnedAway) * (1 - result.gaveUp);
    assert.ok(close(result.busy, served / queue.service), label);
  }
});

test("the triage desk of the queueing chapter", () => {
  const desk = longRun({ arrivals: 18, service: 20, servers: 1 })!;
  assert.ok(close(desk.inSystem, 9) && close(desk.stay * 60, 30) && close(desk.wait * 60, 27));
  assert.ok(close(longRun({ arrivals: 18, service: 20, servers: 2 })!.mustWait, 81 / 290));
  assert.ok(close(waitsLonger({ arrivals: 18, service: 20, servers: 1 }, 0.5)!, 0.9 * Math.exp(-1)));
  assert.equal(longRun({ arrivals: 20, service: 20, servers: 1 }), null);
  // Nobody is overwhelmed when there is limited room or people give up
  assert.ok(close(longRun({ arrivals: 20, service: 20, servers: 1, room: 4 })!.turnedAway, 0.2));
  assert.ok(longRun({ arrivals: 5000, service: 1, servers: 100, givesUp: 2 })!.gaveUp > 0.97);
});

test("a published call center: 48 calls a minute, 50 agents, two minutes of patience", () => {
  // Mandelbaum and Zeltyn, "The Palm/Erlang-A Queue", Table 1
  const center = { arrivals: 48, service: 1, servers: 50 };
  assert.ok(Math.abs(longRun(center)!.wait * 60 - 20.8) < 0.05);
  const impatient = longRun({ ...center, givesUp: 0.5 })!;
  assert.ok(Math.abs(impatient.wait * 60 - 3.7) < 0.05);
  assert.ok(Math.abs(impatient.gaveUp - 0.031) < 0.0005);
});

test("a queue that runs comes close to the formulas, and Little's law holds in it", () => {
  for (const queue of [
    { arrivals: 18, service: 20, servers: 2 },
    { arrivals: 18, service: 5, servers: 5 },
    { arrivals: 18, service: 20, servers: 1, room: 5 },
    { arrivals: 60, service: 15, servers: 4, givesUp: 12 },
  ]) {
    const run = new RunningQueue(queue, 7);
    run.advance(4000);
    const { counts } = run;
    const expected = longRun(queue)!;
    const label = JSON.stringify(queue);
    const present = counts.timeWith.reduce((sum, time, n) => sum + n * time, 0) / counts.time;
    assert.ok(close(present, expected.inSystem, 0.05), label);
    assert.ok(close(counts.waitingTime / counts.waited, expected.wait, 0.05), label);
    assert.ok(Math.abs(counts.turnedAway / counts.arrived - expected.turnedAway) < 0.01, label);
    assert.ok(Math.abs(counts.gaveUp / counts.arrived - expected.gaveUp) < 0.01, label);
    assert.ok(close(present, (counts.left / counts.time) * (counts.stayingTime / counts.left), 0.01), label);
    assert.equal(counts.arrived - counts.turnedAway - counts.left, run.present);
  }
});

test("even arrivals never find an even server busy, although it is busy three quarters of the time", () => {
  const run = new RunningQueue({ arrivals: 15, service: 20, servers: 1 }, 1, { arrivals: "even", service: "even" });
  run.advance(100);
  assert.equal(run.counts.foundBusy, 0);
  assert.ok(close(run.counts.timeWith[1] / 100, 0.75, 0.01));
});

test("five patients on paper, in three orders", () => {
  const patients = [[0, 4], [1, 3], [4, 5], [12, 2], [14, 4]].map(([arrives, takes]) => ({ arrives, takes }));
  assert.deepEqual(visits(patients).map((one) => one.leaves), [4, 7, 12, 14, 18]);
  assert.deepEqual(visits(patients, "last").map((one) => one.leaves), [4, 12, 9, 14, 18]);
  assert.deepEqual(visits(patients, "shortest").map((one) => one.leaves), [4, 7, 12, 14, 18]);
});
