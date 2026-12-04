# CSARCH2 Simulation Project 2 — Machine 8: Cache Memory Simulator

**Direct Mapped vs. Fully Associative (MRU) Cache Simulation**  
**Course:** CSARCH2 (Term 1, AY 2026–2027)

- **Live Deployment:** https://csarch2-machine8-cache-sim.vercel.app/?fbclid=IwY2xjawV_e8pleHRuA2FlbQIxMQBwZG9mA3NydGMGYXBwX2lkATAAAR-LqZV-OoHgxgH2RmIw-PhP3NWAY-FGj-ULvxWzRgN4Mt2K3u_Y2-2vLweMKw_aem_dKG8GNAYMeCRLSo6o5Rz7A
- **Video Walkthrough (YouTube):** [<INSERT_YOUTUBE_URL>](<INSERT_YOUTUBE_URL>)
- **Group Members:** QUIJANO, Andrei Gabriel, CALVARA, John Michael, ENRIQUEZ, Aaron Mikael, GO, Miguel Joaquin, TANEGA, Christian Joseph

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
