// Mercado entre jogadores e contratos de troca. So itens das caixas (cosmeticos), pagos com o saldo de
// demonstracao (euros virtuais, sem valor real, nunca levantaveis). Nada aqui converte dinheiro real em nada.
import { BOX_ITEMS } from './boxitems.js';
import { secureRng } from './rng.js';
import { BY_ID, isClub } from './shop.js';

export const FEE_PCT = 5;                                   // comissao da casa em cada venda (saldo de demonstracao)
export const MIN_AGE = Number(process.env.MKT_MIN_AGE_MS ?? 24 * 3600 * 1000);                    // contas novas esperam 24 h (trava contas-fantoche)
export const MAX_LISTINGS = 10, MAX_BUY_DAY = 20000;        // anuncios ativos por jogador; maximo comprado por dia (cêntimos)
export const RANGE = { com: [10, 300], rar: [30, 1000], epi: [100, 4000], len: [400, 15000], myt: [2000, 100000] };
export const BOOST_COINS = 25, BOOST_MS = 24 * 3600 * 1000;       // destacar um anuncio 24 h (so com moedas do Clube; as moedas nao convertem em euros)
export const CONTRACT = { n: 5, order: ['com', 'rar', 'epi', 'len'] };   // 5 repetidos de com/rar/epi -> 1 item da raridade acima (len nao sobe: nunca miticos)
const ITEM = new Map(BOX_ITEMS.map((i) => [i.id, i]));
const dayK = (now) => new Date(now).toISOString().slice(0, 10);
const M = (store) => (store.house.market ??= { seq: 1, listings: [], sales: [] });

const have = (u, id) => (u.inv ?? []).includes(id);
const spare = (u, id) => u.stash?.[id] ?? 0;
export function giveItem(u, id) { if (have(u, id)) { (u.stash ??= {})[id] = spare(u, id) + 1; } else (u.inv ??= []).push(id); }
export function takeItem(u, id) {
  if (spare(u, id) > 0) { u.stash[id]--; if (!u.stash[id]) delete u.stash[id]; return; }
  u.inv = (u.inv ?? []).filter((x) => x !== id);                         // ultima copia: sai do inventario e deixa de estar equipada
  const it = BY_ID[id];
  if (u.eq && it && u.eq[it.type] === id) delete u.eq[it.type];
  if (u.showcase) u.showcase = u.showcase.filter((x) => x !== id);
  if (it?.type === 'avatar' && u.av?.e === it.emoji) u.av = { ...u.av, e: null };
}
export const ageOk = (u, now) => now - (u.created ?? 0) >= MIN_AGE;
export const copies = (u, id) => (have(u, id) ? 1 : 0) + spare(u, id);

export function view(u, store, now = Date.now()) {
  const m = M(store), last = {};
  for (const s of m.sales) (last[s.id] ??= []).push(s.price);
  const ref = Object.fromEntries(Object.entries(last).map(([id, a]) => { const t = a.slice(-3); return [id, Math.round(t.reduce((x, y) => x + y, 0) / t.length)]; }));
  const row = (l) => ({ id: l.id, item: l.item, price: l.price, seller: l.name, mine: l.seller === u.id, at: l.at, boost: (l.boostUntil ?? 0) > now });
  return {
    club: isClub(u, now), coins: u.coins ?? 0, boostCost: BOOST_COINS, fee: FEE_PCT, range: RANGE, max: MAX_LISTINGS, ready: ageOk(u, now), readyAt: (u.created ?? 0) + MIN_AGE, ref,
    listings: m.listings.slice().sort((a, b) => Number((b.boostUntil ?? 0) > now) - Number((a.boostUntil ?? 0) > now) || a.price - b.price || a.at - b.at).slice(0, 300).map(row),
    mine: m.listings.filter((l) => l.seller === u.id).map(row),
    sold: m.sales.filter((s) => s.seller === u.id).slice(-15).reverse().map((s) => ({ item: s.id, price: s.price, net: s.net, at: s.at })),
    recent: m.sales.slice(-12).reverse().map((s) => ({ item: s.id, price: s.price, at: s.at })),
    contract: { n: CONTRACT.n, groups: CONTRACT.order.slice(0, -1).map((r) => ({ r, spare: BOX_ITEMS.filter((i) => i.r === r).reduce((s, i) => s + spare(u, i.id), 0) })) },
    buyLeft: Math.max(0, MAX_BUY_DAY - (u.mkt?.day === dayK(now) ? u.mkt.spent : 0)),
  };
}

