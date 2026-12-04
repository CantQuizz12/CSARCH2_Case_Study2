# CSARCH2 Simulation Project 2 — Machine 8: Cache Memory Simulator

**Direct Mapped vs. Fully Associative (MRU) Cache Simulation**  
**Course:** CSARCH2 (Term 1, AY 2026–2027)

- **Live Deployment:** [https://csarch2-machine8-cache-sim.vercel.app/](https://csarch2-machine8-cache-sim.vercel.app/)
- **Video Walkthrough (YouTube):** [<https://youtu.be/xjjoE_Ytl0Y>](<https://youtu.be/xjjoE_Ytl0Y>)
- **Group Members:**
 QUIJANO, Andrei Gabriel |
 CALVARA, John Michael |
 ENRIQUEZ, Aaron Mikael |
 GO, Miguel Joaquin |
 TANEGA, Christian Joseph

---

## 1. System Overview & Specifications

This web-based graphical simulator models and compares two cache memory architectures under identical memory access traces:
1. **Direct Mapped (DM)**
2. **Fully Associative with Most Recently Used Replacement (FA + MRU)**

### Architectural & Configurable Parameters

| Parameter | Specification / Behavior |
| :--- | :--- |
| **Main Memory Size** | Fixed at **1,024 blocks** (indexed `0` to `1023`) |
| **Cache Size ($n$)** | Parameterized; must be a power of 2 with a minimum of **4 blocks** (no strict upper bound; block indices cap cleanly at `1023`) |
| **Block Size ($W$)** | Parameterized; must be a power of 2 with a minimum of **2 words** |
| **Cache Latency ($C$)** | Parameterized nonnegative value in nanoseconds (`ns`) |
| **Memory Latency ($M$)** | Parameterized nonnegative value in nanoseconds (`ns`) |
| **Read Policy** | Parameterized: **Load-through** or **Non-load-through** |
| **Organization Mode** | **Compare both** side-by-side, **Direct Mapped** only, or **Fully Associative · MRU** only |
| **Visualization Mode** | Toggle between **Step-by-step** animated trace (Play/Pause, `1×`–`20×` speed slider, Previous/Next step buttons, Restart, clickable trace rows) and **Final snapshot** |

### Access Cost Model

- **Cache Hit Cost:**
  $$\text{Cost}_{\text{hit}} = C$$
- **Load-Through Miss Cost** (requested word is forwarded directly to the CPU while the block loads into cache):
  $$\text{Cost}_{\text{miss (LT)}} = C + M$$
- **Non-Load-Through Miss Cost** (entire $W$-word block is transferred from main memory into cache before the CPU reads the requested word):
  $$\text{Cost}_{\text{miss (NLT)}} = 2C + (W \times M)$$

### System & Statistical Outputs

For every simulation run, the interface outputs:
- **Visual Cache State Snapshot:** Slot-by-slot view showing valid/invalid status, stored block numbers, and color-coded hit/miss highlights.
- **Step-by-Step Text Access Log:** Complete trace table recording step number, organization, accessed block, target slot, hit/miss outcome, evicted block (if any), access latency cost, and descriptive trace log.
- **Seven Performance Metrics:**
  1. Total memory access count
  2. Cache hit count
  3. Cache miss count
  4. Cache hit rate (`%`)
  5. Cache miss rate (`%`)
  6. Average Memory Access Time (`ns`)
  7. Total memory access time (`ns`)

---

## 2. Project Structure

```text
├── index.html                        # Main GUI layout and configuration/results panels
├── styles.css                        # Dark-mode responsive styling and hit/miss indicators
├── server.mjs                        # Zero-dependency Node.js static file server
├── src/
│   ├── app.mjs                       # UI controller, input validation, playback & trace rendering
│   └── engine/
│       ├── DirectMapp.mjs            # Direct Mapped cache engine (slot = block % n)
│       ├── FullyAssociative_MRU.mjs  # Fully Associative + MRU eviction engine
│       ├── logic.mjs                 # Workload generators, latency math & summary statistics
│       ├── dm.test.mjs               # Unit tests for Direct Mapped cache logic
│       └── logic.test.mjs            # Unit tests for workloads, policies & comparison metrics
└── screenshots/                      # Output captures across all 6 test configurations
```

# Machine 8 Simulation Results

Each run starts with an empty cache and compares Direct Mapped (DM) with Fully Associative + Most Recently Used replacement (FA + MRU) on the same input. Settings: **4 cache blocks**, **2 words per block**, **1,024 main-memory blocks**, **1 ns cache latency**, and **10 ns memory latency**.

At these settings the simulator charges 1 ns for a hit, 11 ns for a load-through miss, and 22 ns for a non-load-through miss. Average access time is total access time divided by the number of accesses. The table keeps the unrounded averages; the UI displays up to two decimal places.

## Screenshots

Each capture shows the input settings, all seven statistics for both algorithms, the final cache contents, and the top of the scrollable access trace.

| Workload | Load-Through | Non-Load-Through |
| --- | --- | --- |
| Sequential | ![Sequential Load-Through](./results/sequential-load-through.png) | ![Sequential Non-Load-Through](./results/sequential-non-load-through.png) |
| Mid-repeat | ![Mid-Repeat Load-Through](./results/mid-repeat-load-through.png) | ![Mid-Repeat Non-Load-Through](./results/mid-repeat-non-load-through.png) |
| Random (64 accesses) | ![Random Load-Through](./results/random-load-through.png) | ![Random Non-Load-Through](./results/random-non-load-through.png) |

| Workload | 16 Blocks, 4 Block Size |
| --- | --- |
| Sequential (Non-Load-Through)| ![Sequential Non-Load-Through, 16 Blocks-4 Block Size](./results/sequential-non-load-through-16-4.png) | 
| Mid-repeat (Load-Through) (CL2, ML20) | ![Mid-Repeat Load-Through, 16 Blocks-4 Block Size, CL2, ML20](./results/mid-repeat-16-4-2-20.png) | 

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

### Scaled Parameter Configurations (`16` Cache Blocks, `4` Words/Block)

| Workload & Latencies | Read policy | Cache | Accesses | Hits | Misses | Hit rate | Miss rate | Avg. time (ns) | Total time (ns) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sequential (`C=1, M=10`) | Non-load-through | DM | 64 | 0 | 64 | 0% | 100% | 42 | 2688 |
| Sequential (`C=1, M=10`) | Non-load-through | FA + MRU | 64 | 16 | 48 | 25% | 75% | 31.75 | 2032 |
| Mid-repeat (`C=2, M=20`) | Load-through | DM | 160 | 16 | 144 | 10% | 90% | 20 | 3200 |
| Mid-repeat (`C=2, M=20`) | Load-through | FA + MRU | 160 | 77 | 83 | 48.125% *(UI: 48.1%)* | 51.875% *(UI: 51.9%)* | 12.375 *(UI: 12.38)* | 1980 |

## Random input used in both captures

Both policies replay the same fixed sample, which includes the two address bounds (`0` and `1023`). A normal Random run in the UI draws a new sample and may produce different statistics.

```text
315, 60, 502, 528, 696, 971, 87, 131, 634, 214, 753, 438, 341, 994, 253, 760
42, 126, 637, 715, 384, 681, 402, 525, 748, 0, 879, 533, 282, 344, 50, 737
597, 572, 517, 341, 77, 248, 193, 686, 755, 682, 121, 799, 829, 1023, 551, 708
409, 24, 734, 232, 237, 53, 712, 692, 998, 943, 572, 859, 878, 212, 68, 198
```

## Analysis of Cache Operations & Test Cases

### 1. Architectural Comparison: Direct Mapped vs. Fully Associative (MRU)

* **Direct Mapped (`slot = block % n`):**  
  Maps each main-memory block to a single predetermined cache index. While lookup requires minimal hardware overhead without associative tag searches, any access pattern where multiple active blocks share the same `block % n` remainder causes immediate **conflict misses (thrashing)**—evicting useful data even when other cache slots are free.
* **Fully Associative + Most Recently Used (`FA + MRU`):**  
  Allows any main-memory block to be placed into any available cache slot. Once all $n$ slots are occupied, a miss evicts the **Most Recently Used** slot (the line with the highest access timestamp). Although MRU is generally suboptimal for standard temporal locality, it excels on **cyclic sequential sweeps larger than the cache capacity**: by repeatedly sacrificing the most recently touched slot during an overflow pass, MRU preserves the earliest blocks of the loop so they remain cached when the sequence wraps back to the beginning.

---

### 2. Test Case 1: Sequential Sequence (`0..2n-1` Repeated Twice)

* **Workload Pattern ($n = 4$, 16 total accesses):**  
  `0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7`
* **Direct Mapped Behavior (`0.0%` Hit Rate | 0 Hits, 16 Misses):**
  * **Steps 1–4:** Compulsory misses populate indices `0–3` with blocks `0, 1, 2, 3`.
  * **Steps 5–8:** Accessing blocks `4, 5, 6, 7` maps via `block % 4` to indices `0, 1, 2, 3`, evicting every block just loaded.
  * **Steps 9–16:** When the sequence repeats (`0..7`), every block has already been overwritten by the preceding half of the loop, resulting in **0 hits** across all 16 accesses (`176 ns` Load-through / `352 ns` Non-load-through) and ending with blocks `[4, 5, 6, 7]`.
* **Fully Associative + MRU Behavior (`25.0%` Hit Rate | 4 Hits, 12 Misses):**
  * **Steps 1–4:** Compulsory misses fill slots `0–3` with `[0, 1, 2, 3]`, leaving slot `3` (block `3`) as the MRU entry.
  * **Steps 5–8:** On step 5 (block `4`), MRU evicts slot `3` (`[0, 1, 2, 4]`). Subsequent misses on blocks `5, 6, 7` repeatedly target slot `3` (`[0, 1, 2, 7]`), leaving blocks `0` and `1` untouched in slots `0` and `1`.
  * **Steps 9–16:** When the sequence wraps around to blocks `0` and `1` (steps 9–10), both register **hits**. Later misses on `2, 3, 4, 5` churn slots `1` and `3`, preserving blocks `6` and `7` in slots `2` and `3` to score **2 additional hits** on steps 15–16 (final state: `[0, 1, 6, 7]`).
* **Comparative Takeaway:**  
  Full associativity paired with MRU breaks the modulo thrashing seen in Direct Mapped, increasing the hit rate from **0% to 25%** and reducing total memory access time by **22.7%** under Load-through (`136 ns` vs. `176 ns`) and **23.9%** under Non-load-through (`268 ns` vs. `352 ns`).

---

### 3. Test Case 2: Mid-Repeat Sequence

* **Workload Pattern ($n = 4$, 40 total accesses):**  
  `0..3` (4), `0..7` (8), `0..7` (8), `3..0` (4), `7..0` (8), `7..0` (8)
* **Direct Mapped Behavior (`10.0%` Hit Rate | 4 Hits, 36 Misses):**
  * **Steps 1–8:** Direct Mapped fills slots `0–3` on steps 1–4 and immediately scores **4 hits** on steps 5–8 when `0..3` repeats before any conflict occurs.
  * **Steps 9–40:** Once block `4` is requested on step 9, every ascending sweep (`0..7`) and descending sweep (`7..0`) wraps across the 4 modulo indices and overwrites all cached blocks before they are accessed again. Direct Mapped records **0 hits** across the remaining 32 accesses (`400 ns` Load-through / `796 ns` Non-load-through), finishing with `[0, 1, 2, 3]`.
* **Fully Associative + MRU Behavior (`42.5%` Hit Rate | 17 Hits, 23 Misses):**
  * Like Direct Mapped, FA + MRU captures the **4 hits** during the initial `0..3` repeat.
  * Unlike Direct Mapped, MRU retains earlier blocks in the cache across both the `0..7` wrap-arounds and the mid-sequence direction reversals (`0..7` $\rightarrow$ `3..0` $\rightarrow$ `7..0`). Because the reverse sweep immediately re-references blocks that were protected from MRU eviction during the forward overflow, FA + MRU accumulates **17 hits** total, ending with `[4, 0, 3, 1]`.
* **Comparative Takeaway:**  
  Mid-repeat highlights the largest performance gap between the two organizations: FA + MRU more than quadruples the hit rate (**42.5% vs. 10.0%**), cutting average memory access time from `10.00 ns` to `6.75 ns` under Load-through (`270 ns` vs. `400 ns`, a **32.5% speedup**) and from `19.90 ns` to `13.075 ns` under Non-load-through (`523 ns` vs. `796 ns`, a **34.3% speedup**).

---

### 4. Test Case 3: Random Sequence (64 Accesses in `0..1023`)

* **Workload Pattern ($n = 4$, 64 total accesses):**  
  Uniformly sampled block indices across the 1,024-block main memory space (`0` to `1023`), including both boundary addresses (`0` and `1023`).
* **Direct Mapped & FA + MRU Behavior (`0.0%` Hit Rate | 0 Hits, 64 Misses):**
  * Because the main-memory address space (`1,024` blocks) is $256\times$ larger than the cache capacity (`4` blocks), the random trace exhibits virtually zero short-term temporal locality. Even when duplicate block numbers appear in the 64-access sample (such as `341` at steps 13 and 36, or `572` at steps 34 and 59), they occur 23 to 25 accesses apart—well beyond a 4-slot retention window.
  * Consequently, both Direct Mapped and FA + MRU experience **100% misses (0 hits, 64 misses)**, yielding identical total access times of **`704 ns`** under Load-through (`11 ns` average) and **`1,408 ns`** under Non-load-through (`22 ns` average).
* **Comparative Takeaway:**  
  When workloads lack spatial or temporal locality relative to cache size, associative placement and replacement policies provide no hit-rate advantage over direct mapping; performance is bounded purely by compulsory/capacity misses and the underlying read policy latency.

---

### 5. Effect of Read Policy (Load-Through vs. Non-Load-Through)

* **Cache State Invariance:**  
  Toggling between **Load-through** and **Non-load-through** affects only the time penalty charged on a cache miss; block placement, eviction choices, hit/miss counts, and final cache snapshots remain completely unchanged.
* **Latency Penalty Scaling:**
  * **Load-through Miss Cost:** $C + M = 1\text{ ns} + 10\text{ ns} = 11\text{ ns}$ (the requested word is forwarded directly to the CPU while the block loads into cache).
  * **Non-load-through Miss Cost:** $2C + (W \times M) = 2(1\text{ ns}) + (2 \times 10\text{ ns}) = 22\text{ ns}$ (all $W = 2$ words of the block are transferred into cache first before serving the CPU).
* Because Non-load-through doubles the miss penalty at $W = 2$ words, total access time increases by **$95\%$ to $100\%$** across these miss-heavy benchmarks, demonstrating the significant latency advantage of **Load-through** architectures whenever conflict or capacity misses occur frequently.

---

### 6. Scaled Parameter Configurations (16 Cache Blocks, 4 Words/Block)

To verify scalability across larger cache geometries, larger block transfer sizes, and custom access latencies, two additional configurations were evaluated using **$n = 16$ cache blocks** and **$W = 4$ words/block**:

* **Scaled Sequential (`n = 16`, `W = 4`, `Non-load-through`, `C = 1 ns`, `M = 10 ns`):**
  * **Pattern & Penalty:** Generates $4n = 64$ accesses (`0..31` repeated twice). With $W = 4$ words under Non-load-through, each miss costs $2(1\text{ ns}) + (4 \times 10\text{ ns}) = 42\text{ ns}$.
  * **Direct Mapped (`0.0%` Hit Rate | 0 Hits, 64 Misses):** Just as in the 4-block baseline, `block % 16` causes blocks `16..31` to overwrite `0..15` on every pass, resulting in **0 hits**, **`42 ns`** average access time, and **`2,688 ns`** total (ending with blocks `16..31`).
  * **FA + MRU (`25.0%` Hit Rate | 16 Hits, 48 Misses):** MRU repeatedly sacrifices the highest-indexed overflow slot (`Slot 15` during pass 1 and `Slot 14` during pass 2), preserving blocks `0..13` plus `30` and `31` in cache. This yields **16 hits** (`25.0%`), lowering average access time to **`31.75 ns`** and total time to **`2,032 ns`** (a **24.4%** latency reduction).

* **Scaled Mid-Repeat (`n = 16`, `W = 4`, `Load-through`, `C = 2 ns`, `M = 20 ns`):**
  * **Pattern & Penalty:** Generates $10n = 160$ accesses (`0..15`, `0..31` twice, then `15..0`, `31..0` twice). Under Load-through with doubled latencies ($C = 2\text{ ns}, M = 20\text{ ns}$), a hit costs **`2 ns`** and a miss costs $2\text{ ns} + 20\text{ ns} = 22\text{ ns}$.
  * **Direct Mapped (`10.0%` Hit Rate | 16 Hits, 144 Misses):** Direct Mapped scores **16 hits** during the initial `0..15` repeat and **0 hits** afterward as every `0..31` and `31..0` sweep thrashes its 16 modulo indices, resulting in **`20 ns`** average access time and **`3,200 ns`** total.
  * **FA + MRU (`48.1%` Hit Rate | 77 Hits, 83 Misses):** Scaling cache capacity from 4 to 16 blocks improves FA + MRU's hit rate even further (from `42.5%` to **`48.1%`**), as a larger pool of protected blocks survives the forward-to-reverse sweep transitions. Average access time drops to **`12.38 ns`** and total time falls to **`1,980 ns`** (a **38.1%** speedup over Direct Mapped).

