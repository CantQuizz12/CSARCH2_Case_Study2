# Member 4: Simulation & Statistics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the three required workloads through Direct Mapped and Fully Associative + MRU caches and return a trace, final snapshot, and all seven statistics for each.

**Architecture:** Keep sequence generation, read-policy timing, and statistics in the shared simulator. Call Members 1 and 2’s cache implementations rather than maintaining a second copy of either algorithm. Give Member 3 one function that runs both algorithms against the same sequence.

**Tech Stack:** JavaScript, native ES modules, Node’s built-in test runner; no new dependencies.

**Spec:** [Project PDF, page 3](../../../CSARCH2%20Simulation%20Project%202%20-%20Term%201%20AY%202026-2027.pdf), “Machines 6, 7, 8, and 9: Cache Memory Machines,” specifically Machine 8.

## Global Constraints

- Main memory is fixed at 1,024 blocks (block IDs `0`–`1023`).
- Block size `W` is in words, at least 2, and a power of two. Cache size `n` is in blocks, at least 4, and a power of two. The PDF gives no strict maximum for either.
- Each algorithm starts with an empty cache and uses the same sequence, cache configuration, and read policy.
- Member 4 supplies data. Member 3 owns the GUI, animation, and log display. Member 5 owns the comparison write-up, screenshots, and walkthrough.

## Review Focus

| Risk | Where to check it |
|---|---|
| Large caches make `2n` exceed main memory | Phase 1: test `n = 1024` and confirm the proposed boundary behavior. |
| Mistyped workload silently becomes random | Phase 1: reject unknown workload names. |
| Missing or invalid inputs produce misleading timings | Phase 2: reject invalid block sizes, policies, and latency values. |
| Empty traces produce `NaN` rates and averages | Phase 3: return zeroes for an empty trace. |
| The comparison generates two different random workloads | Phase 4: assert exactly 64 draws and matching block IDs in both traces. |

## Phase 1 — Verify the three workload generators

**Files:** `src/engine/logic.js` (rename to `src/engine/logic.mjs`), new `src/engine/logic.test.mjs`.

**Interface:** Export `gen(kind, n, rng = Math.random) → number[]`. Keep the existing workload IDs: `"seq"`, `"mid"`, `"random"`. Inject `rng` in tests so results are repeatable.

- [ ] Write tests using `node:test` and `node:assert/strict`:
  - `gen("seq", 4)` equals `[0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7]`.
  - `gen("mid", 4)` equals `[0,1,2,3, 0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7, 3,2,1,0, 7,6,5,4,3,2,1,0, 7,6,5,4,3,2,1,0]`.
  - `gen("random", 4, rng)` with `rng` alternating between `0` and `0.999999` returns exactly 64 entries, alternating `0` and `1023`.
  - `gen("typo", 4)` and `gen("seq", 6)` throw.
  - For `n = 1024`, sequential returns 2,048 entries and mid-repeat returns 6,144; both contain only block IDs `0`–`1023`.
- [ ] Rename `logic.js` to `logic.mjs`, run `node --test src/engine/logic.test.mjs`, and confirm the tests fail initially because `gen` is not exported.
- [ ] Export and update the existing generator. Reject unknown kinds and invalid cache sizes. Keep the PDF’s segment order. **Confirm with the team:** for `2n > 1024`, the proposed behavior is to cap each ascending range at 1,024 entries before repeating or reversing it. This keeps all addresses valid without imposing a smaller maximum cache size. If the team chooses a different rule, update the boundary test before implementing it.
- [ ] Rerun the tests and commit the workload change once they pass.

## Phase 2 — Isolate and verify read-policy timing

**Files:** `src/engine/logic.mjs`, `src/engine/logic.test.mjs`.

**Interface:** Export `getAccessCosts({ lt, C, M, W }) → { hitCost, missCost }`. `lt` is a boolean (`true` = load-through); `C` and `M` are cache and memory latency in ns; `W` is block size in words.

