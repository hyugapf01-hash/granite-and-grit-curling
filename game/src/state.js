// Match state for Granite & Grit: ends, hammer, stones in play and the brush trail.
import { ENDS_IN_MATCH, HACK, STONES_PER_END } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: Math.random() * Math.PI * 2,
    moving: false, out: false, touched: false, justThrown: false,
  };
}

export function createMatch() {
  return {
    phase: 'title',            // title | aim | charge | sliding | aiAim | endBanner | matchEnd
    end: 1,
    endsTotal: ENDS_IN_MATCH,
    hammer: 0,                 // team holding last stone; you start with it
    turnTeam: 1,               // non-hammer throws first
    thrown: [0, 0],            // stones thrown this end, per team
    score: [0, 0],
    endScores: [],             // [ember, glacier] per finished end
    stones: [],
    active: null,              // stone currently sliding
    aimAngle: 0,
    spin: 1,                   // +1 in-turn (curls down-screen), -1 out-turn
    power: 0,                  // 0..1 while charging
    sweeping: false,
    sweepHeat: 0,              // 0..1, how hard the brush is working
    trail: [],                 // polished brush-trail points {x, y, life}
    sparks: [],                // ice spray particles
    message: '',
    messageSub: '',
    callout: '',               // the skip's call for the current shot
    bannerTimer: 0,
    aiTimer: 0,
    aiPlan: null,
    lastEndResult: null,
    winner: null,
    time: 0,
  };
}

export function stonesLeft(state, team) {
  return STONES_PER_END - state.thrown[team];
}

export function endComplete(state) {
  return state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END;
}

// Put the next stone in the hack for whoever throws next.
export function placeHackStone(state) {
  const stone = makeStone(state.turnTeam, HACK.x, HACK.y);
  stone.inHack = true;
  state.stones.push(stone);
  return stone;
}

// Start a fresh end: clear the sheet, non-hammer team throws first.
export function startEnd(state) {
  state.stones = [];
  state.active = null;
  state.thrown = [0, 0];
  state.trail = [];
  state.sparks = [];
  state.turnTeam = 1 - state.hammer;
  state.power = 0;
  state.sweeping = false;
  state.sweepHeat = 0;
  placeHackStone(state);
  state.phase = state.turnTeam === 0 ? 'aim' : 'aiAim';
  state.aiTimer = 1.1;
}

// After a stone comes to rest: hand the turn over, or close the end.
export function advanceTurn(state) {
  state.active = null;
  state.sweeping = false;
  state.sweepHeat = 0;
  if (endComplete(state)) return 'endDone';
  state.turnTeam = 1 - state.turnTeam;
  placeHackStone(state);
  state.phase = state.turnTeam === 0 ? 'aim' : 'aiAim';
  state.aiTimer = 1.15;
  state.power = 0;
  return 'next';
}

// Deterministic little RNG so ?seed= screenshots are stable.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
