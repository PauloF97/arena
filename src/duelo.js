// Duelo (servidor): emite a semente de cada partida e valida o resultado repetindo a partida inteira
// com o mesmo motor deterministico. O cliente nunca diz "ganhei": envia as jogadas e o servidor decide.
import { randomBytes } from 'node:crypto';
import { simulate, validDeck, TICK, UNLOCK, unlockAt, CARD_IDS } from '../public/duelo-engine.js';
import { earnPts } from './boxes.js';
import { dayKey } from './ops.js';

export const DAILY_REWARDED = 30;          // duelos com premio por dia (evita farmar)
const LEVELS = { easy: { w: 15, l: 0 }, normal: { w: 30, l: -12 }, hard: { w: 40, l: -15 } };
export const state = (u) => (u.duelo ??= { tr: 0, w: 0, l: 0, d: 0, best: 0 });
export function view(u, now = Date.now()) {
  const s = state(u), day = s.day?.d === dayKey(now) ? s.day.n : 0;
  return { tr: s.tr, w: s.w, l: s.l, d: s.d, best: s.best, left: Math.max(0, DAILY_REWARDED - day) };
}
export function start(u, now = Date.now()) {
  const s = state(u), seed = randomBytes(4).readUInt32BE(0);
  s.pending = { seed, at: now };
  return seed;
}
const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
export function submit(u, m, now = Date.now()) {
  const s = state(u), p = s.pending;
  if (!p || p.seed !== (m.seed >>> 0)) return { ok: false, error: 'E_BAD_CONFIG' };
  s.pending = null;                                   // semente de uso unico
  if (!LEVELS[m.level] || !validDeck(m.deck) || !Array.isArray(m.plays) || m.plays.length > 600) return { ok: false, error: 'E_BAD_CONFIG' };
  if (m.deck.some((c) => unlockAt(c) > s.best)) return { ok: false, error: 'E_BAD_CONFIG' };       // so cartas ja desbloqueadas
  const plays = [];
  for (const x of m.plays) {
    if (!x || !Number.isInteger(x.t) || !Number.isInteger(x.s) || !num(x.t, 0, 4000) || !num(x.s, 0, 3) || !num(Number(x.x), 0, 18) || !num(Number(x.y), 0, 32)) return { ok: false, error: 'E_BAD_CONFIG' };
    plays.push({ t: x.t, s: x.s, x: Number(x.x), y: Number(x.y) });
  }
  const sim = simulate({ seed: p.seed, level: m.level, deck: m.deck, plays });
  // nao se pode acabar um duelo mais depressa do que o tempo real que ele demora
  if (now - p.at < sim.ticks * TICK * 1000 * 0.6 - 4000) return { ok: false, error: 'E_BAD_CONFIG' };
  const day = dayKey(now);
  if (s.day?.d !== day) s.day = { d: day, n: 0 };
  if (s.day.n >= DAILY_REWARDED) return { ok: true, capped: true };
  s.day.n++;
  const win = sim.result === 0, draw = sim.result === -1, lv = LEVELS[m.level];
  let delta = win ? lv.w : draw ? 0 : lv.l;
  if (delta < 0) delta = -Math.min(-delta, s.tr);
  const oldBest = s.best;
  s.tr += delta; s.best = Math.max(s.best, s.tr);
  const unl = CARD_IDS.filter((c) => unlockAt(c) > oldBest && unlockAt(c) <= s.best);
  if (win) s.w++; else if (draw) s.d++; else s.l++;
  const boxes = sim.plays >= 3 ? earnPts(u, win ? 2 : 1, now) : [];
  return { ok: true, result: sim.result, delta, tr: s.tr, boxes, crowns: sim.crowns, unl };
}
