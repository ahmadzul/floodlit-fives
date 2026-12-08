// Synthesized sound: boot on leather, the referee's whistle, a crowd that
// swells when the ball crosses the line. No audio files, no network.

let ctx = null;
let crowdGain = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.05;
}

export function audioReady() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return false;
  }
  startCrowdBed();
  return true;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// A low wash of thousands of voices, always there under the floodlights.
function startCrowdBed() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 520;
  filter.Q.value = 0.55;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = muted ? 0 : 0.05;
  source.connect(filter).connect(crowdGain).connect(ctx.destination);
  source.start();
}

export function crowdSwell(amount) {
  if (!ctx || muted || !crowdGain) return;
  const now = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
  crowdGain.gain.linearRampToValueAtTime(0.05 + amount * 0.16, now + 0.18);
  crowdGain.gain.exponentialRampToValueAtTime(0.05, now + 2.6);
}

function thump(frequency, seconds, gainValue) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(frequency * 0.45, ctx.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playKick(power = 0.4) {
  thump(120 + power * 60, 0.13, 0.12 + power * 0.2);
}

export function playPost() {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 1180;
  gain.gain.setValueAtTime(0.14, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.7);
}

export function playWhistle(blasts = 1) {
  if (!ctx || muted) return;
  for (let i = 0; i < blasts; i++) {
    const start = ctx.currentTime + i * 0.34;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, start);
    osc.frequency.linearRampToValueAtTime(2480, start + 0.16);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.055, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  }
}

export function playGoalRoar(homeGoal) {
  crowdSwell(homeGoal ? 1 : 0.45);
  thump(74, 0.5, 0.22);
  if (homeGoal) setTimeout(() => playWhistle(1), 650);
}
