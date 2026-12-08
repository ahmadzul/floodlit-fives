// The other eleven minds: team shape that slides with the ball, pressing in
// pairs, wingers holding width, a carrier who dribbles, passes, and shoots.

import { PITCH, TEAMS, TUNING, clamp, distance } from './config.js';
import { attackingGoal, attemptTackle, bestPassOption, goalMouth, nearestOpponent, passBall, shootBall } from './physics.js';
import { ownerPlayer, teamPlayers } from './state.js';

const DIFFICULTY = [
  { press: 0.82, pace: 0.9, shootRange: 250, think: 0.34 },
  { press: 1.0, pace: 1.0, shootRange: 300, think: 0.24 },
  { press: 1.18, pace: 1.09, shootRange: 345, think: 0.16 },
];

export function difficultyTuning(state) {
  return DIFFICULTY[state.difficulty] || DIFFICULTY[1];
}

// Where a player without the ball wants to stand: his shape, slid toward the
// ball so the whole team breathes as one.
function shapeTarget(state, player) {
  const ball = state.ball;
  const owner = ownerPlayer(state);
  const weHaveIt = owner && owner.team === player.team;
  const slideX = (ball.x - PITCH.centreX) * (weHaveIt ? 0.34 : 0.26);
  const slideY = (ball.y - PITCH.centreY) * 0.22;
  let x = player.home.x + slideX;
  let y = player.home.y + slideY;
  if (player.role === 'wing' && weHaveIt) {
    y = player.home.y < PITCH.centreY ? PITCH.top + 52 : PITCH.bottom - 52; // hug the touchline
    x += TEAMS[player.team].attackDir * 90;
  }
  if (player.role === 'striker' && weHaveIt) {
    x += TEAMS[player.team].attackDir * 70; // pin the last defender
  }
  if ((player.role === 'back') && !weHaveIt) {
    x -= TEAMS[player.team].attackDir * 26; // drop toward our goal
  }
  return {
    x: clamp(x, PITCH.left + 26, PITCH.right - 26),
    y: clamp(y, PITCH.top + 30, PITCH.bottom - 30),
  };
}

function keeperTarget(state, keeper) {
  const mouth = goalMouth(keeper.team);
  const ball = state.ball;
  const out = clamp(46 - Math.abs(ball.x - mouth.x) * 0.05, 18, 46);
  const x = mouth.x + (keeper.team === 0 ? out : -out);
  const y = clamp(PITCH.centreY + (ball.y - PITCH.centreY) * 0.62, mouth.top + 12, mouth.bottom - 12);
  return { x, y };
}

// Move a player toward a point at a chosen pace, easing in as he arrives.
export function steer(player, target, speed, dt) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    player.vx *= 0.7;
    player.vy *= 0.7;
    return;
  }
  const want = Math.min(speed, d * 4.2);
  const blend = Math.min(1, dt * 7);
  player.vx += ((dx / d) * want - player.vx) * blend;
  player.vy += ((dy / d) * want - player.vy) * blend;
}

export function integratePlayer(player, dt) {
  if (player.stumbleTimer > 0) {
    player.vx *= Math.pow(0.02, dt);
    player.vy *= Math.pow(0.02, dt);
  }
  player.x = clamp(player.x + player.vx * dt, PITCH.left - 26, PITCH.right + 26);
  player.y = clamp(player.y + player.vy * dt, PITCH.top - 18, PITCH.bottom + 18);
  const speed = Math.hypot(player.vx, player.vy);
  player.runPhase += speed * dt * 0.055;
  if (Math.abs(player.vx) > 14) player.face = player.vx > 0 ? 1 : -1;
  player.tackleTimer = Math.max(0, player.tackleTimer - dt);
  player.shotTimer = Math.max(0, (player.shotTimer || 0) - dt);
  player.stumbleTimer = Math.max(0, player.stumbleTimer - dt);
  player.kickTimer = Math.max(0, player.kickTimer - dt);
  player.diveTimer = Math.max(0, player.diveTimer - dt);
  player.celebrateTimer = Math.max(0, player.celebrateTimer - dt);
}

