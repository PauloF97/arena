// Carteira para a versao "local" (tudo corre no browser). Guarda em localStorage se existir.
export const START_BALANCE = 1000; // 10,00 EUR de demonstracao (cêntimos)
const KEY = 'arena_local_state';
const hex = (n) => [...globalThis.crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const emptyHouse = () => ({ rake: 0, botFunded: 0, botWon: 0, roomsPlayed: 0, byGame: {} });

export class BrowserStore {
  constructor() {
    this.users = new Map(); this.byToken = new Map(); this.house = emptyHouse(); this.timer = null;
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw) {
        for (const u of raw.users || []) { this.users.set(u.id, u); this.byToken.set(u.token, u); }
        this.house = { ...emptyHouse(), ...(raw.house || {}) };
      }
    } catch { /* sem armazenamento: comeca do zero */ }
  }
  save() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try { localStorage.setItem(KEY, JSON.stringify({ users: [...this.users.values()], house: this.house })); } catch { /* ignora */ }
    }, 400);
  }
  cleanName(name) {
    const n = String(name ?? '').replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, 16);
    return n || 'Jogador' + Math.floor(1000 + Math.random() * 9000);
  }
  auth(token, name) {
    let u = typeof token === 'string' ? this.byToken.get(token) : null;
    if (!u) {
      u = { id: 'u_' + hex(5), token: hex(16), name: this.cleanName(name), balance: START_BALANCE, played: 0, won: 0 };
      this.users.set(u.id, u); this.byToken.set(u.token, u);
    } else if (name) u.name = this.cleanName(name);
    this.save();
    return u;
  }
  adjust(user, delta) { user.balance += delta; this.save(); }
}
