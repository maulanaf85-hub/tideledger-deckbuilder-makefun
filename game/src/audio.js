// Procedural WebAudio for the harbour: card slaps, coin clinks, gull cries,
// a ship's bell for bosses and the wash of the tide. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, { type = 'sine', gain = 0.1, slide = 0, delay = 0 } = {}) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  card() { tone(700, 0.07, { type: 'triangle', gain: 0.05, slide: -300 }); },
  hit() { tone(180, 0.14, { type: 'sawtooth', gain: 0.09, slide: -90 }); },
  block() { tone(320, 0.12, { type: 'square', gain: 0.04 }); },
  coin() { tone(1560, 0.1, { gain: 0.05 }); tone(2090, 0.16, { gain: 0.04, delay: 0.06 }); },
  hurt() { tone(240, 0.25, { type: 'sawtooth', gain: 0.09, slide: -130 }); },
  poison() { tone(500, 0.3, { gain: 0.05, slide: -320 }); },
  tide() { tone(160, 0.7, { gain: 0.07, slide: 160 }); tone(240, 0.7, { gain: 0.04, slide: 200, delay: 0.1 }); },
  bell() { tone(147, 2.2, { gain: 0.13 }); tone(147 * 2.76, 1.4, { gain: 0.05 }); },
  draft() { [660, 880, 1100].forEach((f, i) => tone(f, 0.25, { gain: 0.06, delay: i * 0.08 })); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.6, { gain: 0.08, delay: i * 0.15 })); },
  defeat() { [330, 262, 196].forEach((f, i) => tone(f, 0.8, { gain: 0.08, delay: i * 0.22 })); },
};
