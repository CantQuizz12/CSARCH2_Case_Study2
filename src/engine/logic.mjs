import { runDM } from "./DirectMapp.mjs";
import { simFAMRU } from "./FullyAssociative_MRU.mjs";

const MEMORY_BLOCKS = 1024;

function isPowerOfTwo(value, minimum) {
  if (!Number.isSafeInteger(value) || value < minimum) return false;
  const integer = BigInt(value);
  return (integer & (integer - 1n)) === 0n;
}

export function gen(kind, n, rng = Math.random) {
  if (!isPowerOfTwo(n, 4)) throw new RangeError("Cache size must be a power of two, at least 4");

  // Keep both ranges within main memory even when 2n exceeds it.
  const up = k => Array.from({ length: Math.min(k, MEMORY_BLOCKS) }, (_, i) => i);
  const rev = a => a.slice().reverse();
  if (kind === "seq") { const a = up(2 * n); return a.concat(a); }
  if (kind === "mid") { const a = up(n), b = up(2 * n); return [...a, ...b, ...b, ...rev(a), ...rev(b), ...rev(b)]; }
  if (kind !== "random") throw new RangeError('Workload must be "seq", "mid", or "random"');
  if (typeof rng !== "function") throw new TypeError("rng must be a function");
  return Array.from({ length: 64 }, () => {
    const draw = rng();
    if (!Number.isFinite(draw) || draw < 0 || draw >= 1) {
      throw new RangeError("rng must return a number in [0, 1)");
    }
    return Math.floor(draw * MEMORY_BLOCKS);
  });
}

export function getAccessCosts({ lt, C, M, W }) {
  if (typeof lt !== "boolean") throw new TypeError("Read policy (lt) must be a boolean");
  if (!isPowerOfTwo(W, 2)) throw new RangeError("Block size must be a power of two, at least 2 words");
  if (!Number.isFinite(C) || C < 0 || !Number.isFinite(M) || M < 0) {
    throw new RangeError("Cache and memory latencies must be finite and nonnegative");
  }
  return { hitCost: C, missCost: lt ? C + M : 2 * C + W * M };
}

export function summarize(trace) {
  const accessCount = trace.length;
  let hitCount = 0;
  let totalAccessTime = 0;
  for (const { hit, cost } of trace) {
    if (hit) hitCount++;
    totalAccessTime += cost;
  }
  const missCount = accessCount - hitCount;
  return {
    accessCount, hitCount, missCount,
    hitRate: accessCount ? hitCount / accessCount : 0,
    missRate: accessCount ? missCount / accessCount : 0,
    averageAccessTime: accessCount ? totalAccessTime / accessCount : 0,
    totalAccessTime
  };
}

export function runComparison({ kind, n, lt, C, M, W, rng }) {
  const { hitCost, missCost } = getAccessCosts({ lt, C, M, W });
  const sequence = gen(kind, n, rng);

  const buildResult = steps => {
    const trace = steps.map(({ step, block, slot, hit, evicted, snapshot }) => {
      const cost = hit ? hitCost : missCost;
      const message = `Step ${step}: block ${block} → ${hit ? "HIT" : "MISS"}, slot ${slot}` +
        (hit ? "" : evicted === null ? " (was empty)" : `, evicted block ${evicted}`) + ` · ${cost} ns`;
      return { step, block, slot, hit, evicted, snapshot, cost, message };
    });
    return { trace, finalSnapshot: trace.at(-1).snapshot.slice(), stats: summarize(trace) };
  };

  return {
    sequence,
    directMapped: buildResult(runDM(sequence, n)),
    fullyAssociativeMRU: buildResult(simFAMRU(sequence, n).map(({ b, line, hit, evicted, state }, i) => ({
      step: i + 1, block: b, slot: line, hit, evicted, snapshot: state
    })))
  };
}

