// Floodlit Fives — the match loop: human hands on one gold-ringed man,
// eleven AI minds around him, goals, restarts, and a clock that ends it.

import { integratePlayer, steer, updateAi } from './ai.js';
import { audioReady, crowdSwell, playGoalRoar, playKick, playPost, playWhistle, setMuted } from './audio.js';
import { PITCH, TEAMS, TUNING, VIEW, clamp, distance } from './config.js';
import { createInput, endFrame, moveVector, shootHeld, sprinting, takePress } from './input.js';
import { paintMatch, spawnConfetti, stepConfetti } from './paint.js';
import { attemptTackle, attackingGoal, bestPassOption, dribble, passBall, placeRestart, shootBall, stepLooseBall } from './physics.js';
import { stageShot } from './shots.js';
import {
  activePlayer,
  createMatch,
  matchOver,
  ownerPlayer,
  resetKickoff,
  say,
  showBanner,
  teamPlayers,
} from './state.js';
import { paintAimArrow, paintBanner, paintChargeBar, paintControlsHint, paintFullTime, paintMenu, paintPaused, paintScorebug, paintTicker } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let state = shotName ? stageShot(shotName) : createMatch();
const input = createInput(canvas);
let lastTimestamp = performance.now();
let goalTimer = 0;
let restartTimer = 0;
let pendingRestart = null;
let kickoffTimer = 0;

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function startMatch() {
  const difficulty = state.difficulty;
  const muted = state.muted;
  state = createMatch();
  state.difficulty = difficulty;
  state.muted = muted;
  state.phase = 'kickoff';
  kickoffTimer = 1.1;
  showBanner(state, 'KICK OFF', 'Karang Bay to get us under way', 1.1);
  say(state, 'We are under way at Karang Bay — Ember in red, the hosts in teal and gold.');
  announce('Kick off. Karang Bay against Ember Athletic.');
  audioReady();
  playWhistle(1);
}

function switchActive() {
  const mates = teamPlayers(state, 0)
    .filter((p) => p.role !== 'keeper' && p.id !== state.activeId)
    .sort((a, b) => distance(a, state.ball) - distance(b, state.ball));
  if (mates[0]) state.activeId = mates[0].id;
}

function humanAimPoint(carrier) {
  if (input.aimFromMouse) return { x: input.pointer.x, y: input.pointer.y };
  const goal = attackingGoal(0);
  return { x: goal.x, y: PITCH.centreY + (carrier.y < PITCH.centreY ? 34 : -34) };
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'kick') playKick(event.power);
    if (event.type === 'post') playPost();
    if (event.type === 'save') crowdSwell(0.55);
    if (event.type === 'tackle') crowdSwell(0.35);
  }
}

function onGoal(scoringTeam) {
  state.phase = 'goal';
  state.lastScorer = scoringTeam;
  goalTimer = 2.6;  state.shake = scoringTeam === 0 ? 0.8 : 0.35;
  state.crowd = scoringTeam === 0 ? 1 : 0.55;
  spawnConfetti(state, scoringTeam);
  for (const p of teamPlayers(state, scoringTeam)) p.celebrateTimer = 2.4;
  const scorer = ownerPlayer(state);
  showBanner(
    state,
    'GOAL!',
    `${TEAMS[scoringTeam].name} ${state.score[scoringTeam]} — ${TEAMS[1 - scoringTeam].name} ${state.score[1 - scoringTeam]}`,
    2.4,
  );
  say(state, scoringTeam === 0
    ? 'The net bulges and the home end erupts — Karang Bay have scored!'
    : 'Ember silence the ground. Karang Bay must chase the game now.');
  announce(`Goal for ${TEAMS[scoringTeam].name}. Score ${state.score[0]} to ${state.score[1]}.`);
  playGoalRoar(scoringTeam === 0);
  void scorer;
}

function onFullTime() {
  state.phase = 'fulltime';
  state.charging = false;
  showBanner(state, 'FULL TIME', `${TEAMS[0].name} ${state.score[0]} — ${state.score[1]} ${TEAMS[1].name}`, 2.6);
  say(state, state.score[0] > state.score[1]
    ? 'Full time — Karang Bay lift the cup under their own floodlights!'
    : state.score[0] === state.score[1]
      ? 'Full time, honours even — nobody wanted that to end.'
      : 'Full time — Ember take the cup home tonight.');
  announce(`Full time. Karang Bay ${state.score[0]}, Ember Athletic ${state.score[1]}.`);
  playWhistle(3);
  if (state.score[0] > state.score[1]) spawnConfetti(state, 0);
}

