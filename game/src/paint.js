// Painting the night: stands full of faces, floodlight glare, a striped
// pitch with every line marked, two readable kits, and a ball that reads
// at speed. Everything is drawn by code — no images anywhere.

import { PITCH, TEAMS, VIEW, clamp } from './config.js';
import { activePlayer, ownerPlayer } from './state.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function paintStands(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.16, '#16204a');
  sky.addColorStop(1, '#0a1f1a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Terraces on all four sides, denser behind the goals.
  const rand = seeded(20261208);
  const crowdColours = ['#ffd166', '#e8e3d9', '#0e7c86', '#c1272d', '#f4a261', '#90caf9', '#ef476f', '#cdb4db'];
  const bounce = state.crowd > 0.72 ? Math.sin(state.time * 9) * 2.2 : Math.sin(state.time * 2.1) * 0.7;
  const terraces = [
    { x: 0, y: 44, w: VIEW.width, h: 52 },
    { x: 0, y: 636, w: VIEW.width, h: 60 },
    { x: 0, y: 96, w: 84, h: 540 },
    { x: VIEW.width - 84, y: 96, w: 84, h: 540 },
  ];
  for (const t of terraces) {
    ctx.fillStyle = '#1c2450';
    ctx.fillRect(t.x, t.y, t.w, t.h);
    const count = Math.floor((t.w * t.h) / 118);
    for (let i = 0; i < count; i++) {
      const x = t.x + rand() * t.w;
      const y = t.y + 4 + rand() * (t.h - 8) + (rand() > 0.6 ? bounce * rand() : 0);
      ctx.fillStyle = crowdColours[Math.floor(rand() * crowdColours.length)];
      ctx.globalAlpha = 0.55 + rand() * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 2.6 + rand() * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Big cloth banners the home end has hung for the occasion.
  banner(ctx, 412, 50, 300, 34, '#09545e', '#ffd166', 'KARANG BAY  ·  EST. 1962');
  banner(ctx, 726, 50, 288, 34, '#8f1d22', '#fff3e0', 'EMBER ATHLETIC AWAY');
  banner(ctx, 430, 650, 420, 34, '#123a6d', '#ffffff', 'FLOODLIT FIVES  ·  CUP NIGHT');

  // Floodlight pylons and their glare.
  for (const [x, y] of [[70, 60], [1210, 60], [70, 668], [1210, 668]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 190);
    glow.addColorStop(0, 'rgba(255,244,200,0.5)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, y - 190, 380, 380);
    ctx.fillStyle = '#e8ecf5';
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.beginPath();
        ctx.arc(x - 13 + col * 13, y - 7 + row * 13, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function banner(ctx, x, y, w, h, bg, fg, text) {
  ctx.fillStyle = bg;
  roundRectPath(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = fg;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

function paintBoards(ctx) {
  const boards = [
    ['KARANG COLA', '#0e7c86', '#ffffff'],
    ['TIDE & CO FERRIES', '#123a6d', '#ffd166'],
    ['EMBER ROAST COFFEE', '#8f1d22', '#fff3e0'],
    ['GALIH SPORTS', '#14532d', '#ffffff'],
    ['BAY FM 98.4', '#5b2a86', '#ffffff'],
    ['SENO MOTORS', '#333333', '#ffd166'],
  ];
  const yTop = PITCH.top - 22;
  const yBottom = PITCH.bottom + 4;
  const width = (PITCH.right - PITCH.left) / boards.length;
  boards.forEach(([text, bg, fg], i) => {
    for (const y of [yTop, yBottom]) {
      ctx.fillStyle = bg;
      ctx.fillRect(PITCH.left + i * width, y, width - 3, 18);
      ctx.fillStyle = fg;
      ctx.font = '700 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, PITCH.left + i * width + width / 2, y + 10);
    }
  });
}

function paintPitch(ctx) {
  const w = PITCH.right - PITCH.left;
  const h = PITCH.bottom - PITCH.top;
  // Mown stripes, alternating shades of floodlit green.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b47' : '#277a3d';
    ctx.fillRect(PITCH.left + (w / stripes) * i, PITCH.top, w / stripes + 1, h);
  }
  // Worn grass where the boots spend the night.
  const wear = ctx.createRadialGradient(PITCH.centreX, PITCH.centreY, 30, PITCH.centreX, PITCH.centreY, 330);
  wear.addColorStop(0, 'rgba(214,196,120,0.16)');
  wear.addColorStop(1, 'rgba(214,196,120,0)');
  ctx.fillStyle = wear;
  ctx.fillRect(PITCH.left, PITCH.top, w, h);
  // A soft vignette so the corners fall into evening.
  const shade = ctx.createRadialGradient(PITCH.centreX, PITCH.centreY, 260, PITCH.centreX, PITCH.centreY, 760);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(4,20,12,0.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(PITCH.left, PITCH.top, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, w, h);
  line(ctx, PITCH.centreX, PITCH.top, PITCH.centreX, PITCH.bottom);
  ctx.beginPath();
  ctx.arc(PITCH.centreX, PITCH.centreY, 74, 0, Math.PI * 2);
  ctx.stroke();
  spot(ctx, PITCH.centreX, PITCH.centreY);

  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.left : PITCH.right;
    const inward = side === 0 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(
      Math.min(edge, edge + inward * PITCH.boxWidth),
      PITCH.centreY - PITCH.boxHalf,
      PITCH.boxWidth,
      PITCH.boxHalf * 2,
    );
    ctx.strokeRect(
      Math.min(edge, edge + inward * PITCH.sixWidth),
      PITCH.centreY - PITCH.sixHalf,
      PITCH.sixWidth,
      PITCH.sixHalf * 2,
    );
    spot(ctx, edge + inward * 92, PITCH.centreY);
    // The D on the edge of the box.
    ctx.beginPath();
    ctx.arc(edge + inward * 92, PITCH.centreY, 58, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93, side === 1);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [x, y, start] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 16, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function spot(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function paintGoal(ctx, side) {
  const edge = side === 0 ? PITCH.left : PITCH.right;
  const outward = side === 0 ? -1 : 1;
  const back = edge + outward * PITCH.goalDepth;
  const top = PITCH.centreY - PITCH.goalHalf;
  const bottom = PITCH.centreY + PITCH.goalHalf;
  // Net: a pale mesh box behind the line.
  ctx.fillStyle = 'rgba(240,246,255,0.16)';
  ctx.fillRect(Math.min(edge, back), top, PITCH.goalDepth, bottom - top);
  ctx.strokeStyle = 'rgba(240,246,255,0.4)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const x = edge + outward * (PITCH.goalDepth / 5) * i;
    line(ctx, x, top, x, bottom);
  }
  for (let i = 1; i < 7; i++) {
    const y = top + ((bottom - top) / 7) * i;
    line(ctx, Math.min(edge, back), y, Math.max(edge, back), y);
  }
  // Posts and bar, bright enough to read at a glance.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  line(ctx, edge, top, edge, bottom);
  line(ctx, edge, top, back, top);
  line(ctx, edge, bottom, back, bottom);
  line(ctx, back, top, back, bottom);
  ctx.lineCap = 'butt';
}

function paintPlayer(ctx, state, player) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.runPhase) * clamp(speed / 190, 0, 1);
  const celebrate = player.celebrateTimer > 0;
  const hop = celebrate ? Math.abs(Math.sin(state.time * 7 + player.id)) * 9 : 0;
  const x = player.x;
  const y = player.y - hop;
  const dive = player.diveTimer > 0 ? player.diveDir : 0;

  // Shadow first, so he stands on the grass rather than floating over it.
  ctx.fillStyle = 'rgba(6,30,16,0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x + 5, player.y + 19, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.18, 1.18);
  if (dive !== 0) ctx.rotate(dive * 0.85);
  if (player.stumbleTimer > 0) ctx.rotate(Math.sin(state.time * 22 + player.id) * 0.14);

  // Legs in socks and boots, scissoring with the stride.
  ctx.strokeStyle = team.socks;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const kick = player.kickTimer > 0 ? Math.sin((0.4 - player.kickTimer) / 0.4 * Math.PI) * 13 : 0;
  line(ctx, -4, 8, -6 + stride * 11, 21);
  line(ctx, 4, 8, 6 - stride * 11 + player.face * kick, 21 - kick * 0.35);
  ctx.fillStyle = '#171717';
  ctx.beginPath();
  ctx.ellipse(-6 + stride * 11, 22, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6 - stride * 11 + player.face * kick, 22 - kick * 0.35, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shorts, then the shirt with its sash of trim.
  ctx.fillStyle = team.shorts;
  roundRectPath(ctx, -10, 2, 20, 11, 4);
  ctx.fill();
  const shirt = player.role === 'keeper' ? team.keeper : team.shirt;
  const shirtDark = player.role === 'keeper' ? '#c98a1b' : team.shirtDark;
  ctx.fillStyle = shirt;
  roundRectPath(ctx, -13, -16, 26, 21, 8);
  ctx.fill();
  ctx.fillStyle = shirtDark;
  ctx.fillRect(-13, -4, 26, 5);
  ctx.fillStyle = team.trim;
  ctx.fillRect(-13, -16, 26, 3.4);

  // Arms swinging opposite the legs; up in the air when celebrating.
  ctx.strokeStyle = player.skin;
  ctx.lineWidth = 5.4;
  if (celebrate) {
    line(ctx, -11, -12, -19, -27);
    line(ctx, 11, -12, 19, -27);
  } else if (dive !== 0) {
    line(ctx, -11, -12, -22, -18);
    line(ctx, 11, -12, 22, -18);
  } else {
    line(ctx, -12, -11, -17, 2 + stride * 7);
    line(ctx, 12, -11, 17, 2 - stride * 7);
  }
  // Keeper's gloves.
  if (player.role === 'keeper') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-17, 3 + stride * 7, 4.6, 0, Math.PI * 2);
    ctx.arc(17, 3 - stride * 7, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head and hair.
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(0, -23, 8.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.hair;
  ctx.beginPath();
  ctx.arc(0, -25.5, 8.2, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.fillRect(-8.2, -26.5, 16.4, 3.4);

  // Shirt number, big enough to pick a man out.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -9);
  ctx.restore();
  ctx.lineCap = 'butt';
}

function paintMarkers(ctx, state) {
  const active = activePlayer(state);
  const owner = ownerPlayer(state);
  if (state.phase === 'play' || state.phase === 'kickoff') {
    // The man you steer wears a gold ring and his name.
    const pulse = 1 + Math.sin(state.time * 5) * 0.07;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(active.x, active.y + 19, 21 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(8,20,16,0.72)';
    const label = `${active.number} ${active.name.toUpperCase()}`;
    ctx.font = '700 11px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 14;
    roundRectPath(ctx, active.x - w / 2, active.y - 52, w, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, active.x, active.y - 43);
    // Stamina under his boots.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRectPath(ctx, active.x - 20, active.y + 29, 40, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = active.stamina > 0.32 ? '#7bd88f' : '#ef476f';
    roundRectPath(ctx, active.x - 20, active.y + 29, 40 * active.stamina, 5, 2.5);
    ctx.fill();
  }
  if (owner && owner.team === 1) {
    // A warning chevron over the Ember carrier.
    ctx.fillStyle = '#ff5964';
    const bob = Math.sin(state.time * 6) * 2.4;
    ctx.beginPath();
    ctx.moveTo(owner.x - 8, owner.y - 46 + bob);
    ctx.lineTo(owner.x + 8, owner.y - 46 + bob);
    ctx.lineTo(owner.x, owner.y - 35 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

function paintBall(ctx, state) {
  const ball = state.ball;
  // Motion trail so a struck ball streaks.
  ball.trail.forEach((point, i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / ball.trail.length) * 0.13})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.z * 0.55, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  // Shadow stays on the grass while the ball climbs.
  ctx.fillStyle = 'rgba(6,30,16,0.4)';
  ctx.beginPath();
  ctx.ellipse(ball.x + ball.z * 0.24, ball.y + 7, 10 - clamp(ball.z * 0.03, 0, 4), 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const radius = 9 + clamp(ball.z * 0.045, 0, 5);
  const by = ball.y - ball.z * 0.55;
  ctx.save();
  ctx.translate(ball.x, by);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#1b1f2a';
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * 0.78, Math.sin(angle) * radius * 0.78, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,24,36,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(ball.x, by, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function paintConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.colour;
    ctx.globalAlpha = clamp(piece.life, 0, 1);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function paintMatch(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const amount = state.shake * 7;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  paintStands(ctx, state);
  paintBoards(ctx);
  paintPitch(ctx);
  paintGoal(ctx, 0);
  paintGoal(ctx, 1);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) paintPlayer(ctx, state, player);
  paintBall(ctx, state);
  paintMarkers(ctx, state);
  paintConfetti(ctx, state);
  ctx.restore();
}

export function spawnConfetti(state, team) {
  const colours = team === 0
    ? ['#ffd166', '#0e7c86', '#ffffff', '#7bd88f']
    : ['#c1272d', '#fff3e0', '#f4a261', '#ffffff'];
  for (let i = 0; i < 150; i++) {
    state.confetti.push({
      x: 140 + Math.random() * 1000,
      y: 40 + Math.random() * 160,
      vx: (Math.random() - 0.5) * 90,
      vy: 60 + Math.random() * 130,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 9,
      life: 2.4 + Math.random() * 1.4,
      colour: colours[i % colours.length],
    });
  }
}

export function stepConfetti(state, dt) {
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt + Math.sin(state.time * 3 + piece.rot) * 22 * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.vr * dt;
    piece.life -= dt;
  }
  state.confetti = state.confetti.filter((p) => p.life > 0 && p.y < VIEW.height + 20);
}
