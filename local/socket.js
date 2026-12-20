// Imita o WebSocket do servidor, mas corre o gestor de salas dentro da propria pagina.
// O cliente (app.js) nao sabe a diferenca. Um so jogador humano, com bots.
import { handle } from '../engine/protocol.js';
import { Manager, GAMES, PRESETS, RAKE, LINE_SHARE, FEES, RAKE_OPTIONS, PAYOUTS } from '../engine/rooms.js';
import { BrowserStore, START_BALANCE } from './store.js';

const store = new BrowserStore();
const sockets = new Set(); // sockets abertos (normalmente 1)
let lobbyTimer = null;

const deliver = (ws, obj) => { const data = JSON.stringify(obj); setTimeout(() => ws.readyState === 1 && ws.onmessage?.({ data }), 0); };
const sendUser = (userId, obj) => sockets.forEach((ws) => ws.user?.id === userId && deliver(ws, obj));
const isOnline = (userId) => [...sockets].some((ws) => ws.user?.id === userId && ws.readyState === 1);

function pushLobby() {
  for (const ws of sockets) {
    if (!ws.user) continue;
    deliver(ws, { t: 'lobby', rooms: mgr.lobby(ws.user.id), balance: ws.user.balance, inRoom: mgr.userRoom.get(ws.user.id) ?? null });
  }
}
function lobbyChanged() {
  if (lobbyTimer) return;
  lobbyTimer = setTimeout(() => { lobbyTimer = null; pushLobby(); }, 60);
}
const mgr = new Manager(store, { sendUser, isOnline, lobbyChanged });
const env = { mgr, store, startBalance: START_BALANCE, rake: RAKE, lobbyChanged };

export class LocalSocket {
  constructor() {
    this.readyState = 0; this.user = null;
    setTimeout(() => { this.readyState = 1; sockets.add(this); this.onopen?.(); }, 0);
  }
  close() { this.readyState = 3; sockets.delete(this); this.onclose?.(); }
  send(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'hello') {
      const u = store.auth(m.token, m.name);
      this.user = u;
      deliver(this, { t: 'welcome', token: u.token, user: { id: u.id, name: u.name }, config: { rake: RAKE, lineShare: LINE_SHARE, start: START_BALANCE, currency: 'EUR', games: GAMES, presets: PRESETS, fees: FEES, rakes: RAKE_OPTIONS, payouts: Object.fromEntries(Object.entries(PAYOUTS)) } });
      deliver(this, { t: 'lobby', rooms: mgr.lobby(u.id), balance: u.balance, inRoom: mgr.userRoom.get(u.id) ?? null });
      const r = mgr.currentRoom(u.id);
      if (r) deliver(this, r.snapshotFor(u.id));
      return;
    }
    const u = this.user;
    if (!u) return;
    const res = handle(env, u, m, (o) => deliver(this, o));
    if (res && !res.ok) deliver(this, { t: 'error', code: res.error });
  }
}
