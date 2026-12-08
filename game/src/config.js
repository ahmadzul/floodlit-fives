// Floodlit Fives — shared tuning: the pitch, the two clubs, and how a match runs.

export const VIEW = { width: 1280, height: 720 };

// The playing surface inside the stadium bowl. Goals sit on its left and
// right edges; Karang Bay (the player's club) attacks the right-hand goal.
export const PITCH = {
  left: 118,
  right: 1162,
  top: 118,
  bottom: 618,
  goalHalf: 62, // half the mouth of each goal, in pixels
  goalDepth: 34,
  boxWidth: 132,
  boxHalf: 138,
  sixWidth: 52,
  sixHalf: 78,
  centreX: 640,
  centreY: 368,
};

export const MATCH_SECONDS = 120; // two real minutes stand in for ninety
export const BALL_RADIUS = 9;
export const PLAYER_RADIUS = 15;

export const TEAMS = [
  {
    id: 'karang',
    name: 'Karang Bay',
    short: 'KAR',
    shirt: '#0e7c86',
    shirtDark: '#09545e',
    trim: '#ffd166',
    shorts: '#083b4c',
    socks: '#0e7c86',
    keeper: '#f4b942',
    attackDir: 1,
  },
  {
    id: 'ember',
    name: 'Ember Athletic',
    short: 'EMB',
    shirt: '#c1272d',
    shirtDark: '#8f1d22',
    trim: '#fff3e0',
    shorts: '#2b2d42',
    socks: '#c1272d',
    keeper: '#7bd88f',
    attackDir: -1,
  },
];

// Six-a-side shapes, written for a team attacking right and mirrored for the
// other club. x and y are fractions of the pitch; role steers the AI.
export const FORMATION = [
  { role: 'keeper', number: 1, name: 'Bimo', x: 0.035, y: 0.5, pace: 0.82 },
  { role: 'back', number: 4, name: 'Raka', x: 0.2, y: 0.28, pace: 0.94 },
  { role: 'back', number: 5, name: 'Seno', x: 0.2, y: 0.72, pace: 0.92 },
  { role: 'mid', number: 8, name: 'Dimas', x: 0.38, y: 0.5, pace: 1.0 },
  { role: 'wing', number: 7, name: 'Fajar', x: 0.46, y: 0.16, pace: 1.08 },
  { role: 'striker', number: 9, name: 'Galih', x: 0.47, y: 0.62, pace: 1.04 },
];

export const OPPONENT_NAMES = ['Vasko', 'Milo', 'Tomas', 'Ilya', 'Renzo', 'Cato'];

export const SKIN_TONES = ['#8d5524', '#a9713f', '#c68642', '#e0ac69', '#f1c27d', '#6f4420'];
export const HAIR_TONES = ['#191410', '#2d1d12', '#4a2c14', '#111111', '#5b3a1e', '#222222'];

export const TUNING = {
  walkSpeed: 168,
  sprintSpeed: 252,
  aiSpeed: 176,
  pressSpeed: 196,
  keeperSpeed: 215,
  ballFriction: 0.42, // fraction of speed kept after one second, roughly
  dribbleTouch: 26, // how far ahead of his boots the carrier keeps the ball
  tackleRange: 34,
  tackleCooldown: 0.85,
  passSpeed: 430,
  shotSpeed: 560,
  staminaDrain: 0.24,
  staminaRegen: 0.11,
};

export function pitchPoint(fx, fy, attackDir) {
  const x = attackDir > 0 ? fx : 1 - fx;
  return {
    x: PITCH.left + x * (PITCH.right - PITCH.left),
    y: PITCH.top + fy * (PITCH.bottom - PITCH.top),
  };
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
