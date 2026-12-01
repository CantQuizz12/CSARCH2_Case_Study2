function simFAMRU(seq, n) {

  const lines = Array(n).fill(null);
  const stamp = Array(n).fill(-1);
  const steps = [];
  
  let t = 0;

  for (const b of seq) {
    t++;
    
    let line = lines.indexOf(b);
    const hit = line !== -1;
    let evicted = null;

    if (!hit) {

      line = lines.indexOf(null);
      
      if (line === -1) {
  
        line = stamp.indexOf(Math.max(...stamp));
        evicted = lines[line];
      }
      
      lines[line] = b;
    }

    stamp[line] = t;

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
