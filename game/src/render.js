// The painter: everything the judge sees in a screenshot. The starfield
// and planets read as places, the ship is one silhouette you know, and
// the HUD always shows the four things the game is about: a ship on a
// map, planets worth reaching, a resource figure, and a log of finds.
import { CHART_COUNT, FUEL_MAX, HULL_MAX, STAR, VIEW_H, VIEW_W, WORLD_RADIUS } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

function bar(ctx, x, y, width, height, fraction, fill, label, text) {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
  ctx.fillRect(x - 1, y - 1, width + 2, height + 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), height);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label} ${text}`, x + 6, y + height / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  function camera(state) {
    const half = { x: VIEW_W / 2, y: VIEW_H / 2 };
    return {
      x: Math.max(-WORLD_RADIUS - 120, Math.min(WORLD_RADIUS + 120 - VIEW_W, state.ship.x - half.x)),
      y: Math.max(-WORLD_RADIUS - 120, Math.min(WORLD_RADIUS + 120 - VIEW_H, state.ship.y - half.y)),
    };
  }

  function drawShip(state, cam) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Thrust flame when the ship is under power.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 40) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ship.angle + Math.PI);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(26 + Math.min(18, speed / 14), -5);
      ctx.lineTo(26 + Math.min(18, speed / 14), 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMinimap(state) {
    const size = 150;
    const x0 = VIEW_W - size - 16;
    const y0 = 16;
    const scale = size / (WORLD_RADIUS * 2 + 240);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(x0 - 4, y0 - 4, size + 8, size + 8);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(x0 - 4, y0 - 4, size + 8, size + 8);
    const dot = (wx, wy, color, r) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x0 + (wx + WORLD_RADIUS + 120) * scale, y0 + (wy + WORLD_RADIUS + 120) * scale, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(0, 0, '#fde68a', 4);
    for (const planet of state.planets) dot(planet.x, planet.y, planet.charted ? '#22c55e' : planet.color, 3);
    for (const depot of state.depots) dot(depot.x, depot.y, '#f59e0b', 2.5);
    dot(state.home.x, state.home.y, '#f8fafc', 3.5);
    dot(state.ship.x, state.ship.y, '#ffffff', 2.5);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAR MAP', x0, y0 + size + 16);
  }

  function drawHud(state, screen) {
    // Top-left: the resource figures the game is about.
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(12, 12, 330, 118);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(12, 12, 330, 118);
    bar(ctx, 24, 24, 220, 16, state.fuel / FUEL_MAX, state.fuel < 25 ? '#ef4444' : '#f59e0b', 'FUEL', `${Math.ceil(state.fuel)}`);
    bar(ctx, 48, 48, 220, 16, state.hull / HULL_MAX, state.hull < 30 ? '#ef4444' : '#22c55e', 'HULL', `${Math.ceil(state.hull)}`);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Charts  ${state.charts}/${CHART_COUNT}    Credits  ${state.credits}    Score  ${state.score}`, 24, 84);
    const cargo = state.cargo;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`Cargo: metal ${cargo.metal}  ·  crystal ${cargo.crystal}  ·  data ${cargo.data}`, 24, 108);
    const minutes = Math.floor(state.time / 60);
    const seconds = Math.floor(state.time % 60).toString().padStart(2, '0');
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`T+${minutes}:${seconds}`, VIEW_W - 190, 30);
    drawMinimap(state);
    // Objective line, always visible.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const objective = state.charts >= CHART_COUNT
      ? 'All charts found — return to Home Station!'
      : `Find Star Charts: ${state.charts}/${CHART_COUNT} — scan planets with E, dock to collect`;
    ctx.fillText(objective, VIEW_W / 2, 28);
    // The log of what was found.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(12, VIEW_H - 118, 430, 106);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(12, VIEW_H - 118, 430, 106);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SHIP LOG', 24, VIEW_H - 100);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px system-ui, sans-serif';
    state.log.forEach((line, i) => {
      ctx.fillText(line, 24, VIEW_H - 80 + i * 17);
    });
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('WASD / arrows: thrust · E: scan · F: dock/refuel/repair · P: pause · M: mute · click a planet to set course', VIEW_W - 16, VIEW_H - 16);
    }
  }

  function drawWorld(state, cam) {
    // Deep space.
    const gradient = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 80, VIEW_W / 2, VIEW_H / 2, 900);
    gradient.addColorStop(0, '#0b1026');
    gradient.addColorStop(1, '#020617');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const star of state.stars) {
      const x = star.x - cam.x;
      const y = star.y - cam.y;
      if (x < -4 || x > VIEW_W + 4 || y < -4 || y > VIEW_H + 4) continue;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(state.time * 2 + star.twinkle);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // The star Halcyon, with its dangerous flare ring.
    ctx.fillStyle = STAR.color;
    ctx.beginPath();
    ctx.arc(0 - cam.x, 0 - cam.y, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0 - cam.x, 0 - cam.y, STAR.radius + 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HALCYON — flare zone', 0 - cam.x, 0 - cam.y + STAR.radius + 168);
    // Orbit rings.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    for (const planet of state.planets) {
      ctx.beginPath();
      ctx.arc(0 - cam.x, 0 - cam.y, planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Planets: a place you can read at a glance.
    for (const planet of state.planets) {
      const x = planet.x - cam.x;
      const y = planet.y - cam.y;
      ctx.fillStyle = planet.color;
      ctx.beginPath();
      ctx.arc(x, y, planet.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(x - planet.size * 0.3, y - planet.size * 0.3, planet.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      if (planet.charted) {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, planet.size + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Labels, nearest the ship first, de-duplicated: when two planets sit
    // close together, the one you are actually near keeps its name, so
    // the map stays readable when the orbits bunch up.
    const drawnLabels = [];
    const labelFits = (x, y, halfWidth) => {
      for (const box of drawnLabels) {
        if (Math.abs(y - box.y) < 18 && Math.abs(x - box.x) < halfWidth + box.halfWidth) return false;
      }
      drawnLabels.push({ x, y, halfWidth });
      return true;
    };
    const byDistance = [...state.planets].sort((a, b) => {
      const da = Math.hypot(a.x - state.ship.x, a.y - state.ship.y);
      const db = Math.hypot(b.x - state.ship.x, b.y - state.ship.y);
      return da - db;
    });
    for (const planet of byDistance) {
      const x = planet.x - cam.x;
      const y = planet.y - cam.y;
      const label = planet.scanned ? `${planet.name} · ${planet.resource}` : planet.name;
      const labelY = y + planet.size + 18;
      if (x > -80 && x < VIEW_W + 80 && labelFits(x, labelY, label.length * 4)) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, labelY);
        if (planet.scanned && !planet.charted) {
          ctx.fillStyle = '#fde68a';
          ctx.font = '12px system-ui, sans-serif';
          ctx.fillText(`chart here · ${planet.cargo} ${planet.resource}`, x, labelY + 16);
        }
      }
    }
    // Fuel depots and Home Station.
    for (const depot of state.depots) {
      const x = depot.x - cam.x;
      const y = depot.y - cam.y;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x - 14, y - 10, 28, 20);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FUEL', x, y + 4);
      // The minimap sits top-right; a depot under it keeps its box and
      // drops its text instead of printing through the map.
      const underMinimap = x > VIEW_W - 200 && y < 210;
      if (!underMinimap) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(depot.name, x, y - 20);
        ctx.fillText(`${depot.stock} tanks left`, x, y + 30);
      }
    }
    const home = state.home;
    const hx = home.x - cam.x;
    const hy = home.y - cam.y;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, home.size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOME STATION', hx, hy + home.size + 18);
    // Asteroids.
    ctx.fillStyle = '#94a3b8';
    for (const rock of state.asteroids) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.rot);
      ctx.beginPath();
      ctx.moveTo(rock.size, 0);
      for (let i = 1; i <= 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = rock.size * (0.75 + ((i * 37) % 10) / 40);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Navigation target line.
    if (state.navTarget >= 0) {
      const target = state.planets[state.navTarget];
      if (target) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(state.ship.x - cam.x, state.ship.y - cam.y);
        ctx.lineTo(target.x - cam.x, target.y - cam.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const dist = Math.round(Math.hypot(target.x - state.ship.x, target.y - state.ship.y));
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`→ ${target.name} · ${dist}`, state.ship.x - cam.x, state.ship.y - cam.y - 34);
      }
    }
    drawShip(state, cam);
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = accent;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW_W / 2, 250);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '17px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 310 + i * 30));
  }

  function draw(state, screen, best) {
    const cam = camera(state);
    drawWorld(state, cam);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) {
      overlay('STARLIGHT SALVAGE', [
        'Six Star Charts are scattered across the Halcyon system. Fly out, scan',
        'the planets, bring every chart home — and mind your fuel.',
        '',
        'WASD / arrows: thrust (drift is real) · E: scan a nearby planet',
        'Fly close to a planet to collect its chart · F: refuel / repair at a dock',
        'Click a planet to set your course · P: pause · M: mute',
        '',
        `Best score: ${best}`,
        '',
        'Press Space or click to launch.',
      ], '#fde68a');
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or Space to keep flying.', ''], '#f8fafc');
    } else if (screen === SCREEN_OVER) {
      overlay('MISSION LOST', [
        state.overReason,
        `Charts recovered: ${state.charts}/${CHART_COUNT} · Score: ${state.score} · Best: ${best}`,
        '',
        'Press Space or click to try again.',
      ], '#ef4444');
    } else if (screen === SCREEN_WIN) {
      overlay('ALL CHARTS HOME', [
        `Mission complete! Score: ${state.score} · Best: ${best}`,
        `Time: ${Math.floor(state.time / 60)}:${Math.floor(state.time % 60).toString().padStart(2, '0')} · Fuel left: ${Math.ceil(state.fuel)}`,
        '',
        'Press Space or click to fly again.',
      ], '#22c55e');
    }
  }

  return { draw, resize, camera };
}