function updateHuman(dt, events) {
  const me = activePlayer(state);
  const owner = ownerPlayer(state);
  const move = moveVector(input);
  const wantsSprint = sprinting(input) && me.stamina > 0.04 && (move.x !== 0 || move.y !== 0);
  const speed = (wantsSprint ? TUNING.sprintSpeed : TUNING.walkSpeed) * me.pace * (0.78 + me.stamina * 0.22);
  if (move.x !== 0 || move.y !== 0) {
    steer(me, { x: me.x + move.x * 90, y: me.y + move.y * 90 }, speed, dt);
    me.stamina = clamp(me.stamina + (wantsSprint ? -TUNING.staminaDrain : TUNING.staminaRegen * 0.6) * dt, 0, 1);
  } else {
    me.vx *= Math.pow(0.001, dt);
    me.vy *= Math.pow(0.001, dt);
    me.stamina = clamp(me.stamina + TUNING.staminaRegen * dt, 0, 1);
  }

  const iHaveIt = owner && owner.id === me.id;
  if (iHaveIt) {
    if (takePress(input, 'j', 'z', 'mouse-pass')) {
      const aim = input.aimFromMouse
        ? { x: input.pointer.x - me.x, y: input.pointer.y - me.y }
        : move.x !== 0 || move.y !== 0
          ? move
          : { x: 1, y: 0 };
      const len = Math.hypot(aim.x, aim.y) || 1;
      const mate = bestPassOption(state, me, { x: aim.x / len, y: aim.y / len });
      if (mate) passBall(state, me, mate, events);
    }
    if (shootHeld(input) || input.pressed.has('mouse-shoot')) {
      state.charging = true;
      state.charge = clamp(state.charge + dt * 1.25, 0, 1);
    } else if (state.charging) {
      shootBall(state, me, humanAimPoint(me), state.charge, events);
      state.charging = false;
      state.charge = 0;
    }
  } else {
    state.charging = false;
    state.charge = 0;
    if (takePress(input, 'l', 'c', 'j', 'z')) {
      if (owner && owner.team === 1) attemptTackle(state, me, events);
      else switchActive();
    }
    if (takePress(input, ' ')) switchActive();
  }
  if (takePress(input, ' ')) switchActive();
}

function updatePlay(dt) {
  const events = [];
  state.clock += dt;
  const owner = ownerPlayer(state);
  if (owner) state.possession[owner.team] += dt;

  updateHuman(dt, events);
  updateAi(state, dt, events);
  for (const player of state.players) integratePlayer(player, dt);

  const carrier = ownerPlayer(state);
  if (carrier) {
    dribble(state, carrier, dt);
  } else {
    const result = stepLooseBall(state, dt, events);
    if (result && result.kind === 'goal') onGoal(result.team);
    else if (result) {
      pendingRestart = result;
      state.phase = 'restart';
      restartTimer = 0.85;
      playWhistle(1);
    }
  }

  // The crowd breathes with the danger: louder near either goal.
  const danger = Math.abs(state.ball.x - PITCH.centreX) / (PITCH.right - PITCH.centreX);
  state.crowd = clamp(state.crowd + (0.3 + danger * 0.42 - state.crowd) * dt * 0.55, 0.18, 1);

  handleEvents(events);
  if (state.phase === 'play' && matchOver(state)) onFullTime();
}

function update(dt) {
  state.time += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  stepConfetti(state, dt);

  if (takePress(input, 'm')) {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state, state.muted ? 'Sound off — the crowd holds its breath.' : 'Sound on — hear that home end.');
  }

  switch (state.phase) {
    case 'menu':
      if (takePress(input, '1')) state.difficulty = 0;
      if (takePress(input, '2')) state.difficulty = 1;
      if (takePress(input, '3')) state.difficulty = 2;
      if (takePress(input, 'enter', ' ')) startMatch();
      break;
    case 'kickoff':
      kickoffTimer -= dt;
      for (const player of state.players) integratePlayer(player, dt);
      if (kickoffTimer <= 0) state.phase = 'play';
      break;
    case 'play':
      if (takePress(input, 'p', 'escape')) {
        state.phaseBeforePause = 'play';
        state.phase = 'paused';
        break;
      }
      updatePlay(dt);
      break;
    case 'goal':
      goalTimer -= dt;
      for (const player of state.players) integratePlayer(player, dt);
      if (goalTimer <= 0) {
        if (matchOver(state)) {
          onFullTime();
        } else {
          const conceded = 1 - (state.lastScorer ?? 0);
          resetKickoff(state, conceded);
          state.phase = 'kickoff';
          kickoffTimer = 1.0;
          showBanner(state, 'KICK OFF', `${TEAMS[conceded].name} restart`, 1.0);
          playWhistle(1);
        }
      }
      break;
    case 'restart':
      restartTimer -= dt;
      for (const player of state.players) integratePlayer(player, dt);
      if (restartTimer <= 0 && pendingRestart) {
        placeRestart(state, pendingRestart);
        pendingRestart = null;
        state.phase = 'play';
      }
      break;
    case 'paused':
      if (takePress(input, 'p', 'escape', 'enter')) state.phase = state.phaseBeforePause;
      break;
    case 'fulltime':
      for (const player of state.players) integratePlayer(player, dt);
      if (takePress(input, 'enter', ' ')) startMatch();
      break;
    default:
      break;
  }
  endFrame(input);
}

function draw() {
  paintMatch(ctx, state);
  const carrier = ownerPlayer(state);
  if (state.phase === 'play' && carrier && carrier.team === 0 && carrier.id === state.activeId) {
    paintAimArrow(ctx, carrier, humanAimPoint(carrier));
  }
  paintChargeBar(ctx, state, carrier);
  paintScorebug(ctx, state);
  paintControlsHint(ctx, state);
  paintTicker(ctx, state);
  paintBanner(ctx, state);
  if (state.phase === 'menu') paintMenu(ctx, state);
  if (state.phase === 'fulltime') paintFullTime(ctx, state);
  if (state.phase === 'paused') paintPaused(ctx);
}

function frame(timestamp) {
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = timestamp;
  if (!shotName) update(dt);
  draw();
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => {
  audioReady();
  if (state.phase === 'menu' || state.phase === 'fulltime') startMatch();
});

requestAnimationFrame(frame);
