// Moedas Arena, missões, benefícios do Clube, estatísticas, chat, denúncias e suporte.
// REGRA DE OURO: as moedas só se ganham por atividade (entrar, missões, anúncios, ligas do Clube, bónus do Clube).
// Nunca se ganham nem se convertem a partir do saldo (€) nem do bolo das salas, e não se apostam.
import { dayKey, ensure } from './profile.js';
import { isClub } from './shop.js';
import { clubCfg } from './clubcfg.js';

export const FREE_ROOMS_PER_DAY = 2;           // valor por omissão (o admin pode mudar)
export const MISSIONS = [
  { id: 'play3', goal: 3, key: 'p', cfg: 'mPlay' },
  { id: 'paid1', goal: 1, key: 'f', cfg: 'mPaid' },
  { id: 'ads2', goal: 2, key: 'a', cfg: 'mAds' },
];
const ym = (now) => new Date(now).toISOString().slice(0, 7);
const prev = (k) => new Date(Date.parse(k) - 86400000).toISOString().slice(0, 10);

export function addCoins(u, n) { u.coins = Math.max(0, Math.floor((u.coins ?? 0) + n)); }

function mis(u, now) {
  const k = dayKey(now);
  if (!u.mis || u.mis.d !== k) u.mis = { d: k, p: 0, f: 0, a: 0, done: [] };
  return u.mis;
}
export const noteGame = (u, paid, now = Date.now()) => { const m = mis(u, now); m.p++; if (paid) m.f++; };
export const noteAd = (u, now = Date.now()) => { mis(u, now).a++; };

// Moedas e missões: SÓ para membros do Clube com subscrição ativa.
export function claimDaily(u, store, now = Date.now()) {
  ensure(u); const C = clubCfg(store.house), k = dayKey(now);
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  if (u.dailyAt === k) return { ok: false, error: 'E_DAILY_DONE' };
  u.dstreak = u.dailyAt && prev(k) === u.dailyAt ? (u.dstreak ?? 0) + 1 : 1;
  u.dailyAt = k;
  const c = C.daily + Math.min(C.streakMax, (u.dstreak - 1) * C.streakStep);
  addCoins(u, c);
  if (C.balanceDaily) store.adjust(u, C.balanceDaily);
  return { ok: true, coins: c, balance: C.balanceDaily };
}
export function claimMonthly(u, cfg, now = Date.now()) {
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  const k = ym(now);
  if (u.monthAt === k) return { ok: false, error: 'E_DAILY_DONE' };
  u.monthAt = k; addCoins(u, cfg.monthly);
  return { ok: true, coins: cfg.monthly };
}
export function claimMission(u, id, cfg, now = Date.now()) {
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  const d = MISSIONS.find((x) => x.id === id), m = mis(u, now);
  if (!d) return { ok: false, error: 'E_BAD_CONFIG' };
  if (m[d.key] < d.goal) return { ok: false, error: 'E_MISSION_OPEN' };
  if (m.done.includes(id)) return { ok: false, error: 'E_DAILY_DONE' };
  m.done.push(id); addCoins(u, cfg[d.cfg]);
  return { ok: true, coins: cfg[d.cfg] };
}
export function walletView(u, cfg, now = Date.now()) {
  const club = isClub(u, now);
  if (!club) return { locked: true, on: cfg.on, coins: 0 };
  const m = mis(u, now), k = dayKey(now), streak = u.dailyAt === k || (u.dailyAt && prev(k) === u.dailyAt) ? (u.dstreak ?? 0) : 0;
  return {
    locked: false, coins: u.coins ?? 0, streak,
    daily: { ready: u.dailyAt !== k, coins: cfg.daily + Math.min(cfg.streakMax, streak * cfg.streakStep), balance: cfg.balanceDaily },
    monthly: { ready: u.monthAt !== ym(now), coins: cfg.monthly },
    mis: MISSIONS.map((d) => ({ id: d.id, goal: d.goal, reward: cfg[d.cfg], n: Math.min(d.goal, m[d.key]), claimed: m.done.includes(d.id) })),
  };
}

/* ---------- estatísticas (histórico completo e gráficos só no Clube) ---------- */
export const HIST_FREE = 10, HIST_CLUB = 100;
export function statsView(u, now = Date.now()) {
  ensure(u);
  if (!isClub(u, now)) return { locked: true };
  const h = u.history.slice().reverse();
  const byGame = {};
  for (const x of h) { const g = (byGame[x.game] ??= { n: 0, w: 0, net: 0 }); g.n++; g.net += x.net; if (x.payout > x.fee) g.w++; }
  let run = 0; const series = h.map((x) => (run += x.net));
  return { locked: false, byGame, series, total: h.length };
}

