import assert from "node:assert/strict";
import { test } from "node:test";
import { enqueue, markFailed, parseQueue, removeFromQueue, type QueuedSession } from "../src/domain/queue.ts";

const item = (id: string): QueuedSession => ({ clientId: id, payload: { a: 1 }, createdAt: 1 });

test("enqueue не дублює той самий clientId", () => {
  const a = enqueue([], item("x"));
  assert.equal(enqueue(a, item("x")).length, 1);
  assert.equal(enqueue(a, item("y")).length, 2);
});

test("remove і markFailed", () => {
  const list = [item("a"), item("b")];
  assert.deepEqual(removeFromQueue(list, "a").map((i) => i.clientId), ["b"]);
  assert.equal(markFailed(list, "b")[1].failed, true);
  assert.equal(markFailed(list, "b")[0].failed, undefined);
});

test("parseQueue стійкий до сміття", () => {
  assert.deepEqual(parseQueue(null), []);
  assert.deepEqual(parseQueue("{oops"), []);
  assert.deepEqual(parseQueue('{"a":1}'), []);
  assert.equal(parseQueue(JSON.stringify([item("a"), { bad: true }, null])).length, 1);
});
