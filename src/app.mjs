import { runComparison, summarize } from "./engine/logic.mjs";

const form = document.querySelector("#simulation-form");
const organizationInput = document.querySelector("#organization");
const cacheBlocksInput = document.querySelector("#cache-blocks");
const blockSizeInput = document.querySelector("#block-size");
const readPolicyInput = document.querySelector("#read-policy");
const workloadInput = document.querySelector("#workload");
const cacheLatencyInput = document.querySelector("#cache-latency");
const memoryLatencyInput = document.querySelector("#memory-latency");
const validationMessage = document.querySelector("#validation-message");
const statusPill = document.querySelector("#simulation-status");
const statusText = document.querySelector("#status-text");
const runSummary = document.querySelector("#run-summary");
const statistics = document.querySelector("#statistics");
const cacheVisualization = document.querySelector("#cache-visualization");
const traceContainer = document.querySelector("#trace-container");
const traceCount = document.querySelector("#trace-count");
const stepCounter = document.querySelector("#step-counter");
const cacheCaption = document.querySelector("#cache-caption");
const previousButton = document.querySelector("#previous-button");
const nextButton = document.querySelector("#next-button");
const playButton = document.querySelector("#play-button");
const restartButton = document.querySelector("#restart-button");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const speedInput = document.querySelector("#playback-speed");
const speedValue = document.querySelector("#playback-speed-value");

const defaults = {
  organization: "comparison",
  cacheBlocks: "16",
  blockSize: "4",
  readPolicy: "load-through",
  workload: "seq",
  cacheLatency: "1",
  memoryLatency: "10"
};
const statDefinitions = [
  ["accessCount", "Memory accesses", value => value.toLocaleString()],
  ["hitCount", "Cache hits", value => value.toLocaleString(), "hit-stat"],
  ["missCount", "Cache misses", value => value.toLocaleString(), "miss-stat"],
  ["hitRate", "Hit rate", value => percent(value), "hit-stat"],
  ["missRate", "Miss rate", value => percent(value), "miss-stat"],
  ["averageAccessTime", "Average access time", value => `${time(value)} ns`],
  ["totalAccessTime", "Total access time", value => `${time(value)} ns`]
];
const workloadNames = { seq: "Sequential", mid: "Mid-repeat", random: "Random (64 accesses)" };
const organizationNames = {
  directMapped: "Direct Mapped",
  fullyAssociativeMRU: "Fully Associative · MRU"
};

let simulation = null;
let currentStep = 0;
let viewMode = "trace";
let isPlaying = false;
let playbackTimer = null;

function isPowerOfTwo(value, minimum) {
  if (!Number.isSafeInteger(value) || value < minimum) return false;
  const integer = BigInt(value);
  return (integer & (integer - 1n)) === 0n;
}

