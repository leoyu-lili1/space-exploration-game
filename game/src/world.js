// The star system: what exists, how it moves, and what happens when the
// ship meets it. Planets orbit the star, asteroids drift in two belts,
// fuel depots sit near the inner planets, and Home Station waits at the
// edge of the system for the charts to come home.
import {
  ASTEROID_HIT_DAMAGE, CARGO_VALUES, CHART_COUNT, CHART_VALUE, DOCK_RANGE,
  DRAG, FLARE_DAMAGE_PER_SECOND, FLARE_RADIUS, FUEL_BURN_PER_SECOND,
  FUEL_DEPOT_AMOUNT, FUEL_DEPOT_PRICE, FUEL_MAX, FUEL_SCAN_COST, HULL_MAX,
  MAX_SPEED, PLANETS, REPAIR_AMOUNT, REPAIR_PRICE, SCAN_RANGE, SHIP_RADIUS,
  STAR, STEP, THRUST, WORLD_RADIUS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SCAN = 1;
export const EVENT_CHART = 2;
export const EVENT_HIT = 4;
export const EVENT_DOCK = 8;
export const EVENT_FUEL = 16;
export const EVENT_WIN = 32;
export const EVENT_OVER = 64;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makePlanet(def, index, random) {
  return {
    index,
    name: def.name,
    color: def.color,
    orbit: def.orbit,
    size: def.size,
    resource: def.resource,
    speed: def.speed,
    angle: def.phase,
    x: 0,
    y: 0,
    scanned: false,
    charted: false,
    cargo: random.int(2, 4),
    surveyed: false,
  };
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    credits: 25,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    charts: 0,
    cargo: { metal: 0, crystal: 0, data: 0 },
    ship: { x: -WORLD_RADIUS + 90, y: 0, vx: 0, vy: 0, angle: 0 },
    planets: PLANETS.map((def, i) => makePlanet(def, i, random)),
    asteroids: [],
    depots: [],
    log: [],
    won: false,
    over: false,
    overReason: '',
    scanTarget: -1,
    navTarget: -1,
    flareAt: 0,
  };
  // Two asteroid belts: one between the inner and outer planets, one far out.
  for (let i = 0; i < 26; i++) {
    const belt = i < 16 ? 1 : 2;
    const radius = belt === 1 ? random.range(390, 500) : random.range(720, 880);
    const angle = random.range(0, Math.PI * 2);
    state.asteroids.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      vx: random.range(-14, 14),
      vy: random.range(-14, 14),
      size: random.range(9, 20),
      spin: random.range(-1, 1),
      rot: random.range(0, Math.PI * 2),
    });
  }
  // Fuel depots: one near Ember Forge, one near Frostveil, far from home.
  state.depots = [
    { name: 'Depot Kestrel', x: 300, y: -190, stock: 3 },
    { name: 'Depot Lantern', x: -620, y: 330, stock: 3 },
  ];
  state.home = { name: 'Home Station', x: -WORLD_RADIUS + 90, y: 0, size: 30 };
  state.stars = [];
  for (let i = 0; i < 220; i++) {
    state.stars.push({
      x: random.range(-WORLD_RADIUS, WORLD_RADIUS),
      y: random.range(-WORLD_RADIUS, WORLD_RADIUS),
      size: random.range(0.6, 2.2),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  // Planets start on their orbits, not piled on the star: their x/y are
  // only recomputed inside a step, so a fresh world needs one placement.
  updatePlanetPositions(state);
  return { state, random };
}

export function resetWorld(world) {
  const fresh = createWorld(world.random);
  Object.assign(world.state, fresh.state);
  world.state.planets = fresh.state.planets;
  world.state.asteroids = fresh.state.asteroids;
  world.state.depots = fresh.state.depots;
  world.state.stars = fresh.state.stars;
  world.state.home = fresh.state.home;
}

function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

function planetPosition(planet, time) {
  const angle = planet.angle + planet.speed * time;
  return { x: Math.cos(angle) * planet.orbit, y: Math.sin(angle) * planet.orbit };
}

export function updatePlanetPositions(state) {
  for (const planet of state.planets) {
    const pos = planetPosition(planet, state.time);
    planet.x = pos.x;
    planet.y = pos.y;
  }
}

// One fixed step. `thrust` is {x, y} in -1..1, `scan` and `dock` are
// one-shot actions. Returns an event bitmask for sounds and announcements.
export function stepWorld(world, thrust, scan, dock) {
  const state = world.state;
  if (state.won || state.over) return EVENT_NONE;
  let events = EVENT_NONE;
  state.time += STEP;
  updatePlanetPositions(state);
  const ship = state.ship;

  // Thrust: burns fuel, builds velocity, and the ship keeps drifting.
  const mag = Math.hypot(thrust.x, thrust.y);
  if (mag > 0.01 && state.fuel > 0) {
    const nx = thrust.x / Math.max(mag, 1);
    const ny = thrust.y / Math.max(mag, 1);
    ship.vx += nx * THRUST * STEP;
    ship.vy += ny * THRUST * STEP;
    ship.angle = Math.atan2(ny, nx);
    state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SECOND * STEP);
  }
  const drag = Math.exp(-DRAG * STEP);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * STEP;
  ship.y += ship.vy * STEP;

  // The star's flare: flying too close to Halcyon scorches the hull.
  if (distance(ship.x, ship.y, 0, 0) < STAR.radius + FLARE_RADIUS) {
    state.hull -= FLARE_DAMAGE_PER_SECOND * STEP;
    state.flareAt = state.time;
    if (state.hull <= 0) {
      state.hull = 0;
      state.over = true;
      state.overReason = 'Hull burned away in Halcyon\u2019s flare.';
      addLog(state, 'Flare warning: hull failing!');
      return EVENT_OVER;
    }
  }

  // Asteroids drift and hurt when they hit.
  for (const rock of state.asteroids) {
    rock.x += rock.vx * STEP;
    rock.y += rock.vy * STEP;
    rock.rot += rock.spin * STEP;
    if (distance(rock.x, rock.y, 0, 0) > WORLD_RADIUS + 60) {
      rock.x *= -0.95;
      rock.y *= -0.95;
    }
    if (distance(ship.x, ship.y, rock.x, rock.y) < rock.size + SHIP_RADIUS - 4) {
      state.hull -= ASTEROID_HIT_DAMAGE;
      events |= EVENT_HIT;
      addLog(state, `Asteroid impact! Hull -${ASTEROID_HIT_DAMAGE}.`);
      // Shove the ship clear so one rock cannot hit twice in a row.
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      ship.x = rock.x + (dx / d) * (rock.size + SHIP_RADIUS + 6);
      ship.y = rock.y + (dy / d) * (rock.size + SHIP_RADIUS + 6);
      ship.vx = (dx / d) * 90;
      ship.vy = (dy / d) * 90;
      if (state.hull <= 0) {
        state.hull = 0;
        state.over = true;
        state.overReason = 'The ship broke apart in the asteroid belt.';
        return EVENT_OVER;
      }
      break;
    }
  }

  // Scan: learn a nearby planet's resource and mark it surveyed.
  if (scan && state.fuel >= FUEL_SCAN_COST) {
    let best = -1;
    let bestDistance = SCAN_RANGE;
    state.planets.forEach((planet, i) => {
      const d = distance(ship.x, ship.y, planet.x, planet.y);
      if (d < bestDistance + planet.size) {
        bestDistance = d;
        best = i;
      }
    });
    if (best >= 0) {
      const planet = state.planets[best];
      state.scanTarget = best;
      // A scan costs fuel only when it reveals a planet for the first
      // time. Holding the scan key over a surveyed planet must not drain
      // the tank two fuel a frame: re-reading what you already know is free.
      if (!planet.scanned) {
        state.fuel -= FUEL_SCAN_COST;
        planet.scanned = true;
        events |= EVENT_SCAN;
        addLog(state, `Scanned ${planet.name}: rich ${planet.resource} fields.`);
      }
    }
  }

  // Docking at a planet: recover its Star Chart and load its cargo.
  for (const planet of state.planets) {
    if (distance(ship.x, ship.y, planet.x, planet.y) < planet.size + DOCK_RANGE) {
      if (!planet.charted) {
        planet.charted = true;
        state.charts += 1;
        state.score += CHART_VALUE;
        state.cargo[planet.resource] += planet.cargo;
        events |= EVENT_CHART;
        addLog(state, `Chart recovered: ${planet.name} (${state.charts}/${CHART_COUNT}). +${planet.cargo} ${planet.resource}.`);
        if (state.charts >= CHART_COUNT) {
          addLog(state, 'All charts found. Bring them home to Halcyon Station!');
        }
      }
    }
  }

  // Docking at a fuel depot: buy fuel, and repair the hull while docked.
  for (const depot of state.depots) {
    if (distance(ship.x, ship.y, depot.x, depot.y) < DOCK_RANGE && depot.stock > 0) {
      if (dock && state.credits >= FUEL_DEPOT_PRICE && state.fuel < FUEL_MAX) {
        depot.stock -= 1;
        state.credits -= FUEL_DEPOT_PRICE;
        state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_DEPOT_AMOUNT);
        events |= EVENT_FUEL;
        addLog(state, `${depot.name}: refuelled +${FUEL_DEPOT_AMOUNT}. ${depot.stock} tanks left.`);
      }
    }
  }

  // Home Station: sell cargo, repair, and win when all charts are aboard.
  if (distance(ship.x, ship.y, state.home.x, state.home.y) < state.home.size + DOCK_RANGE) {
    let sold = 0;
    for (const kind of Object.keys(state.cargo)) {
      sold += state.cargo[kind] * CARGO_VALUES[kind];
      state.cargo[kind] = 0;
    }
    if (sold > 0) {
      state.credits += sold;
      state.score += sold;
      events |= EVENT_DOCK;
      addLog(state, `Cargo sold at Home Station: +${sold} credits.`);
    }
    if (dock && state.credits >= REPAIR_PRICE && state.hull < HULL_MAX) {
      state.credits -= REPAIR_PRICE;
      state.hull = Math.min(HULL_MAX, state.hull + REPAIR_AMOUNT);
      events |= EVENT_DOCK;
      addLog(state, `Hull repaired +${REPAIR_AMOUNT}.`);
    }
    if (state.charts >= CHART_COUNT) {
      state.won = true;
      const timeBonus = Math.max(0, 3600 - Math.floor(state.time * 10));
      state.score += timeBonus;
      addLog(state, `All six charts delivered home. Mission complete!`);
      return events | EVENT_WIN;
    }
  }

  // Out of fuel, adrift, nowhere to dock: the mission ends.
  if (state.fuel <= 0 && speed < 4) {
    const nearHelp =
      distance(ship.x, ship.y, state.home.x, state.home.y) < state.home.size + DOCK_RANGE ||
      state.depots.some((d) => distance(ship.x, ship.y, d.x, d.y) < DOCK_RANGE);
    if (!nearHelp) {
      state.over = true;
      state.overReason = 'Out of fuel, adrift between the stars.';
      return EVENT_OVER;
    }
  }

  // Beyond the map edge the ship is turned back, gently.
  const edge = distance(ship.x, ship.y, 0, 0);
  if (edge > WORLD_RADIUS) {
    ship.x *= WORLD_RADIUS / edge;
    ship.y *= WORLD_RADIUS / edge;
    ship.vx *= -0.3;
    ship.vy *= -0.3;
  }
  return events;
}

export function nearestPlanet(state) {
  let best = -1;
  let bestDistance = Infinity;
  state.planets.forEach((planet, i) => {
    const d = distance(state.ship.x, state.ship.y, planet.x, planet.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return best;
}
