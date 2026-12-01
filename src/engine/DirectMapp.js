"use strict";

class DirectMappedCache {
  constructor(total_blocks) {
    if (!Number.isInteger(total_blocks) || total_blocks < 4 || (total_blocks & (total_blocks - 1)) !== 0) 
      throw new Error("total_blocks must be a power of 2, at least 4");

    this.total_blocks = total_blocks;
    this.cache_slots = new Array(this.total_blocks).fill(null); // index = slot, value = block_number (or null)
  }

  access(block_number) {
    const slot = block_number % this.total_blocks; 
    const tag = Math.floor(block_number / this.total_blocks);
    
    const hit = this.cache_slots[slot] === block_number;
    const evicted = hit ? null : this.cache_slots[slot]; // null on a hit or when the slot was empty
    
    if (!hit) 
      this.cache_slots[slot] = block_number; // updates cache in a miss
    return { 
      block: block_number, slot, tag, hit, evicted 
    };
  }

  // copy of the cache contents (index = slot), safe to store per step for the animated trace.
  snapshot() { 
    return this.cache_slots.slice(); 
  }
}

// run a whole sequence and return one entry per access with the snapshot after it.
function runDM(seq, total_blocks) {
  const c = new DirectMappedCache(total_blocks);
  return seq.map((b, i) => ({ 
    step: i + 1, ...c.access(b), snapshot: c.snapshot() 
  }));
}

if (typeof module !== "undefined") module.exports = { DirectMappedCache, runDM };