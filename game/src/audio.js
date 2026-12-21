// audio.js — every sound is a WebAudio oscillator; no files, no network.
// Sounds only start after a user gesture, so screenshots stay silent.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, start, dur, type = 'sine', gain = 1, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noiseBurst(start, dur, gain = 0.5, lowpass = 900) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0, 0.07, 'triangle', 0.5); },
  pickup() { tone(523, 0, 0.12, 'triangle', 0.7); tone(784, 0.09, 0.16, 'triangle', 0.7); },
  locked() { noiseBurst(0, 0.12, 0.6, 500); tone(140, 0, 0.16, 'square', 0.25); },
  dialTick() { tone(1180, 0, 0.045, 'square', 0.22); },
  keyBeep() { tone(880, 0, 0.09, 'sine', 0.55); },
  denied() { tone(196, 0, 0.22, 'sawtooth', 0.3); tone(147, 0.16, 0.3, 'sawtooth', 0.3); },
  unlock() {
    noiseBurst(0, 0.08, 0.5, 2400);
    tone(392, 0.05, 0.14, 'triangle', 0.7);
    tone(587, 0.16, 0.2, 'triangle', 0.7);
    tone(880, 0.3, 0.32, 'sine', 0.6);
  },
  creak() { tone(90, 0, 0.7, 'sawtooth', 0.18, 55); noiseBurst(0.1, 0.5, 0.2, 420); },
  bell() {
    // The ninth bell itself: a struck partial stack, left to decay.
    for (const [f, g] of [[220, 0.9], [331, 0.5], [554, 0.34], [739, 0.2]]) tone(f, 0, 2.6, 'sine', g);
  },
  win() {
    sfx.bell();
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25 + i * 0.17, 0.5, 'triangle', 0.55));
  },
};
