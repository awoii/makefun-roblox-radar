// Starlight Surveyor — the world: body positions, the asteroid belt, the
// starfield, and the ship's place in it. Positions are pure functions of the
// mission clock, so a screenshot can be staged at any sol exactly.

import { BODIES, BELT, DRIFTERS, STAR, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

/** Build the Reach: bodies with live positions, belt rocks, background stars. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const bodies = BODIES.map((def) => ({
    ...def,
    scanned: false,
    deepScanned: false,
    x: 0,
    y: 0,
  }));
  const beltRocks = [];
  for (let i = 0; i < BELT.rocks; i++) {
    const a = rng() * Math.PI * 2;
    const r = BELT.radius + range(rng, -BELT.width / 2, BELT.width / 2);
    beltRocks.push({
      angle: a,
      radius: r,
      size: range(rng, 3, 9),
      spin: range(rng, 0, Math.PI * 2),
      spinSpeed: range(rng, -0.4, 0.4),
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: range(rng, 200, WORLD.width - 200),
      y: range(rng, 200, WORLD.height - 200),
      radius: range(rng, 260, 520),
      hue: rng(),
    });
  }
  return { bodies, beltRocks, stars, nebulae, seed };
}

/** Where a body is at mission time `t` seconds. Planets orbit; wonders drift. */
export function bodyPosition(body, t) {
  if (body.orbit === 0) {
    const home = DRIFTERS[body.id];
    if (body.id === 'tessell') {
      // The comet drifts slowly across the Reach.
      return { x: home.x + Math.sin(t * 0.008) * 140, y: home.y + Math.cos(t * 0.006) * 90 };
    }
    return { x: home.x, y: home.y };
  }
  const a = body.angle + body.speed * (t / WORLD.solSeconds);
  return {
    x: WORLD.starX + Math.cos(a) * body.orbit,
    y: WORLD.starY + Math.sin(a) * body.orbit,
  };
}

/** Refresh every body's cached x/y for mission time `t`. */
export function updateWorld(world, t) {
  for (const body of world.bodies) {
    const p = bodyPosition(body, t);
    body.x = p.x;
    body.y = p.y;
  }
  for (const rock of world.beltRocks) {
    rock.spin += rock.spinSpeed * 0.016;
  }
}

/** The body nearest a point, within `maxDist` px of its edge, or null. */
export function nearestBody(world, x, y, maxDist) {
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < maxDist && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/** Is a point inside the asteroid belt's rocky ring? */
export function inBelt(x, y) {
  const d = Math.hypot(x - WORLD.starX, y - WORLD.starY);
  return Math.abs(d - BELT.radius) < BELT.width / 2;
}

/** Distance from the ember star. */
export function distanceFromStar(x, y) {
  return Math.hypot(x - WORLD.starX, y - WORLD.starY);
}

export function starInfo() {
  return { ...STAR, x: WORLD.starX, y: WORLD.starY };
}
