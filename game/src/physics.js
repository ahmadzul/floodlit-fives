// Ball physics and the kicks: passes that travel, shots that rise, posts,
// nets, keepers' gloves, and the restarts when the ball leaves the pitch.

import { BALL_RADIUS, PITCH, TEAMS, TUNING, clamp, distance } from './config.js';
import { giveBall, ownerPlayer, placeBallAtFeet, playerById, releaseBall, say, showBanner, teamPlayers } from './state.js';

export function goalMouth(teamDefending) {
  // The goal a club defends: Karang Bay's is on the left, Ember's on the right.
  const x = teamDefending === 0 ? PITCH.left : PITCH.right;
  return { x, top: PITCH.centreY - PITCH.goalHalf, bottom: PITCH.centreY + PITCH.goalHalf };
}

export function attackingGoal(team) {
  return goalMouth(1 - team);
}

function aimVector(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, len };
}

// A ground pass to a team-mate, led into his run so the move keeps flowing.
export function passBall(state, passer, receiver, events) {
  const lead = 0.32;
  const target = { x: receiver.x + receiver.vx * lead, y: receiver.y + receiver.vy * lead };
  const aim = aimVector(state.ball, target);
  const speed = clamp(300 + aim.len * 0.55, TUNING.passSpeed - 90, TUNING.passSpeed + 190);
  releaseBall(state, aim.x * speed, aim.y * speed, 0);
  state.passTargetId = receiver.id;
  state.lastTouchTeam = passer.team;
  passer.kickTimer = 0.28;
  events.push({ type: 'kick', power: 0.35 });
  if (passer.team === 0) say(state, `${passer.name} slides it through to ${receiver.name} — Karang Bay are moving it nicely.`);
}

// A shot: charge sets the pace, aim sets the corner, height sells the strike.
export function shootBall(state, shooter, aimPoint, charge, events) {
  const aim = aimVector(state.ball, aimPoint);
  const power = clamp(charge, 0.25, 1);
  const speed = TUNING.shotSpeed * (0.72 + power * 0.55);
  releaseBall(state, aim.x * speed, aim.y * speed, 90 + power * 210);
  state.passTargetId = null;
  state.lastTouchTeam = shooter.team;
  state.shots[shooter.team]++;
  shooter.shotTimer = 1.4;
  shooter.kickTimer = 0.4;
  events.push({ type: 'kick', power: 0.6 + power * 0.4 });
  say(state, shooter.team === 0
    ? `${shooter.name} lets fly from distance!`
    : `${shooter.name} strikes for Ember — hearts in mouths at Karang Bay!`);
}

// The carrier keeps the ball a touch ahead of his boots, turning with him.
export function dribble(state, carrier, dt) {
  const speed = Math.hypot(carrier.vx, carrier.vy);
  const dirX = speed > 12 ? carrier.vx / speed : TEAMS[carrier.team].attackDir;
  const dirY = speed > 12 ? carrier.vy / speed : 0;
  const touch = TUNING.dribbleTouch + speed * 0.045;
  const wantX = carrier.x + dirX * touch;
  const wantY = carrier.y + dirY * touch + 7;
  const ease = Math.min(1, dt * 14);
  state.ball.x += (wantX - state.ball.x) * ease;
  state.ball.y += (wantY - state.ball.y) * ease;
  state.ball.z = 0;
  state.ball.spin += speed * dt * 0.05;
}

// One step of a loose ball. Returns 'goal' with the scoring team, 'out' with
// the restart, or null while play rolls on.
export function stepLooseBall(state, dt, events) {
  const ball = state.ball;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 620 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 130 ? -ball.vz * 0.42 : 0;
      if (ball.vz > 0) events.push({ type: 'bounce' });
    }
  }
  const drag = Math.pow(TUNING.ballFriction, dt);
  if (ball.z === 0) {
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    ball.vx *= Math.pow(0.86, dt);
    ball.vy *= Math.pow(0.86, dt);
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;

  const scored = checkGoal(state, events);
  if (scored !== null) return scored;
  bounceOffPosts(state, events);
  const saved = keeperSave(state, events);
  if (saved) return null;
  const gathered = gatherLooseBall(state, events);
  if (gathered) return null;
  return checkOut(state);
}

