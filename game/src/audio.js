// Starlight Surveyor — small synthesized sounds. No audio files: every blip
// is an oscillator, so the game stays a handful of static files.

/** A tiny synth: one AudioContext, lazily created on the first user gesture. */
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function blip(audio, freq, dur, type, gain) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

/** Two-note chime when a scan completes. */
export function playDiscovery(audio) {
  blip(audio, 660, 0.18, 'sine', 0.07);
  setTimeout(() => blip(audio, 990, 0.3, 'sine', 0.07), 120);
}

/** Warm three-note chord for a deep-scan relic. */
export function playRelic(audio) {
  blip(audio, 523, 0.22, 'triangle', 0.07);
  setTimeout(() => blip(audio, 659, 0.22, 'triangle', 0.07), 130);
  setTimeout(() => blip(audio, 784, 0.4, 'triangle', 0.07), 260);
}

/** Soft tick while a scan runs. */
export function playScanTick(audio) {
  blip(audio, 440, 0.06, 'square', 0.02);
}

/** Low thud when the hull takes a hit. */
export function playThud(audio) {
  blip(audio, 110, 0.15, 'sawtooth', 0.08);
}

/** Short rising chirp on launch. */
export function playLaunch(audio) {
  blip(audio, 330, 0.15, 'sine', 0.06);
  setTimeout(() => blip(audio, 494, 0.25, 'sine', 0.06), 110);
}
