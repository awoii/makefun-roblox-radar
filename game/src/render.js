// Starlight Surveyor — drawing the Reach: starfield, nebulae, the ember
// star, planets with their own faces, the ship, and the star-chart minimap.

import { WORLD, BELT, STAR } from './config.js';
import { starInfo } from './world.js';

const NEBULA_COLORS = [
  'rgba(80, 140, 190, 0.10)',
  'rgba(120, 90, 180, 0.09)',
  'rgba(70, 170, 130, 0.08)',
  'rgba(190, 110, 90, 0.08)',
];

/** Size the canvas to its window, keeping the drawing crisp. */
export function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/** Camera: follow the ship, clamped to the world's edges. */
export function cameraFor(ship, viewW, viewH) {
  return {
    x: Math.max(0, Math.min(WORLD.width - viewW, ship.x - viewW / 2)),
    y: Math.max(0, Math.min(WORLD.height - viewH, ship.y - viewH / 2)),
  };
}

function drawNebulae(ctx, world, cam) {
  world.nebulae.forEach((n, i) => {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -n.radius || x > ctx.canvas.width + n.radius || y < -n.radius || y > ctx.canvas.height + n.radius) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.radius);
    g.addColorStop(0, NEBULA_COLORS[Math.floor(n.hue * NEBULA_COLORS.length)]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, n.radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawStars(ctx, world, cam, t) {
  for (const s of world.stars) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < 0 || x > ctx.canvas.width || y < 0 || y > ctx.canvas.height) continue;
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawEmberStar(ctx, cam, t) {
  const star = starInfo();
  const x = star.x - cam.x;
  const y = star.y - cam.y;
  const pulse = 1 + 0.02 * Math.sin(t * 0.8);
  const g = ctx.createRadialGradient(x, y, 0, x, y, star.radius * 3.2 * pulse);
  g.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
  g.addColorStop(0.35, 'rgba(255, 150, 60, 0.18)');
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, star.radius * 3.2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(x, y, 0, x, y, star.radius);
  core.addColorStop(0, STAR.core);
  core.addColorStop(0.7, STAR.color);
  core.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 168, 0.9)';
  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER', x, y + star.radius + 20);
}

function drawBelt(ctx, world, cam) {
  ctx.save();
  ctx.translate(WORLD.starX - cam.x, WORLD.starY - cam.y);
  ctx.strokeStyle = 'rgba(180, 160, 130, 0.16)';
  ctx.lineWidth = BELT.width;
  ctx.beginPath();
  ctx.arc(0, 0, BELT.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(190, 175, 150, 0.75)';
  for (const rock of world.beltRocks) {
    const x = Math.cos(rock.angle) * rock.radius;
    const y = Math.sin(rock.angle) * rock.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.spin);
    ctx.fillRect(-rock.size / 2, -rock.size / 2, rock.size, rock.size * 0.7);
    ctx.restore();
  }
  ctx.restore();
}

function drawBody(ctx, body, cam, t, selected) {
  const x = body.x - cam.x;
  const y = body.y - cam.y;
  if (x < -160 || x > ctx.canvas.width + 160 || y < -160 || y > ctx.canvas.height + 160) return;
  const r = body.radius;

  // Soft halo so small worlds read at a glance.
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
  halo.addColorStop(0, 'rgba(255,255,255,0.10)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // The world's face: lit side, dark side, and a few surface marks.
  const lit = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.15);
  lit.addColorStop(0, body.color);
  lit.addColorStop(0.75, body.dark);
  lit.addColorStop(1, '#0a0d12');
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (body.id === 'gyre') {
    ctx.strokeStyle = 'rgba(232, 210, 160, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (body.id === 'verdant') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.45, 0.6, 2.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y + r * 0.25, r * 0.3, 2.2, 4.4);
    ctx.stroke();
  }
  if (body.id === 'pale' || body.id === 'nant') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.2);
    ctx.lineTo(x - r * 0.1, y + r * 0.3);
    ctx.lineTo(x + r * 0.5, y - r * 0.1);
    ctx.stroke();
  }
  if (body.id === 'tessell') {
    const tail = ctx.createLinearGradient(x, y, x - r * 6, y + r * 2);
    tail.addColorStop(0, 'rgba(168, 216, 255, 0.5)');
    tail.addColorStop(1, 'rgba(168, 216, 255, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.5);
    ctx.lineTo(x - r * 6, y + r * 1.6);
    ctx.lineTo(x, y + r * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  if (body.id === 'harborlight') {
    ctx.strokeStyle = '#ffd479';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - r * 0.7, y - r * 0.35, r * 1.4, r * 0.7);
    ctx.beginPath();
    ctx.moveTo(x - r * 1.5, y);
    ctx.lineTo(x + r * 1.5, y);
    ctx.stroke();
  }
  if (body.id === 'spire') {
    ctx.strokeStyle = '#c9a7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.4);
    ctx.lineTo(x, y + r * 1.4);
    ctx.moveTo(x - r * 0.8, y - r * 0.7);
    ctx.lineTo(x + r * 0.8, y - r * 0.7);
    ctx.moveTo(x - r * 0.8, y + r * 0.7);
    ctx.lineTo(x + r * 0.8, y + r * 0.7);
    ctx.stroke();
  }

  // Name tag, and a tick once charted.
  ctx.fillStyle = body.scanned ? '#9fe8b0' : '#dcefe2';
  ctx.font = `${body.scanned ? '700' : '600'} 13px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${body.scanned ? '✓ ' : ''}${body.name}`, x, y + r + 20);
  if (body.deep && !body.deepScanned) {
    ctx.fillStyle = '#ffd479';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText('deep-scan available', x, y + r + 36);
  }

  if (selected === body) {
    ctx.strokeStyle = '#9fe8b0';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r + 12 + 2 * Math.sin(t * 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawShip(ctx, ship, cam, t) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  // Engine trail.
  ctx.strokeStyle = 'rgba(159, 232, 176, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ship.trail.forEach((p, i) => {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  // Exhaust flame while thrusting.
  if (ship.thrusting) {
    const back = ship.heading + Math.PI;
    const fx = x + Math.cos(back) * 16;
    const fy = y + Math.sin(back) * 16;
    const flick = 10 + Math.random() * 8;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, flick * 1.6);
    g.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx, fy, flick * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The Kestrel: a slim surveyor with green running lights.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.heading);
  ctx.fillStyle = '#e8f4ec';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c6b3c';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fe8b0';
  ctx.beginPath();
  ctx.arc(-8, -7, 1.8, 0, Math.PI * 2);
  ctx.arc(-8, 7, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Waypoint marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - cam.x;
    const wy = ship.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(159, 232, 176, 0.8)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#9fe8b0';
    ctx.beginPath();
    ctx.arc(wx, wy, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan ring while a scan runs.
  if (ship.scan) {
    const p = ship.scan.progress / ship.scan.needed;
    ctx.strokeStyle = '#ffd479';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }
}

/** Draw the whole scene for mission time `t`. */
export function drawScene(ctx, state, t) {
  const { world, ship, viewW, viewH } = state;
  const focus = state.focus || ship;
  const cam = cameraFor(focus, viewW, viewH);
  ctx.fillStyle = '#04070a';
  ctx.fillRect(0, 0, viewW, viewH);
  drawNebulae(ctx, world, cam);
  drawStars(ctx, world, cam, t);
  drawBelt(ctx, world, cam);
  drawEmberStar(ctx, cam, t);
  for (const body of world.bodies) drawBody(ctx, body, cam, t, state.selected);
  drawShip(ctx, ship, cam, t);
  return cam;
}

/** Draw the star-chart minimap: the whole Reach at a glance. */
export function drawMinimap(canvas, state) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(4, 8, 10, 0.9)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(WORLD.starX * sx, WORLD.starY * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 160, 130, 0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(WORLD.starX * sx, WORLD.starY * sy, BELT.radius * sx, 0, Math.PI * 2);
  ctx.stroke();
  for (const body of state.world.bodies) {
    ctx.fillStyle = body.scanned ? '#9fe8b0' : body.color;
    ctx.beginPath();
    ctx.arc(body.x * sx, body.y * sy, body.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const ship = state.ship;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9fe8b0';
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}