function checkGoal(state, events) {
  const ball = state.ball;
  for (let defending = 0; defending < 2; defending++) {
    const mouth = goalMouth(defending);
    const crossed = defending === 0 ? ball.x < mouth.x - 6 : ball.x > mouth.x + 6;
    if (crossed && ball.y > mouth.top + 4 && ball.y < mouth.bottom - 4 && ball.z < 46) {
      const scoringTeam = 1 - defending;
      state.score[scoringTeam]++;
      // The net swallows it: kill the pace, leave the ball in the goal.
      ball.vx *= 0.12;
      ball.vy *= 0.12;
      ball.x = mouth.x + (defending === 0 ? -PITCH.goalDepth + 12 : PITCH.goalDepth - 12);
      events.push({ type: 'goal', team: scoringTeam });
      return { kind: 'goal', team: scoringTeam };
    }
  }
  return null;
}

function bounceOffPosts(state, events) {
  const ball = state.ball;
  for (let defending = 0; defending < 2; defending++) {
    const mouth = goalMouth(defending);
    for (const postY of [mouth.top, mouth.bottom]) {
      const d = Math.hypot(ball.x - mouth.x, ball.y - postY);
      if (d < BALL_RADIUS + 5 && ball.z < 50) {
        const nx = (ball.x - mouth.x) / (d || 1);
        const ny = (ball.y - postY) / (d || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        ball.x = mouth.x + nx * (BALL_RADIUS + 6);
        ball.y = postY + ny * (BALL_RADIUS + 6);
        events.push({ type: 'post' });
        say(state, 'Off the woodwork! The whole ground gasps as one.');
        state.crowd = Math.min(1, state.crowd + 0.35);
      }
    }
  }
}

// A keeper who reads it gets gloves to it; a beaten keeper watches it fly by.
function keeperSave(state, events) {
  const ball = state.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 240) return false;
  for (let team = 0; team < 2; team++) {
    const keeper = teamPlayers(state, team).find((p) => p.role === 'keeper');
    const mouth = goalMouth(team);
    const headingIn = team === 0 ? ball.vx < -60 : ball.vx > 60;
    if (!headingIn || Math.abs(ball.x - mouth.x) > 190) continue;
    if (distance(ball, keeper) < 34 && ball.z < 52) {
      keeper.diveTimer = 0.55;
      keeper.diveDir = ball.y < keeper.y ? -1 : 1;
      const away = team === 0 ? 1 : -1;
      ball.vx = away * (190 + Math.random() * 120);
      ball.vy = (ball.y < PITCH.centreY ? -1 : 1) * (150 + Math.random() * 160);
      ball.vz = 120;
      state.lastTouchTeam = team;
      events.push({ type: 'save', team });
      say(state, team === 0
        ? `${keeper.name} gets a strong hand to it — what a save!`
        : `Turned away by ${keeper.name}! Karang Bay were already celebrating.`);
      state.crowd = Math.min(1, state.crowd + 0.4);
      return true;
    }
  }
  return false;
}

// First boot to a loose ball owns it — a pass finds its man, a clearance
// becomes a duel. Keepers gather anything slow near their box.
function gatherLooseBall(state, events) {
  const ball = state.ball;
  if (ball.z > 26) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  const candidates = [...state.players].sort((a, b) => distance(ball, a) - distance(ball, b));
  for (const p of candidates) {
    const reach = p.role === 'keeper' ? 32 : 28;
    if (distance(ball, p) > reach) continue;
    if (speed > 520 && p.id !== state.passTargetId) continue; // too hot to control
    const wasPass = state.passTargetId === p.id;
    giveBall(state, p);
    if (p.team === 0 && p.role !== 'keeper') state.activeId = p.id;
    events.push({ type: wasPass ? 'receive' : 'gather', team: p.team });
    if (!wasPass && speed > 200) {
      say(state, p.team === 0
        ? `${p.name} wins the loose ball for Karang Bay.`
        : `${p.name} steps in and Ember come away with it.`);
    }
    return true;
  }
  return false;
}

