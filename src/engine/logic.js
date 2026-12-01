
const Memory = 1024; 

function gen(kind, n) {
  const up = k => Array.from({ length: k }, (_, i) => i);
  const rev = a => a.slice().reverse();
  if (kind === "seq") { const a = up(2 * n); return a.concat(a); }
  if (kind === "mid") { const a = up(n), b = up(2 * n); return [...a, ...b, ...b, ...rev(a), ...rev(b), ...rev(b)]; }
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * Memory));
}

// Logic for DM and FA+MRU
function simulation(mode , seq, params){
    const slots = Array.from({length: params.n}, () => ({b: null, t: -1}));
    const missCost = params.lt ? params.C + params.M : 2 * params.C + params.W * params.M;
    return seq.map((b, i) => {
    const step = i + 1;
    let s, hit;
    if (mode === "DM") { // Direct Mapping: slot index = block number mod number of slots
        s = b % params.n; hit = slots[s].b === b; 
    } else { 
        s = slots.findIndex(x => x.b === b); hit = s >= 0; 
    }  
    
    let ev = null;
    if (!hit) {
      if (mode === "FA") { 
        s = slots.findIndex(x => x.b === null); // use the first empty slot if there is one                        
        if (s < 0) { // cache is full: evict the MOST recently used
            s = 0; 
            for (let k = 1; k < params.n; k++) 
                if (slots[k].t > slots[s].t) 
                    s = k; // higher t = used more recently
                }  
      }
      ev = slots[s].b; slots[s].b = b;
    }
    slots[s].t = step;                                                     
    const cost = hit ? params.C : missCost;
    const msg = `Step ${step}: block ${b} → ${hit ? "HIT" : "MISS"}, slot ${s}` +
      (hit ? "" : ev === null ? " (was empty)" : `, evicted block ${ev}`) + ` · ${+cost.toFixed(2)} ns`; 
    
      return { step, b, hit, s, ev, cost, msg, st: { b: slots.map(x => x.b), t: slots.map(x => x.t) } };
  });
}