function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function time(value) {
  return Number(value.toFixed(2)).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function setStatus(status, text) {
  statusPill.classList.remove("is-ready", "is-running");
  if (status) statusPill.classList.add(`is-${status}`);
  statusText.textContent = text;
}

function setValidation(message, input = null) {
  validationMessage.textContent = message;
  for (const field of [cacheBlocksInput, blockSizeInput, cacheLatencyInput, memoryLatencyInput]) {
    field.removeAttribute("aria-invalid");
  }
  if (input) input.setAttribute("aria-invalid", "true");
}

function selectedResults() {
  if (!simulation) return [];
  const selected = organizationInput.value;
  if (selected === "comparison") {
    return ["directMapped", "fullyAssociativeMRU"].map(key => [key, simulation[key]]);
  }
  return [[selected, simulation[selected]]];
}

function currentTraceStep(result) {
  return currentStep > 0 ? result.trace[currentStep - 1] : null;
}

function renderStatistics(results) {
  if (!simulation) {
    statistics.innerHTML = '<div class="empty-state compact-empty">Statistics will appear here after a simulation.</div>';
    return;
  }

  statistics.innerHTML = results.map(([key, result]) => {
    // Reuse the engine summary for only the accesses visible at this step.
    const stats = summarize(result.trace.slice(0, currentStep));
    const cards = statDefinitions.map(([field, label, format, className = ""]) => `
      <article class="stat-card ${className}">
        <span class="stat-label">${label}</span>
        <strong class="stat-value">${format(stats[field])}</strong>
      </article>`).join("");
    const dotClass = key === "fullyAssociativeMRU" ? "fa-dot" : "";
    return `
      <div class="stats-group">
        <h3 class="stats-group-title"><i class="algorithm-dot ${dotClass}"></i>${organizationNames[key]}</h3>
        <div class="stats-grid">${cards}</div>
      </div>`;
  }).join("");
}

function renderCache(results) {
  if (!simulation) {
    cacheVisualization.innerHTML = '<div class="empty-state">Run a simulation to see cache slots and their contents.</div>';
    cacheCaption.textContent = "Cache slots update as the trace advances.";
    return;
  }
  const finalMode = viewMode === "final";
  cacheCaption.textContent = finalMode
    ? "Final cache contents after all memory accesses."
    : currentStep === 0
      ? "Initial cache state before the first memory access."
      : `State after access ${currentStep}; highlighted slot was accessed at this step.`;

  cacheVisualization.innerHTML = results.map(([key, result]) => {
    // Each engine trace entry already contains the cache state after that access.
    const step = currentTraceStep(result);
    const slots = step ? step.snapshot : Array(Number(cacheBlocksInput.value)).fill(null);
    const cells = slots.map((block, index) => {
      const current = step && step.slot === index;
      const state = block === null ? "is-empty" : "";
      const outcome = current ? (step.hit ? "is-hit" : "is-miss") : "";
      const status = block === null ? "Invalid" : current ? (step.hit ? "Hit" : "Miss") : "Valid";
      const content = block === null ? "—" : `Block ${block}`;
      const position = key === "directMapped" ? "Index" : "Slot";
      return `<div class="cache-slot ${state} ${current ? "is-current" : ""} ${outcome}" ${current ? 'aria-current="true"' : ""}>
        <div class="slot-head"><span>${position} ${index}</span><span class="slot-state">${status}</span></div>
        <strong class="slot-block">${content}</strong>
      </div>`;
    }).join("");
    const latest = step
      ? `Access ${step.step} · block ${step.block} · ${step.hit ? "HIT" : "MISS"} · slot ${step.slot}`
      : "No access selected";
    return `<section class="cache-column" aria-label="${organizationNames[key]} cache">
      <div class="cache-column-header"><strong>${organizationNames[key]}</strong><span>${latest}</span></div>
      <div class="cache-grid">${cells}</div>
    </section>`;
  }).join("");
}

function renderTrace() {
  if (!simulation) {
    traceContainer.innerHTML = '<div class="empty-state trace-empty">The access log will appear here after a simulation.</div>';
    traceCount.textContent = "0 accesses";
    return;
  }
  const trace = simulation.directMapped.trace;
  const results = selectedResults();
  traceCount.textContent = `${trace.length.toLocaleString()} ${trace.length === 1 ? "access" : "accesses"} · ${results.length} ${results.length === 1 ? "cache log" : "cache logs"}`;
  const rows = results.flatMap(([key, result]) => result.trace.map(step => `
    <tr data-step="${step.step}" data-algorithm="${key}" class="${viewMode === "trace" && currentStep === step.step ? "is-selected" : ""}" tabindex="0" aria-label="${organizationNames[key]}, access ${step.step}, block ${step.block}, ${step.hit ? "hit" : "miss"}">
      <td>${String(step.step).padStart(2, "0")}</td>
      <td>${organizationNames[key]}</td>
      <td class="block-number">${step.block}</td>
      <td>${step.slot}</td>
      <td><span class="result-badge ${step.hit ? "hit" : "miss"}">${step.hit ? "HIT" : "MISS"}</span></td>
      <td>${step.evicted === null ? "—" : `Block ${step.evicted}`}</td>
      <td class="cost-cell">${time(step.cost)} ns</td>
      <td class="message-cell">${step.message}</td>
    </tr>`)).join("");
  traceContainer.innerHTML = `<table class="trace-table">
    <thead><tr><th>Step</th><th>Cache organization</th><th>Block</th><th>Slot</th><th>Result</th><th>Evicted</th><th>Cost</th><th>Trace log</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
  traceContainer.querySelectorAll("tbody tr").forEach(row => {
    const selectRow = () => {
      stopPlayback();
      viewMode = "trace";
      currentStep = Number(row.dataset.step);
      modeButtons.forEach(button => {
        const active = button.dataset.mode === viewMode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      render();
    };
    row.addEventListener("click", selectRow);
    row.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectRow();
      }
    });
  });
}

function updateSelectedTraceRow() {
  traceContainer.querySelectorAll("tbody tr").forEach(row => {
    row.classList.toggle(
      "is-selected",
      viewMode === "trace" && Number(row.dataset.step) === currentStep
    );
  });
}

function keepTraceRowVisible(row) {
  const containerBounds = traceContainer.getBoundingClientRect();
  const headerBottom = traceContainer.querySelector("thead")?.getBoundingClientRect().bottom
    ?? containerBounds.top;
  const rowBounds = row.getBoundingClientRect();
  let scrollTop = traceContainer.scrollTop;

  if (rowBounds.top < headerBottom) {
    scrollTop -= headerBottom - rowBounds.top;
  } else if (rowBounds.bottom > containerBounds.bottom) {
    scrollTop += rowBounds.bottom - containerBounds.bottom;
  }

  if (scrollTop !== traceContainer.scrollTop) {
    traceContainer.scrollTo({ top: scrollTop, behavior: "smooth" });
  }
}

function render() {
  if (!simulation) return;
  const trace = simulation.directMapped.trace;
  if (viewMode === "final") currentStep = trace.length;
  currentStep = Math.max(0, Math.min(currentStep, trace.length));
  const activeAccess = currentStep ? trace[currentStep - 1] : null;
  runSummary.classList.remove("empty-summary");
  runSummary.innerHTML = `<span class="summary-icon" aria-hidden="true">✓</span>
    <span><strong>${workloadNames[workloadInput.value]}</strong> · ${trace.length.toLocaleString()} accesses · ${cacheBlocksInput.value} cache blocks · ${blockSizeInput.value} words/block · ${readPolicyInput.value === "load-through" ? "Load-through" : "Non-load-through"}${activeAccess ? ` · Viewing access ${currentStep}: block ${activeAccess.block} ${activeAccess.hit ? "hit" : "miss"}` : " · Ready at start"}</span>`;
  stepCounter.textContent = `Step ${currentStep} / ${trace.length}`;
  previousButton.disabled = viewMode === "final" || currentStep === 0 || isPlaying;
  nextButton.disabled = viewMode === "final" || currentStep >= trace.length || isPlaying;
  playButton.disabled = viewMode === "final" || trace.length === 0;
  playButton.innerHTML = isPlaying ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
  restartButton.disabled = trace.length === 0;
  setStatus(isPlaying ? "running" : "ready", isPlaying ? `Running · step ${currentStep} of ${trace.length}` : "Simulation complete");
  renderStatistics(selectedResults());
  renderCache(selectedResults());
  updateSelectedTraceRow();
  if (activeAccess && viewMode === "trace") {
    const row = traceContainer.querySelector(`[data-step="${currentStep}"]`);
    if (row) keepTraceRowVisible(row);
  }
}

function stopPlayback() {
  if (playbackTimer !== null) {
    window.clearInterval(playbackTimer);
    playbackTimer = null;
  }
  isPlaying = false;
}

function startPlayback() {
  if (!simulation || viewMode === "final") return;
  if (currentStep >= simulation.directMapped.trace.length) currentStep = 0;
  if (simulation.directMapped.trace.length === 0) return;
  isPlaying = true;
  render();
  // Advance through the precomputed trace instead of rerunning the cache simulation.
  playbackTimer = window.setInterval(() => {
    if (currentStep >= simulation.directMapped.trace.length) {
      stopPlayback();
      render();
      return;
    }
    currentStep += 1;
    if (currentStep >= simulation.directMapped.trace.length) stopPlayback();
    render();
  }, 1000 / Number(speedInput.value));
}

function validateConfiguration() {
  for (const [input, label] of [
    [cacheBlocksInput, "Cache blocks"],
    [blockSizeInput, "Block size"],
    [cacheLatencyInput, "Cache latency"],
    [memoryLatencyInput, "Memory latency"]
  ]) {
    if (input.value.trim() === "") {
      setValidation(`${label} is required.`, input);
      input.focus();
      return null;
    }
  }
  const n = Number(cacheBlocksInput.value);
  const W = Number(blockSizeInput.value);
  const C = Number(cacheLatencyInput.value);
  const M = Number(memoryLatencyInput.value);
  const fields = [
    [cacheBlocksInput, n, 4, "Cache blocks must be a power of 2, at least 4."],
    [blockSizeInput, W, 2, "Block size must be a power of 2, at least 2 words."],
  ];
  for (const [input, value, minimum, message] of fields) {
    if (!isPowerOfTwo(value, minimum)) {
      setValidation(message, input);
      input.focus();
      return null;
    }
  }
  if (!Number.isFinite(C) || C < 0) {
    setValidation("Cache latency must be a finite, nonnegative number.", cacheLatencyInput);
    cacheLatencyInput.focus();
    return null;
  }
  if (!Number.isFinite(M) || M < 0) {
    setValidation("Memory latency must be a finite, nonnegative number.", memoryLatencyInput);
    memoryLatencyInput.focus();
    return null;
  }
  setValidation("");
  return { n, W, C, M };
}

form.addEventListener("submit", event => {
  event.preventDefault();
  stopPlayback();
  const config = validateConfiguration();
  if (!config) {
    if (simulation) render();
    return;
  }
  try {
    simulation = runComparison({
      kind: workloadInput.value,
      n: config.n,
      W: config.W,
      C: config.C,
      M: config.M,
      lt: readPolicyInput.value === "load-through"
    });
    currentStep = viewMode === "final" ? simulation.directMapped.trace.length : 0;
    modeButtons.forEach(button => {
      const active = button.dataset.mode === viewMode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    renderTrace();
    render();
    if (viewMode === "trace") startPlayback();
  } catch (error) {
    setValidation(error instanceof Error ? error.message : "The simulation could not be run.");
  }
});

document.querySelector("#reset-button").addEventListener("click", () => {
  stopPlayback();
  Object.entries(defaults).forEach(([key, value]) => {
    const elements = {
      organization: organizationInput,
      cacheBlocks: cacheBlocksInput,
      blockSize: blockSizeInput,
      readPolicy: readPolicyInput,
      workload: workloadInput,
      cacheLatency: cacheLatencyInput,
      memoryLatency: memoryLatencyInput
    };
    elements[key].value = value;
  });
  simulation = null;
  currentStep = 0;
  viewMode = "trace";
  modeButtons.forEach(button => {
    const active = button.dataset.mode === viewMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setValidation("");
  setStatus("", "Configure a simulation");
  runSummary.classList.add("empty-summary");
  runSummary.innerHTML = '<span class="summary-icon" aria-hidden="true">i</span><span>Choose your parameters and run a simulation to inspect cache behavior.</span>';
  stepCounter.textContent = "Step — / —";
  previousButton.disabled = true;
  nextButton.disabled = true;
  playButton.disabled = true;
  playButton.innerHTML = '<span aria-hidden="true">▶</span> Play';
  restartButton.disabled = true;
  statistics.innerHTML = '<div class="empty-state compact-empty">Statistics will appear here after a simulation.</div>';
  cacheVisualization.innerHTML = '<div class="empty-state">Run a simulation to see cache slots and their contents.</div>';
  cacheCaption.textContent = "Cache slots update as the trace advances.";
  traceContainer.innerHTML = '<div class="empty-state trace-empty">The access log will appear here after a simulation.</div>';
  traceCount.textContent = "0 accesses";
});

modeButtons.forEach(button => button.addEventListener("click", () => {
  stopPlayback();
  viewMode = button.dataset.mode;
  modeButtons.forEach(option => {
    const active = option === button;
    option.classList.toggle("is-active", active);
    option.setAttribute("aria-pressed", String(active));
  });
  if (!simulation) return;
  if (viewMode === "final") currentStep = simulation.directMapped.trace.length;
  else currentStep = 0;
  render();
}));

previousButton.addEventListener("click", () => {
  if (!simulation || currentStep === 0) return;
  currentStep -= 1;
  render();
});

nextButton.addEventListener("click", () => {
  if (!simulation || currentStep >= simulation.directMapped.trace.length) return;
  currentStep += 1;
  render();
});

playButton.addEventListener("click", () => {
  if (isPlaying) {
    stopPlayback();
    render();
  } else {
    startPlayback();
  }
});

restartButton.addEventListener("click", () => {
  if (!simulation) return;
  stopPlayback();
  viewMode = "trace";
  currentStep = 0;
  modeButtons.forEach(button => {
    const active = button.dataset.mode === viewMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  render();
});

speedInput.addEventListener("input", () => {
  speedValue.value = `${speedInput.value}×`;
  if (isPlaying) {
    stopPlayback();
    startPlayback();
  }
});

organizationInput.addEventListener("change", () => {
  if (simulation) {
    renderTrace();
    render();
  }
});

setStatus("", "Configure a simulation");
