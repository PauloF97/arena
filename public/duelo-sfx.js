// Sons do Duelo: camadas de ruido filtrado, ressonancias metalicas e reverberacao (sem ficheiros).
// Se /sfx/manifest.json existir, usa gravacoes reais (ver sfx/LEIAME.txt) e so recorre a sintese quando faltar um som.
import { audioCtx } from './sfx.js';

let rev = null, samples = null, loading = null;
const rnd = (a, b) => a + Math.random() * (b - a);
function reverb(a) {
  if (rev) return rev;
  const n = Math.floor(a.sampleRate * 1.1), buf = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const cv = a.createConvolver(); cv.buffer = buf; const g = a.createGain(); g.gain.value = 0.35; cv.connect(g).connect(a.destination); rev = cv; return cv;
}
function out(a, node, wet = 0.25) { node.connect(a.destination); if (wet) { const s = a.createGain(); s.gain.value = wet; node.connect(s).connect(reverb(a)); } }
function nbuf(a, t, shape = 2) { const n = Math.floor(a.sampleRate * t), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, shape); return b; }
// rajada de ruido: filtro (tipo, freq inicial->final), duracao, volume, atraso, reverb
function burst(a, { type = 'bandpass', f = 1000, to = 0, q = 0.8, t = 0.2, v = 0.3, d = 0, shape = 2, wet = 0.2, att = 0.003 }) {
  const t0 = a.currentTime + d, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = nbuf(a, t, shape); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0); if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + t);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  s.connect(fl).connect(g); out(a, g, wet); s.start(t0);
}
function ring(a, { f, t = 0.3, v = 0.1, type = 'sine', to = 0, d = 0, wet = 0.3 }) {
  const t0 = a.currentTime + d, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + t);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  o.connect(g); out(a, g, wet); o.start(t0); o.stop(t0 + t + 0.05);
}
// parciais inarmonicos = timbre de metal batido
const clang = (a, base, v, t = 0.35, d = 0) => [1, 2.76, 5.4, 8.93].forEach((m, i) => ring(a, { f: base * m * rnd(0.98, 1.02), t: t / (1 + i * 0.7), v: v / (1 + i * 0.9), d, wet: 0.35 }));

const SYN = {
  sword(a) { const b = rnd(900, 1300); burst(a, { type: 'highpass', f: 3500, t: 0.07, v: 0.28, q: 0.7, wet: 0.2 }); clang(a, b, 0.07); burst(a, { type: 'bandpass', f: 600, t: 0.09, v: 0.2, d: 0.005 }); },
  thud(a) { ring(a, { f: rnd(110, 150), to: 50, t: 0.18, v: 0.3, wet: 0.1 }); burst(a, { type: 'lowpass', f: 700, to: 150, t: 0.14, v: 0.35, wet: 0.1 }); burst(a, { type: 'bandpass', f: 1800, t: 0.04, v: 0.12 }); },
  bow(a) { ring(a, { f: rnd(170, 210), to: 100, t: 0.12, v: 0.18, type: 'triangle', wet: 0.05 }); burst(a, { type: 'bandpass', f: 3000, to: 1500, q: 1.2, t: 0.09, v: 0.1, d: 0.005 }); },
  arrow(a) { burst(a, { type: 'bandpass', f: 2200, to: 5200, q: 2, t: 0.22, v: 0.08, wet: 0.1 }); burst(a, { type: 'lowpass', f: 900, t: 0.07, v: 0.22, d: 0.2, wet: 0.1 }); ring(a, { f: 150, to: 90, t: 0.08, v: 0.12, d: 0.2 }); },
  rock(a) { burst(a, { type: 'lowpass', f: 300, to: 80, t: 0.4, v: 0.3, wet: 0.3 }); ring(a, { f: 70, to: 35, t: 0.45, v: 0.38, wet: 0.2 }); burst(a, { type: 'bandpass', f: 500, t: 0.25, v: 0.22, d: 0.02, shape: 3 }); },
  fire(a) { burst(a, { type: 'bandpass', f: 400, to: 1500, q: 0.6, t: 0.5, v: 0.2, wet: 0.3, att: 0.05 }); for (let i = 0; i < 6; i++) burst(a, { type: 'highpass', f: rnd(2500, 6000), t: 0.02, v: 0.1, d: rnd(0, 0.4), shape: 1 }); },
  magic(a) { ring(a, { f: 700, to: 1800, t: 0.3, v: 0.07, type: 'sine', wet: 0.5 }); ring(a, { f: 1050, to: 2700, t: 0.3, v: 0.04, d: 0.03, wet: 0.5 }); burst(a, { type: 'highpass', f: 4000, t: 0.25, v: 0.05, wet: 0.5 }); },
  thunder(a) { burst(a, { type: 'highpass', f: 2500, t: 0.12, v: 0.4, shape: 1.2, wet: 0.3, att: 0.001 }); ring(a, { f: 2400, to: 200, t: 0.25, v: 0.08, type: 'sawtooth', wet: 0.3 }); burst(a, { type: 'lowpass', f: 600, to: 60, t: 1.3, v: 0.4, d: 0.08, wet: 0.6, shape: 1.6, att: 0.04 }); ring(a, { f: 55, to: 32, t: 1.0, v: 0.3, d: 0.1, wet: 0.4 }); },
  boom(a) { ring(a, { f: 90, to: 28, t: 1.1, v: 0.55, wet: 0.5 }); burst(a, { type: 'lowpass', f: 2600, to: 120, t: 1.2, v: 0.55, wet: 0.7, shape: 1.8, att: 0.002 }); burst(a, { type: 'highpass', f: 3000, t: 0.25, v: 0.25, wet: 0.4 }); for (let i = 0; i < 7; i++) burst(a, { type: 'bandpass', f: rnd(400, 1600), t: 0.08, v: 0.12, d: 0.12 + i * 0.07, shape: 1 }); },
  deploy(a) { ring(a, { f: 120, to: 55, t: 0.2, v: 0.3, wet: 0.2 }); burst(a, { type: 'lowpass', f: 900, to: 200, t: 0.16, v: 0.3, wet: 0.2 }); for (let i = 0; i < 3; i++) burst(a, { type: 'highpass', f: 5000, t: 0.03, v: 0.1, d: 0.06 + i * 0.04, shape: 1 }); },
  tower(a) { SYN.boom(a); for (let i = 0; i < 10; i++) burst(a, { type: 'bandpass', f: rnd(150, 900), t: 0.12, v: 0.2, d: 0.2 + i * 0.09, shape: 1.5, wet: 0.3 }); },
  horn(a) { [196, 294].forEach((f, i) => ring(a, { f, t: 0.9, v: 0.11, type: 'sawtooth', d: i * 0.02, wet: 0.5 })); },
};

