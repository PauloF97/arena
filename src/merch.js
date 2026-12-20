// Merchandising pago com Moedas Arena (nunca com saldo €, nunca em dinheiro). SÓ para membros do Clube com subscrição ativa.
// O admin gere produtos e encomendas.
import { isClub } from './shop.js';
import { addCoins } from './club.js';
import { clubCfg } from './clubcfg.js';

export const CATS = ['acessorios', 'roupa', 'jogos', 'outros'];
export const MAX_PRODUCTS = 60, MAX_OPEN_ORDERS = 5;
const clean = (v, n) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n);
const int = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };

export function cleanProduct(m, cur = null) {
  const name = clean(m.name ?? cur?.name, 60); if (name.length < 2) return null;
  let img = clean(m.img ?? cur?.img, 300); if (img && !/^https:\/\//i.test(img)) img = '';
  return {
    name, desc: clean(m.desc ?? cur?.desc, 200), emoji: clean(m.emoji ?? cur?.emoji ?? '🎁', 4) || '🎁', img,
    coins: int(m.coins ?? cur?.coins, 1, 1000000, cur?.coins ?? 100), stock: int(m.stock ?? cur?.stock, 0, 99999, cur?.stock ?? 0),
    club: m.club === undefined ? !!cur?.club : !!m.club, on: m.on === undefined ? (cur?.on ?? true) : !!m.on,
    cat: CATS.includes(m.cat) ? m.cat : (cur?.cat ?? 'outros'),
  };
}
export const priceFor = (p, house) => Math.ceil(p.coins * (100 - clubCfg(house).discount) / 100);

export function merchView(house, u, now = Date.now()) {
  const on = house.settings.merch?.on !== false;
  if (!isClub(u, now)) return { on, locked: true, clubOn: clubCfg(house).on };     // sem subscrição ativa não há acesso
  return {
    on, locked: false, discount: clubCfg(house).discount, addr: u.addr ?? null,
    products: (house.products ?? []).filter((p) => p.on).map((p) => ({ id: p.id, name: p.name, desc: p.desc, emoji: p.emoji, img: p.img, cat: p.cat, club: p.club, coins: p.coins, price: priceFor(p, house), stock: p.stock })),
    orders: (house.orders ?? []).filter((o) => o.uid === u.id).slice(0, 10).map((o) => ({ id: o.id, name: o.name, coins: o.coins, status: o.status, at: o.at, track: o.track || '' })),
  };
}
export function cleanAddr(a) {
  const x = { name: clean(a?.name, 60), line: clean(a?.line, 100), zip: clean(a?.zip, 12), city: clean(a?.city, 50), country: clean(a?.country, 40), phone: clean(a?.phone, 20) };
  return x.name.length >= 2 && x.line.length >= 4 && x.zip.length >= 3 && x.city.length >= 2 && x.country.length >= 2 ? x : null;
}
export function placeOrder(house, u, m, now = Date.now()) {
  if (house.settings.merch?.on === false) return { ok: false, error: 'E_SHOP_OFF' };
  if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  const p = (house.products ?? []).find((x) => x.id === String(m.id));
  if (!p || !p.on) return { ok: false, error: 'E_BAD_CONFIG' };
  if (p.stock < 1) return { ok: false, error: 'E_NO_STOCK' };
  const addr = cleanAddr(m.addr); if (!addr) return { ok: false, error: 'E_BAD_ADDR' };
  const o = (house.orders ??= []);
  if (o.filter((x) => x.uid === u.id && ['new', 'sent'].includes(x.status)).length >= MAX_OPEN_ORDERS) return { ok: false, error: 'E_ORDER_LIMIT' };
  const price = priceFor(p, house);
  if ((u.coins ?? 0) < price) return { ok: false, error: 'E_NO_COINS' };
  addCoins(u, -price); p.stock--; u.addr = addr;
  house.orderSeq = (house.orderSeq ?? 0) + 1;
  o.unshift({ id: 'E' + String(house.orderSeq).padStart(4, '0'), at: now, uid: u.id, uname: u.name, email: u.email ?? null, pid: p.id, name: p.name, coins: price, addr, status: 'new', track: '' });
  return { ok: true, price };
}
// admin: estado da encomenda; cancelar devolve moedas e stock
export function setOrder(house, store, id, status, track = '') {
  const o = (house.orders ?? []).find((x) => x.id === String(id));
  if (!o) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!['new', 'sent', 'delivered', 'cancelled'].includes(status)) return { ok: false, error: 'E_BAD_CONFIG' };
  if (['delivered', 'cancelled'].includes(o.status)) return { ok: false, error: 'E_BAD_CONFIG' };
  if (status === 'cancelled') {
    const u = store.users.get(o.uid); if (u) addCoins(u, o.coins);
    const p = (house.products ?? []).find((x) => x.id === o.pid); if (p) p.stock++;
  }
  o.status = status; o.track = clean(track, 60);
  return { ok: true, order: o };
}
