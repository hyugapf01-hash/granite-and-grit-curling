// Deterministic screenshot scenes behind ?shot=start|play|end&seed=N.
// Each stages a real mid-match position: both teams in the house, a brush trail on the ice,
// and the end / hammer / score on the board, so a still frame shows the whole game.
import { HACK, HOUSE } from './config.js';
import { createMatch, makeStone, seededRandom } from './state.js';

function place(state, team, dx, dy, angle) {
  const s = makeStone(team, HOUSE.x + dx, HOUSE.y + dy);
  s.angle = angle;
  state.stones.push(s);
  return s;
}

// A polished brush trail curving in toward the house, as a swept draw leaves it.
function brushTrail(state, fromX, fromY, toX, toY, bend) {
  state.trail = [];
  for (let i = 0; i <= 34; i++) {
    const t = i / 34;
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend;
    state.trail.push({ x, y, life: 1 });
  }
}

function baseMatch(seed) {
  const rand = seededRandom(seed);
  const state = createMatch();
  state.time = 12.4;
  return { state, rand };
}

export function stageShot(name, seed = 1) {
  if (name === 'play') return playScene(seed);
  if (name === 'aim') return aimScene(seed);
  if (name === 'end') return endScene(seed);
  return startScene(seed);
}

// Title over a live sheet: end 2, Ember up 3–2 with the hammer, stones around the button.
function startScene(seed) {
  const { state } = baseMatch(seed);
  state.phase = 'title';
  state.end = 2; state.score = [3, 2]; state.endScores = [[3, 0]];
  state.hammer = 0; state.turnTeam = 0; state.thrown = [4, 4];
  place(state, 0, -14, 10, 0.6);
  place(state, 1, 26, -22, 2.1);
  place(state, 0, 44, 34, 1.2);
  place(state, 1, -58, -40, 2.8);
  place(state, 1, -150, 26, 0.2);   // Glacier guard
  place(state, 0, -196, -64, 1.7); // Ember guard, wide
  brushTrail(state, 470, 300, HOUSE.x - 30, HOUSE.y + 4, 26);
  state.callout = '';
  return state;
}

// Mid-throw in end 3: an Ember draw sliding in under the brush, Glacier lying shot.
function playScene(seed) {
  const { state } = baseMatch(seed);
  state.phase = 'sliding';
  state.end = 3; state.score = [4, 3]; state.endScores = [[3, 0], [1, 3]];
  state.hammer = 1; state.turnTeam = 0; state.thrown = [5, 5];
  place(state, 1, 10, -12, 2.4);    // Glacier shot rock near the button
  place(state, 0, -34, 30, 0.9);
  place(state, 1, 52, 40, 1.5);
  place(state, 0, -72, -52, 2.9);
  place(state, 1, -158, -18, 0.4);  // guard on the centre line
  const sliding = place(state, 0, -252, 74, 0.35);
  sliding.vx = 196; sliding.vy = -38; sliding.spin = 1; sliding.moving = true;
  state.active = sliding;
  state.sweeping = true; state.sweepHeat = 0.86; state.power = 0.42;
  brushTrail(state, 330, 478, sliding.x + 26, sliding.y - 8, 30);
  for (let i = 0; i < 26; i++) {
    state.sparks.push({
      x: sliding.x + 30 + (i % 7) * 7, y: sliding.y - 20 + (i * 13) % 42,
      r: 1.4 + (i % 3), life: 0.85,
    });
  }
  state.callout = 'Sweep! Hold the line — draw to the button';
  return state;
}

// Match point settled: final end scored, Ember takes it 7–5, hammer and board in view.
function endScene(seed) {
  const { state } = baseMatch(seed);
  state.phase = 'matchEnd';
  state.end = 4; state.score = [7, 5];
  state.endScores = [[3, 0], [1, 3], [0, 2], [3, 0]];
  state.hammer = 0; state.turnTeam = 0; state.thrown = [6, 6];
  state.winner = 0;
  place(state, 0, -8, 6, 0.5);
  place(state, 0, 30, -28, 1.9);
  place(state, 0, -46, -34, 2.6);
  place(state, 1, 64, 44, 1.1);
  place(state, 1, -84, 58, 0.1);
  place(state, 1, -168, -30, 2.2);
  brushTrail(state, 420, 430, HOUSE.x - 24, HOUSE.y + 2, -34);
  state.message = 'EMBER WINS 7–5';
  state.messageSub = 'Three in the last end with the hammer — the sheet is yours. Glacier demands a rematch.';
  state.callout = '';
  return state;
}

// Last stone of end 4, hammer in hand: ghost line curling around the guard, weight charging.
function aimScene(seed) {
  const { state } = baseMatch(seed);
  state.phase = 'charge';
  state.end = 4; state.score = [5, 5]; state.endScores = [[3, 0], [1, 3], [1, 2]];
  state.hammer = 0; state.turnTeam = 0; state.thrown = [5, 6];
  place(state, 1, 16, -18, 2.2);    // Glacier lying shot
  place(state, 0, -40, 38, 0.8);
  place(state, 1, 58, 30, 1.4);
  place(state, 0, -86, -60, 2.7);
  place(state, 1, -164, 8, 0.3);    // centre guard to curl around
  const hackStone = makeStone(0, HACK.x, HACK.y);
  hackStone.inHack = true; hackStone.angle = 0.4;
  state.stones.push(hackStone);
  state.aimAngle = -0.045; state.spin = 1; state.power = 0.335;
  brushTrail(state, 400, 452, HOUSE.x - 52, HOUSE.y + 30, 22);
  state.callout = 'Last stone, hammer in hand — draw weight to the button';
  return state;
}
