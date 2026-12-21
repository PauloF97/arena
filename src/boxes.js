// Caixas de itens: ganham-se a jogar (nunca se compram) e trazem cosmeticos exclusivos de varias raridades.
// So aparencia. Nada aqui da saldo, moedas ou vantagem nos jogos; as probabilidades sao publicas.
import { BOX_ITEMS } from './boxitems.js';
import { secureRng } from './rng.js';

export const TIERS = ['bronze', 'silver', 'gold'];
// probabilidades em % (somam 100). Sem garantias: cada abertura e independente.
export const ODDS = {
  bronze: { com: 70, rar: 25, epi: 4.2, len: 0.75, myt: 0.05 },
  silver: { com: 35, rar: 45, epi: 17, len: 2.8, myt: 0.2 },
  gold: { com: 0, rar: 50, epi: 40, len: 9.5, myt: 0.5 },
};
export const PTS_FOR_BOX = 6;           // jogo = 1 ponto, vitoria = 2 pontos -> caixa de bronze
export const STREAK_GOLD = 5;           // cada 5 vitorias seguidas -> caixa de ouro
export const DAILY_CAP = 8, DAILY_CAP_CLUB = 12;   // limite de caixas ganhas a jogar por dia (UTC); membros do Clube ganham mais caixas, nunca melhores probabilidades
import { isClub } from './shop.js';
const dayK = (now) => new Date(now).toISOString().slice(0, 10);

export function state(u, now = Date.now()) {
  const b = (u.box ??= {});
  b.n ??= {}; for (const k of TIERS) b.n[k] = Math.max(0, Math.floor(b.n[k] ?? 0));
  b.pts ??= 0; b.opened ??= 0; b.hist ??= [];
  if (b.day?.k !== dayK(now)) b.day = { k: dayK(now), n: 0 };
  return b;
}
export const capOf = (u, now = Date.now()) => (isClub(u, now) ? DAILY_CAP_CLUB : DAILY_CAP);
const lvl = (xp = 0) => Math.floor(Math.sqrt(xp / 60)) + 1;

// chamado quando acaba um jogo com entrada (nao no treino). Devolve os tipos de caixa ganhos.
export function earn(u, { win, fee, xpBefore, xpAfter, streak }, now = Date.now()) {
  const got = [];
  if (!(fee > 0)) return got;
  const b = state(u, now), room = () => b.day.n < capOf(u, now);
  const add = (k) => { if (!room()) return; b.n[k]++; b.day.n++; got.push(k); };
  b.pts += win ? 2 : 1;
  while (b.pts >= PTS_FOR_BOX && room()) { b.pts -= PTS_FOR_BOX; add('bronze'); }
  if (b.pts > PTS_FOR_BOX) b.pts = PTS_FOR_BOX;      // no limite diario os pontos ficam guardados (sem acumular sem fim)
  for (let l = lvl(xpBefore); l < lvl(xpAfter); l++) add('silver');
  if (win && streak > 0 && streak % STREAK_GOLD === 0) add('gold');
  return got;
}

// pontos de caixa avulsos (ex.: Duelo): mesmo limite diario e mesma regra de bronze
export function earnPts(u, pts, now = Date.now()) {
  const got = [], b = state(u, now), room = () => b.day.n < capOf(u, now);
  b.pts += pts;
  while (b.pts >= PTS_FOR_BOX && room()) { b.pts -= PTS_FOR_BOX; b.n.bronze++; b.day.n++; got.push('bronze'); }
  if (b.pts > PTS_FOR_BOX) b.pts = PTS_FOR_BOX;
  return got;
}

const pickTier = (odds, rng) => { let x = rng() * 100, last = 'com'; for (const [r, p] of Object.entries(odds)) { if (p <= 0) continue; last = r; if (x < p) return r; x -= p; } return last; };

export function open(u, tier, now = Date.now(), rng = secureRng) {
  if (!TIERS.includes(tier)) return { ok: false, error: 'E_BAD_CONFIG' };
  const b = state(u, now);
  if (b.n[tier] < 1) return { ok: false, error: 'E_NO_BOX' };
  const r = pickTier(ODDS[tier], rng);
  const pool = BOX_ITEMS.filter((i) => i.r === r);
  const it = pool[Math.floor(rng() * pool.length)];
  b.n[tier]--; b.opened++;
  const inv = (u.inv ??= []);
  const dup = inv.includes(it.id);
  if (dup) { u.stash ??= {}; u.stash[it.id] = (u.stash[it.id] ?? 0) + 1; } else inv.push(it.id);
  b.hist.unshift({ at: now, id: it.id, r, tier, dup }); b.hist.length = Math.min(b.hist.length, 30);
  return { ok: true, id: it.id, r, tier, dup };
}

export function view(u, now = Date.now()) {
  const b = state(u, now), inv = u.inv ?? [];
  return {
    n: { ...b.n }, pts: b.pts, need: PTS_FOR_BOX, left: Math.max(0, capOf(u, now) - b.day.n), cap: capOf(u, now), club: isClub(u, now), streakGold: STREAK_GOLD,
    odds: ODDS, opened: b.opened,
    items: BOX_ITEMS.map((i) => ({ id: i.id, type: i.type, r: i.r, own: inv.includes(i.id), spare: u.stash?.[i.id] ?? 0 })),
    hist: b.hist.slice(0, 12),
  };
}
export const total = (u) => TIERS.reduce((s, k) => s + (u.box?.n?.[k] ?? 0), 0);
