// Starlight Surveyor — the ship: Newtonian thrust, braking, autopilot course
// setting, docking, and the scan that charts a world.

import { SHIP, SCAN, WORLD } from './config.js';

/** A fresh ship, parked beside Harborlight Station at the mission's start. */
export function createShip(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    braking: false,
    waypoint: null, // {x, y} set by a mouse click, or null
    scan: null, // {body, progress, needed} while a scan is running
    docked: false,
    trail: [], // recent positions, for the engine glow
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

/**
 * Step the ship one frame. `input` holds the held keys; `dt` is seconds.
 * Returns events the main loop turns into log lines and sounds.
 */
export function stepShip(ship, input, dt, world) {
  const events = [];
  const wasThrusting = ship.thrusting;
  ship.thrusting = false;
  ship.braking = false;

  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Autopilot: steer gently toward the clicked waypoint until close.
  if (ship.waypoint && ax === 0 && ay === 0) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      ship.waypoint = null;
      events.push({ type: 'arrived' });
    } else {
      const slow = Math.min(1, d / 220);
      ax = (dx / d) * slow;
      ay = (dy / d) * slow;
    }
  }

  const mag = Math.hypot(ax, ay);
  if (mag > 0.01 && ship.fuel > 0) {
    ax /= Math.max(1, mag);
    ay /= Math.max(1, mag);
    ship.vx += ax * SHIP.thrust * dt;
    ship.vy += ay * SHIP.thrust * dt;
    ship.heading = Math.atan2(ship.vy, ship.vx);
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnThrust * dt);
    if (!wasThrusting) events.push({ type: 'thrust-start' });
  }

  if (input.brake) {
    ship.braking = true;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }

  // Gentle drag keeps drift readable instead of endless.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has edges; bounce softly off them.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Life support always sips fuel; an empty tank strands the ship.
  ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnIdle * dt);
  if (ship.fuel <= 0 && !ship.docked) events.push({ type: 'out-of-fuel' });

  // Engine trail for the renderer.
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();

  return events;
}

/** Docking: slow and close beside Harborlight refuels and repairs. */
export function updateDocking(ship, world, dt) {
  const station = world.bodies.find((b) => b.id === 'harborlight');
  if (!station) return false;
  const d = Math.hypot(ship.x - station.x, ship.y - station.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  const was = ship.docked;
  ship.docked = d < station.radius + 70 && speed < 60;
  if (ship.docked) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
    ship.hull = Math.min(SHIP.hullMax, ship.hull + SHIP.repairRate * dt);
    if (!was) return 'docked';
  }
  return false;
}

/** Begin a scan of `body`, if the ship is in range and the body still holds secrets. */
export function startScan(ship, body) {
  if (ship.scan) return false;
  const d = Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
  if (d > SCAN.range) return false;
  if (body.scanned && (!body.deep || body.deepScanned)) return false;
  const needed = body.deep && body.scanned ? SCAN.deepSeconds : SCAN.surveySeconds;
  ship.scan = { body, progress: 0, needed, deep: body.deep && body.scanned };
  return true;
}

/** Advance an open scan; returns the finished body when one completes. */
export function stepScan(ship, dt) {
  if (!ship.scan) return null;
  const { body } = ship.scan;
  const d = Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
  if (d > SCAN.range + 60) {
    ship.scan = null; // drifted out of range: the scan is lost
    return { cancelled: true, body };
  }
  ship.scan.progress += dt;
  if (ship.scan.progress >= ship.scan.needed) {
    const deep = ship.scan.deep;
    ship.scan = null;
    return { done: true, body, deep };
  }
  return null;
}

/** Cancel any open scan (player moved on, paused, or the game ended). */
export function cancelScan(ship) {
  ship.scan = null;
}