function checkOut(state) {
  const ball = state.ball;
  if (ball.y < PITCH.top - 6 || ball.y > PITCH.bottom + 6) {
    const team = 1 - state.lastTouchTeam;
    return { kind: 'throw', team, x: clamp(ball.x, PITCH.left + 30, PITCH.right - 30), y: ball.y < PITCH.centreY ? PITCH.top + 16 : PITCH.bottom - 16 };
  }
  if (ball.x < PITCH.left - 8 || ball.x > PITCH.right + 8) {
    const defending = ball.x < PITCH.centreX ? 0 : 1;
    if (state.lastTouchTeam === defending) {
      const team = 1 - defending;
      return { kind: 'corner', team, x: defending === 0 ? PITCH.left + 18 : PITCH.right - 18, y: ball.y < PITCH.centreY ? PITCH.top + 18 : PITCH.bottom - 18 };
    }
    return { kind: 'goalkick', team: defending, x: defending === 0 ? PITCH.left + 74 : PITCH.right - 74, y: PITCH.centreY };
  }
  return null;
}

// Place a restart: the ball on its spot, the nearest outfielder over it.
export function placeRestart(state, restart) {
  for (const p of state.players) {
    const shift = (state.ball.x - PITCH.centreX) * 0.12;
    p.x += (p.home.x + shift - p.x) * 0.55;
    p.y += (p.home.y - p.y) * 0.55;
  }
  const takers = teamPlayers(state, restart.team).filter((p) => p.role !== 'keeper');
  const taker = restart.kind === 'goalkick'
    ? teamPlayers(state, restart.team).find((p) => p.role === 'keeper')
    : takers.sort((a, b) => distance(a, restart) - distance(b, restart))[0];
  taker.x = restart.x - TEAMS[restart.team].attackDir * 20;
  taker.y = restart.y;
  state.ball.x = restart.x;
  state.ball.y = restart.y;
  state.ball.z = 0;
  giveBall(state, taker);
  placeBallAtFeet(state, taker);
  if (restart.team === 0 && taker.role !== 'keeper') state.activeId = taker.id;
  const labels = { throw: 'Throw-in', corner: 'Corner kick', goalkick: 'Goal kick' };
  showBanner(state, labels[restart.kind] || 'Restart', `${TEAMS[restart.team].name} ball`, 1.15);
  say(state, restart.kind === 'corner'
    ? `Corner to ${TEAMS[restart.team].name} — bodies pile into the box.`
    : `${labels[restart.kind]} for ${TEAMS[restart.team].name}.`);
}

// A tackle: win it clean, poke it loose, or lunge at fresh air.
export function attemptTackle(state, tackler, events) {
  const carrier = ownerPlayer(state);
  if (!carrier || carrier.team === tackler.team || tackler.tackleTimer > 0) return false;
  tackler.tackleTimer = TUNING.tackleCooldown;
  tackler.kickTimer = 0.3;
  const d = distance(tackler, carrier);
  if (d > TUNING.tackleRange + 14) {
    tackler.stumbleTimer = 0.45;
    events.push({ type: 'whiff' });
    return true;
  }
  const clean = d < TUNING.tackleRange - 6;
  if (clean) {
    giveBall(state, tackler);
    carrier.stumbleTimer = 0.5;
    if (tackler.team === 0) state.activeId = tackler.id;
    events.push({ type: 'tackle', team: tackler.team });
    say(state, tackler.team === 0
      ? `${tackler.name} times it perfectly — Karang Bay break!`
      : `${tackler.name} robs him! Ember turn defence into attack.`);
  } else {
    releaseBall(state, (Math.random() - 0.5) * 260, (Math.random() - 0.5) * 260, 40);
    state.passTargetId = null;
    carrier.stumbleTimer = 0.35;
    events.push({ type: 'poke' });
    say(state, 'Poked loose! Both sides dive on the second ball.');
  }
  state.crowd = Math.min(1, state.crowd + 0.18);
  return true;
}

export function nearestOpponent(state, player) {
  return teamPlayers(state, 1 - player.team)
    .filter((p) => p.role !== 'keeper')
    .sort((a, b) => distance(a, player) - distance(b, player))[0];
}

export function bestPassOption(state, passer, aimDir) {
  const mates = teamPlayers(state, passer.team).filter((p) => p.id !== passer.id && p.role !== 'keeper');
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const len = Math.hypot(dx, dy) || 1;
    const alignment = aimDir ? (dx / len) * aimDir.x + (dy / len) * aimDir.y : dx / len * TEAMS[passer.team].attackDir;
    const openness = distance(mate, nearestOpponent(state, mate));
    const score = alignment * 320 + Math.min(openness, 160) - Math.abs(len - 240) * 0.22;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export { playerById };
