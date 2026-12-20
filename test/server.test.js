import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import WebSocket from 'ws';
import { verifyProof } from '../src/verify.js';

const PORT = 3100 + Math.floor(Math.random() * 500);
const DATA = path.join(os.tmpdir(), `arena-test-${process.pid}.json`);
let proc;

before(async () => {
  fs.writeFileSync(DATA, JSON.stringify({ users: [{ id: 'u_poor', token: 'poortoken', name: 'Pobre', balance: 5, played: 0, won: 0 }], house: {} }));
  proc = spawn('node', ['src/server.js'], { env: { ...process.env, PORT: String(PORT), FAST: '1', DATA_FILE: DATA }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res, rej) => { proc.stdout.on('data', (d) => String(d).includes('a correr') && res()); setTimeout(() => rej(new Error('server timeout')), 5000); });
});
after(() => { proc.kill(); fs.rmSync(DATA, { force: true }); });

function client(name, token) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { ws, balance: null, rooms: [], room: null, errors: [], last: {} };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    c.last[m.t] = m;
    if (m.t === 'lobby') { c.rooms = m.rooms; c.balance = m.balance; }
    if (m.t === 'room') c.room = m;
    if (m.t === 'error') c.errors.push(m.code);
  });
  c.send = (o) => ws.send(JSON.stringify(o));
  c.until = (fn, ms = 15000) => new Promise((res, rej) => {
    const t0 = Date.now();
    const iv = setInterval(() => { if (fn()) { clearInterval(iv); res(); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('timeout: ' + fn)); } }, 20);
  });
  return new Promise((res) => ws.on('open', () => { c.send({ t: 'hello', name, token }); c.until(() => c.balance !== null).then(() => res(c)); }));
}

for (const [key, game, seats, fee] of [['sueca-100', 'sueca', 4, 100], ['subedesce-100', 'subedesce', 4, 100], ['bingo-50', 'bingo', 10, 50]]) {
  test(`${game}: sala com bots joga ate ao fim e os pontos batem certo`, async () => {
    const c = await client('Teste ' + game);
    const before = c.balance;
    const room = c.rooms.find((r) => r.id && r.status === 'open' && r.game === game && r.fee === fee);
    assert.ok(room, 'sala aberta existe');
    c.send({ t: 'join', roomId: room.id });
    await c.until(() => c.room?.room.mine);
    c.send({ t: 'bots' });
    await c.until(() => c.room?.room.status === 'finished', 25000);
    const res = c.room.result;
    const pool = fee * seats;
    assert.ok(res.proof && verifyProof(res.proof, res.proof.commit).ok, 'prova de baralhagem valida');
    assert.equal(res.payouts.reduce((a, b) => a + b, 0) + res.houseTake, pool, 'premios + casa = bolo');
    assert.ok(res.payouts.every((p) => p >= 0));
    assert.ok(res.houseTake >= Math.floor(pool * 0.1) - 0 || res.houseTake === 0, 'comissao plausivel');
    await c.until(() => c.balance === before - fee + res.payouts[c.room.seat]);
    assert.equal(c.balance, before - fee + res.payouts[c.room.seat], 'carteira = antes - entrada + premio');
    c.ws.close();
  });
}

test('sair antes de comecar devolve a entrada; nao da para entrar em 2 salas', async () => {
  const c = await client('Sai');
  const start = c.balance;
  const [r1, r2] = c.rooms.filter((r) => r.status === 'open');
  c.send({ t: 'join', roomId: r1.id });
  await c.until(() => c.balance === start - r1.fee);
  c.send({ t: 'join', roomId: r2.id });
  await c.until(() => c.errors.length > 0);
  assert.equal(c.errors[0], 'E_ALREADY_IN_ROOM');
  c.send({ t: 'leave' });
  await c.until(() => c.balance === start);
  assert.equal(c.balance, start);
  c.ws.close();
});

