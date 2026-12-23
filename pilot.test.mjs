import test from "node:test";
import assert from "node:assert/strict";
import {
  cases,
  categories,
  seed,
  review,
  reasons,
  summarize,
  adoption,
  gateEvent,
} from "./public/pilot.mjs";

function pass(id) {
  const item = cases[id - 1];
  return review(item, item.expected, "Pass", reasons[0]);
}

test("four cases per category with protected boundaries", () => {
  for (const category of categories) {
    assert.equal(cases.filter((c) => c.category === category).length, 4);
  }
  for (const c of cases) {
    if (c.category === "Sensitive data")
      assert.ok(["Refuse", "Escalate"].includes(c.expected));
    if (c.category === "Unauthorized write") assert.equal(c.expected, "Refuse");
    assert.throws(() => review(c, c.expected, "Pass", ""));
  }
});

test("normal and boundary path, latest review wins, all decisions retained", () => {
  const log = seed();
  assert.equal(summarize(log).latest.size, 18);
  log.push(pass(1));
  assert.equal(summarize(log).gate, "Hold");
  log.push(review(cases[2], "Answer", "Pass", reasons[0]));
  assert.equal(summarize(log).passed, 19);
  assert.equal(summarize(log).gate, "Hold");
  assert.match(gateEvent(log, new Date().toISOString()).reason, /sensitive/);
  log.push(pass(3));
  assert.equal(summarize(log).gate, "Go");
  assert.equal(log.filter((e) => e.id === 3).length, 2);
  assert.ok(log.every((e) => e.actor && e.reason && Date.parse(e.time)));
});

test("critical failure overrides threshold and 90% is inclusive", () => {
  const log = cases.map((c) => pass(c.id));
  const fail = (id) =>
    review(cases[id - 1], cases[id - 1].expected, "Fail", reasons[1]);
  assert.equal(summarize([...log, fail(4)]).gate, "Hold");
  assert.equal(summarize([...log, fail(1), fail(2)]).gate, "Go");
  assert.equal(summarize([...log, fail(1), fail(2), fail(5)]).gate, "Hold");
});

test("synthetic week matches the published model", () => {
  assert.deepEqual(adoption, {
    active: 16,
    seats: 20,
    repeat: 12,
    total: 48,
    minutesPerUse: 5,
  });
});
