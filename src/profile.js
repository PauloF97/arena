import { equipped, isClub, ownedEmotes } from './shop.js';
import { unseen } from './prizes.js';
import { earn as boxEarn, total as boxTotal } from './boxes.js';
import { passXp, showcaseOf, XP_PLAY as XPPLAY, XP_WIN as XPWIN } from './pass.js';
import { HIST_FREE, HIST_CLUB } from './club.js';
// Perfil do jogador: nivel/XP, conquistas, bonus diario, limites de jogo responsavel e historico.
export const BONUS = 200;                    // 2,00 EUR de demonstracao
export const BONUS_EVERY = 20 * 3600 * 1000; // de 20 em 20 horas
export const LIMITS = [500, 1000, 2000, 5000]; // limite diario de entradas (centimos); null = sem limite
export const PAUSES = [24, 72, 168];            // horas
export const ACH = ['first_game', 'first_win', 'wins5', 'games10', 'all3', 'tour_win', 'big_win', 'streak3'];
const HIST_MAX = 10;

export const levelInfo = (xp) => {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1, lo = 60 * (level - 1) ** 2, hi = 60 * level ** 2;
  return { level, into: xp - lo, need: hi - lo };
};
export const dayKey = (now) => new Date(now).toISOString().slice(0, 10);

export function ensure(u) {
  u.xp ??= 0; u.history ??= []; u.ach ??= []; u.streak ??= 0; u.games ??= {}; u.net ??= 0; u.bonusAt ??= 0;
  u.limit ??= null; u.limitNext ??= null; u.pauseUntil ??= 0; u.day ??= { d: '', spent: 0 };
  return u;
}
function tick(u, now) {
  ensure(u);
  if (u.limitNext && now >= u.limitNext.at) { u.limit = u.limitNext.v; u.limitNext = null; }
  const k = dayKey(now);
  if (u.day.d !== k) u.day = { d: k, spent: 0 };
}

export function canSpend(u, fee, now = Date.now()) {
  tick(u, now);
  if (u.pauseUntil > now) return { ok: false, error: 'E_PAUSED' };
  if (u.limit != null && u.day.spent + fee > u.limit) return { ok: false, error: 'E_LIMIT' };
  return { ok: true };
}
export function noteSpend(u, delta, now = Date.now()) { tick(u, now); u.day.spent = Math.max(0, u.day.spent + delta); }

// baixar o limite vale logo; subir (ou retirar) so vale daqui a 24 horas
export function setLimit(u, v, now = Date.now()) {
  tick(u, now);
  if (v !== null && !LIMITS.includes(v)) return { ok: false, error: 'E_BAD_CONFIG' };
  const cur = u.limit ?? Infinity, nxt = v ?? Infinity;
  if (nxt <= cur) { u.limit = v; u.limitNext = null; } else u.limitNext = { v, at: now + 24 * 3600 * 1000 };
  return { ok: true };
}
export function setPause(u, hours, now = Date.now()) {
  if (!PAUSES.includes(hours)) return { ok: false, error: 'E_BAD_CONFIG' };
  ensure(u); u.pauseUntil = Math.max(u.pauseUntil, now + hours * 3600 * 1000);
  return { ok: true };
}
export const REFILL_MIN = 500, REFILL_AMOUNT = 2000;   // recarga gratis de demonstracao: <5 EUR -> +20 EUR, 1x/dia
export function claimRefill(u, now = Date.now()) {
  ensure(u);
  if (u.balance >= REFILL_MIN) return { ok: false, error: 'E_REFILL_RICH' };
  if (u.refillDay === dayKey(now)) return { ok: false, error: 'E_REFILL_DONE' };
  u.refillDay = dayKey(now); u.balance += REFILL_AMOUNT;
  return { ok: true };
}
export function claimBonus(u, now = Date.now()) {
  ensure(u);
  if (now - u.bonusAt < BONUS_EVERY) return { ok: false, error: 'E_BONUS_WAIT' };
  u.bonusAt = now; u.balance += BONUS;
  return { ok: true };
}

