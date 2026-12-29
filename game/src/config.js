// Granite & Grit — sheet geometry, teams and tuning in one place.
// The sheet runs left to right: hack at the left, the house (target rings) at the right.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { x: 34, y: 118, width: 942, height: 470 };
export const HOUSE = { x: 838, y: 353, radius: 98 };
export const HACK = { x: 118, y: 353 };
export const STONE_R = 14.5;
export const FAR_HOG_X = 648;      // a stone that stops short of this line is removed
export const BACK_X = 952;         // past here a stone is out of play
export const CENTER_Y = 353;
export const STONES_PER_END = 6;   // per team
export const ENDS_IN_MATCH = 4;

// Physics tuning, in pixels and seconds. A draw to the button wants about 300 px/s.
export const ICE = {
  friction: 62,          // px/s^2 of plain sliding deceleration
  sweptFriction: 40,     // sweeping warms the pebble: the stone runs farther
  curl: 16.5,            // lateral px/s^2 at full turn, growing as the stone slows
  sweptCurlFactor: 0.42, // sweeping also holds the stone straighter
  restitution: 0.93,     // stone-on-stone bounciness
  stopSpeed: 4,          // below this a stone is at rest
};
export const THROW = { minSpeed: 175, maxSpeed: 545, maxAngle: 0.16 };

// Two rinks with their own colours and tempers: you skip Ember, the house AI skips Glacier.
export const TEAMS = [
  { id: 0, name: 'EMBER', skip: 'You', handle: '#e4572e', handleDark: '#9c3418', banner: '#f4a259' },
  { id: 1, name: 'GLACIER', skip: 'The House', handle: '#2e86e4', handleDark: '#17548f', banner: '#8ec9f2' },
];

// What the skip calls a throw at each weight, shown while charging.
export function weightCall(speed) {
  if (speed < 235) return 'Guard weight';
  if (speed < 285) return 'Draw — top of house';
  if (speed < 330) return 'Draw — to the button';
  if (speed < 390) return 'Hack weight — hit & stay';
  if (speed < 470) return 'Takeout weight';
  return 'Peel weight — clear the house!';
}
