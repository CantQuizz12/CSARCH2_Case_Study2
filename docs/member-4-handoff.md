# Member 4: Simulation handoff

## Frontend

Import `runComparison` from `src/engine/logic.mjs` and call:

```js
const result = runComparison({ kind: "seq", n: 4, W: 2, C: 1, M: 10, lt: true });
```

`kind` is `"seq"`, `"mid"`, or `"random"`. `n` is the cache size in blocks, `W` is the block size in words, and `C` and `M` are cache and memory latencies in ns. `lt: true` selects load-through; `false` selects non-load-through.

The result contains `sequence` and two results, `directMapped` and `fullyAssociativeMRU`. Each result has `trace`, `finalSnapshot`, and `stats`. Trace entries have `{ step, block, slot, hit, evicted, snapshot, cost, message }`. Steps start at 1, slots at 0, and `null` denotes an empty slot or no eviction. Use `message` for the text log and `snapshot` for each animation frame. Rates in `stats` are fractions; times are in ns.

## Reproducible sample runs

All runs below use `n = 4`, `W = 2`, `C = 1 ns`, and `M = 10 ns`. The starter timing model charges `C` for a hit, `C + M` for a load-through miss, and `2*C + W*M` for a non-load-through miss. The PDF does not specify the timing formulas.

| Workload | Cache | Accesses | Hits / misses | Hit / miss rate | Load-through avg / total (ns) | Non-load-through avg / total (ns) |
|---|---|---:|---:|---:|---:|---:|
| Sequential | DM | 16 | 0 / 16 | 0% / 100% | 11 / 176 | 22 / 352 |
| Sequential | FA + MRU | 16 | 4 / 12 | 25% / 75% | 8.5 / 136 | 16.75 / 268 |
| Mid-repeat | DM | 40 | 4 / 36 | 10% / 90% | 10 / 400 | 19.9 / 796 |
| Mid-repeat | FA + MRU | 40 | 17 / 23 | 42.5% / 57.5% | 6.75 / 270 | 13.075 / 523 |
| Random | DM | 64 | 2 / 62 | 3.125% / 96.875% | 10.6875 / 684 | 21.34375 / 1366 |
| Random | FA + MRU | 64 | 0 / 64 | 0% / 100% | 11 / 704 | 22 / 1408 |

To replay the exact random run, create a fresh `rng` for each call:

```js
const blocks = [
  258,90,591,227,384,26,458,121,894,1018,873,511,657,882,610,92,
  143,972,946,910,563,184,563,265,965,841,159,849,478,62,22,550,
  849,865,697,389,599,713,728,735,1014,460,100,196,458,130,787,607,
  823,398,220,278,19,284,341,904,978,197,892,596,344,321,132,1003
];
let i = 0;
const rng = () => blocks[i++] / 1024;
const random = runComparison({ kind: "random", n: 4, W: 2, C: 1, M: 10, lt: true, rng });
```
