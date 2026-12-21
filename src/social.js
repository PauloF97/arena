// Social: mensagens privadas entre amigos e equipas (criar, juntar, convidar, chat de equipa).
// Sem dinheiro: so convivio. Texto filtrado (sem links/telefones/palavrões), limites de ritmo, bloqueios e silenciamento respeitados.
import { cleanChat, isMuted } from './club.js';
import { pubProfile } from './profile.js';

const PM_KEEP = 40, PM_GAP = 700, PM_MIN = 30;          // mensagens guardadas por conversa / intervalo / max por minuto
const TEAM_MAX = 30, TEAM_CHAT = 60, TEAM_CAP = 3000, SAY_GAP = 900;
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,18}[\p{L}\p{N}]$/u, TAG_RE = /^[A-Z0-9]{2,4}$/;

export class Social {
  constructor(store, { sendUser, isOnline, fr }) {
    this.store = store; this.sendUser = sendUser; this.isOnline = isOnline; this.fr = fr;
    this.lastPm = new Map(); this.minute = new Map(); this.lastSay = new Map(); this.invs = new Map();
  }
  user(id) { return this.fr.user(id); }
  teams() { return (this.store.house.teams ??= {}); }

  /* ---------- mensagens privadas (so entre amigos) ---------- */
  canPm(u, x) { return !!x && this.fr.fr(u).f.includes(x.id) && this.fr.fr(x).f.includes(u.id) && !this.fr.blockedBy(x, u); }
  pmView(u, uid) {
    const x = this.user(uid); if (!x || !this.canPm(u, x)) return { ok: false, error: 'E_NO_USER' };
    const msgs = (u.pm?.[x.id] ?? []).slice(-PM_KEEP);
    if (u.pmu?.[x.id]) { delete u.pmu[x.id]; this.store.save(); }
    return { ok: true, uid: x.id, name: x.name, msgs, on: this.isOnline(x.id) };
  }
  pmSend(u, uid, text) {
    const x = this.user(uid); if (!x || !this.canPm(u, x)) return { ok: false, error: 'E_NO_USER' };
    if (isMuted(u)) return { ok: false, error: 'E_MUTED' };
    const now = Date.now(); if (now - (this.lastPm.get(u.id) ?? 0) < PM_GAP) return { ok: false, error: 'E_CHAT_FAST' };
    const b = (this.minute.get(u.id) ?? []).filter((t) => now - t < 60000); if (b.length >= PM_MIN) return { ok: false, error: 'E_CHAT_FAST' };
    const txt = cleanChat(text, 'on'); if (!txt) return { ok: false, error: 'E_BAD_CONFIG' };
    b.push(now); this.minute.set(u.id, b); this.lastPm.set(u.id, now);
    const keep = (a, k, m) => { const l = ((a.pm ??= {})[k] ??= []); l.push(m); if (l.length > PM_KEEP) l.splice(0, l.length - PM_KEEP); };
    keep(u, x.id, { f: 1, x: txt, at: now }); keep(x, u.id, { f: 0, x: txt, at: now });
    (x.pmu ??= {})[u.id] = Math.min(99, (x.pmu[u.id] ?? 0) + 1);
    this.store.save();
    this.sendUser(u.id, { t: 'pmnew', uid: x.id, m: { f: 1, x: txt, at: now } });
    this.sendUser(x.id, { t: 'pmnew', uid: u.id, name: u.name, m: { f: 0, x: txt, at: now } });
    return { ok: true };
  }
  pmRead(u, uid) { if (u.pmu?.[uid]) { delete u.pmu[uid]; this.store.save(); } return { ok: true }; }
  unread(u, id) { return u.pmu?.[id] ?? 0; }
  lastPmOf(u, id) { const l = u.pm?.[id]; return l?.length ? l[l.length - 1] : null; }

