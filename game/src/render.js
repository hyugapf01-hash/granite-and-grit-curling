// Rendering Granite & Grit: pebbled ice, painted house, granite stones, brush and scoreboard.
import { CENTER_Y, FAR_HOG_X, HACK, HOUSE, SHEET, STONE_R, TEAMS, VIEW, weightCall } from './config.js';
import { describeHouse } from './ai.js';
import { scoreEnd, shotRock, simulatePath } from './physics.js';

let icePattern = null;

function makeIceTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#dceef7'); grad.addColorStop(0.5, '#cfe6f2'); grad.addColorStop(1, '#e4f2f9');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  let s = 1234567;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 2600; i++) { // pebble: thousands of frozen droplets catching light
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 1.7;
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.27)' : 'rgba(140,180,205,0.20)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 46; i++) { // faint skate scratches
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1;
    const x = rnd() * 256, y = rnd() * 256, a = rnd() * Math.PI, l = 18 + rnd() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}

export function drawGame(ctx, state) {
  if (!icePattern) icePattern = ctx.createPattern(makeIceTexture(), 'repeat');
  drawRoom(ctx, state);
  drawSheet(ctx, state);
  drawTrail(ctx, state);
  drawAim(ctx, state);
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, state);
  drawBrush(ctx, state);
  drawSparks(ctx, state);
  drawHeader(ctx, state);
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
}

function drawRoom(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#10222f'); grad.addColorStop(0.55, '#0b1826'); grad.addColorStop(1, '#071019');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Boards around the sheet with rink-side banners.
  ctx.fillStyle = '#274b63';
  roundRect(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.width + 32, SHEET.height + 32, 18); ctx.fill();
  ctx.fillStyle = '#f2f6f8';
  roundRect(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.width + 32, 12, 6); ctx.fill();
  roundRect(ctx, SHEET.x - 16, SHEET.y + SHEET.height + 4, SHEET.width + 32, 12, 6); ctx.fill();
  ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#33566e';
  ctx.fillText('G R A N I T E   &   G R I T   C U R L I N G   C L U B', SHEET.x + SHEET.width / 2, SHEET.y - 5);
  ctx.fillText('EST. ON ONE SHEET OF ICE · SWEEP HARD · MIND THE HOG LINE', SHEET.x + SHEET.width / 2, SHEET.y + SHEET.height + 14);
}

function drawSheet(ctx, state) {
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 8); ctx.clip();
  ctx.fillStyle = icePattern; ctx.fillRect(SHEET.x, SHEET.y, SHEET.width, SHEET.height);
  const sheen = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.width, SHEET.y + SHEET.height);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,140,175,0.14)');
  ctx.fillStyle = sheen; ctx.fillRect(SHEET.x, SHEET.y, SHEET.width, SHEET.height);

  // House rings: twelve, eight, four foot and the button.
  const rings = [
    [HOUSE.radius, '#2e6fb7'], [HOUSE.radius * 0.67, '#f4f8fa'],
    [HOUSE.radius * 0.36, '#c93b2e'], [HOUSE.radius * 0.13, '#f4f8fa'],
  ];
  for (const [r, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,75,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = '#173a52';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 3.4, 0, Math.PI * 2); ctx.fill();

  // Lines: centre, tee, hog lines, back line, hack.
  ctx.strokeStyle = 'rgba(23,58,82,0.55)'; ctx.lineWidth = 2;
  line(ctx, SHEET.x + 8, CENTER_Y, SHEET.x + SHEET.width - 8, CENTER_Y);
  line(ctx, HOUSE.x, SHEET.y + 14, HOUSE.x, SHEET.y + SHEET.height - 14);
  ctx.strokeStyle = '#c93b2e'; ctx.lineWidth = 7;
  line(ctx, FAR_HOG_X, SHEET.y + 10, FAR_HOG_X, SHEET.y + SHEET.height - 10);
  ctx.strokeStyle = 'rgba(201,59,46,0.5)'; ctx.lineWidth = 5;
  line(ctx, 268, SHEET.y + 10, 268, SHEET.y + SHEET.height - 10);
  ctx.strokeStyle = 'rgba(23,58,82,0.8)'; ctx.lineWidth = 4;
  line(ctx, 952, SHEET.y + 10, 952, SHEET.y + SHEET.height - 10);
  ctx.fillStyle = '#173a52';
  ctx.fillRect(HACK.x - 26, HACK.y - 17, 7, 34);
  ctx.fillRect(HACK.x - 26, HACK.y - 17, 22, 6);
  ctx.fillRect(HACK.x - 26, HACK.y + 11, 22, 6);
  ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(23,58,82,0.75)';
  ctx.fillText('HOG LINE', FAR_HOG_X, SHEET.y + 26);
  ctx.fillText('TEE', HOUSE.x, SHEET.y + SHEET.height - 16);
  ctx.restore();
}