// Ember's carrier: drive at goal, slip the press with a pass, shoot in range.
function emberCarrierBrain(state, carrier, dt, events) {
  const tune = difficultyTuning(state);
  const goal = attackingGoal(1);
  carrier.thinkTimer -= dt;
  const pressure = distance(carrier, nearestOpponent(state, carrier));
  const goalDist = Math.hypot(goal.x - carrier.x, PITCH.centreY - carrier.y);

  if (carrier.thinkTimer <= 0) {
    carrier.thinkTimer = tune.think + Math.random() * 0.12;
    if (goalDist < tune.shootRange && Math.abs(carrier.y - PITCH.centreY) < 210 && carrier.shotTimer <= 0) {
      const corner = PITCH.centreY + (carrier.y < PITCH.centreY ? 38 : -38) + (Math.random() - 0.5) * 26;
      shootBall(state, carrier, { x: goal.x, y: corner }, 0.55 + Math.random() * 0.4, events);
      return;
    }
    if (pressure < 74 && Math.random() < 0.78) {
      const mate = bestPassOption(state, carrier, { x: -1, y: (PITCH.centreY - carrier.y) / 400 });
      if (mate) {
        passBall(state, carrier, mate, events);
        return;
      }
    }
    if (Math.random() < 0.16) {
      const mate = bestPassOption(state, carrier, null);
      if (mate && mate.x < carrier.x + 40) passBall(state, carrier, mate, events);
    }
  }

  // Dribble: toward goal, veering away from the nearest Karang shirt.
  const chaser = nearestOpponent(state, carrier);
  let tx = goal.x;
  let ty = PITCH.centreY + Math.sin(state.time * 1.6 + carrier.id) * 90;
  if (distance(carrier, chaser) < 120) {
    ty += carrier.y < chaser.y ? -130 : 130;
    tx -= 30;
  }
  steer(carrier, { x: tx, y: clamp(ty, PITCH.top + 36, PITCH.bottom - 36) }, TUNING.aiSpeed * carrier.pace * tune.pace, dt);
}

// A Karang team-mate with the ball (after a loose-ball win) plays it simple:
// one touch back to the player, so control always returns to human hands.
function karangCarrierBrain(state, carrier, dt, events) {
  carrier.thinkTimer -= dt;
  const goal = attackingGoal(0);
  if (Math.hypot(goal.x - carrier.x, PITCH.centreY - carrier.y) < 235 && carrier.shotTimer <= 0) {
    const corner = PITCH.centreY + (carrier.y < PITCH.centreY ? 36 : -36);
    shootBall(state, carrier, { x: goal.x, y: corner }, 0.7, events);
    return;
  }
  if (carrier.thinkTimer <= 0) {
    carrier.thinkTimer = 0.5;
    const mate = bestPassOption(state, carrier, { x: 1, y: 0 });
    if (mate) {
      passBall(state, carrier, mate, events);
      return;
    }
  }
  steer(carrier, { x: goal.x, y: PITCH.centreY }, TUNING.aiSpeed * 0.92, dt);
}

// Everyone the human is not steering, for one tick.
export function updateAi(state, dt, events) {
  const owner = ownerPlayer(state);
  const tune = difficultyTuning(state);

  for (const player of state.players) {
    if (player.id === state.activeId && player.team === 0) continue;
    if (owner && player.id === owner.id) {
      if (player.role === 'keeper') {
        steer(player, keeperTarget(state, player), TUNING.keeperSpeed * 0.6, dt);
        player.thinkTimer -= dt;
        if (player.thinkTimer <= 0) {
          player.thinkTimer = 0.9;
          const mate = bestPassOption(state, player, { x: TEAMS[player.team].attackDir, y: 0 });
          if (mate) passBall(state, player, mate, events);
        }
      } else if (player.team === 1) emberCarrierBrain(state, player, dt, events);
      else karangCarrierBrain(state, player, dt, events);
      continue;
    }
    if (player.role === 'keeper') {
      steer(player, keeperTarget(state, player), TUNING.keeperSpeed, dt);
      continue;
    }

    const defending = owner && owner.team !== player.team;
    const loose = !owner;
    let target = shapeTarget(state, player);
    let speed = TUNING.aiSpeed * player.pace * (player.team === 1 ? tune.pace : 0.97);

    if (defending || loose) {
      // The two nearest shirts hunt the ball; the rest hold the shape.
      const hunters = teamPlayers(state, player.team)
        .filter((p) => p.role !== 'keeper')
        .sort((a, b) => distance(a, state.ball) - distance(b, state.ball))
        .slice(0, 2);
      const rank = hunters.findIndex((p) => p.id === player.id);
      if (rank === 0) {
        target = { x: state.ball.x, y: state.ball.y };
        speed = TUNING.pressSpeed * (player.team === 1 ? tune.press : 0.96);
        if (owner && distance(player, owner) < TUNING.tackleRange + 8 && player.tackleTimer <= 0) {
          if (Math.random() < dt * (player.team === 1 ? 2.0 * tune.press : 1.7)) {
            attemptTackle(state, player, events);
          }
        }
      } else if (rank === 1) {
        // Second man cuts the passing lane instead of diving in.
        target = {
          x: state.ball.x - TEAMS[player.team].attackDir * 86,
          y: state.ball.y + (player.y < state.ball.y ? -64 : 64),
        };
        speed = TUNING.pressSpeed * 0.92;
      }
    }

    // Stamina: pressing burns it, shape-running restores it.
    const running = Math.hypot(player.vx, player.vy) > 190;
    player.stamina = clamp(player.stamina + (running ? -TUNING.staminaDrain : TUNING.staminaRegen) * dt, 0.25, 1);
    steer(player, target, speed * (0.72 + player.stamina * 0.28), dt);
  }
}
