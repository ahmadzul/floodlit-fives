// Match state: players, ball, clock, score, and the resets between phases.

import { FORMATION, HAIR_TONES, MATCH_SECONDS, OPPONENT_NAMES, PITCH, SKIN_TONES, TEAMS, pitchPoint } from './config.js';

let nextPlayerId = 1;

function makePlayer(teamIndex, slot, index) {
  const team = TEAMS[teamIndex];
  const home = pitchPoint(slot.x, slot.y, team.attackDir);
  return {
    id: nextPlayerId++,
    team: teamIndex,
    role: slot.role,
    number: slot.number,
    name: teamIndex === 0 ? slot.name : OPPONENT_NAMES[index],
    pace: slot.pace,
    home,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    face: team.attackDir,
    runPhase: index * 1.7 + teamIndex * 0.9,
    stamina: 1,
    tackleTimer: 0,
    shotTimer: 0,
    stumbleTimer: 0,
    kickTimer: 0,
    diveTimer: 0,
    diveDir: 0,
    celebrateTimer: 0,
    skin: SKIN_TONES[(index + teamIndex * 3) % SKIN_TONES.length],
    hair: HAIR_TONES[(index * 2 + teamIndex) % HAIR_TONES.length],
    targetX: home.x,
    targetY: home.y,
    thinkTimer: Math.random() * 0.25,
  };
}

export function createMatch() {
  nextPlayerId = 1;
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((slot, index) => players.push(makePlayer(team, slot, index)));
  }
  const state = {
    phase: 'menu', // menu | kickoff | play | goal | restart | fulltime | paused
    phaseBeforePause: 'play',
    time: 0,
    clock: 0,
    score: [0, 0],
    shots: [0, 0],
    possession: [0, 0],
    players,
    ball: freshBall(),
    owner: null, // player id carrying the ball, or null while it travels
    lastTouchTeam: 0,
    activeId: null,
    passTargetId: null,
    charge: 0,
    charging: false,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    commentary: 'Under the floodlights at Karang Bay — Ember Athletic are the visitors tonight.',
    crowd: 0.35, // 0 hushed .. 1 roaring
    confetti: [],
    shake: 0,
    restartTeam: 0,
    restartKind: 'kickoff',
    difficulty: 1, // 0 friendly, 1 league, 2 cup final
    muted: false,
    seedNote: '',
  };
  resetKickoff(state, 0);
  state.phase = 'menu';
  return state;
}

export function freshBall() {
  return {
    x: PITCH.centreX,
    y: PITCH.centreY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    trail: [],
  };
}

export function playerById(state, id) {
  return state.players.find((p) => p.id === id) || null;
}

export function teamPlayers(state, team) {
  return state.players.filter((p) => p.team === team);
}

export function activePlayer(state) {
  return playerById(state, state.activeId) || teamPlayers(state, 0)[3];
}

export function ownerPlayer(state) {
  return state.owner === null ? null : playerById(state, state.owner);
}

// Everyone back to their shape, ball on the spot, the named club to kick off.
export function resetKickoff(state, kickingTeam) {
  for (const p of state.players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.face = TEAMS[p.team].attackDir;
    p.stumbleTimer = 0;
    p.diveTimer = 0;
  }
  state.ball = freshBall();
  const striker = teamPlayers(state, kickingTeam).find((p) => p.role === 'striker');
  striker.x = PITCH.centreX - TEAMS[kickingTeam].attackDir * 22;
  striker.y = PITCH.centreY;
  giveBall(state, striker);
  state.activeId = kickingTeam === 0 ? striker.id : teamPlayers(state, 0)[3].id;
  state.charge = 0;
  state.charging = false;
}

export function giveBall(state, player) {
  state.owner = player.id;
  state.lastTouchTeam = player.team;
  state.passTargetId = null;
  placeBallAtFeet(state, player);
}

export function placeBallAtFeet(state, player) {
  const dir = TEAMS[player.team].attackDir;
  state.ball.x = player.x + dir * 24;
  state.ball.y = player.y + 8;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
}

export function releaseBall(state, vx, vy, vz = 0) {
  state.owner = null;
  state.ball.vx = vx;
  state.ball.vy = vy;
  state.ball.vz = vz;
  state.ball.trail = [];
}

export function showBanner(state, title, sub, seconds = 2.2) {
  state.banner = title;
  state.bannerSub = sub;
  state.bannerTimer = seconds;
}

export function say(state, line) {
  state.commentary = line;
}

// The match clock reads like a real one: two minutes of play, ninety shown.
export function clockText(state) {
  const shown = Math.min(90, Math.floor((state.clock / MATCH_SECONDS) * 90));
  const seconds = Math.floor(((state.clock / MATCH_SECONDS) * 90 - shown) * 60);
  return `${String(shown).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function matchOver(state) {
  return state.clock >= MATCH_SECONDS;
}

export function possessionShare(state, team) {
  const total = state.possession[0] + state.possession[1];
  if (total <= 0) return 50;
  return Math.round((state.possession[team] / total) * 100);
}
