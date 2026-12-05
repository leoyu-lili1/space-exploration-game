// Screenshot staging: ?shot=start|play|end paints one scene of the real
// game and sets window.__shotReady, so a screenshot is a render of the
// game's own code, never an edit. Seeds keep the layout identical. The
// staged clock is set first and the planets are placed for that time,
// so the scene matches what the HUD's T+ figure says.
import { updatePlanetPositions } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

export function stageShot(name, world, best) {
  const state = world.state;
  if (name === 'start') {
    // Title screen over the live star map, ship sitting at Home Station.
    state.log.unshift('Welcome, Captain. Six charts await in the Halcyon system.');
    state.log.unshift('Scan planets with E. Dock to collect their Star Charts.');
    return { screen: SCREEN_TITLE, best };
  }
  if (name === 'play') {
    // Mid-mission, staged from the real state: two charts already aboard,
    // the ship closing on Tide Hollow with a course set, fuel half spent.
    for (const index of [0, 1]) {
      const planet = state.planets[index];
      if (!planet.charted) {
        planet.charted = true;
        planet.scanned = true;
        state.charts += 1;
        state.score += 1000;
        state.cargo[planet.resource] += planet.cargo;
      }
    }
    state.time = 214;
    updatePlanetPositions(state);
    const target = state.planets[2];
    target.scanned = true;
    state.ship.x = target.x - 190;
    state.ship.y = target.y + 120;
    state.ship.vx = 60;
    state.ship.vy = -30;
    state.ship.angle = Math.atan2(-30, 60);
    state.fuel = 55;
    state.hull = 82;
    state.navTarget = 2;
    state.log.unshift('Scanned Tide Hollow: rich data fields.');
    state.log.unshift('Chart recovered: Ember Forge (2/6). +3 metal.');
    state.log.unshift('Chart recovered: Verdant Prime (1/6). +3 crystal.');
    return { screen: SCREEN_PLAY, best };
  }
  if (name === 'end') {
    // Victory: all charts aboard, ship home at the station.
    for (const planet of state.planets) {
      if (!planet.charted) {
        planet.charted = true;
        planet.scanned = true;
        state.charts += 1;
        state.score += 1000;
        state.cargo[planet.resource] += planet.cargo;
      }
    }
    state.ship.x = state.home.x + 40;
    state.ship.y = state.home.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.fuel = 62;
    state.time = 486;
    updatePlanetPositions(state);
    state.won = true;
    state.log.unshift('All six charts delivered home. Mission complete!');
    // A real win updates the best score before the screen is painted.
    return { screen: SCREEN_WIN, best: Math.max(best, state.score) };
  }
  return { screen: SCREEN_TITLE, best };
}