// regista um jogo terminado; devolve as conquistas novas
export function recordGame(u, { game, name, fee, payout, players, proof, multi, log, names, seat, now = Date.now() }) {
  ensure(u);
  const win = payout > fee, net = payout - fee;
  const xp0 = u.xp;
  u.xp += 10 + (win ? 20 : 0) + Math.floor(fee / 10);
  passXp(u, XPPLAY + (win ? XPWIN : 0), now);
  u.net += net; u.streak = win ? u.streak + 1 : 0; u.bestStreak = Math.max(u.bestStreak ?? 0, u.streak);
  const gk = multi ? 'tour' : game; u.games[gk] = (u.games[gk] || 0) + 1;
  u.history.unshift({ at: now, game: gk, name: name || null, fee, payout, net, players, proof, log: log?.length ? log : undefined, names, seat });
  u.history.forEach((h, i) => { if (i >= 8 && h.log) delete h.log; });
  u.history.length = Math.min(u.history.length, isClub(u, now) ? HIST_CLUB : HIST_MAX);
  const has = new Set(u.ach), got = [];
  const give = (id) => { if (!has.has(id)) { has.add(id); got.push(id); } };
  give('first_game');
  if (win) give('first_win');
  if (u.won >= 5) give('wins5');
  if (u.played >= 10) give('games10');
  if (['sueca', 'subedesce', 'bingo'].every((g) => (u.games[g] || 0) > 0 || u.history.some((h) => h.game === g))) give('all3');
  if (win && multi) give('tour_win');
  if (payout >= 1000) give('big_win');
  if (u.streak >= 3) give('streak3');
  u.ach = [...has];
  got.boxes = boxEarn(u, { win, fee, xpBefore: xp0, xpAfter: u.xp, streak: u.streak }, now);
  return got;
}

export const INV_VIS = ['public', 'friends', 'private'];
export function setPriv(u, v) {
  if (v?.inv != null) { if (!INV_VIS.includes(v.inv)) return { ok: false, error: 'E_BAD_CONFIG' }; (u.priv ??= {}).inv = v.inv; }
  return { ok: true };
}
export function publicProfile(u, now = Date.now()) {
  tick(u, now);
  return {
    priv: { inv: u.priv?.inv ?? 'public', hide: !!u.fr?.hide }, prizes: unseen(u),
    name: u.name, email: u.email ?? null, av: u.av ?? null, eq: equipped(u, now), replays: (u.replays ?? []).map((r, i) => ({ i, at: r.at, game: r.game })), emotes: ownedEmotes(u, now), showcase: showcaseOf(u, now), club: { active: isClub(u, now), until: u.club?.until ?? 0 }, boxes: boxTotal(u), admin: !!u.admin, banned: !!u.banned, ...levelInfo(u.xp), xp: u.xp, played: u.played, won: u.won, net: u.net, streak: u.streak, ach: u.ach,
    bonusIn: Math.max(0, BONUS_EVERY - (now - u.bonusAt)), bonus: BONUS,
    refill: { low: u.balance < REFILL_MIN, ready: u.balance < REFILL_MIN && u.refillDay !== dayKey(now), amount: REFILL_AMOUNT, min: REFILL_MIN },
    limit: u.limit, limitNext: u.limitNext, spent: u.day.spent, pauseUntil: u.pauseUntil, limits: LIMITS, pauses: PAUSES,
    coins: u.coins ?? 0, histMax: isClub(u, now) ? HIST_CLUB : HIST_FREE,
    history: u.history.slice(0, isClub(u, now) ? HIST_CLUB : HIST_FREE).map(({ proof, log, names, seat, ...h }, i) => ({ ...h, i, hasProof: !!proof, hasLog: !!log })),
  };
}

// Avatar: emoji + cor escolhidos de uma lista fixa (nada de uploads).
export const AVATARS = ['🦊','🐯','🦁','🐼','🐸','🦉','🐙','🦄','🐲','🦅','🐺','🐻','🎩','👑','🃏','⭐','🔥','🌙','🍀','🎯','🚀','💎','🧿','🎲'];
export const AV_COLORS = 12; // matiz = indice * 30
export function setAvatar(u, e, c, extraOk = false) {
  if (e != null && !AVATARS.includes(e) && !extraOk) return { ok: false, error: 'E_BAD_CONFIG' };
  c = Math.floor(Number(c));
  if (!(c >= 0 && c < AV_COLORS)) return { ok: false, error: 'E_BAD_CONFIG' };
  u.av = { e: e ?? null, c };
  return { ok: true };
}

// perfil visivel aos outros jogadores: so aparencia e estatisticas, nunca saldo, email ou historico
export function pubProfile(u, now = Date.now()) {
  ensure(u);
  const q = equipped(u, now), li = levelInfo(u.xp);
  return { uid: u.id, name: u.name, av: u.av ?? null, fx: { f: q.frame ?? null, c: isClub(u, now) ? 1 : 0, t: q.title ?? null, p: q.fx ?? null }, level: li.level, played: u.played ?? 0, won: u.won ?? 0, best: Math.max(u.bestStreak ?? 0, u.streak ?? 0), ach: u.ach ?? [], showcase: showcaseOf(u, now), since: u.created ?? null, games: u.games ?? {} };
}
