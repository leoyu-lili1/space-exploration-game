// Headless playthrough test for Starlight Salvage (Node 22, no browser):
// an autopilot flies the real world logic to a win, then the loss and
// determinism paths are checked. Run: node test-playthrough.mjs
import { createRandom } from './game/src/random.js';
import { createWorld, EVENT_OVER, EVENT_WIN, resetWorld, stepWorld } from './game/src/world.js';
import { FUEL_DEPOT_PRICE, SCAN_RANGE, STEP } from './game/src/config.js';

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` -- ${detail}` : ''}`);
  if (!ok) failures.push(name);
}
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// How a careful pilot flies: burn toward a speed that shrinks as the
// target gets close, then coast while the velocity is near it, then burn
// again only to brake or correct. The dead zone is what keeps the fuel
// for the route instead of spending it on corrections. Returns a thrust
// vector in -1..1 and whether to scan/dock this step.
function autopilot(state) {
  const ship = state.ship;
  let target = null;
  let mode = 'planet';
  if (state.charts >= 6) {
    target = { x: state.home.x, y: state.home.y };
    mode = 'home';
  } else if (state.fuel < 50) {
    const stocked = state.depots.filter((d) => d.stock > 0 && state.credits >= FUEL_DEPOT_PRICE);
    if (stocked.length) {
      stocked.sort((a, b) => dist(ship.x, ship.y, a.x, a.y) - dist(ship.x, ship.y, b.x, b.y));
      target = stocked[0];
      mode = 'depot';
    }
  }
  if (!target) {
    const remaining = state.planets.filter((p) => !p.charted);
    remaining.sort((a, b) => dist(ship.x, ship.y, a.x, a.y) - dist(ship.x, ship.y, b.x, b.y));
    target = remaining[0];
  }
  if (state.hull < 35 && mode !== 'home' && state.charts < 6) {
    target = { x: state.home.x, y: state.home.y };
    mode = 'repair';
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const desiredSpeed = Math.min(200, d * 0.35);
  const wantVx = (dx / d) * desiredSpeed;
  const wantVy = (dy / d) * desiredSpeed;
  const ex = wantVx - ship.vx;
  const ey = wantVy - ship.vy;
  const error = Math.hypot(ex, ey);
  let tx = 0;
  let ty = 0;
  if (error > 25) {
    tx = ex / error;
    ty = ey / error;
  }
  let scan = false;
  if (mode === 'planet') {
    const p = target;
    if (!p.scanned && dist(ship.x, ship.y, p.x, p.y) < SCAN_RANGE + p.size) scan = true;
  }
  const dock = mode === 'depot' || mode === 'repair' || mode === 'home';
  return { thrust: { x: tx, y: ty }, scan, dock };
}

function playthrough(seed) {
  const world = createWorld(createRandom(seed));
  const state = world.state;
  check(`seed ${seed}: planets start on their orbits, not on the star`, state.planets.every((p) => dist(p.x, p.y, 0, 0) > 200));
  check(`seed ${seed}: ship starts at Home Station`, dist(state.ship.x, state.ship.y, state.home.x, state.home.y) < 1);
  let steps = 0;
  let events = 0;
  let scannedOnce = false;
  while (steps < 30000) {
    const action = autopilot(state);
    events = stepWorld(world, action.thrust, action.scan, action.dock);
    if (state.planets.some((p) => p.scanned)) scannedOnce = true;
    steps += 1;
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break;
  }
  check(`seed ${seed}: autopilot wins`, Boolean(events & EVENT_WIN), `steps ${steps} (${(steps * STEP).toFixed(0)}s) charts ${state.charts}/6 score ${state.score} fuel ${state.fuel.toFixed(0)} hull ${state.hull.toFixed(0)} credits ${state.credits} over: ${state.overReason}`);
  check(`seed ${seed}: a scan happened on the way`, scannedOnce);
  check(`seed ${seed}: cargo was sold at home`, state.credits > 25, `credits ${state.credits}`);
  return events & EVENT_WIN;
}

function lossPath() {
  const world = createWorld(createRandom(7));
  const state = world.state;
  // Adrift mid-system, far from Home Station and both depots.
  state.ship.x = 0;
  state.ship.y = 500;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.fuel = 0;
  const events = stepWorld(world, { x: 0, y: 0 }, false, false);
  check('out of fuel, adrift: mission ends', Boolean(events & EVENT_OVER) && state.overReason.includes('Out of fuel'), state.overReason);
}

function determinism() {
  const run = () => {
    const world = createWorld(createRandom(11));
    for (let i = 0; i < 600; i++) stepWorld(world, { x: 0.6, y: 0.4 }, i === 300, false);
    const s = world.state;
    return JSON.stringify([s.ship.x.toFixed(4), s.ship.y.toFixed(4), s.fuel.toFixed(4), s.planets.map((p) => p.x.toFixed(2))]);
  };
  check('same seed + same inputs: same world', run() === run());
}

function resetWorks() {
  const world = createWorld(createRandom(7));
  for (let i = 0; i < 120; i++) stepWorld(world, { x: 1, y: 0 }, false, false);
  resetWorld(world);
  check('reset restores a fresh world', world.state.time === 0 && world.state.fuel === 100 && world.state.charts === 0 && world.state.planets.every((p) => !p.charted));
}

playthrough(7);
playthrough(21);
lossPath();
determinism();
resetWorks();

console.log();
if (failures.length) {
  console.log(`${failures.length} check(s) failed: ${failures.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log('All playthrough checks passed.');
}
