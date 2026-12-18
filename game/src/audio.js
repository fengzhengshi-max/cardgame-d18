// Tiny WebAudio synth: no audio files, every sound is two oscillators and
// an envelope. Starts on first user gesture, as browsers require.

let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.14, 'triangle', 0.14, 880); },
  draw() { tone(740, 0.08, 'sine', 0.07, 980); },
  strike() { tone(180, 0.18, 'sawtooth', 0.10, 70); },
  hurt() { tone(240, 0.22, 'square', 0.08, 110); },
  ward() { tone(392, 0.25, 'sine', 0.10); tone(587, 0.3, 'sine', 0.08, null, 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.13, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.16)); },
  select() { tone(880, 0.05, 'sine', 0.05); },
};
