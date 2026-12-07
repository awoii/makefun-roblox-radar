// Starlight Surveyor — the game loop: states, the mission clock, clicks,
// scans, belt damage, winning and losing, and the staged `?shot=` views the
// screenshots are taken from.

import { WORLD, SHIP, SCAN, BODIES } from './config.js';
import { createWorld, updateWorld, nearestBody, inBelt } from './world.js';
import { createShip, stepShip, startScan, stepScan, updateDocking, cancelScan } from './ship.js';
import { createLog, addDiscovery, renderLog, renderHud, chartProgress, solLabel } from './log.js';
import { fitCanvas, drawScene, drawMinimap } from './render.js';
import { createInput, bindInput, screenToWorld } from './input.js';
import { createAudio, playDiscovery, playRelic, playScanTick, playThud, playLaunch } from './audio.js';

const $ = (id) => document.getElementById(id);

const els = {
  canvas: $('world'),
  fuelFill: $('fuelFill'),
  fuelText: $('fuelText'),
  dataFill: $('dataFill'),
  dataText: $('dataText'),
  hullFill: $('hullFill'),
  hullText: $('hullText'),
  solText: $('solText'),
  solClock: $('solClock'),
  chartText: $('chartText'),
  logList: $('discoveryLog'),
  logEmpty: $('logEmpty'),
  minimap: $('minimap'),
  bodyCard: $('bodyCard'),
  bodyName: $('bodyName'),
  bodyKind: $('bodyKind'),
  bodyBlurb: $('bodyBlurb'),
  bodyStatus: $('bodyStatus'),
  scanLabel: $('scanLabel'),
  scanPct: $('scanPct'),
  titleScreen: $('titleScreen'),
  endScreen: $('endScreen'),
  endKicker: $('endKicker'),
  endTitle: $('endTitle'),
  endText: $('endText'),
  endStats: $('endStats'),
  status: $('status'),
  hint: $('hint'),
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || WORLD.seed) || WORLD.seed;
const shot = params.get('shot') || '';

const world = createWorld(seed);
const station = world.bodies.find((b) => b.id === 'harborlight');
updateWorld(world, 0);
const ship = createShip(station.x + 90, station.y + 40);
const log = createLog();
const input = createInput();
const audio = createAudio();

const state = {
  phase: 'title', // title | playing | paused | complete | stranded
  time: 0, // mission seconds
  solSeconds: WORLD.solSeconds,
  world,
  ship,
  log,
  selected: null,
  focus: null, // a staged title view may centre the camera away from the ship
  viewW: window.innerWidth,
  viewH: window.innerHeight,
  beltGrace: 0, // seconds of belt damage immunity after a hit
  tickAcc: 0,
  frozen: false, // a staged ?shot= view renders but never runs
  announced: new Set(),
};

let lastNow = performance.now();
let ctx = fitCanvas(els.canvas).ctx;

window.addEventListener('resize', () => {
  const fit = fitCanvas(els.canvas);
  ctx = fit.ctx;
  state.viewW = fit.w;
  state.viewH = fit.h;
});
state.viewW = window.innerWidth;
state.viewH = window.innerHeight;

function announce(text) {
  els.status.textContent = text;
}

function showBodyCard(body) {
  state.selected = body;
  els.bodyName.textContent = body.name;
  els.bodyKind.textContent = body.kind;
  els.bodyBlurb.textContent = body.blurb;
  els.bodyStatus.textContent = body.scanned
    ? (body.deep && !body.deepScanned ? 'Charted — deep-scan available (+50 data)' : 'Charted ✓')
    : 'Uncharted — fly within range and press E to scan';
  els.bodyCard.hidden = false;
}

function hideBodyCard() {
  state.selected = null;
  els.bodyCard.hidden = true;
}

function logDiscovery(kind, body, deep) {
  const gain = deep ? SCAN.relicBonus : body.data;
  const entry = addDiscovery(
    log, state.time, state.solSeconds, kind,
    body.name, deep ? 'Relic recovered — an artefact older than the Reach.' : body.find, gain,
  );
  renderLog(log, els.logList, els.logEmpty);
  announce(`${body.name} charted. ${entry.detail}`);
  if (deep) playRelic(audio);
  else playDiscovery(audio);
}

