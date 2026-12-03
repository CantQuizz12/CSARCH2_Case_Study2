# Machine 8 simulation results

Each run starts with an empty cache and compares Direct Mapped (DM) with Fully Associative + Most Recently Used replacement (FA + MRU) on the same input. Settings: **4 cache blocks**, **2 words per block**, **1,024 main-memory blocks**, **1 ns cache latency**, and **10 ns memory latency**.

At these settings the simulator charges 1 ns for a hit, 11 ns for a load-through miss, and 22 ns for a non-load-through miss. Average access time is total access time divided by the number of accesses. The table keeps the unrounded averages; the UI displays up to two decimal places.

## Screenshots

Each capture shows the input settings, all seven statistics for both algorithms, the final cache contents, and the top of the scrollable access trace.

| Workload | Load-through | Non-load-through |
| --- | --- | --- |
| Sequential | [PNG](sequential-load-through.png) | [PNG](sequential-non-load-through.png) |
| Mid-repeat | [PNG](mid-repeat-load-through.png) | [PNG](mid-repeat-non-load-through.png) |
| Random (64 accesses) | [PNG](random-load-through.png) | [PNG](random-non-load-through.png) |

## Final statistics

| Workload | Read policy | Cache | Accesses | Hits | Misses | Hit rate | Miss rate | Avg. time (ns) | Total time (ns) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sequential | Load-through | DM | 16 | 0 | 16 | 0% | 100% | 11 | 176 |
| Sequential | Load-through | FA + MRU | 16 | 4 | 12 | 25% | 75% | 8.5 | 136 |
| Sequential | Non-load-through | DM | 16 | 0 | 16 | 0% | 100% | 22 | 352 |
| Sequential | Non-load-through | FA + MRU | 16 | 4 | 12 | 25% | 75% | 16.75 | 268 |
| Mid-repeat | Load-through | DM | 40 | 4 | 36 | 10% | 90% | 10 | 400 |
| Mid-repeat | Load-through | FA + MRU | 40 | 17 | 23 | 42.5% | 57.5% | 6.75 | 270 |
| Mid-repeat | Non-load-through | DM | 40 | 4 | 36 | 10% | 90% | 19.9 | 796 |
| Mid-repeat | Non-load-through | FA + MRU | 40 | 17 | 23 | 42.5% | 57.5% | 13.075 | 523 |
| Random | Load-through | DM | 64 | 0 | 64 | 0% | 100% | 11 | 704 |
| Random | Load-through | FA + MRU | 64 | 0 | 64 | 0% | 100% | 11 | 704 |
| Random | Non-load-through | DM | 64 | 0 | 64 | 0% | 100% | 22 | 1408 |
| Random | Non-load-through | FA + MRU | 64 | 0 | 64 | 0% | 100% | 22 | 1408 |

## Random input used in both captures

Both policies replay the same fixed sample, which includes the two address bounds (`0` and `1023`). A normal Random run in the UI draws a new sample and may produce different statistics.

```text
315, 60, 502, 528, 696, 971, 87, 131, 634, 214, 753, 438, 341, 994, 253, 760
42, 126, 637, 715, 384, 681, 402, 525, 748, 0, 879, 533, 282, 344, 50, 737
597, 572, 517, 341, 77, 248, 193, 686, 755, 682, 121, 799, 829, 1023, 551, 708
409, 24, 734, 232, 237, 53, 712, 692, 998, 943, 572, 859, 878, 212, 68, 198
```
