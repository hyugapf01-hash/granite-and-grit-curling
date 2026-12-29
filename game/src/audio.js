// All sound is synthesised with WebAudio — no audio files, nothing fetched.
let ctx = null;
let slideGain = null;
let sweepGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const noise = noiseBuffer();
  slideGain = loopedNoise(noise, 420, 0);   // granite rumbling over pebble
  sweepGain = loopedNoise(noise, 2600, 0);  // brush hiss
}

function noiseBuffer() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise, softer than white
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 3.2;
  }
  return buf;
}

function loopedNoise(buffer, freq, gain) {
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.7;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
  return g;
}

export function setSlideLevel(level) {
  if (slideGain) slideGain.gain.setTargetAtTime(Math.min(0.16, level * 0.16), ctx.currentTime, 0.08);
}
export function setSweepLevel(level) {
  if (sweepGain) sweepGain.gain.setTargetAtTime(Math.min(0.1, level * 0.1), ctx.currentTime, 0.05);
}

// Granite on granite: a short bright clack, louder the harder the hit.
export function clack(strength) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.05 + strength * 0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.14);
}

// Little two-note chime when an end is scored.
export function chime(good) {
  if (!ctx) return;
  const notes = good ? [660, 880] : [440, 349];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.14;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.45);
  });
}