function endMission(won, reason) {
  state.phase = won ? 'complete' : 'stranded';
  cancelScan(ship);
  els.scanLabel.hidden = true;
  const p = chartProgress(world);
  els.endKicker.textContent = won ? 'CHART COMPLETE' : 'MISSION LOST';
  els.endTitle.textContent = won ? 'The Ember Reach is charted' : 'The Kestrel is stranded';
  els.endText.textContent = won
    ? `Every world and wonder of the Reach is on the chart now, written in your log in your own hand. The Kestrel turns for home with a full hold of stories.`
    : reason;
  const score = log.data + (won ? Math.round(ship.fuel) : 0);
  els.endStats.innerHTML = '';
  const rows = [
    ['Sites charted', `${p.done} / ${p.total}`],
    ['Chart data', `${log.data}`],
    ['Relics recovered', `${log.relics}`],
    ['Fuel remaining', `${Math.round(ship.fuel)}`],
    ['Sols used', `${solLabel(state.time, state.solSeconds).sol} / ${WORLD.missionSols}`],
    ['Final score', `${score}`],
  ];
  for (const [k, v] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    els.endStats.append(dt, dd);
  }
  els.endScreen.hidden = false;
  announce(els.endTitle.textContent);
}

function launch() {
  if (state.phase !== 'title') return;
  state.phase = 'playing';
  state.focus = null;
  els.titleScreen.hidden = true;
  playLaunch(audio);
  announce('Launched. Fly to a world and press E to scan it.');
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    els.hint.textContent = 'Paused — press P to resume';
    announce('Paused.');
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    els.hint.textContent = 'WASD / arrows — thrust · Space — brake · Click — set course / select world · E — scan · P — pause · M — sound';
    announce('Resumed.');
  }
}

function tryScan() {
  if (state.phase !== 'playing' || ship.scan) return;
  const body = nearestBody(world, ship.x, ship.y, SCAN.range);
  if (!body) {
    announce('Nothing in scan range. Fly closer to a world.');
    return;
  }
  if (startScan(ship, body)) {
    ship.fuel = Math.max(0, ship.fuel - SCAN.scanFuelCost);
    showBodyCard(body);
    els.scanLabel.hidden = false;
  }
}

function handleAction(action) {
  if (action === 'launch') {
    if (state.phase === 'title') launch();
    else if (state.phase === 'complete' || state.phase === 'stranded') location.reload();
  } else if (action === 'scan') tryScan();
  else if (action === 'pause') togglePause();
  else if (action === 'mute') {
    audio.muted = !audio.muted;
    announce(audio.muted ? 'Sound off.' : 'Sound on.');
  } else if (action === 'escape') hideBodyCard();
}

bindInput(input, els.canvas, handleAction);
$('launchBtn').addEventListener('click', launch);
$('againBtn').addEventListener('click', () => location.reload());

function handleClick() {
  if (!input.click || state.phase !== 'playing') {
    input.click = null;
    return;
  }
  const cam = { x: 0, y: 0 };
  // Recompute the camera exactly as the renderer does.
  cam.x = Math.max(0, Math.min(WORLD.width - state.viewW, ship.x - state.viewW / 2));
  cam.y = Math.max(0, Math.min(WORLD.height - state.viewH, ship.y - state.viewH / 2));
  const worldPoint = screenToWorld(input.click, cam);
  input.click = null;
  const body = nearestBody(world, worldPoint.x, worldPoint.y, 30);
  if (body) {
    showBodyCard(body);
    if (Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius <= SCAN.range) tryScan();
    return;
  }
  ship.waypoint = worldPoint;
  ship.scan = null;
}

