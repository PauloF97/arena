// Amigos: pesquisa por nome, pedidos, lista com estado online e convites para jogar.
// Sem dinheiro nem fichas: so convivio. Limites e rate-limits para evitar spam e recolha de nomes.
import { pubProfile } from './profile.js';

const MAX_FRIENDS = 100, MAX_PENDING = 30, MAX_RES = 10;
const SEARCH_GAP = 700, INVITE_GAP = 8000;

export class Friends {
  constructor(store, { sendUser, isOnline, pvp, mgr }) {
    this.store = store; this.sendUser = sendUser; this.isOnline = isOnline; this.pvp = pvp; this.mgr = mgr;
    this.lastSearch = new Map(); this.lastInv = new Map();
  }
  fr(u) { const f = (u.fr ??= {}); f.f ??= []; f.in ??= []; f.out ??= []; f.blk ??= []; return f; }
  user(id) { const x = this.store.users.get(String(id)); return x && !x.banned && x.email ? x : null; }
  activity(id) {
    const p = this.pvp?.byUser.get(id); if (p) return p.waiting ? 'duelo-wait' : 'duelo';
    if (this.mgr?.userRoom.has(id)) return 'mesa';
    return null;
  }
  card(x) {
    const p = pubProfile(x), on = this.isOnline(x.id);
    return { id: x.id, name: x.name, av: p.av, fx: p.fx, level: p.level, on, act: on ? this.activity(x.id) : null, seen: on ? null : (x.seen ?? null), tr: x.duelo?.tr ?? 0 };
  }
  view(u) {
    const f = this.fr(u), list = (ids) => ids.map((i) => this.user(i)).filter(Boolean).map((x) => this.card(x));
    const friends = list(f.f).map((c) => ({ ...c, un: u.pmu?.[c.id] ?? 0, last: (u.pm?.[c.id]?.at(-1)?.x ?? '').slice(0, 40) })).sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
    return { friends, inc: list(f.in), out: list(f.out), blk: list(f.blk), hide: !!f.hide };
  }
  push(id) { const x = this.user(id); if (x) this.sendUser(id, { t: 'fl', fl: this.view(x) }); }
  save() { this.store.save(); }
  status(u, id) { const f = this.fr(u); return f.f.includes(id) ? 'friend' : f.in.includes(id) ? 'in' : f.out.includes(id) ? 'out' : 'none'; }

