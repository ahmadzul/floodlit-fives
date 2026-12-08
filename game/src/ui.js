// The broadcast layer: scorebug and clock, shot-power bar, commentary
// ticker, banners for goals and restarts, menu and full-time panels.

import { TEAMS, VIEW, clamp } from './config.js';
import { roundRectPath } from './paint.js';
import { clockText, possessionShare } from './state.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(7,17,28,0.88)') {
  ctx.fillStyle = fill;
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour, weight = 700, align = 'center') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// Top-left broadcast scorebug: crests, score, and the running clock.
export function paintScorebug(ctx, state) {
  const x = 26;
  const y = 18;
  panel(ctx, x, y, 372, 52, 'rgba(7,17,28,0.92)');
  crest(ctx, x + 30, y + 26, TEAMS[0]);
  text(ctx, TEAMS[0].short, x + 64, y + 27, 19, '#ffffff', 800, 'left');
  text(ctx, `${state.score[0]} – ${state.score[1]}`, x + 146, y + 27, 26, '#ffd166', 800);
  text(ctx, TEAMS[1].short, x + 192, y + 27, 19, '#ffffff', 800, 'left');
  crest(ctx, x + 262, y + 26, TEAMS[1]);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 290, y + 9, 1.6, 34);
  text(ctx, clockText(state), x + 332, y + 27, 20, state.phase === 'fulltime' ? '#ff5964' : '#7bd88f', 800);

  // Crowd meter: how loud the ground is right now.
  panel(ctx, VIEW.width - 252, 18, 226, 52, 'rgba(7,17,28,0.82)');
  text(ctx, 'CROWD', VIEW.width - 226, 34, 11, '#c9d4e8', 700, 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRectPath(ctx, VIEW.width - 226, 46, 174, 10, 5);
  ctx.fill();
  const loud = clamp(state.crowd, 0, 1);
  ctx.fillStyle = loud > 0.72 ? '#ffd166' : '#0e7c86';
  if (loud > 0.02) {
    roundRectPath(ctx, VIEW.width - 226, 46, 174 * loud, 10, 5);
    ctx.fill();
  }
  text(ctx, loud > 0.72 ? 'ROARING' : loud > 0.45 ? 'BUZZING' : 'HUSHED', VIEW.width - 52, 34, 11, '#ffd166', 800, 'right');
}

function crest(ctx, x, y, team) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(14, -11);
  ctx.lineTo(14, 4);
  ctx.quadraticCurveTo(14, 15, 0, 19);
  ctx.quadraticCurveTo(-14, 15, -14, 4);
  ctx.lineTo(-14, -11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.trim;
  ctx.beginPath();
  ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Bottom ticker: the commentator, plus the controls a new player needs.
export function paintTicker(ctx, state) {
  panel(ctx, 150, VIEW.height - 40, 980, 30, 'rgba(7,17,28,0.86)');
  text(ctx, 'LIVE', 176, VIEW.height - 24, 12, '#ffd166', 900);
  text(ctx, state.commentary, 198, VIEW.height - 24, 15.5, '#f2f5fa', 600, 'left');
}

export function paintControlsHint(ctx, state) {
  if (state.phase !== 'play' && state.phase !== 'kickoff') return;
  const lines = [
    'WASD move · SHIFT sprint',
    'J / click pass · hold K shoot',
    'L tackle · SPACE switch',
  ];
  panel(ctx, 26, VIEW.height - 128, 196, 82, 'rgba(7,17,28,0.72)');
  lines.forEach((lineText, i) => {
    text(ctx, lineText, 40, VIEW.height - 108 + i * 24, 13.5, '#dbe6f4', 600, 'left');
  });
}

// The shot-power bar above the carrier while K is held.
export function paintChargeBar(ctx, state, carrier) {
  if (!state.charging || !carrier) return;
  const w = 92;
  const x = carrier.x - w / 2;
  const y = carrier.y - 66;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRectPath(ctx, x, y, w, 11, 5.5);
  ctx.fill();
  const charge = clamp(state.charge, 0, 1);
  ctx.fillStyle = charge < 0.55 ? '#7bd88f' : charge < 0.82 ? '#ffd166' : '#ff5964';
  if (charge > 0.02) {
    roundRectPath(ctx, x, y, w * charge, 11, 5.5);
    ctx.fill();
  }
  text(ctx, 'SHOT', carrier.x, y - 10, 10.5, '#ffffff', 800);
}

// Aim arrow from the carrier toward the pointer or the attacking goal.
export function paintAimArrow(ctx, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 30) return;
  const ux = dx / len;
  const uy = dy / len;
  const shown = Math.min(len, 120);
  ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(from.x + ux * 26, from.y + uy * 26);
  ctx.lineTo(from.x + ux * shown, from.y + uy * shown);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  const tipX = from.x + ux * (shown + 10);
  const tipY = from.y + uy * (shown + 10);
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - ux * 13 - uy * 6, tipY - uy * 13 + ux * 6);
  ctx.lineTo(tipX - ux * 13 + uy * 6, tipY - uy * 13 - ux * 6);
  ctx.closePath();
  ctx.fill();
}

