// Reproducible screenshot stagings (?shot=cover|menu|goal|fulltime): real
// match states arranged so each frame shows the game at its most complete.

import { PITCH } from './config.js';
import { spawnConfetti } from './paint.js';
import { createMatch, giveBall, showBanner, teamPlayers } from './state.js';

function place(state, team, role, x, y) {
  const player = teamPlayers(state, team).find((p) => p.role === role);
  player.x = x;
  player.y = y;
  return player;
}

function spreadForAttack(state) {
  // Karang Bay pour forward; Ember backpedal toward their box.
  place(state, 0, 'keeper', 168, 380);
  place(state, 0, 'back', 372, 238);
  teamPlayers(state, 0).filter((p) => p.role === 'back')[1].x = 388;
  teamPlayers(state, 0).filter((p) => p.role === 'back')[1].y = 508;
  place(state, 0, 'mid', 618, 452);
  place(state, 0, 'wing', 842, 168);
  const striker = place(state, 0, 'striker', 884, 356);
  place(state, 1, 'keeper', 1112, 392);
  teamPlayers(state, 1).filter((p) => p.role === 'back')[0].x = 982;
  teamPlayers(state, 1).filter((p) => p.role === 'back')[0].y = 272;
  teamPlayers(state, 1).filter((p) => p.role === 'back')[1].x = 968;
  teamPlayers(state, 1).filter((p) => p.role === 'back')[1].y = 486;
  place(state, 1, 'mid', 806, 512);
  place(state, 1, 'wing', 724, 196);
  place(state, 1, 'striker', 642, 300);
  return striker;
}

export function stageShot(name) {
  const state = createMatch();
  state.time = 3.2;

  if (name === 'menu') {
    state.phase = 'menu';
    state.commentary = 'A cup night at Karang Bay — six-a-side, ninety minutes, one trophy.';
    return state;
  }

  if (name === 'goal') {
    const striker = spreadForAttack(state);
    state.phase = 'goal';
    state.clock = 92;
    state.score = [3, 2];
    state.shots = [9, 6];
    state.possession = [54, 40];
    state.crowd = 1;
    striker.x = 1010;
    striker.y = 330;
    striker.celebrateTimer = 2;
    place(state, 0, 'wing', 940, 250).celebrateTimer = 2;
    place(state, 0, 'mid', 900, 440).celebrateTimer = 2;
    state.ball.x = PITCH.right + 20;
    state.ball.y = PITCH.centreY - 26;
    state.ball.z = 12;
    state.owner = null;
    state.activeId = striker.id;
    showBanner(state, 'GOAL!', 'Galih bends it into the far corner — Karang Bay 3, Ember 2', 2.4);
    state.commentary = 'The net bulges and the home end erupts! Karang Bay lead late on!';
    spawnConfetti(state, 0);
    // Let the confetti fall a little so the frame is full of it.
    for (const piece of state.confetti) piece.y += 120 + (piece.x % 180);
    return state;
  }

  if (name === 'fulltime') {
    spreadForAttack(state);
    state.phase = 'fulltime';
    state.clock = 120;
    state.score = [3, 2];
    state.shots = [11, 8];
    state.possession = [58, 44];
    state.crowd = 0.94;
    state.ball.x = PITCH.centreX;
    state.ball.y = PITCH.centreY;
    state.owner = null;
    for (const p of teamPlayers(state, 0)) p.celebrateTimer = 2;
    state.commentary = 'Full time at Karang Bay — the cup stays by the sea!';
    spawnConfetti(state, 0);
    for (const piece of state.confetti) piece.y += 90 + (piece.x % 220);
    return state;
  }

  // Cover: the counter-attack at full stretch, shot charging.
  const striker = spreadForAttack(state);
  state.phase = 'play';
  state.clock = 89.6;
  state.score = [2, 2];
  state.shots = [8, 7];
  state.possession = [49, 43];
  state.crowd = 0.86;
  striker.vx = 210;
  striker.vy = -36;
  place(state, 0, 'wing', 902, 164).vx = 190;
  giveBall(state, striker);
  state.ball.x = striker.x + 30;
  state.ball.y = striker.y + 10;
  state.ball.trail = [
    { x: striker.x - 44, y: striker.y + 16, z: 0 },
    { x: striker.x - 22, y: striker.y + 13, z: 0 },
    { x: striker.x - 4, y: striker.y + 11, z: 0 },
  ];
  state.activeId = striker.id;
  state.charging = true;
  state.charge = 0.68;
  state.commentary = 'Galih drives at the last man — the whole ground rises as he shapes to shoot!';
  return state;
}

export const SHOT_NAMES = ['cover', 'menu', 'goal', 'fulltime'];
