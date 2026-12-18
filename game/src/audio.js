// Nine Lanterns — synthesized sound effects.
// Every sound is generated with WebAudio oscillators and filtered noise, so
// the game ships no audio files and works fully offline.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, duration, type, gainValue) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.02);
}

function noiseBurst(start, duration, gainValue, filterFreq) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export function playDeal() {
  noiseBurst(0, 0.09, 0.12, 1800);
  noiseBurst(0.07, 0.09, 0.1, 2200);
}

export function playFlip() {
  noiseBurst(0, 0.06, 0.14, 2600);
  tone(620, 0.01, 0.06, 'triangle', 0.05);
}

export function playSelect() {
  tone(840, 0, 0.05, 'sine', 0.05);
}

export function playExact() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, i * 0.07, 0.28, 'sine', 0.11));
  noiseBurst(0.05, 0.2, 0.05, 3400);
}

export function playBust() {
  tone(160, 0, 0.3, 'sawtooth', 0.08);
  tone(110, 0.08, 0.34, 'triangle', 0.1);
  noiseBurst(0, 0.25, 0.09, 500);
}

export function playGust() {
  noiseBurst(0, 0.22, 0.1, 900);
  tone(440, 0.05, 0.16, 'sine', 0.05);
}

export function playWin() {
  [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => tone(freq, i * 0.1, 0.4, 'sine', 0.11));
}

export function playLose() {
  [392, 349.23, 311.13, 261.63].forEach((freq, i) => tone(freq, i * 0.13, 0.34, 'triangle', 0.09));
}

export function playPair() {
  tone(880, 0, 0.14, 'sine', 0.08);
  tone(1174.66, 0.07, 0.18, 'sine', 0.08);
}

export function playSwap() {
  noiseBurst(0, 0.08, 0.1, 1400);
  tone(520, 0.03, 0.07, 'triangle', 0.05);
}
