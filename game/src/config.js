// Starlight Surveyor — tuning constants and the bodies of the Ember Reach.
// Every name, colour and story beat here is original to this game.

export const WORLD = {
  width: 3400,
  height: 2400,
  starX: 1700,
  starY: 1200,
  solSeconds: 60, // one sol of mission time, in real seconds
  missionSols: 12,
  seed: 7,
};

export const SHIP = {
  thrust: 170, // px per second squared
  maxSpeed: 300,
  drag: 0.10, // per second, gentle drift
  brake: 260,
  radius: 13,
  fuelBurnThrust: 1.5, // per second while thrusting
  fuelBurnIdle: 0.12, // per second of life support
  scanFuelCost: 5,
  refuelRate: 30, // per second while docked at Harborlight
  repairRate: 6, // hull per second while docked
  hullMax: 100,
  fuelMax: 100,
};

export const SCAN = {
  range: 120, // px from a body's edge
  surveySeconds: 2.5,
  deepSeconds: 4.5,
  relicBonus: 50,
};

// The ten chartable sites: seven planets on fixed orbits, two drifting wonders
// and one derelict station. `orbit` is px from the ember star; `speed` is
// radians per sol. Angles are the starting bearing at Sol 1.
export const BODIES = [
  {
    id: 'cinder', name: 'Cinder', kind: 'Scorched rock world',
    color: '#e07840', dark: '#7a3416', radius: 30, orbit: 260, speed: 0.55, angle: 0.6,
    data: 40, blurb: 'A world baked black by the ember star. Glass deserts glitter where lava seas once ran.',
    find: 'Glass deserts and frozen lava seas — a world that burned and cooled.',
  },
  {
    id: 'verdant', name: 'Verdant Prime', kind: 'Garden world',
    color: '#7ed491', dark: '#2c6b3c', radius: 46, orbit: 430, speed: 0.34, angle: 2.4,
    data: 60, blurb: 'Soft green continents under white cloud braids. Something down there sings at dusk.',
    find: 'Green continents and cloud braids — the first living world on the chart.',
  },
  {
    id: 'tessell', name: 'Tessell Comet', kind: 'Wandering comet',
    color: '#a8d8ff', dark: '#3d6a94', radius: 16, orbit: 0, speed: 0, angle: 0,
    data: 55, deep: true, blurb: 'A bright traveller with a tail of ice. Its heart is older than the Reach itself.',
    find: 'Ancient ice in the comet’s heart — older than the Reach itself.',
  },
  {
    id: 'harborlight', name: 'Harborlight Station', kind: 'Home station — refuel here',
    color: '#ffd479', dark: '#8a6a1d', radius: 24, orbit: 560, speed: 0.22, angle: 4.4,
    data: 25, blurb: 'Your harbour among the stars. Dock close and slow to refuel and patch the hull.',
    find: 'Harborlight Station — home, fuel and repairs.',
  },
  {
    id: 'marrow', name: 'Marrow', kind: 'Rust-red desert world',
    color: '#d95f4b', dark: '#7c2a1e', radius: 38, orbit: 640, speed: 0.26, angle: 1.1,
    data: 50, blurb: 'Canyons deep enough to lose a city in. The wind here carves stone into arches.',
    find: 'Canyon arches carved by wind on rust-red Marrow.',
  },
  {
    id: 'pale', name: 'Pale Sister', kind: 'Ice moon',
    color: '#dceef5', dark: '#6d8a99', radius: 22, orbit: 760, speed: 0.30, angle: 5.3,
    data: 45, blurb: 'A bright moon of cracked ice. Under the shell, a dark ocean keeps its own slow weather.',
    find: 'A hidden ocean under the Pale Sister’s cracked ice.',
  },
  {
    id: 'spire', name: 'Hollow Spire', kind: 'Derelict station — anomaly',
    color: '#c9a7ff', dark: '#5a3d8a', radius: 20, orbit: 0, speed: 0, angle: 0,
    data: 80, deep: true, blurb: 'A station no one built — or no one admits to. Its lights still answer a scan.',
    find: 'The Hollow Spire answers a scan — a station no one admits building.',
  },
  {
    id: 'gyre', name: 'Gyre', kind: 'Ringed gas giant',
    color: '#e8c07a', dark: '#8a6a34', radius: 72, orbit: 980, speed: 0.15, angle: 3.3,
    data: 70, blurb: 'A banded giant wearing a ring of ice and stone. Storms the size of moons roll across it.',
    find: 'Storms the size of moons rolling across ringed Gyre.',
  },
  {
    id: 'veil', name: 'Veil Nebula Shelf', kind: 'Nebula shelf — anomaly',
    color: '#7fe0d4', dark: '#2c6b62', radius: 26, orbit: 0, speed: 0, angle: 0,
    data: 65, deep: true, blurb: 'A shelf of glowing gas, thick as fog. Something inside it hums at a low frequency.',
    find: 'A low hum inside the Veil’s glowing shelf — something is in there.',
  },
  {
    id: 'nant', name: 'Nantucket Deep', kind: 'Far ice world',
    color: '#9fb8e8', dark: '#44597e', radius: 34, orbit: 1240, speed: 0.11, angle: 0.2,
    data: 60, blurb: 'The farthest world, cold and blue and quiet. Its night side glows faintly green.',
    find: 'A faint green glow on the night side of far Nantucket Deep.',
  },
];

// The asteroid belt: a ring of drifting rock between Marrow and Gyre.
export const BELT = { radius: 860, width: 90, rocks: 90, damageSpeed: 150 };

// Fixed placement for the drifting wonders (world coords, not orbits).
export const DRIFTERS = {
  tessell: { x: 2350, y: 620 },
  spire: { x: 820, y: 1780 },
  veil: { x: 2620, y: 1850 },
};

export const STAR = { name: 'Ember', radius: 110, color: '#ffb347', core: '#ffe9a8' };