async function loadSamples(a) {
  if (loading) return loading;
  loading = (async () => {
    try {
      const r = await fetch('/sfx/manifest.json'); if (!r.ok) return; const man = await r.json(); samples = {};
      await Promise.all(Object.entries(man).map(async ([k, files]) => { const bufs = []; for (const f of [].concat(files)) { try { const x = await fetch('/sfx/' + f); bufs.push(await a.decodeAudioData(await x.arrayBuffer())); } catch {} } if (bufs.length) samples[k] = bufs; }));
    } catch {}
  })();
  return loading;
}
let last = {};
function play(name, vol = 1, gap = 0) {
  const a = audioCtx(); if (!a) return;
  const now = performance.now(); if (gap && now - (last[name] || 0) < gap) return; last[name] = now;
  if (!loading) loadSamples(a);
  const sm = samples?.[name];
  if (sm) { const s = a.createBufferSource(), g = a.createGain(); s.buffer = sm[(Math.random() * sm.length) | 0]; s.playbackRate.value = rnd(0.94, 1.06); g.gain.value = vol; s.connect(g); out(a, g, 0.12); s.start(); return; }
  SYN[name]?.(a);
}
export const dsfx = {
  preload() { const a = audioCtx(); if (a) loadSamples(a); },
  // som do golpe conforme o tipo de dano
  hit(dk, tower) { if (dk === 'fire') play('fire', 0.8, 120); else if (dk === 'magic') play('magic', 0.8, 120); else if (dk === 'bolt') return; else if (dk === 'blunt' || tower) play('thud', 1, 80); else play(Math.random() < 0.6 ? 'sword' : 'thud', 1, 70); },
  swing(card) { if (card === 'ariete' || card === 'golem') play('thud', 1, 150); else if (card === 'balao') play('boom', 0.6, 400); else play('sword', 1, 90); },
  shoot(shot) { if (shot === 'arrow') play('bow', 1, 80); else if (shot === 'rock') play('rock', 1, 300); else if (shot === 'ball') play('rock', 0.7, 150); else if (shot === 'fire') play('fire', 0.7, 200); else if (shot === 'orb') play('magic', 0.8, 200); },
  deploy() { play('deploy', 1, 60); },
  boom() { play('boom', 1, 100); },
  thunder() { play('thunder', 1, 100); },
  tower() { play('tower', 1, 300); },
  start() { play('horn', 1); },
};