  search(u, q) {
    const now = Date.now(); if (now - (this.lastSearch.get(u.id) ?? 0) < SEARCH_GAP) return { ok: false, error: 'E_RATE' };
    this.lastSearch.set(u.id, now);
    const s = String(q ?? '').trim().toLowerCase().slice(0, 24); if (s.length < 2) return { ok: false, error: 'E_SHORT' };
    const res = [];
    for (const x of this.store.users.values()) {
      if (x.id === u.id || x.banned || !x.email || x.fr?.hide || typeof x.name !== 'string' || x.fr?.blk?.includes(u.id) || this.fr(u).blk.includes(x.id)) continue;
      const n = x.name.toLowerCase(); if (!n.includes(s)) continue;
      res.push({ ...this.card(x), rel: this.status(u, x.id), rank: n === s ? 0 : n.startsWith(s) ? 1 : 2 });
    }
    res.sort((a, b) => a.rank - b.rank || (b.on - a.on) || a.name.localeCompare(b.name));
    return { ok: true, res: res.slice(0, MAX_RES).map(({ rank, ...r }) => r) };
  }
  add(u, uid) {
    const x = this.user(uid); if (!x || x.id === u.id) return { ok: false, error: 'E_NO_USER' };
    const a = this.fr(u), b = this.fr(x);
    if (b.blk.includes(u.id) || a.blk.includes(x.id)) return { ok: false, error: 'E_FR_BLOCKED' };
    if (a.f.includes(x.id)) return { ok: false, error: 'E_FR_ALREADY' };
    if (a.in.includes(x.id)) return this.accept(u, x.id);                      // ele ja me tinha pedido: fica amigo logo
    if (a.out.includes(x.id)) return { ok: true };
    if (a.f.length >= MAX_FRIENDS) return { ok: false, error: 'E_FR_FULL' };
    if (a.out.length >= MAX_PENDING || b.in.length >= MAX_PENDING) return { ok: false, error: 'E_FR_PENDING' };
    a.out.push(x.id); b.in.push(u.id); this.save(); this.push(x.id);
    this.sendUser(x.id, { t: 'frnote', k: 'req', name: u.name });
    return { ok: true };
  }
  accept(u, uid) {
    const x = this.user(uid), a = this.fr(u); if (!x || !a.in.includes(x.id)) return { ok: false, error: 'E_NO_USER' };
    const b = this.fr(x);
    if (a.f.length >= MAX_FRIENDS || b.f.length >= MAX_FRIENDS) return { ok: false, error: 'E_FR_FULL' };
    a.in = a.in.filter((i) => i !== x.id); b.out = b.out.filter((i) => i !== u.id);
    if (!a.f.includes(x.id)) a.f.push(x.id); if (!b.f.includes(u.id)) b.f.push(u.id);
    this.save(); this.push(x.id); this.push(u.id);
    this.sendUser(x.id, { t: 'frnote', k: 'acc', name: u.name });
    return { ok: true };
  }
  remove(u, uid) {      // recusar pedido, cancelar pedido enviado ou remover amigo
    const id = String(uid), x = this.store.users.get(id), a = this.fr(u);
    a.f = a.f.filter((i) => i !== id); a.in = a.in.filter((i) => i !== id); a.out = a.out.filter((i) => i !== id);
    if (x) { const b = this.fr(x); b.f = b.f.filter((i) => i !== u.id); b.in = b.in.filter((i) => i !== u.id); b.out = b.out.filter((i) => i !== u.id); this.push(x.id); }
    this.save(); this.push(u.id); return { ok: true };
  }
  block(u, uid) {
    const x = this.user(uid); if (!x || x.id === u.id) return { ok: false, error: 'E_NO_USER' };
    const a = this.fr(u); if (!a.blk.includes(x.id)) { if (a.blk.length >= 100) return { ok: false, error: 'E_FR_FULL' }; a.blk.push(x.id); }
    return this.remove(u, x.id);
  }
  unblock(u, uid) { const a = this.fr(u); a.blk = a.blk.filter((i) => i !== String(uid)); this.save(); this.push(u.id); return { ok: true }; }
  blockedBy(x, u) { return this.fr(x).blk.includes(u.id); }
  hide(u, on) { this.fr(u).hide = !!on; this.save(); return { ok: true }; }

  // convite para jogar: o convidante tem de ter mesmo uma sala por abrir com esse codigo
  invite(u, uid, kind) {
    const x = this.user(uid); if (!x || !this.fr(u).f.includes(x.id) || this.blockedBy(x, u)) return { ok: false, error: 'E_NO_USER' };
    if (!this.isOnline(x.id)) return { ok: false, error: 'E_FR_OFFLINE' };
    const key = u.id + '>' + x.id, now = Date.now(); if (now - (this.lastInv.get(key) ?? 0) < INVITE_GAP) return { ok: false, error: 'E_RATE' };
    let code = null;
    if (kind === 'duelo') { const w = this.pvp?.byUser.get(u.id); if (w?.waiting) code = w.code; }
    else if (kind === 'mesa') { const r = this.mgr?.currentRoom(u.id); if (r?.preset?.code && r.preset.hostId === u.id) code = r.preset.code; }
    else return { ok: false, error: 'E_CANT_PLAY' };
    if (!code) return { ok: false, error: 'E_FR_NOROOM' };
    this.lastInv.set(key, now);
    this.sendUser(x.id, { t: 'frinvite', from: u.id, name: u.name, kind, code });
    return { ok: true };
  }
  onSeen(u) { u.seen = Date.now(); this.notifyFriends(u); }
  notifyFriends(u) { for (const id of this.fr(u).f) if (this.isOnline(id)) this.push(id); }
}