export function paintBanner(ctx, state) {
  if (state.bannerTimer <= 0 || !state.banner) return;
  const age = state.banner;
  const big = age === 'GOAL!' || age === 'FULL TIME';
  const scale = big ? 1 : 0.62;
  const w = 560 * scale;
  const h = 118 * scale;
  const x = (VIEW.width - w) / 2;
  const y = 150;
  ctx.save();
  ctx.globalAlpha = clamp(state.bannerTimer / 0.4, 0, 1);
  panel(ctx, x, y, w, h, 'rgba(7,17,28,0.9)');
  text(ctx, state.banner, VIEW.width / 2, y + h * 0.4, 54 * scale, '#ffd166', 900);
  text(ctx, state.bannerSub, VIEW.width / 2, y + h * 0.78, 19 * scale, '#ffffff', 700);
  ctx.restore();
}

const DIFFICULTY_NAMES = ['Friendly', 'League', 'Cup Final'];

export function paintMenu(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,22,0.52)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 96, 700, 500, 'rgba(7,17,28,0.94)');
  text(ctx, 'FLOODLIT FIVES', VIEW.width / 2, 150, 58, '#ffd166', 900);
  text(ctx, 'Six-a-side cup football under the lights', VIEW.width / 2, 192, 19, '#c9d4e8', 600);

  crest(ctx, 452, 262, TEAMS[0]);
  text(ctx, TEAMS[0].name, 452, 306, 21, '#ffffff', 800);
  text(ctx, 'you', 452, 332, 14, '#7bd88f', 700);
  text(ctx, 'VS', VIEW.width / 2, 272, 30, '#ffd166', 900);
  crest(ctx, 828, 262, TEAMS[1]);
  text(ctx, TEAMS[1].name, 828, 306, 21, '#ffffff', 800);
  text(ctx, 'the visitors', 828, 332, 14, '#ff9aa2', 700);

  const rows = [
    ['Move', 'WASD / arrows — you steer the gold-ringed man'],
    ['Pass', 'J or left-click — led into his run, aim with the mouse'],
    ['Shoot', 'Hold K to charge, release to strike for the corner'],
    ['Tackle / press', 'L to lunge · SPACE switches to the nearest shirt'],
    ['Sprint', 'SHIFT — watch the stamina bar under your boots'],
  ];
  rows.forEach(([verb, how], i) => {
    const y = 382 + i * 30;
    text(ctx, verb, 470, y, 16, '#ffd166', 800, 'right');
    text(ctx, how, 492, y, 16, '#eef3fa', 600, 'left');
  });

  text(ctx, `Difficulty:  ${DIFFICULTY_NAMES[state.difficulty]}   (press 1 · 2 · 3)`, VIEW.width / 2, 552, 16, '#c9d4e8', 700);
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER — KICK OFF', VIEW.width / 2, 584 - 14, 22, '#7bd88f', 900);
  ctx.globalAlpha = 1;
}

export function paintFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,22,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 128, 600, 452, 'rgba(7,17,28,0.95)');
  const won = state.score[0] > state.score[1];
  const drew = state.score[0] === state.score[1];
  text(ctx, 'FULL TIME', VIEW.width / 2, 178, 44, '#ffd166', 900);
  crest(ctx, 480, 248, TEAMS[0]);
  crest(ctx, 800, 248, TEAMS[1]);
  text(ctx, `${state.score[0]} – ${state.score[1]}`, VIEW.width / 2, 252, 62, '#ffffff', 900);
  text(ctx, TEAMS[0].name, 480, 292, 17, '#ffffff', 700);
  text(ctx, TEAMS[1].name, 800, 292, 17, '#ffffff', 700);
  text(
    ctx,
    won ? 'Karang Bay lift the cup — the home end is bouncing!' : drew ? 'Honours even. The replay is at their place.' : 'Ember take it. The long walk back to the dressing room.',
    VIEW.width / 2,
    332,
    17.5,
    won ? '#7bd88f' : '#c9d4e8',
    700,
  );
  if (won) paintTrophy(ctx, VIEW.width / 2, 392);

  const stats = [
    ['Shots', state.shots[0], state.shots[1]],
    ['Possession', `${possessionShare(state, 0)}%`, `${possessionShare(state, 1)}%`],
    ['Goals', state.score[0], state.score[1]],
  ];
  stats.forEach(([label, home, away], i) => {
    const y = 448 + i * 32;
    text(ctx, String(home), 520, y, 18, '#ffd166', 800, 'right');
    text(ctx, label, VIEW.width / 2, y, 15, '#c9d4e8', 700);
    text(ctx, String(away), 760, y, 18, '#ff9aa2', 800, 'left');
  });
  text(ctx, 'ENTER — play the return fixture', VIEW.width / 2, 556, 17, '#7bd88f', 800);
}

function paintTrophy(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(-24, -26);
  ctx.lineTo(24, -26);
  ctx.quadraticCurveTo(24, 8, 0, 14);
  ctx.quadraticCurveTo(-24, 8, -24, -26);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-29, -14, 11, Math.PI * 0.5, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(29, -14, 11, Math.PI * 1.45, Math.PI * 0.5);
  ctx.stroke();
  ctx.fillRect(-4, 14, 8, 12);
  ctx.fillRect(-17, 26, 34, 7);
  ctx.restore();
}

export function paintPaused(ctx) {
  ctx.fillStyle = 'rgba(5,10,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 272, 400, 160);
  text(ctx, 'PAUSED', VIEW.width / 2, 326, 38, '#ffd166', 900);
  text(ctx, 'P to resume · M sound on/off', VIEW.width / 2, 376, 16, '#eef3fa', 600);
}