export function list(u, store, id, price, now = Date.now(), boost = false) {
  const it = ITEM.get(id), m = M(store);
  if (!it) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  if (!ageOk(u, now)) return { ok: false, error: 'E_MKT_NEW' };
  price = Math.floor(Number(price));
  const [lo, hi] = RANGE[it.r];
  if (!Number.isFinite(price) || price < lo || price > hi) return { ok: false, error: 'E_MKT_PRICE' };
  if (copies(u, id) < 1) return { ok: false, error: 'E_NOT_OWNED' };
  if (m.listings.filter((l) => l.seller === u.id).length >= MAX_LISTINGS) return { ok: false, error: 'E_MKT_FULL' };
  if (m.listings.length >= 500) return { ok: false, error: 'E_TRY_LATER' };
  if (boost && (u.coins ?? 0) < BOOST_COINS) return { ok: false, error: 'E_NO_COINS' };
  takeItem(u, id);
  if (boost) u.coins -= BOOST_COINS;
  m.listings.push({ id: 'm' + m.seq++, item: id, price, seller: u.id, name: u.name, at: now, ...(boost ? { boostUntil: now + BOOST_MS } : {}) });
  return { ok: true };
}
export function cancel(u, store, lid) {
  const m = M(store), i = m.listings.findIndex((l) => l.id === lid && l.seller === u.id);
  if (i < 0) return { ok: false, error: 'E_MKT_GONE' };
  giveItem(u, m.listings[i].item); m.listings.splice(i, 1); return { ok: true };
}
export function buy(u, store, lid, now = Date.now()) {
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  const m = M(store), i = m.listings.findIndex((l) => l.id === lid);
  if (i < 0) return { ok: false, error: 'E_MKT_GONE' };
  const l = m.listings[i];
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  if (!ageOk(u, now)) return { ok: false, error: 'E_MKT_NEW' };
  if (l.seller === u.id) return { ok: false, error: 'E_MKT_OWN' };
  if (u.balance < l.price) return { ok: false, error: 'E_INSUFFICIENT' };
  const t = (u.mkt = u.mkt?.day === dayK(now) ? u.mkt : { day: dayK(now), spent: 0 });
  if (t.spent + l.price > MAX_BUY_DAY) return { ok: false, error: 'E_MKT_LIMIT' };
  const seller = store.users.get(l.seller), fee = Math.round(l.price * FEE_PCT / 100), net = l.price - fee;
  store.adjust(u, -l.price); t.spent += l.price;
  if (seller) store.adjust(seller, net);
  store.house.marketFee = (store.house.marketFee ?? 0) + fee;
  giveItem(u, l.item); m.listings.splice(i, 1);
  m.sales.push({ id: l.item, price: l.price, net, fee, seller: l.seller, buyer: u.id, at: now }); if (m.sales.length > 300) m.sales.splice(0, m.sales.length - 300);
  return { ok: true, item: l.item, price: l.price };
}

// contrato: 5 repetidos da mesma raridade -> 1 item aleatorio da raridade seguinte (nunca mitico)
export function contract(u, r, now = Date.now(), rng = secureRng) {
  const k = CONTRACT.order.indexOf(r);
  if (k < 0 || k >= CONTRACT.order.length - 1) return { ok: false, error: 'E_BAD_CONFIG' };
  const from = BOX_ITEMS.filter((i) => i.r === r).filter((i) => spare(u, i.id) > 0).sort((a, b) => spare(u, b.id) - spare(u, a.id));
  if (from.reduce((s, i) => s + spare(u, i.id), 0) < CONTRACT.n) return { ok: false, error: 'E_CONTRACT' };
  let need = CONTRACT.n;
  for (const it of from) while (need > 0 && spare(u, it.id) > 0) { u.stash[it.id]--; if (!u.stash[it.id]) delete u.stash[it.id]; need--; }
  const pool = BOX_ITEMS.filter((i) => i.r === CONTRACT.order[k + 1]);
  const out = pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  if (!out) return { ok: false, error: 'E_BAD_CONFIG' };
  const dup = have(u, out.id); giveItem(u, out.id);
  return { ok: true, id: out.id, r: out.r, dup };
}
