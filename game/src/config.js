// Starlight Salvage: every tunable number in one place.
// The game is a 2D canvas space exploration game: fly a salvage ship
// across a seeded star system, scan and chart six planets, manage fuel
// and hull, and bring all six Star Charts home to the station.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const STEP = 1 / 60;
export const BEST_KEY = 'starlight-salvage-best';

// Ship handling: thrust you can feel, drift you must plan around.
// Drag is light on purpose: coasting is nearly free, so a burn, a coast
// and a braking burn is how a long route is flown, and fuel is spent on
// decisions, not on fighting the ship.
export const THRUST = 240;
export const DRAG = 0.08;
export const MAX_SPEED = 320;
export const SHIP_RADIUS = 14;

// Fuel: thrust burns it, coasting is free, so every route is a decision.
export const FUEL_MAX = 100;
export const FUEL_BURN_PER_SECOND = 5;
export const FUEL_SCAN_COST = 2;
export const FUEL_DEPOT_PRICE = 10;
export const FUEL_DEPOT_AMOUNT = 45;

// Hull and hazards.
export const HULL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 12;
export const FLARE_DAMAGE_PER_SECOND = 9;
export const FLARE_RADIUS = 150;
export const REPAIR_PRICE = 15;
export const REPAIR_AMOUNT = 40;

// Economy: salvage sold at Home Station, charts are the real prize.
export const CHART_VALUE = 1000;
export const CARGO_VALUES = { metal: 40, crystal: 90, data: 140 };
export const SCAN_RANGE = 170;
export const DOCK_RANGE = 64;
export const CHART_COUNT = 6;

// The six worlds. Each has a resource worth hauling and a Star Chart
// worth bringing home. Names, colours and orbits are original.
export const PLANETS = [
  { name: 'Verdant Prime', color: '#4ade80', orbit: 240, size: 34, resource: 'crystal', speed: 0.021, phase: 0.0 },
  { name: 'Ember Forge', color: '#f97316', orbit: 340, size: 30, resource: 'metal', speed: -0.016, phase: 1.1 },
  { name: 'Tide Hollow', color: '#38bdf8', orbit: 450, size: 38, resource: 'data', speed: 0.012, phase: 2.2 },
  { name: 'Dusthaven', color: '#eab308', orbit: 560, size: 28, resource: 'metal', speed: -0.010, phase: 3.0 },
  { name: 'Frostveil', color: '#a5f3fc', orbit: 680, size: 32, resource: 'crystal', speed: 0.008, phase: 4.1 },
  { name: 'The Long Dark', color: '#c084fc', orbit: 800, size: 26, resource: 'data', speed: -0.006, phase: 5.2 },
];

export const STAR = { name: 'Halcyon', color: '#fde68a', radius: 58 };
export const WORLD_RADIUS = 980;
