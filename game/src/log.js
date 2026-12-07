// Starlight Surveyor — the discovery log and the instrument bar. The log is
// the game's memory: every scan writes one line into it, and the screenshots
// show it.

/** The mission's running record. */
export function createLog() {
  return { entries: [], data: 0, relics: 0 };
}

/** Format mission time as "Sol 4 · 13:20". */
export function solLabel(t, solSeconds) {
  const sol = Math.floor(t / solSeconds) + 1;
  const inSol = t % solSeconds;
  const hour = 6 + Math.floor((inSol / solSeconds) * 18);
  const minute = Math.floor(((inSol / solSeconds) * 18 * 60) % 60);
  return { sol, text: `Sol ${sol}`, clock: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

/**
 * Record a discovery. `kind` is 'scan', 'deep' or 'note'.
 * Returns the entry, for the caller to announce.
 */
export function addDiscovery(log, t, solSeconds, kind, title, detail, gain) {
  const { text } = solLabel(t, solSeconds);
  const entry = { when: text, kind, title, detail, gain: gain ?? 0 };
  log.entries.push(entry);
  if (gain) log.data += gain;
  if (kind === 'deep') log.relics += 1;
  return entry;
}

/** How much of the chart is done: scanned sites over all sites. */
export function chartProgress(world) {
  const done = world.bodies.filter((b) => b.scanned).length;
  return { done, total: world.bodies.length };
}

/** Render the log list into the DOM panel. */
export function renderLog(log, listEl, emptyEl) {
  listEl.innerHTML = '';
  emptyEl.hidden = log.entries.length > 0;
  for (const e of log.entries.slice(-9)) {
    const li = document.createElement('li');
    if (e.kind === 'deep') li.className = 'relic';
    const when = document.createElement('span');
    when.className = 'when';
    when.textContent = e.when;
    li.append(when, document.createTextNode(`${e.title} — ${e.detail} `));
    if (e.gain) {
      const gain = document.createElement('span');
      gain.className = 'gain';
      gain.textContent = `+${e.gain} data`;
      li.append(gain);
    }
    listEl.append(li);
  }
}

/** Push the live numbers into the instrument bar. */
export function renderHud(state, els) {
  const { sol, clock } = solLabel(state.time, state.solSeconds);
  els.fuelFill.style.width = `${state.ship.fuel.toFixed(0)}%`;
  els.fuelText.textContent = `${state.ship.fuel.toFixed(0)}`;
  els.dataFill.style.width = `${Math.min(100, (state.log.data / 600) * 100).toFixed(0)}%`;
  els.dataText.textContent = `${state.log.data}`;
  els.hullFill.style.width = `${state.ship.hull.toFixed(0)}%`;
  els.hullText.textContent = `${state.ship.hull.toFixed(0)}`;
  els.solText.textContent = `${sol}`;
  els.solClock.textContent = clock;
  const p = chartProgress(state.world);
  els.chartText.textContent = `${p.done} / ${p.total}`;
}
