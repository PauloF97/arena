import { pages as seoPages, sitemap as seoSitemap } from './seo.js';
import http from 'node:http';
import { tickLeagues } from './club.js';
import { stripeEnabled, createCheckout, createPayment, createPortal, verifyWebhook, applyEvent } from './stripe.js';
import { clubCfg } from './clubcfg.js';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { Store, START_BALANCE } from './store.js';
import { handle } from './protocol.js';
import * as acc from './accounts.js';
import { publicProfile } from './profile.js';
import { adminHandle, isAdminEmail } from './admin.js';
import { PACKS, GIFTS, canBuyPack } from './packs.js';
import { logError, localSnapshot } from './ops.js';
import { Manager, GAMES, PRESETS, RAKE, LINE_SHARE, FEES, RAKE_OPTIONS, PAYOUTS } from './rooms.js';
import { Pvp } from './dpvp.js';
import { Friends } from './friends.js';
import { Social } from './social.js';
import { Trades } from './trades.js';
import { criarFarsante } from './farsante.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(import.meta.dirname, '..', 'public');
const MIME = { '.webmanifest': 'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

const store = new Store();
await store.init();
const conns = new Map(); // userId -> Set<ws>
let lobbyTimer = null;

const send = (ws, obj) => ws.readyState === 1 && ws.send(JSON.stringify(obj));
const sendUser = (userId, obj) => conns.get(userId)?.forEach((ws) => send(ws, obj));
const isOnline = (userId) => (conns.get(userId)?.size ?? 0) > 0;

function pushLobby() {
  for (const [userId, set] of conns) {
    const u = store.users.get(userId);
    const msg = { t: 'lobby', rooms: mgr.lobby(userId), balance: u.balance, inRoom: mgr.userRoom.get(userId) ?? null };
    set.forEach((ws) => send(ws, msg));
  }
}
function lobbyChanged() {
  if (lobbyTimer) return;
  lobbyTimer = setTimeout(() => { lobbyTimer = null; pushLobby(); }, 60);
}

const mgr = new Manager(store, { sendUser, isOnline, lobbyChanged });
const pvp = new Pvp(store, { sendUser, isOnline });
const fr = new Friends(store, { sendUser, isOnline, pvp, mgr });
const soc = new Social(store, { sendUser, isOnline, fr });
const trd = new Trades(store, { sendUser, isOnline, fr });
const env = { mgr, store, pvp, fr, soc, trd, startBalance: START_BALANCE, rake: RAKE, lobbyChanged };
const config = () => ({ duelo: !store.house.settings.off.includes('duelo'), farsante: !store.house.settings.off.includes('farsante'), pay: stripeEnabled(), accounts: true, rake: mgr.rakePct() / 100, lineShare: LINE_SHARE, start: START_BALANCE, currency: 'EUR', games: Object.fromEntries(Object.keys(GAMES).filter((g) => mgr.gameOn(g)).map((g) => [g, {}])), presets: PRESETS.filter((p) => mgr.gameOn(p.game)), early: store.house.settings.early ?? [], fees: FEES, payouts: Object.fromEntries(Object.entries(PAYOUTS)) });
const configChanged = () => { for (const set of conns.values()) set.forEach((ws) => send(ws, { t: 'config', config: config() })); };
const actx = { sendUser, isOnline, onlineCount: () => conns.size, configChanged };

const server = http.createServer((req, res) => {
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('strict-transport-security', 'max-age=31536000');
  res.setHeader('content-security-policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/stripe/webhook' && req.method === 'POST') {
    if (!stripeEnabled()) { res.writeHead(503); return res.end(); }
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > 1e6) { res.writeHead(413); res.end(); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      const ev = verifyWebhook(Buffer.concat(chunks).toString('utf8'), req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
      if (!ev) { res.writeHead(400); return res.end('bad signature'); }
      try { if (applyEvent(ev, store)) { store.save(); const o = ev.data.object, uid = o.client_reference_id || o.metadata?.userId; if (uid) sendUser(uid, { t: 'club-paid' }); } } catch (e) { console.error('stripe event', ev.type, e.message); res.writeHead(500); return res.end(); }
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"received":true}');
    });
    return;
  }
  if (url.pathname === '/api/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}'); }
  const ENG = ['fair', 'verify', 'cards', 'rng', 'subedesce', 'bingo', 'sueca', 'domino', 'damas'];
  const em = /^\/engine\/([a-z]+)\.js$/.exec(url.pathname);
  if (em && ENG.includes(em[1])) {
    return fs.readFile(path.join(import.meta.dirname, em[1] + '.js'), (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-cache' }); res.end(data);
    });
  }
  const origin = (process.env.PUBLIC_URL || `https://${req.headers.host}`).replace(/\/$/, '');
  if (url.pathname === '/robots.txt') { res.writeHead(200, { 'content-type': MIME['.txt'], 'cache-control': 'public, max-age=3600' }); return res.end(`User-agent: *
Allow: /
Disallow: /ws
Disallow: /farsante/ws
Disallow: /api/
Disallow: /engine/
Sitemap: ${origin}/sitemap.xml
`); }
  if (url.pathname === '/sitemap.xml') { res.writeHead(200, { 'content-type': MIME['.xml'], 'cache-control': 'public, max-age=3600' }); return res.end(seoSitemap(origin)); }
  { const sp = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname; const pg = (seoCache.get(origin) ?? seoCache.set(origin, seoPages(origin)).get(origin)).get(sp);
    if (pg && sp !== '/404') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' }); return res.end(pg); } }
  if (url.pathname === '/farsante') { res.writeHead(301, { location: '/farsante/' + url.search }); return res.end(); }
  if (url.pathname.startsWith('/farsante/') && store.house.settings.off.includes('farsante')) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' }); return res.end('Jogo desativado'); }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p === '/' || p === path.sep) p = '/index.html';
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PUBLIC, p);
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' }); return res.end((seoCache.get(origin) ?? seoCache.set(origin, seoPages(origin)).get(origin)).get('/404')); }
    if (path.extname(file) === '.html') data = Buffer.from(String(data).replaceAll('__ORIGIN__', origin));
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
const farsante = criarFarsante();
const fsIp = new Map(); // ligacoes do Farsante por IP (limite proprio, sem conta)
server.on('upgrade', (req, socket, head) => {
  const pathname = new URL(req.url, 'http://x').pathname;
  if (pathname === '/ws') return wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  if (pathname === '/farsante/ws' && !store.house.settings.off.includes('farsante')) {
    const ip = ipOf(req);
    if ((fsIp.get(ip) ?? 0) >= MAX_PER_IP) { socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
    return farsante.wss.handleUpgrade(req, socket, head, (ws) => {
      fsIp.set(ip, (fsIp.get(ip) ?? 0) + 1);
      ws.on('close', () => { const n = (fsIp.get(ip) ?? 1) - 1; n > 0 ? fsIp.set(ip, n) : fsIp.delete(ip); });
      farsante.wss.emit('connection', ws, req);
    });
  }
  socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); socket.destroy();
});

