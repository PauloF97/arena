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
  proc = spawn('node', ['src/server.js'], { env: { ...process.env, PORT: String(PORT), FAST: '1', CLUB_PREVIEW: '1', DATA_FILE: DATA, ADMIN_EMAILS: 'admin@exemplo.pt' }, stdio: ['ignore', 'pipe', 'inherit'] });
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


let seq = 0;
// cliente com conta (so quem tem conta joga)
async function player(name) {
  const c = await client(name);
  c.send({ t: 'register', email: `jog${process.pid}x${++seq}@exemplo.pt`, password: 'password123', consent: true, age: true });
  await c.until(() => c.last.profile?.profile.email);
  c.token = c.last.welcome.token;
  return c;
}

test('amigos: pesquisa por nome, pedido, aceitar, estado online, convite, remover', async () => {
  const a = await player('Zeferino' + process.pid), b = await player('Zulmira' + process.pid), c = await player('Outro' + process.pid);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // pesquisa: minimo 2 letras, sem a propria conta, so contas registadas
  a.send({ t: 'fsearch', q: 'z' }); await a.until(() => a.errors.includes('E_SHORT'));
  await wait(800); a.send({ t: 'fsearch', q: 'zulmira' }); await a.until(() => a.last.fsr);
  assert.equal(a.last.fsr.res.length, 1); assert.equal(a.last.fsr.res[0].name.startsWith('Zulmira'), true);
  assert.equal(a.last.fsr.res[0].rel, 'none'); assert.equal(a.last.fsr.res[0].on, true);
  assert.equal('email' in a.last.fsr.res[0], false); assert.equal('token' in a.last.fsr.res[0], false);
  const bid = a.last.fsr.res[0].id;
  // pedido: b recebe notificacao e a lista
  a.send({ t: 'fadd', uid: bid }); await b.until(() => b.last.fl?.fl.inc.length === 1);
  assert.equal(b.last.frnote.k, 'req');
  a.send({ t: 'fadd', uid: bid });                                                    // repetir nao duplica
  await wait(200); assert.equal(b.last.fl.fl.inc.length, 1);
  b.send({ t: 'facc', uid: a.last.welcome.user.id }); await a.until(() => a.last.fl?.fl.friends.length === 1);
  assert.equal(a.last.fl.fl.friends[0].on, true); assert.equal(b.last.fl.fl.friends.length, 1);
  // nao amigos nao recebem convites
  c.send({ t: 'finv', uid: bid, kind: 'duelo' }); await c.until(() => c.errors.includes('E_NO_USER'));
  // convite exige sala aberta
  a.send({ t: 'finv', uid: bid, kind: 'duelo' }); await a.until(() => a.errors.includes('E_FR_NOROOM'));
  a.send({ t: 'dmk', deck: ['lanceiros', 'espadachim', 'arqueiros', 'cavaleiro', 'mago', 'ariete', 'bolafogo', 'raio'] }); await a.until(() => a.last.dwait?.code);
  a.send({ t: 'finv', uid: bid, kind: 'duelo' }); await b.until(() => b.last.frinvite);
  assert.equal(b.last.frinvite.code, a.last.dwait.code); assert.equal(b.last.frinvite.kind, 'duelo');
  a.send({ t: 'dleave' });
  // remover: desaparece dos dois lados
  a.send({ t: 'frem', uid: bid }); await b.until(() => b.last.fl?.fl.friends.length === 0); assert.equal(a.last.fl.fl.friends.length, 0);
  // invisivel nas pesquisas
  b.send({ t: 'fhide', on: true }); await wait(900); a.send({ t: 'fsearch', q: 'zulmira' }); await a.until(() => a.last.fsr.res.length === 0);
  for (const x of [a, b, c]) x.ws.close();
});
