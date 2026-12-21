// Passe de Epoca (30 niveis, mensal), Colecoes e Montra do perfil. So aparencia + pequenos bonus de saldo
// de demonstracao; as moedas (faixa Clube) continuam sem conversao para euros. Nada aqui da vantagem nos jogos.
import { BY_ID, isClub, usable } from './shop.js';
import { addCoins } from './club.js';

export const LEVELS = 30, LEVEL_XP = 80, XP_PLAY = 20, XP_WIN = 30;
const I = (id) => ({ k: 'item', id }), B = (n) => ({ k: 'bal', n }), C = (n) => ({ k: 'coins', n });
const FREE = [B(100), I('ti-night'), B(100), I('fr-rose'), I('em-fun'), B(150), I('wn-hearts'), I('dk-mono'), B(150), I('ti-veteran'),
  B(200), I('fx-smoke'), I('pc-wood'), B(200), I('fr-neon'), I('av-trex'), B(250), I('wn-snow'), I('tb-black'), I('fr-season'),
  B(250), I('em-cards'), I('fx-spark'), B(300), I('wn-season'), I('av-vamp'), B(300), I('fx-season'), I('em-season'), I('ti-champ')];
const CLUB = [C(20), I('ti-gent'), C(20), I('fr-sun'), C(30), I('dk-royal'), C(30), I('wn-gold'), C(40), I('fr-void'),
  C(40), I('fx-gold'), C(50), I('tb-wood'), I('pc-marble'), C(50), I('dk-sunset'), I('wn-fire'), C(60), I('em-party'),
  I('av-genie'), C(60), I('fx-neon'), I('fr-gold'), C(80), I('wn-neon'), I('ti-lucky'), C(100), I('ti-legend'), I('fr-rainbow')];
export const REWARDS = FREE.map((f, i) => ({ lv: i + 1, free: f, club: CLUB[i] }));

export const COLLECTIONS = [
  { id: 'neon', items: ['fr-neon', 'pc-neon', 'wn-neon', 'fx-neon'], reward: 'ti-col-neon' },
  { id: 'royal', items: ['dk-royal', 'wn-royal', 'ti-legend', 'pc-marble'], reward: 'ti-col-royal' },
  { id: 'gold', items: ['fr-gold', 'dk-gold', 'pc-gold', 'wn-gold', 'fx-gold'], reward: 'ti-col-gold' },
  { id: 'fire', items: ['fr-flame', 'wn-fire', 'fx-flame', 'em-party'], reward: 'ti-col-fire' },
];

const season = (now) => new Date(now).toISOString().slice(0, 7);
const nextSeason = (now) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
function state(u, now = Date.now()) {
  const k = season(now);
  if (u.pass?.s !== k) u.pass = { s: k, xp: 0, free: [], club: [] };
  return u.pass;
}
export function passXp(u, n, now = Date.now()) { const p = state(u, now); p.xp = Math.min(LEVELS * LEVEL_XP, p.xp + n); }
const lvlOf = (p) => Math.min(LEVELS, Math.floor(p.xp / LEVEL_XP));
const owns = (u, id, now) => usable(u, id, now);

function give(u, r, now) {
  if (r.k === 'item') { if (owns(u, r.id, now)) { u.balance = (u.balance ?? 0) + 50; return { k: 'bal', n: 50, dup: true }; } (u.inv ??= []).push(r.id); return r; }
  if (r.k === 'bal') { u.balance = (u.balance ?? 0) + r.n; return r; }
  addCoins(u, r.n); return r;
}

export function passView(u, now = Date.now()) {
  const p = state(u, now), lvl = lvlOf(p), club = isClub(u, now);
  return {
    season: p.s, endsAt: nextSeason(now), xp: p.xp, lvl, per: LEVEL_XP, into: lvl >= LEVELS ? LEVEL_XP : p.xp % LEVEL_XP, max: LEVELS, club,
    rewards: REWARDS.map((r) => ({ ...r, freeDone: p.free.includes(r.lv), clubDone: p.club.includes(r.lv), freeOwned: r.free.k === 'item' && owns(u, r.free.id, now), clubOwned: r.club.k === 'item' && owns(u, r.club.id, now) })),
    cols: COLLECTIONS.map((c) => ({ id: c.id, reward: c.reward, items: c.items.map((id) => ({ id, own: owns(u, id, now) })), done: (u.colDone ?? []).includes(c.id), rewardOwned: owns(u, c.reward, now) })),
    showcase: showcaseOf(u, now),
  };
}
export function claimPass(u, lane, lv, now = Date.now()) {
  const p = state(u, now), r = REWARDS[Number(lv) - 1];
  if (!r || (lane !== 'free' && lane !== 'club')) return { ok: false, error: 'E_BAD_CONFIG' };
  if (lvlOf(p) < r.lv) return { ok: false, error: 'E_PASS_LEVEL' };
  if (lane === 'club' && !isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  if (p[lane].includes(r.lv)) return { ok: false, error: 'E_PASS_DONE' };
  p[lane].push(r.lv);
  return { ok: true, got: give(u, r[lane], now) };
}
export function claimCollection(u, id, now = Date.now()) {
  const c = COLLECTIONS.find((x) => x.id === id);
  if (!c) return { ok: false, error: 'E_BAD_CONFIG' };
  if ((u.colDone ??= []).includes(id)) return { ok: false, error: 'E_PASS_DONE' };
  if (!c.items.every((i) => owns(u, i, now))) return { ok: false, error: 'E_COL_INCOMPLETE' };
  u.colDone.push(id); (u.inv ??= []).push(c.reward);
  return { ok: true, got: { k: 'item', id: c.reward } };
}
export function showcaseOf(u, now = Date.now()) { return (u.showcase ?? []).filter((id) => BY_ID[id] && BY_ID[id].type !== 'emote' && owns(u, id, now)).slice(0, 3); }
export function setShowcase(u, ids, now = Date.now()) {
  if (!Array.isArray(ids) || ids.length > 3) return { ok: false, error: 'E_BAD_CONFIG' };
  const list = [...new Set(ids.map(String))];
  if (list.some((id) => !BY_ID[id] || BY_ID[id].type === 'emote' || !owns(u, id, now))) return { ok: false, error: 'E_NOT_OWNED' };
  u.showcase = list; return { ok: true };
}
