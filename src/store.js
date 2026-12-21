import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { CLUB_DEFAULT } from './clubcfg.js';

export const START_BALANCE = 1000; // 10,00 EUR de saldo de demonstracao (em cêntimos)
const DEFAULT_FILE = path.join(import.meta.dirname, '..', 'data', 'state.json');

const emptyHouse = () => ({ leagues: [], teams: {}, products: [], orders: [], reports: [], tickets: [], rake: 0, botFunded: 0, botWon: 0, roomsPlayed: 0, byGame: {}, settings: { rakePct: 10, off: [], shop: { on: true, preview: true, balance: true }, merch: { on: true }, early: [], weekly: true, club: { ...CLUB_DEFAULT }, ad: { on: true, reward: 50, seconds: 15, perDay: 10, cooldown: 30, title: 'Espaço patrocinado', text: 'O teu anúncio pode aparecer aqui.', url: '', cta: 'Saber mais' } }, audit: [], adViews: 0, adPaid: 0 });
const fixHouse = (h) => { const x = { ...emptyHouse(), ...(h || {}) }; x.settings = { ...emptyHouse().settings, ...(x.settings || {}) }; x.settings.ad = { ...emptyHouse().settings.ad, ...(x.settings.ad || {}) }; x.settings.shop = { ...emptyHouse().settings.shop, ...(x.settings.shop || {}) }; x.leagues ??= []; x.products ??= []; x.orders ??= []; x.reports ??= []; x.tickets ??= []; x.settings.merch = { on: true, ...(x.settings.merch || {}) }; x.settings.early ??= []; x.settings.club = { ...CLUB_DEFAULT, ...(x.settings.club || {}) }; return x; };

// Persistencia simples em ficheiro JSON. Na fase 2 isto passa para a base de dados.
export class Store {
  constructor(file = process.env.DATA_FILE || DEFAULT_FILE) {
    this.file = file;
    this.users = new Map();
    this.byToken = new Map();
    this.byEmail = new Map();
    this.house = emptyHouse();
    this.timer = null;
    // Modo Supabase: ativo se existirem estas variaveis (no Render). Sem elas, usa o ficheiro JSON.
    const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key, ARENA_DB_SECRET: secret } = process.env;
    this.remote = url && key && secret ? { url: url.replace(/\/$/, ''), key, secret } : null;
    this.sent = new Map(); this.rtimer = null; this.ready = !this.remote; this.flushing = null;
    if (!this.remote) this.load();
  }
  async rpc(fn, body) {
    const r = await fetch(`${this.remote.url}/rest/v1/rpc/${fn}`, {
      method: 'POST', headers: { apikey: this.remote.key, authorization: `Bearer ${this.remote.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_secret: this.remote.secret, ...body }), signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  // Carrega tudo do Supabase antes de aceitar jogadores (se falhar, o servidor nao arranca: nunca se grava por cima).
  async init() {
    if (!this.remote) return;
    const d = await this.rpc('arena_load', {});
    for (const u of d.users || []) { this.users.set(u.id, u); this.byToken.set(u.token, u); if (u.email) this.byEmail.set(u.email, u); this.sent.set(u.id, JSON.stringify(u)); }
    this.house = fixHouse(d.house);
    this.sentHouse = JSON.stringify(this.house); this.ready = true;
    console.log(`Supabase: ${this.users.size} contas carregadas`);
  }
  async flush() {
    if (!this.remote || !this.ready) return;
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      const changed = [];
      for (const u of this.users.values()) { const j = JSON.stringify(u); if (this.sent.get(u.id) !== j) changed.push([u, j]); }
      const hj = JSON.stringify(this.house), houseChanged = hj !== this.sentHouse;
      if (!changed.length && !houseChanged) return;
      try {
        for (let i = 0; i < Math.max(1, changed.length); i += 200) {
          const part = changed.slice(i, i + 200);
          await this.rpc('arena_save', { p_users: part.map(([u]) => u), p_house: i === 0 && houseChanged ? this.house : null });
          part.forEach(([u, j]) => this.sent.set(u.id, j));
        }
        if (houseChanged) this.sentHouse = hj;
      } catch (e) { console.error('supabase save failed:', e.message); }
    })().finally(() => { this.flushing = null; });
    return this.flushing;
  }
  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const u of raw.users || []) { this.users.set(u.id, u); this.byToken.set(u.token, u); if (u.email) this.byEmail.set(u.email, u); }
      this.house = fixHouse(raw.house);
    } catch { /* primeiro arranque */ }
  }
  save() {
    if (this.remote) {
      if (this.rtimer) return;
      this.rtimer = setTimeout(() => { this.rtimer = null; this.flush(); }, 1500); this.rtimer.unref?.();
      return;
    }
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        fs.writeFileSync(this.file, JSON.stringify({ users: [...this.users.values()], house: this.house }));
      } catch (e) { console.error('save failed', e.message); }
    }, 400);
    this.timer.unref?.();
  }
  cleanName(name) {
    const n = String(name ?? '').replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, 16);
    return n || 'Jogador' + Math.floor(1000 + Math.random() * 9000);
  }
  auth(token, name, ip = '') {
    let u = typeof token === 'string' ? this.byToken.get(token) : null;
    if (!u) {
      if (ip === null) { /* local: sem limite */ } else {
      const now = Date.now(), h = (this.mint ??= new Map()), arr = (h.get(ip) || []).filter((t) => now - t < 3600e3);
      const all = (this.mintAll ??= []).filter((t) => now - t < 3600e3); this.mintAll = all;
      if (arr.length >= 40 || all.length >= 1500) return null; // limite de contas de convidado novas por hora
      arr.push(now); h.set(ip, arr); all.push(now); }
      u = { id: 'u_' + randomBytes(5).toString('hex'), token: randomBytes(16).toString('hex'), name: this.cleanName(name), balance: START_BALANCE, played: 0, won: 0, created: Date.now() };
      this.users.set(u.id, u); this.byToken.set(u.token, u);
    } else if (name) u.name = this.cleanName(name);
    this.save();
    return u;
  }
  audit(who, what) { this.house.audit.unshift({ at: Date.now(), who, what: String(what).slice(0, 200) }); this.house.audit.length = Math.min(this.house.audit.length, 200); this.save(); }
  async remove(u) {
    if (this.remote) await this.rpc('arena_delete', { p_id: u.id });
    this.users.delete(u.id); this.byToken.delete(u.token); if (u.email) this.byEmail.delete(u.email); this.sent.delete(u.id); this.save();
  }
  adjust(user, delta) { user.balance += delta; this.save(); }
}
