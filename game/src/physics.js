// Sliding-stone physics: pebble friction, curl from the turn, sweeping, collisions, scoring.
import { BACK_X, FAR_HOG_X, HOUSE, ICE, SHEET, STONE_R } from './config.js';

export function distToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

export function inHouse(stone) {
  return !stone.out && distToButton(stone) <= HOUSE.radius + STONE_R;
}

// One physics step for every moving stone. `sweeping` applies to the active thrown stone.
export function stepPhysics(state, dt, onClack) {
  const stones = state.stones.filter((s) => !s.out && !s.inHack);
  for (const s of stones) {
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0) { s.moving = false; continue; }
    s.moving = true;
    const swept = state.sweeping && s === state.active;
    const friction = swept ? ICE.sweptFriction : ICE.friction;
    // Curl: lateral acceleration across the direction of travel, stronger as the stone slows.
    const slowFactor = Math.max(0.25, 1 - speed / 620);
    const curlAccel = s.spin * ICE.curl * slowFactor * (swept ? ICE.sweptCurlFactor : 1);
    const px = -s.vy / speed, py = s.vx / speed; // perpendicular, spin + curls toward +y at rest heading
    s.vx += px * curlAccel * dt;
    s.vy += py * curlAccel * dt;
    const newSpeed = Math.max(0, speed - friction * dt);
    if (newSpeed <= ICE.stopSpeed && speed < 26) {
      s.vx = 0; s.vy = 0; s.moving = false;
    } else {
      const k = newSpeed / Math.hypot(s.vx, s.vy);
      s.vx *= k; s.vy *= k;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 0.9 * Math.min(1, speed / 200);
  }
  collide(stones, onClack);
  for (const s of stones) retireIfOut(s);
}

function retireIfOut(s) {
  if (s.moving) return;
  const sideOut = s.y < SHEET.y + STONE_R * 0.4 || s.y > SHEET.y + SHEET.height - STONE_R * 0.4;
  if (s.x > BACK_X || sideOut) s.out = true;
  // Hog-line rule: a thrown stone that stops short of the far hog line without touching
  // another stone is pulled from play.
  if (s.justThrown && !s.touched && s.x < FAR_HOG_X) s.out = true;
}

// Equal-mass elastic collisions with a little energy loss — takeouts send both stones rolling.
function collide(stones, onClack) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along >= 0) continue;
      const impulse = -(1 + ICE.restitution) * along / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.touched = b.touched = true;
      a.moving = b.moving = true;
      if (onClack) onClack(Math.min(1, -along / 260), (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  }
}

export function anyMoving(state) {
  return state.stones.some((s) => !s.out && !s.inHack && (s.moving || Math.hypot(s.vx, s.vy) > 0));
}

// Ghost path for the aim guide: same friction and curl, no collisions.
export function simulatePath(x, y, angle, speed, spin) {
  const pts = [];
  let vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  let px = x, py = y;
  const dt = 1 / 60;
  for (let i = 0; i < 60 * 9; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < 8) break;
    const slowFactor = Math.max(0.25, 1 - sp / 620);
    const curlAccel = spin * ICE.curl * slowFactor;
    vx += (-vy / sp) * curlAccel * dt;
    vy += (vx / sp) * curlAccel * dt;
    const ns = Math.max(0, sp - ICE.friction * dt);
    const k = ns / Math.hypot(vx, vy);
    vx *= k; vy *= k;
    px += vx * dt; py += vy * dt;
    if (i % 7 === 0) pts.push({ x: px, y: py });
    if (px > BACK_X + 30) break;
  }
  return { pts, restX: px, restY: py };
}

// Curling scoring: only the team with the stone nearest the button scores,
// one point per stone nearer than the opponents' best.
export function scoreEnd(state) {
  const live = state.stones.filter((s) => inHouse(s) && !s.inHack);
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const sorted = [...live].sort((a, b) => distToButton(a) - distToButton(b));
  const team = sorted[0].team;
  const counting = [];
  for (const s of sorted) {
    if (s.team !== team) break;
    counting.push(s);
  }
  return { team, points: counting.length, counting };
}

// Provisional shot rock, for the scoreboard's "lying" readout.
export function shotRock(state) {
  const live = state.stones.filter((s) => inHouse(s) && !s.inHack);
  if (!live.length) return null;
  return [...live].sort((a, b) => distToButton(a) - distToButton(b))[0];
}
