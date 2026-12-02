import assert from "node:assert/strict";
import test from "node:test";
import * as logic from "./logic.mjs";

const sequential = [0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7];
const midRepeat = [
  0,1,2,3, 0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7,
  3,2,1,0, 7,6,5,4,3,2,1,0, 7,6,5,4,3,2,1,0
];

test("sequential repeats the first 2n blocks twice", () => {
  assert.deepEqual(logic.gen("seq", 4), sequential);
});

test("mid-repeat reverses each range in the second half", () => {
  assert.deepEqual(logic.gen("mid", 4), midRepeat);
});

test("random makes 64 draws spanning both ends of main memory", () => {
  let draws = 0;
  const sequence = logic.gen("random", 4, () => draws++ % 2 ? 0.999999 : 0);
  assert.deepEqual(sequence, Array.from({ length: 32 }, () => [0, 1023]).flat());
  assert.equal(draws, 64);
});

test("workload generation rejects unknown kinds and invalid cache sizes", () => {
  assert.throws(() => logic.gen("typo", 4), /workload/i);
  for (const n of [2, 6, 4.5, "4", 2 ** 32 + 4]) {
    assert.throws(() => logic.gen("seq", n), /cache size/i);
  }
  assert.throws(() => logic.gen("random", 4, () => 1), /rng/i);
});

test("large caches cap ascending and descending ranges at main memory", () => {
  const seq = logic.gen("seq", 1024);
  const mid = logic.gen("mid", 1024);
  assert.equal(seq.length, 2048);
  assert.equal(mid.length, 6144);
  assert.deepEqual(seq.slice(1022, 1026), [1022, 1023, 0, 1]);
  assert.deepEqual(mid.slice(3070, 3074), [1022, 1023, 1023, 1022]);
  assert.ok([...seq, ...mid].every(block => block >= 0 && block <= 1023));
});

const timing = { C: 1, M: 10, W: 2 };

test("load-through and non-load-through charge different miss costs", () => {
  assert.deepEqual(logic.getAccessCosts({ ...timing, lt: true }), { hitCost: 1, missCost: 11 });
  assert.deepEqual(logic.getAccessCosts({ ...timing, lt: false }), { hitCost: 1, missCost: 22 });
});

test("timing rejects invalid policies, block sizes, and latencies", () => {
  for (const lt of [undefined, "false", 0]) {
    assert.throws(() => logic.getAccessCosts({ ...timing, lt }), /policy/i);
  }
  assert.throws(() => logic.getAccessCosts({ ...timing, lt: true, W: 3 }), /block size/i);
  assert.throws(() => logic.getAccessCosts({ ...timing, lt: true, C: -1 }), /latenc/i);
  assert.throws(() => logic.getAccessCosts({ ...timing, lt: true, M: Infinity }), /latenc/i);
});

test("the summary reports all seven statistics for a mixed trace", () => {
  assert.deepEqual(logic.summarize([
    { hit: false, cost: 11 }, { hit: true, cost: 1 }, { hit: true, cost: 1 }
  ]), {
    accessCount: 3, hitCount: 2, missCount: 1,
    hitRate: 2 / 3, missRate: 1 / 3, averageAccessTime: 13 / 3, totalAccessTime: 13
  });
});

test("an empty trace gives zero for every statistic", () => {
  assert.deepEqual(logic.summarize([]), {
    accessCount: 0, hitCount: 0, missCount: 0,
    hitRate: 0, missRate: 0, averageAccessTime: 0, totalAccessTime: 0
  });
});

test("sequential comparison preserves each algorithm's hits, evictions, and final snapshot", () => {
  const { sequence, directMapped, fullyAssociativeMRU } =
    logic.runComparison({ kind: "seq", n: 4, lt: true, ...timing });
  assert.deepEqual(sequence, sequential);
  for (const result of [directMapped, fullyAssociativeMRU]) {
    assert.deepEqual(result.trace.map(step => step.block), sequential);
    assert.equal(result.stats.accessCount, 16);
  }
  assert.equal(directMapped.stats.hitCount, 0);
  assert.equal(fullyAssociativeMRU.stats.hitCount, 4);
  assert.deepEqual(directMapped.finalSnapshot, [4, 5, 6, 7]);
  assert.deepEqual(fullyAssociativeMRU.finalSnapshot, [0, 1, 6, 7]);
  for (const [result, slot, evicted, snapshot] of [
    [directMapped, 0, 0, [4, 1, 2, 3]],
    [fullyAssociativeMRU, 3, 3, [0, 1, 2, 4]]
  ]) {
    const { message, ...step } = result.trace[4];
    assert.deepEqual(step, { step: 5, block: 4, slot, hit: false, evicted, snapshot, cost: 11 });
    assert.match(message, new RegExp(`MISS.*evicted block ${evicted}`));
  }
});

test("read policy changes timing without changing cache behavior", () => {
  const options = { kind: "seq", n: 4, ...timing };
  const load = logic.runComparison({ ...options, lt: true });
  const nonLoad = logic.runComparison({ ...options, lt: false });
  for (const [algorithm, loadTotal, nonLoadTotal] of [
    ["directMapped", 176, 352], ["fullyAssociativeMRU", 136, 268]
  ]) {
    const first = load[algorithm], second = nonLoad[algorithm];
    const behavior = ({ cost, message, ...step }) => step;
    assert.deepEqual(first.trace.map(behavior), second.trace.map(behavior));
    assert.deepEqual(first.finalSnapshot, second.finalSnapshot);
    assert.equal(first.stats.totalAccessTime, loadTotal);
    assert.equal(second.stats.totalAccessTime, nonLoadTotal);
    assert.equal(first.stats.averageAccessTime, loadTotal / 16);
    assert.equal(second.stats.averageAccessTime, nonLoadTotal / 16);
  }
});

test("both caches share one 64-access random workload", () => {
  let draws = 0;
  const { sequence, directMapped, fullyAssociativeMRU } = logic.runComparison({
    kind: "random", n: 4, lt: true, ...timing, rng: () => draws++ % 2 ? 0.999999 : 0
  });
  assert.equal(draws, 64);
  for (const result of [directMapped, fullyAssociativeMRU]) {
    assert.deepEqual(result.trace.map(step => step.block), sequence);
    assert.deepEqual(result.finalSnapshot, result.trace.at(-1).snapshot);
    assert.ok(result.trace.every(step => typeof step.message === "string" && step.message.length > 0));
  }
});

test("both caches process the entire 40-access mid-repeat workload", () => {
  const { directMapped, fullyAssociativeMRU } = logic.runComparison({
    kind: "mid", n: 4, lt: true, ...timing
  });
  for (const result of [directMapped, fullyAssociativeMRU]) {
    assert.deepEqual(result.trace.map(step => step.block), midRepeat);
    assert.equal(result.stats.accessCount, 40);
  }
});
