// Loja de cosmeticos, Clube e Ligas. So aparencia: nada aqui da saldo, premios ou vantagem nos jogos.
// Pagamentos: nao ha processador ligado. Em modo "pre-visualizacao" (por omissao) os itens ativam-se sem cobrar;
// com a pre-visualizacao desligada, comprar devolve E_PAY_OFF ate existir um processador de pagamentos.
import { AVATARS } from './profile.js';

const L = (pt, en, es) => ({ pt, en, es });
// slots: frame (moldura), avatar (emoji extra), deck (costas das cartas), table (feltro), pieces (damas)
export const CATALOG = [
  { id: 'fr-gold', type: 'frame', price: 199, isNew: true, n: L('Coroa dourada', 'Golden crown', 'Corona dorada'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-flame', type: 'frame', price: 99, n: L('Chama', 'Flame', 'Llama'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-emerald', type: 'frame', price: 99, n: L('Esmeralda', 'Emerald', 'Esmeralda'), d: L('Moldura', 'Frame', 'Marco') },
  { id: 'fr-ice', type: 'frame', price: 99, n: L('Gelo', 'Ice', 'Hielo'), d: L('Moldura', 'Frame', 'Marco') },
  { id: 'fr-royal', type: 'frame', club: true, n: L('Real', 'Royal', 'Real'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'av-dragon', type: 'avatar', club: true, emoji: '🐉', n: L('Dragão', 'Dragon', 'Dragón'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'av-ninja', type: 'avatar', price: 99, emoji: '🥷', n: L('Ninja', 'Ninja', 'Ninja'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-wizard', type: 'avatar', price: 99, isNew: true, emoji: '🧙', n: L('Feiticeiro', 'Wizard', 'Mago'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-robot', type: 'avatar', price: 99, emoji: '🦾', n: L('Ciborgue', 'Cyborg', 'Cíborg'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'dk-blue', type: 'deck', def: true, n: L('Azul clássico', 'Classic blue', 'Azul clásico'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-gold', type: 'deck', price: 149, isNew: true, n: L('Preto e ouro', 'Black & gold', 'Negro y oro'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-red', type: 'deck', price: 149, n: L('Bordô', 'Burgundy', 'Burdeos'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-night', type: 'deck', club: true, n: L('Noite', 'Night', 'Noche'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'tb-green', type: 'table', def: true, n: L('Feltro verde', 'Green felt', 'Fieltro verde'), d: L('Mesa clássica', 'Classic table', 'Mesa clásica') },
  { id: 'tb-blue', type: 'table', price: 199, isNew: true, n: L('Feltro azul', 'Blue felt', 'Fieltro azul'), d: L('Mesa de clube', 'Club table', 'Mesa de club') },
  { id: 'tb-red', type: 'table', price: 199, n: L('Feltro bordô', 'Burgundy felt', 'Fieltro burdeos'), d: L('Mesa de casino', 'Casino table', 'Mesa de casino') },
  { id: 'tb-night', type: 'table', club: true, n: L('Noite', 'Night', 'Noche'), d: L('Exclusiva do Clube', 'Club exclusive', 'Exclusiva del Club') },
  { id: 'fr-aurora', type: 'frame', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'dk-aurora', type: 'deck', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'tb-aurora', type: 'table', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'pc-classic', type: 'pieces', def: true, n: L('Clássicas', 'Classic', 'Clásicas'), d: L('Brancas e vermelhas', 'White and red', 'Blancas y rojas') },
  { id: 'pc-gold', type: 'pieces', price: 149, isNew: true, n: L('Ouro e ébano', 'Gold & ebony', 'Oro y ébano'), d: L('Peças de luxo', 'Luxury pieces', 'Piezas de lujo') },
  { id: 'pc-blue', type: 'pieces', price: 149, n: L('Azul e laranja', 'Blue & orange', 'Azul y naranja'), d: L('Peças', 'Pieces', 'Piezas') },
];
export const BY_ID = Object.fromEntries(CATALOG.map((i) => [i.id, i]));
export const SLOTS = ['frame', 'avatar', 'deck', 'table', 'pieces'];
export const DEFAULTS = { deck: 'dk-blue', table: 'tb-green', pieces: 'pc-classic' };
export const PLANS = { month: { days: 30, price: 299 }, year: { days: 365, price: 2499 } };
export const SHOP_DEFAULT = { on: true, preview: true, balance: true };
// o modo gratis so existe se o servidor o permitir (CLUB_PREVIEW=1); em producao com pagamentos fica sempre fechado
export const effShop = (S) => ({ ...S, preview: !!S.preview && process.env.CLUB_PREVIEW === '1' });

export const isClub = (u, now = Date.now()) => (u.club?.until ?? 0) > now;
const own = (u, id) => { const it = BY_ID[id]; return !!it && (it.def || (u.inv ?? []).includes(id)); };
export const usable = (u, id, now = Date.now()) => { const it = BY_ID[id]; return !!it && (own(u, id) || (!!it.club && isClub(u, now))); };

// o que cada slot esta realmente a usar (itens do Clube voltam ao predefinido quando a subscricao acaba)
export function equipped(u, now = Date.now()) {
  const eq = u.eq ?? {}, out = { ...DEFAULTS };
  for (const s of SLOTS) { const id = eq[s]; if (id && BY_ID[id]?.type === s && usable(u, id, now)) out[s] = id; }
  return out;
}
export const avatarAllowed = (u, e, now = Date.now()) => AVATARS.includes(e) || CATALOG.some((i) => i.type === 'avatar' && i.emoji === e && usable(u, i.id, now));
// aparencia que os outros jogadores veem (moldura e distintivo)
export const fxOf = (u, now = Date.now()) => { const q = equipped(u, now); return { f: q.frame ?? null, c: isClub(u, now) ? 1 : 0 }; };

export function shopView(u, S, now = Date.now(), C = null) {
  const club = isClub(u, now);
  return { on: S.on, preview: S.preview, balance: !!S.balance, items: CATALOG.filter((i) => !i.month || i.month <= new Date(now).toISOString().slice(0, 7)).map(({ id, type, price, club: c, isNew, def, emoji, n, d, month }) => ({ id, type, month: month ?? null, price: price ?? 0, club: !!c, isNew: !!isNew, def: !!def, emoji: emoji ?? null, n, d, owned: own(u, id), usable: usable(u, id, now) })),
    eq: equipped(u, now), club: { active: club, managed: !!u.club?.stripe?.customer, until: u.club?.until ?? 0, on: C ? C.on : true, plans: { month: { days: 30, price: C?.priceMonth ?? PLANS.month.price }, year: { days: 365, price: C?.priceYear ?? PLANS.year.price } } } };
}

export function buy(u, id, S, now = Date.now(), store = null) {
  if (!S.on) return { ok: false, error: 'E_SHOP_OFF' };
  const it = BY_ID[id];
  if (!it || it.def) return { ok: false, error: 'E_BAD_CONFIG' };
  if (it.club) return { ok: false, error: 'E_CLUB_ONLY' };
  if (own(u, id)) return { ok: false, error: 'E_OWNED' };
  if (S.balance && store) {                       // compra com o saldo de demonstração (€ virtual, sem valor real)
    if (u.balance < it.price) return { ok: false, error: 'E_INSUFFICIENT' };
    store.adjust(u, -it.price); store.house.shopSpent = (store.house.shopSpent ?? 0) + it.price;
  } else if (!S.preview) return { ok: false, error: 'E_PAY_OFF' };
  (u.inv ??= []).push(id);
  return { ok: true };
}
export function equip(u, slot, id, now = Date.now()) {
  if (!SLOTS.includes(slot)) return { ok: false, error: 'E_BAD_CONFIG' };
  u.eq ??= {};
  if (id == null) { delete u.eq[slot]; return { ok: true }; }       // tirar a moldura / voltar ao predefinido
  if (BY_ID[id]?.type !== slot || !usable(u, id, now)) return { ok: false, error: 'E_NOT_OWNED' };
  u.eq[slot] = id; return { ok: true };
}
export function joinClub(u, plan, S, now = Date.now(), C = null) {
  if (!S.on) return { ok: false, error: 'E_SHOP_OFF' };
  if (C && !C.on) return { ok: false, error: 'E_CLUB_OFF' };
  const p = PLANS[plan];
  if (!p) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!S.preview) return { ok: false, error: 'E_PAY_OFF' };
  const from = Math.max(now, u.club?.until ?? 0);
  u.club = { until: from + p.days * 86400000, plan };
  return { ok: true };
}
export function grant(u, what, now = Date.now()) {          // so para administradores
  if (what.club) { const d = Math.min(3650, Math.max(1, Math.round(Number(what.club)))); u.club = { ...(u.club ?? {}), until: Math.max(now, u.club?.until ?? 0) + d * 86400000, plan: u.club?.plan ?? 'grant' }; return { ok: true }; }
  if (what.club === 0 || what.revoke) { if (u.club) u.club = { ...u.club, until: 0 }; return { ok: true }; }
  const it = BY_ID[what.item];
  if (!it || it.def || it.club) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!(u.inv ??= []).includes(it.id)) u.inv.push(it.id);
  return { ok: true };
}

/* ---------------- Ligas ---------------- */
export const LEAGUE_MAX = 12;
export const POINTS = { play: 5, win: 25 };
const clean = (v, max) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
export function cleanLeague(m, cur = null, now = Date.now()) {
  const name = clean(m.name ?? cur?.name, 60); if (name.length < 3) return null;
  const game = ['any', 'sueca', 'bisca', 'copas', 'domino', 'damas', 'subedesce', 'bingo'].includes(m.game) ? m.game : (cur?.game ?? 'any');
  const start = Number.isFinite(Number(m.start)) ? Number(m.start) : (cur?.start ?? now);
  const end = Number.isFinite(Number(m.end)) ? Number(m.end) : (cur?.end ?? now + 30 * 86400000);
  if (end <= start || end - start > 366 * 86400000) return null;
  const prizes = (Array.isArray(m.prizes) ? m.prizes : cur?.prizes ?? []).slice(0, 5).map((p, i) => ({ place: i + 1, label: clean(typeof p === 'string' ? p : p?.label, 40) })).filter((p) => p.label);
  let url = clean(m.url ?? cur?.sponsor?.url, 300); if (url && !/^https:\/\//i.test(url)) url = '';
  return { name, game, start, end, prizes, desc: clean(m.desc ?? cur?.desc, 200), sponsor: { name: clean(m.sponsor ?? cur?.sponsor?.name, 40), url }, on: m.on === undefined ? (cur?.on ?? true) : !!m.on,
    club: m.club === undefined ? !!cur?.club : !!m.club, coins: (Array.isArray(m.coins) ? m.coins : cur?.coins ?? []).slice(0, 5).map((c) => Math.max(0, Math.min(100000, Math.round(Number(c)) || 0))).filter((c) => c > 0) };
}
export const leagueOpen = (l, now = Date.now()) => l.on && now >= l.start && now < l.end;
export function leagueRecord(house, u, games, won, now = Date.now()) {
  for (const l of house.leagues ?? []) {
    if (!leagueOpen(l, now) || !l.scores[u.id]) continue;
    if (l.game !== 'any' && !games.includes(l.game)) continue;
    l.scores[u.id].p += POINTS.play + (won ? POINTS.win : 0); l.scores[u.id].n = u.name;
  }
}
export function leaguesView(house, u, now = Date.now()) {
  return (house.leagues ?? []).filter((l) => l.on || false).map((l) => {
    const rows = Object.entries(l.scores).map(([id, s]) => ({ id, name: s.n, p: s.p })).sort((a, b) => b.p - a.p || a.name.localeCompare(b.name));
    const idx = rows.findIndex((r) => r.id === u.id);
    return { id: l.id, name: l.name, game: l.game, start: l.start, end: l.end, prizes: l.prizes, club: !!l.club, locked: !!l.club && !isClub(u, now), desc: l.desc, sponsor: l.sponsor, open: leagueOpen(l, now), ended: now >= l.end, players: rows.length, joined: idx >= 0,
      top: rows.slice(0, 10).map((r, i) => ({ pos: i + 1, name: r.name, p: r.p, me: r.id === u.id })), me: idx >= 0 ? { pos: idx + 1, p: rows[idx].p } : null };
  }).sort((a, b) => Number(b.open) - Number(a.open) || a.end - b.end);
}
export function leagueJoin(house, u, id, now = Date.now()) {
  const l = (house.leagues ?? []).find((x) => x.id === id);
  if (!l || !l.on) return { ok: false, error: 'E_BAD_CONFIG' };
  if (now >= l.end) return { ok: false, error: 'E_LEAGUE_ENDED' };
  if (l.club && !isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  l.scores[u.id] ??= { n: u.name, p: 0 };
  return { ok: true };
}
