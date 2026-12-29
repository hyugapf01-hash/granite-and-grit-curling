// Granite & Grit — game loop and input. Aim, charge, throw, sweep; the Glacier AI answers.
import { HACK, TEAMS, THROW, weightCall } from './config.js';
import { chooseAiShot } from './ai.js';
import { chime, clack, ensureAudio, setSlideLevel, setSweepLevel } from './audio.js';
import { anyMoving, scoreEnd, stepPhysics } from './physics.js';
import { drawGame } from './render.js';
import { advanceTurn, createMatch, startEnd } from './state.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let state = shotName ? stageShot(shotName, Number(params.get('seed') || 1)) : createMatch();
if (!shotName) {
  // A dressed sheet behind the title, then a fresh match on start.
  const dressed = stageShot('start', 1);
  dressed.phase = 'title';
  state = dressed;
  state.isTitleBackdrop = true;
}

const keys = new Set();
let mouse = { x: 838, y: 353, down: false };
let chargeDir = 1;
let settleTimer = 0;

function announce(text) { if (statusEl) statusEl.textContent = text; }

function newMatch() {
  state = createMatch();
  state.hammer = 0;
  startEnd(state);
  state.callout = 'Glacier throws first — you hold the hammer';
  announce('New match. Glacier throws first, you hold the hammer.');
}

function throwStone(angle, speed, spin, call) {
  const stone = state.stones.find((s) => s.inHack && !s.out);
  if (!stone) return;
  stone.inHack = false;
  stone.justThrown = true;
  stone.touched = false;
  stone.spin = spin;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.moving = true;
  state.active = stone;
  state.thrown[stone.team] += 1;
  state.phase = 'sliding';
  state.trail = [];
  state.callout = call || '';
  settleTimer = 0;
  ensureAudio();
}

function finishEnd() {
  const result = scoreEnd(state);
  const record = [0, 0];
  if (result.team >= 0) {
    record[result.team] = result.points;
    state.score[result.team] += result.points;
    // Scoring team gives up the hammer; a blank end keeps it where it is.
    state.hammer = 1 - result.team;
  }
  state.endScores.push(record);
  state.lastEndResult = result;
  chime(result.team === 0);
  const matchDone = state.end >= state.endsTotal && state.score[0] !== state.score[1];
  if (matchDone) {
    state.winner = state.score[0] > state.score[1] ? 0 : 1;
    state.phase = 'matchEnd';
    state.message = state.winner === 0
      ? `EMBER WINS ${state.score[0]}–${state.score[1]}`
      : `GLACIER WINS ${state.score[1]}–${state.score[0]}`;
    state.messageSub = state.winner === 0
      ? 'The sheet is yours, skip. Glacier is already chalking up a rematch.'
      : 'The house keeps its sheet this time. Sweep harder next match.';
  } else {
    if (state.end >= state.endsTotal) state.endsTotal += 1; // tied: extra end
    state.phase = 'endBanner';
    state.message = result.team < 0
      ? `END ${state.end}: BLANK`
      : `END ${state.end}: ${TEAMS[result.team].name} +${result.points}`;
    state.messageSub = result.team < 0
      ? `Nobody scores. ${TEAMS[state.hammer].name} keeps the hammer.`
      : `${TEAMS[result.team].name} counts ${result.points}. Hammer passes to ${TEAMS[state.hammer].name}. Score ${state.score[0]}–${state.score[1]}.`;
  }
  announce(`${state.message}. ${state.messageSub}`);
  setSlideLevel(0); setSweepLevel(0);
}