/* ---------- chat ---------- */
export const EMOJIS = ['👍', '😂', '🔥', '🍀', '👏', '😮', '😢', '🎉', '🤝', '😎'];
export const CHAT_MODES = ['on', 'emoji', 'off'];
const BAD = ['merda', 'porra', 'caralho', 'foda', 'fodase', 'puta', 'cabrao', 'idiota', 'imbecil', 'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'mierda', 'joder', 'puto', 'gilipollas', 'nazi'];
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function cleanChat(text, mode) {
  let s = String(text ?? '').replace(/[\u0000-\u001f<>&"`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!s) return null;
  if (mode === 'emoji') return EMOJIS.includes(s) ? s : null;
  s = s.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|\+?\d[\d ]{7,}/gi, '…');
  const out = s.split(/(\s+)/).map((w) => (((x) => BAD.includes(x) || BAD.includes(x.replace(/s$/, '')))(fold(w).replace(/[^a-z]/g, '')) ? '*'.repeat(Math.min(w.length, 6)) : w)).join('');
  return out.trim() || null;
}
export const isMuted = (u, now = Date.now()) => (u.muteUntil ?? 0) > now;

/* ---------- salas personalizadas: limites e extras ---------- */
export function roomPerks(u, cfg, free = FREE_ROOMS_PER_DAY, now = Date.now()) {
  const club = isClub(u, now), k = dayKey(now);
  if (!u.crDay || u.crDay.d !== k) u.crDay = { d: k, n: 0 };
  if (!club && u.crDay.n >= free) return { ok: false, error: 'E_ROOM_LIMIT' };
  return { ok: true, club, chat: club ? (CHAT_MODES.includes(cfg.chat) ? cfg.chat : 'on') : 'emoji', theme: club && /^tb-[a-z]+$/.test(String(cfg.theme ?? '')) ? String(cfg.theme) : null };
}

/* ---------- denúncias e suporte (o Clube tem prioridade) ---------- */
const clean = (v, n) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n);
export function addReport(house, u, m, now = Date.now()) {
  const r = (house.reports ??= []);
  r.unshift({ id: 'rp' + now.toString(36), at: now, from: u.name, fromId: u.id, target: clean(m.name, 20), targetId: clean(m.uid, 30), text: clean(m.text, 120), open: true });
  r.length = Math.min(r.length, 100); return { ok: true };
}
export function addTicket(house, u, text, now = Date.now()) {
  const t = clean(text, 600); if (t.length < 5) return { ok: false, error: 'E_BAD_CONFIG' };
  const list = (house.tickets ??= []);
  if (list.filter((x) => x.uid === u.id && x.open).length >= 3) return { ok: false, error: 'E_TICKET_LIMIT' };
  list.unshift({ id: 'tk' + now.toString(36), at: now, uid: u.id, name: u.name, email: u.email ?? null, club: isClub(u, now), text: t, open: true });
  list.length = Math.min(list.length, 200); return { ok: true };
}
export const ticketsSorted = (house) => (house.tickets ??= []).slice().sort((a, b) => Number(b.open) - Number(a.open) || Number(b.club) - Number(a.club) || a.at - b.at);

/* ---------- ligas do Clube: prémios em moedas ---------- */
export function weekBounds(now = Date.now()) {
  const d = new Date(now); d.setUTCHours(0, 0, 0, 0);
  const dow = (d.getUTCDay() + 6) % 7; const start = d.getTime() - dow * 86400000;
  return { start, end: start + 7 * 86400000, key: new Date(start).toISOString().slice(0, 10) };
}
export function tickLeagues(house, store, now = Date.now()) {
  const L = (house.leagues ??= []); let ch = false;
  const w = weekBounds(now), C = clubCfg(house);
  if (house.settings.weekly !== false && !L.some((l) => l.auto === w.key)) {
    if (L.length >= 12) { const i = L.findIndex((l) => l.auto && now >= l.end); if (i >= 0) L.splice(i, 1); }
    if (L.length < 12) { L.push({ id: 'lw' + w.key.replace(/-/g, ''), auto: w.key, name: 'Torneio semanal do Clube', game: 'any', start: w.start, end: w.end, prizes: C.weekly.filter((c) => c > 0).map((c, i) => ({ place: i + 1, label: `${c} 🪙` })), coins: C.weekly.filter((c) => c > 0), club: true, desc: '', sponsor: { name: '', url: '' }, on: true, scores: {} }); ch = true; }
  }
  for (const l of L) {
    if (now < l.end || l.paid || !l.coins?.length) continue;
    l.paid = true; ch = true;
    Object.entries(l.scores).map(([id, s]) => ({ id, p: s.p })).filter((r) => r.p > 0).sort((a, b) => b.p - a.p).slice(0, l.coins.length)
      .forEach((r, i) => { const x = store.users.get(r.id); if (x && isClub(x, now)) addCoins(x, l.coins[i]); });
  }
  if (ch) store.save();
}
