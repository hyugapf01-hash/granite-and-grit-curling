// The Glacier skip: reads the house, picks draw / guard / takeout, throws with human error.
import { HACK, HOUSE, ICE } from './config.js';
import { distToButton, inHouse, shotRock } from './physics.js';

// Speed whose plain-friction slide stops after `distance` pixels.
function speedForDistance(distance) {
  return Math.sqrt(Math.max(0, 2 * ICE.friction * distance));
}

export function chooseAiShot(state, rand = Math.random) {
  const mine = 1;
  const shot = shotRock(state);
  const myInHouse = state.stones.filter((s) => s.team === mine && inHouse(s) && !s.inHack);
  const theirInHouse = state.stones.filter((s) => s.team !== mine && inHouse(s) && !s.inHack);
  const lastStone = state.thrown[mine] >= 5;
  let targetX = HOUSE.x, targetY = HOUSE.y, extra = 0, call = 'Glacier draws to the button';

  if (shot && shot.team !== mine && (theirInHouse.length >= 2 || lastStone || rand() < 0.62)) {
    // Takeout on the shot rock: aim at its centre, arrive with pace to spare.
    targetX = shot.x; targetY = shot.y; extra = 150 + rand() * 70;
    call = 'Glacier calls the takeout!';
  } else if (shot && shot.team === mine && myInHouse.length >= 1 && rand() < 0.55) {
    // Sitting shot: put a guard in front of the house.
    targetX = HOUSE.x - 168; targetY = HOUSE.y + (rand() - 0.5) * 40;
    call = 'Glacier puts up a guard';
  } else if (theirInHouse.length && rand() < 0.5) {
    // Freeze / draw around: aim just beside their best stone.
    const best = [...theirInHouse].sort((a, b) => distToButton(a) - distToButton(b))[0];
    targetX = best.x - 6; targetY = best.y + (best.y <= HOUSE.y ? 34 : -34);
    call = 'Glacier draws around the shot rock';
  }

  const dx = targetX - HACK.x, dy = targetY - HACK.y;
  const distance = Math.hypot(dx, dy);
  const spin = dy > 6 ? -1 : 1; // turn into the target line
  // Aim a touch wide of the target: curl brings the stone back across.
  const curlAllowance = 0.028 * spin;
  const angle = Math.atan2(dy, dx) - curlAllowance + (rand() - 0.5) * 0.012;
  const speed = speedForDistance(distance) + extra + (rand() - 0.5) * 17;
  return { angle, speed, spin, call, sweep: rand() < 0.55 };
}

// A one-line read of the end for the scoreboard, in the skip's voice.
export function describeHouse(state) {
  const shot = shotRock(state);
  if (!shot) return 'House is empty — first one in sets the table';
  const who = shot.team === 0 ? 'Ember' : 'Glacier';
  const d = distToButton(shot);
  const where = d < 16 ? 'on the button' : d < 42 ? 'in the four-foot' : d < 72 ? 'in the eight-foot' : 'at the edge of the house';
  return `${who} lying shot, ${where}`;
}