function update(dt) {
  state.time += dt;
  // Brush trail and ice spray fade.
  for (const p of state.trail) p.life -= dt * 0.16;
  state.trail = state.trail.filter((p) => p.life > 0.25);
  for (const p of state.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.6; }
  state.sparks = state.sparks.filter((p) => p.life > 0);

  if (state.phase === 'aim') {
    if (keys.has('ArrowLeft')) state.aimAngle -= 0.55 * dt;
    if (keys.has('ArrowRight')) state.aimAngle += 0.55 * dt;
    state.aimAngle = Math.max(-THROW.maxAngle, Math.min(THROW.maxAngle, state.aimAngle));
    state.callout = 'Aim with the mouse · Q/E turn · hold to charge the throw';
  }
  if (state.phase === 'charge') {
    state.power += chargeDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; chargeDir = -1; }
    if (state.power <= 0.02 && chargeDir < 0) { state.power = 0.02; chargeDir = 1; }
    const speed = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * state.power;
    state.callout = weightCall(speed);
  }
  if (state.phase === 'aiAim') {
    if (!state.aiPlan) {
      state.aiPlan = chooseAiShot(state);
      state.callout = state.aiPlan.call;
    }
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const plan = state.aiPlan;
      state.aiPlan = null;
      throwStone(plan.angle, plan.speed, plan.spin, plan.call);
      state.aiSweep = plan.sweep;
    }
  }
  if (state.phase === 'sliding') {
    const playerStone = state.active && state.active.team === 0;
    const wantSweep = playerStone
      ? (keys.has(' ') || mouse.down)
      : (state.aiSweep && state.active && state.active.x > 430);
    state.sweeping = Boolean(wantSweep && state.active && Math.hypot(state.active.vx, state.active.vy) > 30);
    state.sweepHeat += ((state.sweeping ? 1 : 0) - state.sweepHeat) * Math.min(1, dt * 7);
    if (state.active && state.sweeping) {
      const s = state.active;
      state.trail.push({ x: s.x + 26, y: s.y, life: 1 });
      if (state.trail.length > 90) state.trail.shift();
      for (let i = 0; i < 2; i++) {
        state.sparks.push({
          x: s.x + 34, y: s.y + (Math.random() - 0.5) * 30,
          vx: 30 + Math.random() * 60, vy: (Math.random() - 0.5) * 90,
          r: 1.2 + Math.random() * 1.8, life: 0.7,
        });
      }
    }
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      stepPhysics(state, dt / steps, (strength, x, y) => {
        clack(strength);
        for (let k = 0; k < 8; k++) {
          state.sparks.push({ x, y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130, r: 1.4, life: 0.55 });
        }
      });
    }
    const speed = state.active ? Math.hypot(state.active.vx, state.active.vy) : 0;
    setSlideLevel(Math.min(1, speed / 380));
    setSweepLevel(state.sweeping ? 0.9 : 0);
    if (!anyMoving(state)) {
      settleTimer += dt;
      if (settleTimer > 0.55) {
        for (const s of state.stones) s.justThrown = false;
        state.callout = '';
        if (advanceTurn(state) === 'endDone') finishEnd();
        else if (state.turnTeam === 0) state.callout = 'Your stone — make it count';
      }
    } else settleTimer = 0;
  } else {
    state.sweepHeat = Math.max(0, state.sweepHeat - dt * 2);
  }
}

function pressAction() {
  ensureAudio();
  if (state.phase === 'title') { newMatch(); return; }
  if (state.phase === 'endBanner') {
    state.end += 1;
    startEnd(state);
    state.callout = `${TEAMS[state.turnTeam].name} throws first · ${TEAMS[state.hammer].name} has hammer`;
    return;
  }
  if (state.phase === 'matchEnd') { newMatch(); return; }
  if (state.phase === 'aim') {
    state.phase = 'charge';
    state.power = 0.03; chargeDir = 1;
  }
}

function releaseAction() {
  if (state.phase !== 'charge') return;
  const speed = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * state.power;
  throwStone(state.aimAngle, speed, state.spin, weightCall(speed) + ' — sweep with SPACE!');
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  mouse = { ...canvasPoint(event), down: mouse.down };
  if (state.phase === 'aim' || state.phase === 'charge') {
    const raw = Math.atan2(mouse.y - HACK.y, Math.max(60, mouse.x - HACK.x));
    state.aimAngle = Math.max(-THROW.maxAngle, Math.min(THROW.maxAngle, raw));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  mouse.down = true;
  canvas.setPointerCapture(event.pointerId);
  pressAction();
});
canvas.addEventListener('pointerup', () => { mouse.down = false; releaseAction(); });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  keys.add(event.key);
  if (event.key === 'q' || event.key === 'Q') state.spin = -1;
  if (event.key === 'e' || event.key === 'E') state.spin = 1;
  if (event.key === 'r' || event.key === 'R') { if (!shotName) newMatch(); }
  if (event.key === 'Enter') pressAction();
  if (event.key === ' ') { event.preventDefault(); if (state.phase !== 'sliding') pressAction(); }
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.key);
  if (event.key === ' ') releaseAction();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt); // screenshot scenes stay frozen and deterministic
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
drawGame(ctx, state);
requestAnimationFrame(frame);