const ipOf = (req) => String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const perIp = new Map();
const seoCache = new Map();
const LOCAL = /^(127\.|::1$|::ffff:127\.|$)/; // ligacoes locais (testes) nao sofrem limites por IP
const regs = new Map(); // registos por IP/hora
const GATED = new Set(['packbuy', 'giftbuy', 'redeem', 'packs', 'refill', 'join', 'create', 'code', 'again', 'practice', 'bonus', 'adstart', 'adclaim', 'clubpay', 'clubportal', 'shop', 'buy', 'equip', 'club', 'boxes', 'openbox', 'duelo', 'dstart', 'dresult', 'dq', 'dqx', 'dmk', 'dcode', 'dplay', 'dleave', 'dsync', 'fl', 'fsearch', 'fadd', 'facc', 'frem', 'fhide', 'fblock', 'funblock', 'prizeseen', 'trview', 'trpeek', 'trnew', 'tracc', 'trdec', 'pmopen', 'pmsend', 'pmread', 'team', 'teams', 'tcreate', 'tjoin', 'tleave', 'tkick', 'txfer', 'tdisband', 'tedit', 'tinvite', 'tsay', 'fpriv', 'finv', 'market', 'mlist', 'mbuy', 'mcancel', 'contract', 'leagues', 'leagueJoin', 'wallet', 'daily', 'monthly', 'mission', 'merch', 'order', 'chat', 'report', 'support', 'friends', 'sit', 'fstart']); // so jogam contas registadas
const MAX_PER_IP = Number(process.env.MAX_PER_IP) || 60; // muitos telemoveis partilham o mesmo IP (rede movel, wifi de grupo)

