// Duelo online (1 contra 1): o servidor corre a partida (fonte unica da verdade) e envia a cada cliente
// as jogadas com o passo em que entram. Os dois clientes repetem o mesmo motor deterministico.
import { randomBytes } from 'node:crypto';
import { Duel, TICK, DEFAULT_DECK, validDeck, unlockAt, CARD_IDS } from '../public/duelo-engine.js';
import { earnPts } from './boxes.js';
import { dayKey } from './ops.js';
import { state as dstate, view as dview } from './duelo.js';

const DELAY = 3;                 // passos (150 ms) entre o servidor receber a jogada e ela entrar na partida
const COUNTDOWN_MS = 3800;       // contagem decrescente antes do inicio
const GRACE_MS = 12000;          // tempo para um jogador desligado voltar antes de perder
const WIN = 25, LOSE = -20;      // troféus por duelo online (so partidas "ranked")
const PER_OPP = 3;               // vitorias contra o mesmo adversario que contam por dia (evita combinar resultados)
const DAILY = 40;
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class Pvp {
  constructor(store, { sendUser, isOnline }) {
    this.store = store; this.sendUser = sendUser; this.isOnline = isOnline;
    this.queue = []; this.matches = new Map(); this.byUser = new Map(); this.codes = new Map();
    this.timer = setInterval(() => this.loop(), 50); this.timer.unref?.();
  }
  deckOk(u, deck) { return validDeck(deck) && deck.every((c) => unlockAt(c) <= dstate(u).best); }
  busy(u) { return this.byUser.has(u.id) || this.queue.some((q) => q.u.id === u.id); }
  // ---- fila de procura ----
  enqueue(u, deck) {
    if (!this.deckOk(u, deck)) return { ok: false, error: 'E_BAD_CONFIG' };
    if (this.busy(u)) return { ok: false, error: 'E_DUEL_BUSY' };
    this.queue.push({ u, deck, at: Date.now() });
    this.sendUser(u.id, { t: 'dq', on: true }); this.pair();
    return { ok: true };
  }
  dequeue(u) { const n = this.queue.length; this.queue = this.queue.filter((q) => q.u.id !== u.id); if (n !== this.queue.length) this.sendUser(u.id, { t: 'dq', on: false }); return { ok: true }; }
  pair() {
    const now = Date.now();
    for (let i = 0; i < this.queue.length; i++) for (let j = i + 1; j < this.queue.length; j++) {
      const a = this.queue[i], b = this.queue[j];
      const wait = Math.max(now - a.at, now - b.at), win = 120 + Math.floor(wait / 4000) * 60;
      if (Math.abs(dstate(a.u).tr - dstate(b.u).tr) <= win) {
        this.queue = this.queue.filter((q) => q !== a && q !== b);
        return this.create([a, b], true);
      }
    }
  }
  // ---- sala privada com codigo ----
  makeRoom(u, deck) {
    if (!this.deckOk(u, deck)) return { ok: false, error: 'E_BAD_CONFIG' };
    if (this.busy(u)) return { ok: false, error: 'E_DUEL_BUSY' };
    let code; do { code = Array.from(randomBytes(5), (b) => CODE_CH[b % CODE_CH.length]).join(''); } while (this.codes.has(code));
    this.codes.set(code, { u, deck, at: Date.now() }); this.byUser.set(u.id, { code, waiting: true });
    this.sendUser(u.id, { t: 'dwait', code });
    return { ok: true };
  }
  joinRoom(u, code, deck) {
    const r = this.codes.get(String(code || '').toUpperCase().trim());
    if (!r || Date.now() - r.at > 30 * 60000) return { ok: false, error: 'E_DUEL_NOCODE' };
    if (r.u.id === u.id) return { ok: false, error: 'E_DUEL_NOCODE' };
    if (!this.deckOk(u, deck)) return { ok: false, error: 'E_BAD_CONFIG' };
    if (this.busy(u)) return { ok: false, error: 'E_DUEL_BUSY' };
    this.codes.delete(String(code).toUpperCase().trim()); this.byUser.delete(r.u.id);
    this.create([{ u: r.u, deck: r.deck }, { u, deck }], false);
    return { ok: true };
  }
  cancelRoom(u) { const w = this.byUser.get(u.id); if (w?.waiting) { this.codes.delete(w.code); this.byUser.delete(u.id); this.sendUser(u.id, { t: 'dwait', code: null }); } return { ok: true }; }
  // ---- partida ----
  create(pair, ranked) {
    const seed = randomBytes(4).readUInt32BE(0), id = randomBytes(6).toString('hex');
    if (Math.random() < 0.5) pair = [pair[1], pair[0]];       // quem fica em cima/em baixo e sorteado
    const decks = pair.map((p) => p.deck), us = pair.map((p) => p.u);
    const m = { id, seed, ranked, us, decks, game: new Duel({ seed, level: 'none', decks }), startAt: Date.now() + COUNTDOWN_MS, log: [], pending: [], tickSent: 0, off: [0, 0], lastPlay: [0, 0], over: false, plays: [0, 0], opp: us.map((x) => x.id) };
    this.matches.set(id, m);
    us.forEach((u, i) => { this.byUser.set(u.id, { id, i }); this.sendUser(u.id, this.matchMsg(m, i)); });
    return m;
  }
  matchMsg(m, i) { return { t: 'dmatch', id: m.id, seed: m.seed, me: i, decks: m.decks, names: m.us.map((u) => u.name), tr: m.us.map((u) => dstate(u).tr), ranked: m.ranked, startIn: Math.max(0, m.startAt - Date.now()) }; }
  play(u, a) {
    const r = this.byUser.get(u.id), m = r && this.matches.get(r.id); if (!m || m.over || !a) return { ok: false, error: 'E_CANT_PLAY' };
    const now = Date.now(); if (now - m.lastPlay[r.i] < 120) return { ok: false, error: 'E_CANT_PLAY' };
    m.lastPlay[r.i] = now;
    const s = Number(a.s), x = Number(a.x), y = Number(a.y);
    if (!Number.isInteger(s) || s < 0 || s > 3 || !Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, error: 'E_CANT_PLAY' };
    m.pending.push({ t: m.game.tick + DELAY, team: r.i, s, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
    return { ok: true };
  }
  leave(u) { const r = this.byUser.get(u.id); if (!r) return { ok: true }; if (r.waiting) return this.cancelRoom(u); const m = this.matches.get(r.id); if (m && !m.over) this.finish(m, 1 - r.i, true); this.dequeue(u); return { ok: true }; }
  // ligacao fechada / reaberta
  onDisconnect(u) { this.dequeue(u); this.cancelRoom(u); const r = this.byUser.get(u.id), m = r && this.matches.get(r.id); if (m && !m.over && !this.isOnline(u.id)) m.off[r.i] = Date.now(); }
  sync(u) {
    const r = this.byUser.get(u.id), m = r && this.matches.get(r.id); if (!m || r.waiting) return { ok: true };
    m.off[r.i] = 0;
    this.sendUser(u.id, { ...this.matchMsg(m, r.i), resume: true, n: m.game.tick, plays: m.log });
    return { ok: true };
  }
  loop() {
    const now = Date.now();
    for (const [code, r] of this.codes) if (now - r.at > 30 * 60000) { this.codes.delete(code); this.byUser.delete(r.u.id); this.sendUser(r.u.id, { t: 'dwait', code: null }); }
    if (this.queue.length > 1) this.pair();
    outer: for (const m of this.matches.values()) {
      if (m.over) { if (now - m.endAt > 60000) this.matches.delete(m.id); continue; }
      for (let i = 0; i < 2; i++) if (m.off[i] && now - m.off[i] > GRACE_MS) { this.finish(m, 1 - i, true); continue outer; }
      if (now < m.startAt) continue;
      const due = Math.min(Math.floor((now - m.startAt) / (TICK * 1000)), m.game.tick + 8), g = m.game, fresh = [];
      while (g.tick < due && !g.over) {
        const T = g.tick;
        for (const p of m.pending) if (p.t <= T && !p.done) { p.done = true; m.log.push({ t: T, team: p.team, s: p.s, x: p.x, y: p.y }); fresh.push(m.log[m.log.length - 1]); if (g.play(p.team, p.s, p.x, p.y)) m.plays[p.team]++; }
        g.step(); g.events.length = 0;
      }
      m.pending = m.pending.filter((p) => !p.done);
      if (fresh.length || g.tick - m.tickSent >= 2) {
        m.tickSent = g.tick; const msg = { t: 'dtick', id: m.id, n: g.tick, plays: fresh };
        m.us.forEach((u) => this.sendUser(u.id, msg));
      }
      if (g.over) this.finish(m, g.result, false);
    }
  }
  finish(m, result, forfeit) {
    if (m.over) return; m.over = true; m.endAt = Date.now();
    const res = [0, 1].map((i) => this.settle(m, i, result, forfeit));
    m.us.forEach((u, i) => { this.byUser.delete(u.id); this.sendUser(u.id, { t: 'dend', id: m.id, result, forfeit, crowns: m.game.crowns, me: i, ...res[i], d: dview(u) }); if (res[i].boxes?.length) this.sendUser(u.id, { t: 'boxnew', tiers: res[i].boxes }); });
    this.store.save?.();
  }
  settle(m, i, result, forfeit) {
    const u = m.us[i], s = dstate(u), out = { tr: s.tr, delta: 0, unl: [], boxes: [] };
    if (!m.ranked || (forfeit && m.game.tick < 400)) return out;                 // sala de amigos / abandono logo no inicio: sem troféus
    const day = dayKey(Date.now());
    if (s.pvp?.d !== day) s.pvp = { d: day, n: 0, vs: {} };
    const opp = m.us[1 - i].id, win = result === i, draw = result === -1;
    if (s.pvp.n >= DAILY) { out.capped = true; return out; }
    s.pvp.n++;
    let delta = draw ? 0 : win ? WIN : LOSE;
    if (win) { s.pvp.vs[opp] = (s.pvp.vs[opp] || 0) + 1; if (s.pvp.vs[opp] > PER_OPP) delta = 0; }
    if (delta < 0) delta = -Math.min(-delta, s.tr);
    const old = s.best; s.tr += delta; s.best = Math.max(s.best, s.tr);
    if (win) s.w++; else if (draw) s.d++; else s.l++;
    out.delta = delta; out.tr = s.tr; out.unl = CARD_IDS.filter((c) => unlockAt(c) > old && unlockAt(c) <= s.best);
    if (m.plays[i] >= 3 && delta !== 0) out.boxes = earnPts(u, win ? 3 : 1, Date.now());
    return out;
  }
}