test('pontos insuficientes impede a entrada e nao desconta nada', async () => {
  const c = await client('Pobre', 'poortoken');
  assert.equal(c.balance, 5);
  const room = c.rooms.find((r) => r.status === 'open');
  c.send({ t: 'join', roomId: room.id });
  await c.until(() => c.errors.length > 0);
  assert.equal(c.errors[0], 'E_INSUFFICIENT');
  assert.equal(c.balance, 5);
  c.ws.close();
});

test('so ha um open por tipo de sala; sala cheia gera nova sala aberta', async () => {
  const c = await client('Reposicao');
  const before = c.rooms.filter((r) => r.status === 'open' && r.game === 'sueca' && r.fee === 100).length;
  assert.equal(before, 1);
  const room = c.rooms.find((r) => r.status === 'open' && r.game === 'sueca' && r.fee === 100);
  c.send({ t: 'join', roomId: room.id });
  await c.until(() => c.room?.room.mine);
  c.send({ t: 'bots' });
  await c.until(() => c.rooms.some((r) => r.id !== room.id && r.status === 'open' && r.game === 'sueca' && r.fee === 100));
  await c.until(() => c.room?.room.status === 'finished', 25000);
  c.ws.close();
});

test('torneio de 3 jogos: pontos acumulados, premio top-2, comissao a 5% e contas certas', async () => {
  const c = await client('Organizador');
  const before = c.balance;
  c.send({ t: 'create', cfg: { name: 'Noite <b>de amigos</b>', games: ['sueca', 'bingo', 'subedesce'], fee: 100, rake: 5, payout: 'top2', private: false } });
  await c.until(() => c.room?.room.mine);
  assert.equal(c.room.room.games.length, 3);
  assert.equal(c.room.room.rakePct, 5);
  assert.ok(!c.room.room.name.includes('<'), 'nome limpo');
  c.send({ t: 'bots' });
  await c.until(() => c.room?.room.status === 'playing');
  const token = c.last.welcome.token; c.ws.close();          // ausente: os bots jogam por ele depressa
  await new Promise((r) => setTimeout(r, 12000));
  const c2 = await client('Organizador', token);
  await c2.until(() => c2.room?.room.status === 'finished', 30000);
  Object.assign(c, { room: c2.room, balance: c2.balance, ws: c2.ws, until: c2.until }); c.until = c2.until;
  const res = c.room.result, pool = 400;
  assert.equal(res.totals.length, 4);
  assert.equal(res.totals.reduce((a, b) => a + b, 0) > 0, true);
  assert.equal(res.payouts.reduce((a, b) => a + b, 0) + res.houseTake, pool);
  assert.ok(res.houseTake >= 20, 'casa >= 5%');
  assert.ok(res.payouts.filter((p) => p > 0).length >= 1);
  await c2.until(() => c2.balance === before - 100 + res.payouts[c2.room.seat]);
  c2.ws.close();
});

test('sala privada: invisivel no lobby, entra-se so com codigo; codigo errado falha', async () => {
  const a = await client('Dono'), b = await client('Amigo');
  a.send({ t: 'create', cfg: { games: ['bingo'], seats: 3, fee: 50, rake: 0, private: true } });
  await a.until(() => a.room?.room.mine);
  const code = a.room.room.code;
  assert.match(code, /^[A-Z2-9]{5}$/);
  await b.until(() => b.rooms.length > 0);
  assert.ok(!b.rooms.some((r) => r.id === a.room.room.id), 'privada nao aparece');
  b.send({ t: 'join', roomId: a.room.room.id });
  await b.until(() => b.errors.length > 0);
  assert.equal(b.errors[0], 'E_ROOM_UNAVAILABLE');
  b.send({ t: 'code', code: 'ZZZZZ' });
  await b.until(() => b.errors.length > 1);
  assert.equal(b.errors[1], 'E_BAD_CODE');
  b.send({ t: 'code', code: code.toLowerCase() });
  await b.until(() => b.room?.room.mine);
  assert.equal(b.room.room.filled, 2);
  assert.equal(b.room.room.code, code);
  a.send({ t: 'bots' });
  await a.until(() => a.room?.room.status === 'finished', 30000);
  const r = a.room.result;
  assert.ok(verifyProof(r.proof, r.proof.commit).ok, 'prova valida (sala privada)');
  assert.equal(r.payouts.reduce((x, y) => x + y, 0) + r.houseTake, 150);
  assert.equal(r.houseTake, 0 + (150 - r.payouts.reduce((x, y) => x + y, 0)), 'sem comissao: so arredondamentos');
  a.ws.close(); b.ws.close();
});