wss.on('connection', (ws, req) => {
  const ip = ipOf(req);
  if ((perIp.get(ip) ?? 0) >= MAX_PER_IP) return ws.close(1013, 'too many connections');
  perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
  ws.on('close', () => { const n = (perIp.get(ip) ?? 1) - 1; n > 0 ? perIp.set(ip, n) : perIp.delete(ip); });
  let bucket = 30, last = Date.now(); // limite de mensagens: 30 de reserva, 15 por segundo
  ws.user = null;
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', (raw) => {
    const now = Date.now(); bucket = Math.min(30, bucket + ((now - last) / 1000) * 15); last = now;
    if (--bucket < 0) { bucket = 0; return; }
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;

    if (m.t === 'hello') {
      const u = store.auth(m.token, m.name, LOCAL.test(ip) ? null : ip);
      if (!u) return send(ws, { t: 'error', code: 'E_TOO_MANY' });
      u.admin = isAdminEmail(u.email);
      ws.user = u;
      if (!conns.has(u.id)) conns.set(u.id, new Set());
      conns.get(u.id).add(ws);
      if (u.email && conns.get(u.id).size === 1) fr.notifyFriends(u);
      send(ws, { t: 'welcome', token: u.token, user: { id: u.id, name: u.name }, config: config() });
      send(ws, { t: 'lobby', rooms: mgr.lobby(u.id), balance: u.balance, inRoom: mgr.userRoom.get(u.id) ?? null });
      const r = mgr.currentRoom(u.id);
      if (r) send(ws, r.snapshotFor(u.id));
      return;
    }
    const u = ws.user;
    if (!u) return;
    if (m.t === 'register' || m.t === 'login') {
      if (mgr.userRoom.has(u.id)) return send(ws, { t: 'error', code: 'E_LEAVE_FIRST' });
      if (m.t === 'register' && !LOCAL.test(ip)) { const now = Date.now(), a = (regs.get(ip) || []).filter((t) => now - t < 3600e3); if (a.length >= 10) return send(ws, { t: 'error', code: 'E_TOO_MANY' }); a.push(now); regs.set(ip, a); }
      const run = m.t === 'register' ? acc.register(store, u, m.email, m.password, { consent: m.consent === true && m.age === true, name: m.name }) : acc.login(store, ipOf(req), m.email, m.password);
      run.then((r) => {
        if (!r.ok) return send(ws, { t: 'error', code: r.error });
        if (m.t === 'register') { u.admin = isAdminEmail(u.email); send(ws, { t: 'profile', profile: publicProfile(u) }); }
        else send(ws, { t: 'session', token: r.user.token });
      }).catch(() => send(ws, { t: 'error', code: 'E_SERVER' }));
      return;
    }
    if (GATED.has(m.t) && !u.email) return send(ws, { t: 'error', code: 'E_LOGIN_REQUIRED' });
    if (GATED.has(m.t) && u.banned) return send(ws, { t: 'error', code: 'E_BANNED' });
    if (m.t.startsWith('admin:')) {
      if (!u.admin || !u.email) return;
      let r; try { r = adminHandle(env, u, m, (o) => send(ws, o), actx); } catch (e) { console.error('admin', m.t, e.message); r = { ok: false, error: 'E_SERVER' }; }
      if (r && !r.ok) send(ws, { t: 'error', code: r.error });
      return;
    }
    if (m.t === 'packbuy' || m.t === 'giftbuy') {
      if (!stripeEnabled()) return send(ws, { t: 'error', code: 'E_PAY_OFF' });
      let job;
      if (m.t === 'packbuy') { const c = canBuyPack(u, String(m.id), store.house); if (!c.ok) return send(ws, { t: 'error', code: c.error }); job = { name: `Pacote Arena · ${c.pack.id}`, amount: c.pack.price, metadata: { kind: 'pack', pack: c.pack.id }, ok: 'pack' }; }
      else { const g = GIFTS[String(m.g)]; if (!g) return send(ws, { t: 'error', code: 'E_BAD_CONFIG' }); job = { name: `Oferta Clube Arena · ${g.days} dias`, amount: g.price, metadata: { kind: 'gift', gift: String(m.g) }, ok: 'gift' }; }
      return void createPayment(u, job, req.headers.origin || '').then((url) => send(ws, { t: 'redirect', url })).catch((e) => { console.error('stripe', m.t, e.message); send(ws, { t: 'error', code: 'E_PAY_FAIL' }); });
    }
    if (m.t === 'clubpay' || m.t === 'clubportal') {
      if (!stripeEnabled()) return send(ws, { t: 'error', code: 'E_PAY_OFF' });
      const origin = req.headers.origin || '';
      const run = m.t === 'clubpay'
        ? (clubCfg(store.house).on ? createCheckout(u, m.plan === 'month' ? 'month' : 'year', clubCfg(store.house), origin) : Promise.reject(new Error('club off')))
        : createPortal(u, origin);
      return void run.then((url) => send(ws, { t: 'redirect', url })).catch((e) => { console.error('stripe', m.t, e.message); send(ws, { t: 'error', code: 'E_PAY_FAIL' }); });
    }
    if (m.t === 'password') {
      return void acc.changePassword(u, m.old, m.new).then((r) => {
        if (!r.ok) return send(ws, { t: 'error', code: r.error });
        store.save(); send(ws, { t: 'ok', k: 'password' });
      }).catch(() => send(ws, { t: 'error', code: 'E_SERVER' }));
    }
    if (m.t === 'deleteacct') {
      if (mgr.userRoom.has(u.id)) return send(ws, { t: 'error', code: 'E_LEAVE_FIRST' });
      if (u.admin) return send(ws, { t: 'error', code: 'E_BAD_CONFIG' });
      return void acc.verifyPassword(u, m.password).then(async (good) => {
        if (!good) return send(ws, { t: 'error', code: 'E_BAD_LOGIN' });
        await store.remove(u);
        send(ws, { t: 'deleted' });
      }).catch(() => send(ws, { t: 'error', code: 'E_SERVER' }));
    }
    const res = handle(env, u, m, (o) => send(ws, o));
    if (res && !res.ok) send(ws, { t: 'error', code: res.error });
  });
  ws.on('close', () => {
    const u = ws.user;
    if (!u) return;
    conns.get(u.id)?.delete(ws);
    if (!conns.get(u.id)?.size) { conns.delete(u.id); pvp.onDisconnect(u); fr.onSeen(u); }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
}, 30000).unref();
setInterval(() => tickLeagues(store.house, store), 10 * 60 * 1000).unref();
if (store.ready) tickLeagues(store.house, store);