/** One fixed step of the mission: physics, scan, hazards, clock. */
function step(dt) {
  state.time += dt;
  updateWorld(world, state.time);

  const events = stepShip(ship, input, dt, world);
  for (const e of events) {
    if (e.type === 'out-of-fuel' && !state.announced.has('fuel')) {
      state.announced.add('fuel');
      addDiscovery(log, state.time, state.solSeconds, 'note', 'Fuel warning', 'Tanks dry. The Kestrel drifts — reach Harborlight or the mission ends.', 0);
      renderLog(log, els.logList, els.logEmpty);
    }
  }
  const docked = updateDocking(ship, world, dt);
  if (docked === 'docked') announce('Docked at Harborlight. Refuelling and repairs under way.');

  // Asteroid belt: fast rock is a hazard, slow rock is a slalom.
  state.beltGrace = Math.max(0, state.beltGrace - dt);
  if (inBelt(ship.x, ship.y) && state.beltGrace <= 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 150) {
      ship.hull = Math.max(0, ship.hull - 9);
      state.beltGrace = 1.2;
      playThud(audio);
      announce('Hull strike in the asteroid belt! Slow down in the rocks.');
      if (ship.hull <= 0) {
        endMission(false, 'The belt tore the hull open faster than Harborlight could ever patch it. The Kestrel’s chart ends in the rocks.');
        return;
      }
    }
  }

  // Scanning.
  if (ship.scan) {
    state.tickAcc += dt;
    if (state.tickAcc > 0.5) {
      state.tickAcc = 0;
      playScanTick(audio);
    }
    els.scanPct.textContent = `${Math.min(99, Math.floor((ship.scan.progress / ship.scan.needed) * 100))}%`;
    const result = stepScan(ship, dt);
    if (result && result.cancelled) {
      els.scanLabel.hidden = true;
      announce('Scan lost — you drifted out of range.');
    } else if (result && result.done) {
      els.scanLabel.hidden = true;
      const body = result.body;
      if (result.deep) {
        body.deepScanned = true;
        logDiscovery('deep', body, true);
      } else {
        body.scanned = true;
        logDiscovery('scan', body, false);
        showBodyCard(body);
      }
      const p = chartProgress(world);
      if (p.done === p.total) {
        endMission(true);
        return;
      }
    }
  } else {
    els.scanLabel.hidden = true;
  }

  // Stranded: no fuel and too far from home to drift there.
  if (ship.fuel <= 0 && !ship.docked) {
    const d = Math.hypot(ship.x - station.x, ship.y - station.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d > 200 && speed < 5) {
      endMission(false, 'The tanks ran dry far from Harborlight, and the drift died to nothing. The Kestrel waits in the dark for a rescue that never comes.');
      return;
    }
  }

  // The mission clock: twelve sols, then the window closes.
  if (state.time >= WORLD.missionSols * WORLD.solSeconds) {
    const p = chartProgress(world);
    if (p.done === p.total) endMission(true);
    else endMission(false, `Twelve sols are gone and the chart is only ${p.done} of ${p.total}. The Reach keeps the rest of its secrets — for now.`);
  }
}