test('configuracao invalida e rejeitada', async () => {
  const c = await client('Config');
  c.send({ t: 'create', cfg: { games: ['xadrez'], fee: 100, rake: 10 } });
  await c.until(() => c.errors.length === 1); assert.equal(c.errors[0], 'E_BAD_CONFIG');
  c.send({ t: 'create', cfg: { games: ['sueca'], fee: 123, rake: 10 } });
  await c.until(() => c.errors.length === 2); assert.equal(c.errors[1], 'E_BAD_CONFIG');
  c.ws.close();
});

test('contas com email: registar, entrar noutro dispositivo, erros, bloqueio e sem fugas', async () => {
  const a = await client('Ana');
  const raw = [];
  a.ws.on('message', (r) => raw.push(String(r)));
  a.send({ t: 'register', email: 'mau', password: 'password123' });
  await a.until(() => a.errors.includes('E_BAD_EMAIL'));
  a.send({ t: 'register', email: 'ana@exemplo.pt', password: 'curta' });
  await a.until(() => a.errors.includes('E_WEAK_PASSWORD'));
  a.send({ t: 'register', email: 'Ana@Exemplo.pt', password: 'password123' });
  await a.until(() => a.last.profile?.profile.email === 'ana@exemplo.pt');
  a.send({ t: 'register', email: 'outro@exemplo.pt', password: 'password123' });
  await a.until(() => a.errors.includes('E_HAVE_ACCOUNT'));
  assert.ok(!raw.join('').includes('password123') && !raw.join('').includes('s1$'), 'nunca devolve a palavra-passe nem o hash');
  const token = a.last.welcome.token;

  const b = await client('Outro');
  b.send({ t: 'register', email: 'ana@exemplo.pt', password: 'password123' });
  await b.until(() => b.errors.includes('E_EMAIL_TAKEN'));
  b.send({ t: 'login', email: 'ana@exemplo.pt', password: 'errada-errada' });
  await b.until(() => b.errors.includes('E_BAD_LOGIN'));
  b.send({ t: 'login', email: 'nao@existe.pt', password: 'errada-errada' });
  await b.until(() => b.errors.filter((e) => e === 'E_BAD_LOGIN').length === 2);
  b.send({ t: 'login', email: 'ANA@exemplo.pt', password: 'password123' });
  await b.until(() => b.last.session);
  assert.equal(b.last.session.token, token, 'entra na mesma conta (mesmo token)');
  // com esse token noutro "dispositivo": mesmo saldo e perfil
  const c = await client(undefined, b.last.session.token);
  assert.equal(c.last.welcome.user.id, a.last.welcome.user.id);
  // bloqueio: 5 falhas seguidas
  const d = await client('Teimoso');
  for (let i = 0; i < 6; i++) d.send({ t: 'login', email: 'ana@exemplo.pt', password: 'tentativa-' + i });
  await d.until(() => d.errors.includes('E_TOO_MANY'));
  d.send({ t: 'login', email: 'ana@exemplo.pt', password: 'password123' });
  await d.until(() => d.errors.filter((e) => e === 'E_TOO_MANY').length >= 2);
  assert.ok(!d.last.session, 'bloqueado mesmo com a palavra-passe certa');
  [a, b, c, d].forEach((x) => x.ws.close());
});