// The polished path the brush has melted into the pebble.
function drawTrail(ctx, state) {
  if (state.trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    state.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = pass === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(150,205,235,0.30)';
    ctx.lineWidth = pass === 0 ? 30 : 17;
    ctx.stroke();
  }
  // Brush chevrons stamped along the trail.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4;
  for (let i = 2; i < state.trail.length; i += 3) {
    const p = state.trail[i], q = state.trail[i - 2];
    const a = Math.atan2(p.y - q.y, p.x - q.x);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a + side * 2.45) * 15, p.y + Math.sin(a + side * 2.45) * 15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Dotted ghost line with curl, plus a ring where the stone would come to rest.
function drawAim(ctx, state) {
  const aiming = state.phase === 'aim' || state.phase === 'charge' || state.phase === 'aiAim';
  if (!aiming) return;
  const stone = state.stones.find((s) => s.inHack && !s.out);
  if (!stone) return;
  const speed = state.phase === 'aiAim' && state.aiPlan ? state.aiPlan.speed
    : 175 + (545 - 175) * (state.phase === 'charge' ? state.power : 0.34);
  const angle = state.phase === 'aiAim' && state.aiPlan ? state.aiPlan.angle : state.aimAngle;
  const spin = state.phase === 'aiAim' && state.aiPlan ? state.aiPlan.spin : state.spin;
  const { pts, restX, restY } = simulatePath(stone.x, stone.y, angle, speed, spin);
  ctx.save();
  pts.forEach((p, i) => {
    ctx.fillStyle = `rgba(23,58,82,${0.75 - i * 0.008})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.1, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = TEAMS[stone.team].handle; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(restX, restY, STONE_R + 3, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawStone(ctx, s, state) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.fillStyle = 'rgba(15,40,60,0.30)';
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 6, STONE_R + 1, STONE_R * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9aa5ad'); body.addColorStop(0.55, '#5d686f'); body.addColorStop(1, '#333c42');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,28,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Granite speckle, turning with the stone so the curl reads on screen.
  ctx.fillStyle = 'rgba(230,238,242,0.5)';
  for (let i = 0; i < 9; i++) {
    const a = s.angle + i * 2.4, r = 4 + (i % 3) * 3.4;
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 1.15, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 3.4, 0, Math.PI * 2); ctx.stroke();
  // Coloured handle: a strap across the top with a grip.
  ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -STONE_R + 2.5, -4.6, STONE_R * 2 - 5, 9.2, 4.6); ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -STONE_R + 2.5, -4.6, STONE_R * 2 - 5, 5.4, 2.7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, 3.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const shot = shotRock(state);
  if (shot === s && state.phase !== 'title') {
    ctx.save();
    ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// Two sweepers' brush working just ahead of the sliding stone.
function drawBrush(ctx, state) {
  const s = state.active;
  if (!s || s.out) return;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed < 6) return;
  const a = Math.atan2(s.vy, s.vx);
  const wobble = Math.sin(state.time * 26) * (state.sweeping ? 13 : 4);
  const bx = s.x + Math.cos(a) * 34 - Math.sin(a) * wobble;
  const by = s.y + Math.sin(a) * 34 + Math.cos(a) * wobble;
  ctx.save();
  ctx.translate(bx, by); ctx.rotate(a + Math.PI / 2 + Math.sin(state.time * 26) * 0.22);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, 0, -6, -34, -58); // handle reaching back toward the sweeper
  ctx.fillStyle = state.sweeping ? '#f6c453' : '#d9a441';
  roundRect(ctx, -21, -7, 42, 14, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,15,0.8)'; ctx.lineWidth = 1.6;
  for (let x = -18; x <= 18; x += 4.5) line(ctx, x, 5, x + 2, 12); // bristles
  ctx.restore();
  if (state.sweeping) {
    ctx.save();
    ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#b3541e';
    ctx.fillText('SWEEP!', bx, by - 66);
    ctx.restore();
  }
}

function drawSparks(ctx, state) {
  ctx.save();
  for (const p of state.sparks) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHeader(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4e9d4';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText('GRANITE & GRIT', 36, 56);
  ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
  ctx.fillText('one sheet · two skips · last stone wins the end', 38, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f4e9d4'; ctx.font = '800 27px Georgia, serif';
  ctx.fillText(`END ${Math.min(state.end, state.endsTotal)} OF ${state.endsTotal}`, 1244, 52);
  ctx.font = '700 17px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
  ctx.fillText(`HAMMER: ${TEAMS[state.hammer].name} (last stone)`, 1244, 80);
  drawHammerIcon(ctx, 1244 - ctx.measureText(`HAMMER: ${TEAMS[state.hammer].name} (last stone)`).width - 24, 66);
  ctx.restore();
}

export function drawHammerIcon(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6);
  ctx.fillStyle = '#c98a3d'; ctx.fillRect(-2.4, -2, 4.8, 19);
  ctx.fillStyle = '#d7dee3'; roundRect(ctx, -10, -11, 20, 9.5, 2.5); ctx.fill();
  ctx.restore();
}

function drawScoreboard(ctx, state) {
  const x = 1002, y = 118, w = 244, h = 470;
  ctx.save();
  ctx.fillStyle = '#12293a'; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#2c4f68'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4e9d4';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('SCOREBOARD', x + w / 2, y + 32);
  ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
  ctx.fillText(`END ${Math.min(state.end, state.endsTotal)} / ${state.endsTotal}`, x + w / 2, y + 56);

  TEAMS.forEach((team, i) => {
    const ty = y + 78 + i * 86;
    ctx.fillStyle = i === state.turnTeam && state.phase !== 'matchEnd' ? 'rgba(246,196,83,0.14)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x + 12, ty, w - 24, 76, 10); ctx.fill();
    ctx.fillStyle = team.handle;
    ctx.beginPath(); ctx.arc(x + 38, ty + 30, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    line(ctx, x + 28, ty + 30, x + 48, ty + 30);
    ctx.textAlign = 'left'; ctx.fillStyle = '#f4e9d4'; ctx.font = '800 21px Georgia, serif';
    ctx.fillText(team.name, x + 60, ty + 30);
    if (state.hammer === i) { drawHammerIcon(ctx, x + 60 + ctx.measureText(team.name).width + 20, ty + 22); ctx.font = '700 10.5px Georgia, serif'; ctx.fillStyle = '#f6c453'; ctx.textAlign = 'right'; ctx.fillText('HAMMER', x + w - 24, ty + 64); ctx.textAlign = 'left'; }
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = '800 40px Georgia, serif';
    ctx.fillText(String(state.score[i]), x + w - 24, ty + 44);
    // Stones still to throw this end.
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k < 6 - state.thrown[i] ? team.handle : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x + 66 + k * 17, ty + 58, 6, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Per-end line score.
  const ly = y + 262;
  ctx.textAlign = 'left'; ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
  ctx.fillText('ENDS', x + 18, ly);
  for (let e = 0; e < state.endsTotal; e++) {
    ctx.textAlign = 'center';
    ctx.fillText(String(e + 1), x + 78 + e * 40, ly);
    const rec = state.endScores[e];
    ctx.fillStyle = '#f4e9d4'; ctx.font = '800 16px Georgia, serif';
    ctx.fillText(rec ? String(rec[0]) : '·', x + 78 + e * 40, ly + 24);
    ctx.fillText(rec ? String(rec[1]) : '·', x + 78 + e * 40, ly + 48);
    ctx.fillStyle = '#9fc3d8'; ctx.font = '700 13px Georgia, serif';
  }
  ctx.textAlign = 'left'; ctx.font = '700 12px Georgia, serif';
  ctx.fillStyle = TEAMS[0].banner; ctx.fillText('EMB', x + 18, ly + 24);
  ctx.fillStyle = TEAMS[1].banner; ctx.fillText('GLA', x + 18, ly + 48);
  ctx.restore();
  drawShotPanel(ctx, state, x, y + 352, w);
}

// Bottom of the panel: whose stone, the skip's call, power meter and sweep heat.
function drawShotPanel(ctx, state, x, y, w) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'italic 14.5px Georgia, serif'; ctx.fillStyle = '#cfe3ef';
  wrapText(ctx, describeHouse(state), x + 16, y + 4, w - 32, 19);
  const provisional = scoreEnd(state);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#f6c453';
  if (provisional.team >= 0 && state.phase !== 'title') {
    ctx.fillText(`Lying ${provisional.points} — ${TEAMS[provisional.team].name}`, x + 16, y + 46);
  }
  // Power / weight meter.
  const speed = 175 + (545 - 175) * state.power;
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, x + 16, y + 58, w - 32, 15, 7); ctx.fill();
  const grad = ctx.createLinearGradient(x + 16, 0, x + w - 16, 0);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.55, '#f6c453'); grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (state.power > 0.01) { roundRect(ctx, x + 16, y + 58, (w - 32) * state.power, 15, 7); ctx.fill(); }
  ctx.font = '700 12.5px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
  ctx.fillText(state.phase === 'charge' ? weightCall(speed) : 'WEIGHT', x + 16, y + 90);
  ctx.textAlign = 'right';
  ctx.fillText(state.spin > 0 ? 'TURN: IN ↷' : 'TURN: OUT ↶', x + w - 16, y + 90);
  // Sweep heat.
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + 16, y + 98, w - 32, 9, 4.5); ctx.fill();
  if (state.sweepHeat > 0.01) {
    ctx.fillStyle = '#f6c453';
    roundRect(ctx, x + 16, y + 98, (w - 32) * state.sweepHeat, 9, 4.5); ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, state) {
  ctx.save();
  if (state.phase === 'title') {
    panel(ctx, 84, 208, 512, 292);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4e9d4'; ctx.font = '800 50px Georgia, serif';
    ctx.fillText('GRANITE & GRIT', 340, 282);
    ctx.font = 'italic 18px Georgia, serif'; ctx.fillStyle = '#9fc3d8';
    ctx.fillText('Out-draw, out-hit and out-sweep the Glacier rink', 340, 314);
    ctx.fillText('over four ends. Hammer throws last.', 340, 340);
    ctx.font = '700 16.5px Georgia, serif'; ctx.fillStyle = '#f4e9d4';
    ctx.fillText('Aim: mouse / ← →    Turn: Q / E', 340, 386);
    ctx.fillText('Hold & release: throw    Hold SPACE: sweep!', 340, 414);
    ctx.font = '800 20px Georgia, serif'; ctx.fillStyle = '#f6c453';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 340, 462);
  } else if (state.phase === 'endBanner' || state.phase === 'matchEnd') {
    panel(ctx, 104, 246, 500, 206);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4e9d4'; ctx.font = '800 40px Georgia, serif';
    ctx.fillText(state.message, 354, 320);
    ctx.font = 'italic 18px Georgia, serif'; ctx.fillStyle = '#cfe3ef';
    wrapText(ctx, state.messageSub, 354, 354, 440, 24, true);
    ctx.font = '800 18px Georgia, serif'; ctx.fillStyle = '#f6c453';
    ctx.fillText(state.phase === 'matchEnd' ? 'ENTER — PLAY AGAIN' : 'ENTER — NEXT END', 354, 424);
  } else if (state.callout) {
    ctx.textAlign = 'center';
    ctx.font = '800 22px Georgia, serif';
    ctx.fillStyle = 'rgba(11,24,38,0.72)';
    const wdt = ctx.measureText(state.callout).width + 44;
    roundRect(ctx, 530 - wdt / 2, 626, wdt, 38, 19); ctx.fill();
    ctx.fillStyle = '#f4e9d4';
    ctx.fillText(state.callout, 530, 652);
  }
  // Controls footer.
  ctx.textAlign = 'left'; ctx.font = '700 13.5px Georgia, serif'; ctx.fillStyle = '#7fa5ba';
  ctx.fillText('Mouse aim · hold-release throw · Q/E turn · hold SPACE / mouse to sweep · R restart', 36, 700);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(9,22,34,0.88)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2.5; ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, center = false) {
  const words = String(text).split(' ');
  let row = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(row + word).width > maxWidth && row) {
      ctx.fillText(row.trim(), center ? x : x, yy); row = ''; yy += lineHeight;
    }
    row += word + ' ';
  }
  if (row.trim()) ctx.fillText(row.trim(), x, yy);
}