/** Stage a deterministic view for screenshots, through the game's own code. */
function stageShot(name) {
  // Every shot starts from the launched, playing game.
  state.phase = 'playing';
  els.titleScreen.hidden = true;
  if (name === 'start') {
    state.phase = 'title';
    els.titleScreen.hidden = false;
    ship.x = station.x + 90;
    ship.y = station.y + 40;
    ship.heading = -Math.PI / 2;
    // Centre the title backdrop on the ember star, so the briefing opens over it.
    state.focus = { x: WORLD.starX, y: WORLD.starY - 60 };
    return;
  }
  if (name === 'survey') {
    state.time = 3 * WORLD.solSeconds + 22;
    updateWorld(world, state.time);
    const verdant = world.bodies.find((b) => b.id === 'verdant');
    const marrow = world.bodies.find((b) => b.id === 'marrow');
    const cinder = world.bodies.find((b) => b.id === 'cinder');
    for (const b of [cinder, marrow, verdant]) b.scanned = true;
    ship.x = verdant.x + 210;
    ship.y = verdant.y - 120;
    ship.vx = -46;
    ship.vy = 30;
    ship.heading = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 68;
    ship.waypoint = { x: verdant.x, y: verdant.y };
    addDiscovery(log, 0.4 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Cinder', BODIES.find((b) => b.id === 'cinder').find, 40);
    addDiscovery(log, 1.5 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Marrow', BODIES.find((b) => b.id === 'marrow').find, 50);
    addDiscovery(log, 2.6 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Verdant Prime', BODIES.find((b) => b.id === 'verdant').find, 60);
    log.data = 150;
    showBodyCard(verdant);
    return;
  }
  if (name === 'discovery') {
    state.time = 5 * WORLD.solSeconds + 40;
    updateWorld(world, state.time);
    const ids = ['cinder', 'marrow', 'verdant', 'pale', 'gyre', 'tessell'];
    for (const id of ids) world.bodies.find((b) => b.id === id).scanned = true;
    const tessell = world.bodies.find((b) => b.id === 'tessell');
    tessell.deepScanned = true;
    const spire = world.bodies.find((b) => b.id === 'spire');
    spire.scanned = true;
    ship.x = spire.x + 70;
    ship.y = spire.y - 46;
    ship.vx = 0;
    ship.vy = 0;
    ship.heading = Math.atan2(spire.y - ship.y, spire.x - ship.x);
    ship.fuel = 54;
    startScan(ship, spire); // deep scan: the Spire was surveyed, its relic is next
    if (ship.scan) ship.scan.progress = ship.scan.needed * 0.62;
    addDiscovery(log, 0.4 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Cinder', BODIES.find((b) => b.id === 'cinder').find, 40);
    addDiscovery(log, 1.5 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Marrow', BODIES.find((b) => b.id === 'marrow').find, 50);
    addDiscovery(log, 2.6 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Verdant Prime', BODIES.find((b) => b.id === 'verdant').find, 60);
    addDiscovery(log, 3.4 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Pale Sister', BODIES.find((b) => b.id === 'pale').find, 45);
    addDiscovery(log, 4.2 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Gyre', BODIES.find((b) => b.id === 'gyre').find, 70);
    addDiscovery(log, 4.8 * WORLD.solSeconds, WORLD.solSeconds, 'scan', 'Tessell Comet', BODIES.find((b) => b.id === 'tessell').find, 55);
    addDiscovery(log, 5.1 * WORLD.solSeconds, WORLD.solSeconds, 'deep', 'Tessell Comet', 'Relic recovered — an artefact older than the Reach.', 50);
    log.data = 370;
    log.relics = 1;
    showBodyCard(spire);
    els.scanLabel.hidden = false;
    els.scanPct.textContent = '62%';
    return;
  }
  if (name === 'finale') {
    state.time = 9 * WORLD.solSeconds + 12;
    updateWorld(world, state.time);
    for (const b of world.bodies) {
      b.scanned = true;
      if (b.deep) b.deepScanned = true;
    }
    const gyre = world.bodies.find((b) => b.id === 'gyre');
    ship.x = gyre.x + 260;
    ship.y = gyre.y - 160;
    ship.vx = -20;
    ship.vy = 12;
    ship.heading = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 41;
    const order = ['cinder', 'verdant', 'marrow', 'pale', 'tessell', 'spire', 'gyre', 'veil', 'nant', 'harborlight'];
    order.forEach((id, i) => {
      const def = BODIES.find((b) => b.id === id);
      addDiscovery(log, (0.4 + i * 0.8) * WORLD.solSeconds, WORLD.solSeconds, 'scan', def.name, def.find, def.data);
      if (def.deep) {
        addDiscovery(log, (0.7 + i * 0.8) * WORLD.solSeconds, WORLD.solSeconds, 'deep', def.name, 'Relic recovered — an artefact older than the Reach.', SCAN.relicBonus);
      }
    });
    log.data = 700;
    log.relics = 3;
    endMission(true);
  }
}

// A staged `?shot=` view is frozen: it renders but the mission does not run,
// so the screenshot is the same every time.
function freezeShot() {
  if (shot) state.frozen = true;
}

if (shot) {
  stageShot(shot);
  freezeShot();
}

renderLog(log, els.logList, els.logEmpty);
renderHud(state, els);

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (state.phase === 'playing' && !state.frozen) {
    handleClick();
    step(dt);
  }
  if (state.phase !== 'paused') {
    drawScene(ctx, state, state.time);
    drawMinimap(els.minimap, state);
    renderHud(state, els);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
