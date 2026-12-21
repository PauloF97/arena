// Trocas diretas entre amigos: "dou estes itens, quero aqueles". So itens das caixas (cosmeticos), so membros do Clube
// (como o mercado), sem dinheiro pelo meio. A validacao repete-se ao aceitar; a troca e atomica e as duas partes mantem a posse ate la.
import { BOX_ITEMS } from './boxitems.js';
import { BY_ID, isClub } from './shop.js';
import { takeItem, giveItem, copies, ageOk } from './market.js';

const ITEM = new Map(BOX_ITEMS.map((i) => [i.id, i]));
const MAX_SIDE = 5, MAX_OPEN = 5, TTL = 24 * 3600e3, KEEP = 400;

export class Trades {
  constructor(store, { sendUser, isOnline, fr }) { this.store = store; this.sendUser = sendUser; this.isOnline = isOnline; this.fr = fr; }
  list() { return (this.store.house.trades ??= []); }
  prune(now = Date.now()) { const l = this.list(); const keep = l.filter((t) => t.st === 'open' ? t.exp > now : now - t.at < 7 * 86400e3); if (keep.length !== l.length) this.store.house.trades = keep; }
  okSide(ids) { return Array.isArray(ids) && ids.length >= 1 && ids.length <= MAX_SIDE && ids.every((i) => ITEM.has(i)); }
  has(u, ids) { const need = {}; for (const i of ids) need[i] = (need[i] ?? 0) + 1; return Object.entries(need).every(([id, n]) => copies(u, id) >= n); }
  card(t, uid) {
    const o = this.store.users.get(t.from === uid ? t.to : t.from);
    return { id: t.id, mine: t.from === uid, who: o ? { id: o.id, name: o.name } : null, give: t.give, want: t.want, at: t.at, exp: t.exp, st: t.st };
  }
  view(u) {
    this.prune();
    const l = this.list().filter((t) => t.st === 'open' && (t.from === u.id || t.to === u.id));
    return { club: isClub(u), ready: ageOk(u, Date.now()), max: MAX_SIDE, open: l.map((t) => this.card(t, u.id)),
      done: this.list().filter((t) => t.st !== 'open' && (t.from === u.id || t.to === u.id)).slice(-8).reverse().map((t) => this.card(t, u.id)) };
  }
  // itens trocaveis de um amigo (respeita a privacidade do inventario)
  peek(u, uid) {
    const x = this.fr.user(uid); if (!x || !this.fr.fr(u).f.includes(x.id) || this.fr.blockedBy(x, u)) return { ok: false, error: 'E_NO_USER' };
    const vis = x.priv?.inv ?? 'public'; if (vis === 'private') return { ok: false, error: 'E_INV_PRIVATE' };
    return { ok: true, uid: x.id, name: x.name, items: [...new Set([...(x.inv ?? [])])].filter((i) => ITEM.has(i)).map((i) => ({ id: i, n: copies(x, i) })) };
  }
  mineItems(u) { return [...new Set(u.inv ?? [])].filter((i) => ITEM.has(i)).map((i) => ({ id: i, n: copies(u, i) })); }
  guard(u, now) { if (!isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' }; if (!ageOk(u, now)) return { ok: false, error: 'E_MKT_NEW' }; return null; }
  propose(u, m, now = Date.now()) {
    const g = this.guard(u, now); if (g) return g;
    const x = this.fr.user(m.to); if (!x || x.id === u.id || !this.fr.fr(u).f.includes(x.id) || this.fr.blockedBy(x, u)) return { ok: false, error: 'E_NO_USER' };
    if (!this.okSide(m.give) || !this.okSide(m.want)) return { ok: false, error: 'E_BAD_CONFIG' };
    if (!this.has(u, m.give)) return { ok: false, error: 'E_NOT_OWNED' };
    this.prune(now); const l = this.list();
    if (l.filter((t) => t.st === 'open' && t.from === u.id).length >= MAX_OPEN) return { ok: false, error: 'E_MKT_FULL' };
    if (l.length >= KEEP) return { ok: false, error: 'E_TRY_LATER' };
    const t = { id: 'tr' + now.toString(36) + Math.random().toString(36).slice(2, 5), from: u.id, to: x.id, give: [...m.give], want: [...m.want], at: now, exp: now + TTL, st: 'open' };
    l.push(t); this.store.save();
    this.sendUser(x.id, { t: 'trnote', name: u.name }); this.sendUser(x.id, { t: 'tr', ...this.view(x) });
    return { ok: true };
  }
  accept(u, id, now = Date.now()) {
    const t = this.list().find((q) => q.id === String(id) && q.st === 'open' && q.to === u.id); if (!t || t.exp <= now) return { ok: false, error: 'E_NO_TRADE' };
    const g = this.guard(u, now); if (g) return g;
    const a = this.store.users.get(t.from); if (!a || !isClub(a, now)) return this.close(t, 'void', 'E_NO_TRADE');
    if (!this.has(a, t.give)) return this.close(t, 'void', 'E_TRADE_GONE');                 // o proponente já não tem os itens
    if (!this.has(u, t.want)) return { ok: false, error: 'E_NOT_OWNED' };
    for (const i of t.give) takeItem(a, i); for (const i of t.want) takeItem(u, i);
    for (const i of t.give) giveItem(u, i); for (const i of t.want) giveItem(a, i);
    t.st = 'done'; t.at = now; this.store.save();
    for (const x of [a, u]) { this.sendUser(x.id, { t: 'tr', ...this.view(x) }); this.sendUser(x.id, { t: 'trdone', name: x === a ? u.name : a.name }); }
    return { ok: true };
  }
  close(t, st, error) { t.st = st; t.at = Date.now(); this.store.save(); const a = this.store.users.get(t.from), b = this.store.users.get(t.to); for (const x of [a, b]) if (x) this.sendUser(x.id, { t: 'tr', ...this.view(x) }); return error ? { ok: false, error } : { ok: true }; }
  decline(u, id) {
    const t = this.list().find((q) => q.id === String(id) && q.st === 'open' && (q.to === u.id || q.from === u.id)); if (!t) return { ok: false, error: 'E_NO_TRADE' };
    return this.close(t, t.from === u.id ? 'cancel' : 'declined');
  }
}
