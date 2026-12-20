import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const START_BALANCE = 1000; // 10,00 EUR de saldo de demonstracao (em cêntimos)
const DEFAULT_FILE = path.join(import.meta.dirname, '..', 'data', 'state.json');

const emptyHouse = () => ({ rake: 0, botFunded: 0, botWon: 0, roomsPlayed: 0, byGame: {} });

// Persistencia simples em ficheiro JSON. Na fase 2 isto passa para a base de dados.
export class Store {
  constructor(file = process.env.DATA_FILE || DEFAULT_FILE) {
    this.file = file;
    this.users = new Map();
    this.byToken = new Map();
    this.house = emptyHouse();
    this.timer = null;
    this.load();
  }
  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const u of raw.users || []) { this.users.set(u.id, u); this.byToken.set(u.token, u); }
      this.house = { ...emptyHouse(), ...(raw.house || {}) };
    } catch { /* primeiro arranque */ }
  }
  save() {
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
  auth(token, name) {
    let u = typeof token === 'string' ? this.byToken.get(token) : null;
    if (!u) {
      u = { id: 'u_' + randomBytes(5).toString('hex'), token: randomBytes(16).toString('hex'), name: this.cleanName(name), balance: START_BALANCE, played: 0, won: 0 };
      this.users.set(u.id, u); this.byToken.set(u.token, u);
    } else if (name) u.name = this.cleanName(name);
    this.save();
    return u;
  }
  adjust(user, delta) { user.balance += delta; this.save(); }
}