server.listen(PORT, () => console.log(`Arena a correr em http://localhost:${PORT}${process.env.FAST ? ' (modo FAST)' : ''}`));

// Plano gratis do Render: adormece sem trafego externo. Um pedido ao proprio endereco publico conta como trafego.
// (RENDER_EXTERNAL_URL e definido pelo Render; em local nao existe e nada acontece.)
if (process.env.RENDER_EXTERNAL_URL) {
  setInterval(() => { fetch(process.env.RENDER_EXTERNAL_URL + '/api/health').catch(() => {}); }, 10 * 60 * 1000).unref();
}

// Deploy/reinicio: devolve entradas de salas por terminar e grava tudo antes de sair.
let closing = false;
async function shutdown() {
  if (closing) return; closing = true;
  try { mgr.refundAll(); await store.flush(); } catch (e) { console.error(e.message); }
  process.exit(0);
}
process.on('uncaughtException', (e) => { console.error('uncaught', e); try { logError(store, 'server', e?.message ?? e, e?.stack); } catch {} });
process.on('unhandledRejection', (e) => { console.error('unhandled', e); try { logError(store, 'server', e?.message ?? e, e?.stack); } catch {} });
if (!store.remote) { const snap = () => localSnapshot(store, path.join(path.dirname(store.file), 'backups')); setTimeout(snap, 5000).unref?.(); setInterval(snap, 6 * 3600000).unref?.(); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
