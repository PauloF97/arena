// Sons sintetizados (WebAudio), sem ficheiros. O browser so deixa tocar depois de um toque do utilizador.
import { storage } from './i18n.js';
let ctx = null, muted = storage.get('arena_mute') === '1';
export const isMuted = () => muted;
export function setMuted(m) { muted = m; storage.set('arena_mute', m ? '1' : '0'); }
function ac() {
  if (muted) return null;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { return null; }
  return ctx;
}
function tone({ f = 440, t = 0.12, type = 'sine', v = 0.12, to = 0, d = 0 }) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + d;
  o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + t);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + t + 0.02);
}
function noise({ t = 0.06, v = 0.18, hp = 1800, d = 0 }) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * t), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + d;
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v;
  s.connect(f).connect(g).connect(a.destination); s.start(t0);
}
export const sfx = {
  card() { noise({ t: 0.07, v: 0.22, hp: 1500 }); tone({ f: 180, to: 90, t: 0.08, v: 0.08, type: 'triangle' }); },
  deal() { for (let i = 0; i < 5; i++) noise({ t: 0.05, v: 0.12, hp: 2200, d: i * 0.07 }); },
  turn() { tone({ f: 660, t: 0.12, v: 0.07 }); tone({ f: 880, t: 0.16, v: 0.07, d: 0.09 }); },
  sweep() { noise({ t: 0.18, v: 0.1, hp: 900 }); },
  chip() { tone({ f: 1400, t: 0.07, v: 0.06, type: 'square' }); tone({ f: 1900, t: 0.09, v: 0.05, type: 'square', d: 0.05 }); },
  ball() { tone({ f: 300, to: 120, t: 0.35, v: 0.13, type: 'triangle' }); tone({ f: 520, t: 0.09, v: 0.07, d: 0.3 }); },
  stamp() { tone({ f: 140, to: 60, t: 0.1, v: 0.12 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, t: 0.28, v: 0.1, type: 'triangle', d: i * 0.1 })); },
  lose() { tone({ f: 330, to: 200, t: 0.5, v: 0.09, type: 'sawtooth' }); },
};
