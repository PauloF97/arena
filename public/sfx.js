// Sons sintetizados (WebAudio), sem ficheiros. O browser so deixa tocar depois de um toque do utilizador.
import { storage } from './i18n.js';
let ctx = null, muted = storage.get('arena_mute') === '1';
export const audioCtx = () => ac();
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
// ruido filtrado (passa-banda) com envolvente: da o "estalo" seco de uma carta no feltro
function snap({ t = 0.09, v = 0.3, f = 2600, q = 0.9, to = 0, d = 0, att = 0.002 }) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * t), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + d;
  s.buffer = buf; fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0); if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + t);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  s.connect(fl).connect(g).connect(a.destination); s.start(t0);
}
export const sfx = {
  // carta pousada: estalo agudo + pancada surda na mesa
  card() { snap({ t: 0.07, v: 0.5, f: 3200, q: 0.7 }); snap({ t: 0.12, v: 0.35, f: 700, q: 0.8, d: 0.004 }); tone({ f: 150, to: 70, t: 0.07, v: 0.12, type: 'sine' }); },
  // dar cartas: varias cartas a deslizar e bater, uma a seguir a outra
  deal() { for (let i = 0; i < 10; i++) { snap({ t: 0.05, v: 0.22, f: 4200, to: 2400, q: 1.1, d: i * 0.075 }); snap({ t: 0.05, v: 0.2, f: 1800, q: 0.9, d: i * 0.075 + 0.045 }); } },
  turn() { tone({ f: 660, t: 0.12, v: 0.07 }); tone({ f: 880, t: 0.16, v: 0.07, d: 0.09 }); },
  // recolher a vaza: as cartas arrastadas para o vencedor
  sweep() { snap({ t: 0.3, v: 0.28, f: 1200, to: 4200, q: 0.6 }); snap({ t: 0.16, v: 0.2, f: 900, q: 0.8, d: 0.22 }); },
  chip() { tone({ f: 1400, t: 0.07, v: 0.06, type: 'square' }); tone({ f: 1900, t: 0.09, v: 0.05, type: 'square', d: 0.05 }); },
  ball() { tone({ f: 300, to: 120, t: 0.35, v: 0.13, type: 'triangle' }); tone({ f: 520, t: 0.09, v: 0.07, d: 0.3 }); },
  tick() { snap({ t: 0.03, v: 0.16, f: 2600, to: 1800, q: 1.4 }); },
  stamp() { tone({ f: 140, to: 60, t: 0.1, v: 0.12 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, t: 0.28, v: 0.1, type: 'triangle', d: i * 0.1 })); },
  lose() { tone({ f: 330, to: 200, t: 0.5, v: 0.09, type: 'sawtooth' }); },
  drop() { tone({ f: 220, to: 70, t: 0.14, v: 0.11, type: 'triangle' }); snap({ t: 0.08, v: 0.12, f: 900, to: 300, q: 0.7, d: 0.02 }); },
  hit() { snap({ t: 0.05, v: 0.1, f: 1700, to: 800, q: 1 }); tone({ f: 180, to: 90, t: 0.06, v: 0.06, type: 'square' }); },
  whoosh() { snap({ t: 0.4, v: 0.14, f: 500, to: 2600, q: 0.5 }); },
  zap() { tone({ f: 2000, to: 260, t: 0.28, v: 0.09, type: 'sawtooth' }); snap({ t: 0.3, v: 0.2, f: 3000, to: 800, q: 0.6 }); },
  boom() { tone({ f: 120, to: 36, t: 0.55, v: 0.22, type: 'sawtooth' }); snap({ t: 0.45, v: 0.32, f: 1000, to: 150, q: 0.5 }); },
  crown() { [784, 988, 1319].forEach((f, i) => tone({ f, t: 0.24, v: 0.09, type: 'triangle', d: 0.15 + i * 0.09 })); },
};
