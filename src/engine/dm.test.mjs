// Run with: node --test src/engine/dm.test.mjs
import assert from "node:assert/strict";
import { DirectMappedCache, runDM } from "./DirectMapp.mjs";

// Mapping and tag
const c = new DirectMappedCache(4);
assert.deepStrictEqual(c.access(6), { block: 6, slot: 2, tag: 1, hit: false, evicted: null });
assert.deepStrictEqual(c.access(6), { block: 6, slot: 2, tag: 1, hit: true, evicted: null });
assert.deepStrictEqual(c.access(2), { block: 2, slot: 2, tag: 0, hit: false, evicted: 6 });   // conflict: same slot
assert.deepStrictEqual(c.snapshot(), [null, null, 2, null]);

// Lecture example (n = 4): 3 hits, 9 misses, final cache [0, 5, 2, 7]
const seq = [1, 7, 5, 0, 2, 1, 5, 6, 5, 2, 2, 0];
const tr = runDM(seq, 4);
assert.strictEqual(tr.filter(x => x.hit).length, 3);
assert.strictEqual(tr.filter(x => !x.hit).length, 9);
assert.deepStrictEqual(tr.at(-1).snapshot, [0, 5, 2, 7]);

// Spec test cases for n = 4 (sequential: 0..7 twice) -> every access misses
const s = [0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7];
assert.strictEqual(runDM(s, 4).filter(x => x.hit).length, 0);
// Mid-repeat (n = 4) with the spec's example sequence
const a = [0,1,2,3], b = [0,1,2,3,4,5,6,7], r = x => x.slice().reverse();
const mid = [...a, ...b, ...b, ...r(a), ...r(b), ...r(b)];
const m = runDM(mid, 4);
assert.strictEqual(m.length, 40);
assert.strictEqual(m.filter(x => x.hit).length + m.filter(x => !x.hit).length, 40);
// Snapshots are independent copies (editing one must not change another)
tr[0].snapshot[0] = 999; assert.notStrictEqual(tr[1].snapshot[0], 999);
// Invalid sizes
assert.throws(() => new DirectMappedCache(3));
assert.throws(() => new DirectMappedCache(2));
// Random 64 accesses within 0..1023, n = 16: slot always b % n, hit/miss consistent
const rnd = Array.from({ length: 64 }, () => Math.floor(Math.random() * 1024));
let last = {};
for (const e of runDM(rnd, 16)) { assert.strictEqual(e.slot, e.block % 16); assert.strictEqual(e.hit, last[e.slot] === e.block); last[e.slot] = e.block; }
console.log("All tests passed");