- [ ] Confirm the timing convention with lecture notes or the team. The PDF does not define it. The starter code uses `C` for a hit, `C + M` for a load-through miss, and `2*C + W*M` for a non-load-through miss. Treat these as provisional until confirmed; if the convention changes, update both the tests here and the expected totals in Phase 4.
- [ ] Add cost tests: with `C = 1`, `M = 10`, `W = 2`, expect `{ hitCost: 1, missCost: 11 }` for `lt: true` and `{ hitCost: 1, missCost: 22 }` for `lt: false`, under the starter convention. Assert that missing or non-boolean `lt`, `W = 3`, negative `C`, and `M = Infinity` throw.
- [ ] Run `node --test src/engine/logic.test.mjs` to see the new tests fail. Implement the helper, requiring finite nonnegative latencies and a power-of-two block size of at least 2. Have the simulator use the helper instead of inline math. Changing read policy changes timing, not hit/miss decisions or cache contents.
- [ ] Rerun the tests and commit the timing change once they pass.

## Phase 3 — Calculate all seven statistics

**Files:** `src/engine/logic.mjs`, `src/engine/logic.test.mjs`.

**Interface:** Export `summarize(trace) → { accessCount, hitCount, missCount, hitRate, missRate, averageAccessTime, totalAccessTime }`. Each trace entry supplies `{ hit: boolean, cost: number }`. Rates are fractions (`0`–`1`); times are in ns. Leave percentage formatting and rounding to the GUI.

- [ ] Write a test for `summarize([{ hit: false, cost: 11 }, { hit: true, cost: 1 }, { hit: true, cost: 1 }])`: expect counts `3`, `2`, `1`; rates `2/3`, `1/3`; average `13/3`; total `13`. Also assert that `summarize([])` returns seven zeroes.
- [ ] Run `node --test src/engine/logic.test.mjs` to see the new tests fail. Implement the summary from the trace: count hits, derive misses, sum costs, then divide by the access count for rates and average when the count is nonzero.
- [ ] Rerun the tests and commit the summary once they pass.

## Phase 4 — Integrate both algorithms and hand off the results

**Files:** `src/engine/logic.mjs`, `src/engine/logic.test.mjs`, `src/engine/DirectMapp.js` → `DirectMapp.mjs`, `src/engine/FullyAssociative_MRU.js` → `FullyAssociative_MRU.mjs`, `src/engine/dm.test.js` → `dm.test.mjs`.

**Interface:** Export `runComparison({ kind, n, lt, C, M, W, rng }) → { sequence, directMapped, fullyAssociativeMRU }`. Each algorithm result is `{ trace, finalSnapshot, stats }`. Each trace entry is `{ step, block, slot, hit, evicted, snapshot, cost, message }`: `step` is one-based, `slot` is zero-based, `evicted` is `null` when nothing was evicted, and `snapshot` is a per-step array of block IDs and `null` for empty slots. `finalSnapshot` uses the same array format.

- [ ] Agree with Members 1–3 on the native ES module imports and result shape. Check for existing imports before renaming files; update any callers. The cache owners’ algorithms stay unchanged apart from their exports.
- [ ] Add comparison tests:
  - For `kind: "seq", n: 4`, both traces match the generated sequence and have 16 accesses. Direct Mapped has 0 hits and ends at `[4,5,6,7]`. Fully Associative + MRU has 4 hits and ends at `[0,1,6,7]`.
  - Under the starter timing convention and the Phase 2 example settings, `lt: true` gives total times of `176` ns (Direct Mapped) and `136` ns (Fully Associative + MRU). `lt: false` gives `352` ns and `268` ns respectively, with identical hits and snapshots for both policies. Assert each result’s `averageAccessTime` equals its total divided by 16.
  - For `kind: "random"`, a counting `rng` is called exactly 64 times. Each trace’s block IDs equal the returned sequence, and each final snapshot equals the last trace snapshot. Assert that every step has a nonempty log message.
  - For `kind: "mid", n: 4`, both traces contain the exact 40 block IDs from Phase 1 and each reports 40 accesses.
- [ ] Run `node --test src/engine/logic.test.mjs` to see the new tests fail. Export and call `runDM(seq, n)` and `simFAMRU(seq, n)` from `logic.mjs`. Generate once, run both with that sequence, normalize their trace field names, add costs and log messages, and call `summarize` for each. Remove the duplicate algorithm loop from the old `simulation` function after migrating any callers.
- [ ] Convert the existing Direct Mapped test to use native imports. Run `node --test src/engine/logic.test.mjs src/engine/dm.test.mjs`; both files must pass.
- [ ] Share `runComparison` and its result shape with Member 3. Give Member 5 the results for all three workloads, including `n`, `W`, `C`, `M`, the read policy, and the exact random sequence so the comparison can be reproduced.
- [ ] Commit the integration once the tests pass.
