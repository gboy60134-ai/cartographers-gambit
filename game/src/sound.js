// Synthesised map-room sounds via WebAudio — no audio files, works offline.
// Every cue is a few oscillators with an envelope; M toggles the lot.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.12, gain = 0.1, delay = 0, freq = 1800 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, (ac.sampleRate * dur) | 0);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click()  { tone(660, { type: 'triangle', dur: 0.07, gain: 0.08 }); },
  select() { tone(880, { type: 'triangle', dur: 0.09, gain: 0.09 }); noiseBurst({ dur: 0.05, gain: 0.04, freq: 3200 }); },
  deal()   { noiseBurst({ dur: 0.09, gain: 0.07, freq: 2400 }); },
  play()   { tone(240, { type: 'sine', dur: 0.16, gain: 0.2, slideTo: 130 }); noiseBurst({ dur: 0.07, gain: 0.08, freq: 1400 }); },
  oppPlay(){ tone(190, { type: 'sine', dur: 0.16, gain: 0.16, slideTo: 105 }); noiseBurst({ dur: 0.07, gain: 0.06, freq: 900 }); },
  damage() { tone(150, { type: 'sawtooth', dur: 0.28, gain: 0.13, slideTo: 70 }); noiseBurst({ dur: 0.16, gain: 0.1, freq: 500 }); },
  shield() { tone(520, { type: 'triangle', dur: 0.2, gain: 0.1 }); tone(780, { type: 'triangle', dur: 0.24, gain: 0.08, delay: 0.06 }); },
  heal()   { [523, 659, 784].forEach((f, i) => tone(f, { type: 'sine', dur: 0.22, gain: 0.1, delay: i * 0.07 })); },
  draw()   { noiseBurst({ dur: 0.08, gain: 0.06, freq: 2800 }); tone(990, { type: 'triangle', dur: 0.08, gain: 0.05, delay: 0.03 }); },
  banner() { tone(392, { type: 'triangle', dur: 0.3, gain: 0.1 }); tone(587, { type: 'triangle', dur: 0.34, gain: 0.09, delay: 0.09 }); },
  win()    { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.42, gain: 0.13, delay: i * 0.13 })); },
  lose()   { [440, 392, 330, 262].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.45, gain: 0.12, delay: i * 0.17 })); },
};
