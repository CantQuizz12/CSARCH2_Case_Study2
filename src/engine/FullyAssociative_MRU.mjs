// simulates a fully associative cache that uses the Most Recently Used policy
export function simFAMRU(seq, n) {

  const lines = Array(n).fill(null); // array to store the lines where the blocks are stored (null if empty)
  const stamp = Array(n).fill(-1); // array for the time stamps to check the last time each line was used (-1 if never used)
  const steps = [];

  // increments by 1 on every access
  let t = 0;

  for (const b of seq) {
    t++;
    
    let line = lines.indexOf(b); // search every line, -1 means the block is not cached
    const hit = line !== -1;
    let evicted = null; // null on a hit or when the line was empty

    if (!hit) {

      // find an empty line for the new block (-1 means the cache is full)
      line = lines.indexOf(null);
      
      if (line === -1) {
        
        // if cache is already full, the one with the biggest stamp (the most recently used) gets evicted
        line = stamp.indexOf(Math.max(...stamp));
        evicted = lines[line];
      }
      
      lines[line] = b; // updates the cache during a miss
    }

    stamp[line] = t; // becomes the most recently used whether its a hit or miss

    // add this access to the list of steps for tracing
    steps.push({
      b,                      
      hit,                     
      line,                   
      evicted,                 
      state: lines.slice()     
    });
  }

  return steps;
}