  /* ---------- equipas ---------- */
  mine(u) {
    const t = u.team ? this.teams()[u.team] : null; if (!t) { if (u.team) delete u.team; return null; }
    t.m = t.m.filter((id) => this.store.users.has(id));                                // contas apagadas saem da equipa
    if (!t.m.length) { delete this.teams()[t.id]; delete u.team; return null; }
    if (!this.store.users.has(t.o)) t.o = t.m[0];
    return t;
  }
  trophies(t) { let s = 0; for (const id of t.m) s += this.store.users.get(id)?.duelo?.tr ?? 0; return s; }
  brief(t) { return { id: t.id, name: t.name, tag: t.tag, desc: t.desc, open: !!t.open, n: t.m.length, max: TEAM_MAX, tr: this.trophies(t) }; }
  tagOf(u) { const t = u.team ? this.teams()[u.team] : null; return t ? { id: t.id, name: t.name, tag: t.tag } : null; }
  view(u) {
    const t = this.mine(u); if (!t) return { team: null };
    const members = t.m.map((id) => this.store.users.get(id)).filter(Boolean).map((x) => { const p = pubProfile(x); return { id: x.id, name: x.name, av: p.av, fx: p.fx, level: p.level, tr: x.duelo?.tr ?? 0, on: this.isOnline(x.id), role: t.o === x.id ? 'owner' : 'member' }; })
      .sort((a, b) => (b.role === 'owner') - (a.role === 'owner') || b.tr - a.tr);
    return { team: { ...this.brief(t), owner: t.o, since: t.at, members, chat: t.chat.slice(-TEAM_CHAT) } };
  }
  push(t) { for (const id of t.m) if (this.isOnline(id)) { const x = this.store.users.get(id); if (x) this.sendUser(id, { t: 'team', ...this.view(x) }); } }
  sys(t, txt) { t.chat.push({ sys: 1, x: txt, ts: Date.now() }); if (t.chat.length > TEAM_CHAT) t.chat.splice(0, t.chat.length - TEAM_CHAT); }
  list(u, q) {
    const s = String(q ?? '').trim().toLowerCase().slice(0, 20);
    let l = Object.values(this.teams());
    if (s) l = l.filter((t) => t.name.toLowerCase().includes(s) || t.tag.toLowerCase() === s);
    return l.map((t) => this.brief(t)).sort((a, b) => b.tr - a.tr || b.n - a.n).slice(0, 20);
  }
  create(u, c) {
    if (!u.email) return { ok: false, error: 'E_NEED_ACCOUNT' };
    if (isMuted(u)) return { ok: false, error: 'E_MUTED' };
    if (this.mine(u)) return { ok: false, error: 'E_TEAM_IN' };
    const name = String(c?.name ?? '').replace(/\s+/g, ' ').trim(), tag = String(c?.tag ?? '').trim().toUpperCase();
    if (!NAME_RE.test(name)) return { ok: false, error: 'E_TEAM_NAME' };
    if (!TAG_RE.test(tag)) return { ok: false, error: 'E_TEAM_TAG' };
    if (cleanChat(name, 'on') !== name || cleanChat(tag.toLowerCase(), 'on') !== tag.toLowerCase()) return { ok: false, error: 'E_TEAM_NAME' };   // palavroes
    const all = Object.values(this.teams());
    if (all.length >= TEAM_CAP) return { ok: false, error: 'E_BAD_CONFIG' };
    if (all.some((t) => t.name.toLowerCase() === name.toLowerCase() || t.tag === tag)) return { ok: false, error: 'E_TEAM_TAKEN' };
    const desc = c?.desc ? (cleanChat(c.desc, 'on') ?? '').slice(0, 100) : '';
    const id = 'tm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const t = { id, name, tag, desc, open: c?.open !== false, o: u.id, m: [u.id], at: Date.now(), chat: [] };
    this.teams()[id] = t; u.team = id; this.sys(t, u.name + ' ✨'); this.store.save(); this.push(t);
    return { ok: true };
  }
  join(u, id) {
    if (!u.email) return { ok: false, error: 'E_NEED_ACCOUNT' };
    if (this.mine(u)) return { ok: false, error: 'E_TEAM_IN' };
    const t = this.teams()[String(id)]; if (!t) return { ok: false, error: 'E_TEAM_NONE' };
    const invited = this.invs.get(u.id)?.get(t.id) > Date.now();
    if (!t.open && !invited) return { ok: false, error: 'E_TEAM_CLOSED' };
    if (t.m.length >= TEAM_MAX) return { ok: false, error: 'E_TEAM_FULL' };
    t.m.push(u.id); u.team = t.id; this.invs.get(u.id)?.delete(t.id);
    this.sys(t, u.name + ' ➜'); this.store.save(); this.push(t); return { ok: true };
  }
  leave(u) {
    const t = this.mine(u); if (!t) return { ok: true };
    t.m = t.m.filter((i) => i !== u.id); delete u.team;
    if (!t.m.length) delete this.teams()[t.id];
    else { if (t.o === u.id) t.o = t.m[0]; this.sys(t, u.name + ' ⬅'); this.push(t); }
    this.store.save(); this.sendUser(u.id, { t: 'team', team: null }); return { ok: true };
  }
  kick(u, uid) {
    const t = this.mine(u); if (!t || t.o !== u.id) return { ok: false, error: 'E_FORBIDDEN' };
    const x = this.store.users.get(String(uid)); if (!x || x.id === u.id || !t.m.includes(x.id)) return { ok: false, error: 'E_NO_USER' };
    t.m = t.m.filter((i) => i !== x.id); delete x.team; this.sys(t, x.name + ' ✖'); this.store.save(); this.push(t);
    this.sendUser(x.id, { t: 'team', team: null }); return { ok: true };
  }
  transfer(u, uid) {
    const t = this.mine(u); if (!t || t.o !== u.id) return { ok: false, error: 'E_FORBIDDEN' };
    if (!t.m.includes(String(uid)) || uid === u.id) return { ok: false, error: 'E_NO_USER' };
    t.o = String(uid); this.sys(t, '👑 ' + (this.store.users.get(t.o)?.name ?? '')); this.store.save(); this.push(t); return { ok: true };
  }
  disband(u) {
    const t = this.mine(u); if (!t || t.o !== u.id) return { ok: false, error: 'E_FORBIDDEN' };
    for (const id of t.m) { const x = this.store.users.get(id); if (x) delete x.team; this.sendUser(id, { t: 'team', team: null }); }
    delete this.teams()[t.id]; this.store.save(); return { ok: true };
  }
  edit(u, c) {
    const t = this.mine(u); if (!t || t.o !== u.id) return { ok: false, error: 'E_FORBIDDEN' };
    if (c?.desc != null) t.desc = (cleanChat(c.desc, 'on') ?? '').slice(0, 100);
    if (c?.open != null) t.open = !!c.open;
    this.store.save(); this.push(t); return { ok: true };
  }
  invite(u, uid) {
    const t = this.mine(u), x = this.user(uid);
    if (!t || !x || !this.fr.fr(u).f.includes(x.id) || this.fr.blockedBy(x, u)) return { ok: false, error: 'E_NO_USER' };
    if (t.m.includes(x.id) || this.mine(x)) return { ok: false, error: 'E_TEAM_IN' };
    if (!this.isOnline(x.id)) return { ok: false, error: 'E_FR_OFFLINE' };
    if (t.m.length >= TEAM_MAX) return { ok: false, error: 'E_TEAM_FULL' };
    const key = 't' + u.id + x.id, now = Date.now(); if (now - (this.lastSay.get(key) ?? 0) < 8000) return { ok: false, error: 'E_RATE' };
    this.lastSay.set(key, now);
    const m = this.invs.get(x.id) ?? new Map(); m.set(t.id, now + 10 * 60000); this.invs.set(x.id, m);
    this.sendUser(x.id, { t: 'frinvite', from: u.id, name: u.name, kind: 'team', code: t.id, tname: `[${t.tag}] ${t.name}` });
    return { ok: true };
  }
  say(u, text) {
    const t = this.mine(u); if (!t) return { ok: false, error: 'E_TEAM_NONE' };
    if (isMuted(u)) return { ok: false, error: 'E_MUTED' };
    const now = Date.now(); if (now - (this.lastSay.get(u.id) ?? 0) < SAY_GAP) return { ok: false, error: 'E_CHAT_FAST' };
    const txt = cleanChat(text, 'on'); if (!txt) return { ok: false, error: 'E_BAD_CONFIG' };
    this.lastSay.set(u.id, now);
    const m = { uid: u.id, n: u.name, x: txt, ts: now }; t.chat.push(m); if (t.chat.length > TEAM_CHAT) t.chat.splice(0, t.chat.length - TEAM_CHAT);
    this.store.save(); for (const id of t.m) this.sendUser(id, { t: 'tmsg', m }); return { ok: true };
  }
}
