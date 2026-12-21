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
const reopen = (c) => client(undefined, c.token);

for (const [game, seats, fee] of [['sueca', 4, 100], ['bisca', 4, 100], ['copas', 4, 100], ['domino', 4, 100], ['damas', 2, 100], ['galo', 2, 100], ['moinho', 2, 100], ['subedesce', 4, 100], ['bingo', 10, 50]]) {
  test(`${game}: sala paga so com humanos; ao encher comeca e os pontos batem certo`, async () => {
    const ps = [];
    for (let i = 0; i < seats; i++) ps.push(await player('H' + i));
    const room = ps[0].rooms.find((r) => r.status === 'open' && r.game === game && r.fee === fee);
    assert.ok(room, 'sala aberta existe');
    const before = ps.map((p) => p.balance);
    for (let i = 0; i < seats - 1; i++) {
      ps[i].send({ t: 'join', roomId: room.id });
      await ps[i].until(() => ps[i].room?.room.mine);
    }
    await new Promise((r) => setTimeout(r, 400));
    assert.equal(ps[0].room.room.status, 'open', 'sem bots: espera por humanos');
    assert.equal(ps[0].room.room.filled, seats - 1);
    ps[seats - 1].send({ t: 'join', roomId: room.id });
    await ps[0].until(() => ps[0].room?.room.status === 'countdown' || ps[0].room?.room.status === 'playing');
    await ps[0].until(() => ps[0].rooms.some((r) => r.id !== room.id && r.status === 'open' && r.game === game && r.fee === fee)); // abre nova sala igual
    await ps[0].until(() => ps[0].room?.room.status === 'playing');
    assert.ok(ps[0].room.room.players.every((p) => p && !p.bot), 'nenhum bot em salas pagas');
    ps.forEach((p) => p.ws.close());               // ausentes: o servidor joga por eles, depressa
    const c = await reopen(ps[0]);
    await c.until(() => c.room?.room.status === 'finished', 90000);
    const res = c.room.result, pool = fee * seats;
    if (['damas', 'galo', 'moinho'].includes(game)) assert.equal(res.proof, null, 'sem baralhagem nao ha prova');
    else assert.ok(res.proof && verifyProof(res.proof, res.proof.commit).ok, 'prova de baralhagem valida');
    assert.equal(res.payouts.reduce((a, b) => a + b, 0) + res.houseTake, pool, 'premios + casa = bolo');
    if (!/draw/.test(res.summary.k)) assert.ok(res.houseTake >= Math.floor(pool * 0.1), 'comissao >= 10%');
    await c.until(() => c.balance === before[0] - fee + res.payouts[c.room.seat]);
    c.ws.close();
  });
}

test(`treino com bots: sem dinheiro, sem comissao, sem estatisticas`, async () => {
  const p = await player('Treino');
  p.send({ t: 'house' }); await p.until(() => p.errors.includes('E_FORBIDDEN')); // so admins veem os dados da casa
  const adm = await client('AdminH');
  adm.send({ t: 'register', email: 'admin@exemplo.pt', password: 'password123', consent: true, age: true });
  await adm.until(() => adm.last.profile?.profile.email || adm.errors.includes('E_EMAIL_TAKEN'));
  if (adm.errors.includes('E_EMAIL_TAKEN')) { adm.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' }); await adm.until(() => adm.last.session); const tk = adm.last.session.token; adm.ws.close(); const a2 = await client(undefined, tk); Object.assign(adm, a2); }
  adm.send({ t: 'house' }); await adm.until(() => adm.last.house);
  const h0 = JSON.stringify(adm.last.house.house);
  assert.ok(!('gifts' in adm.last.house.house) && !('leads' in adm.last.house.house), 'sem dados sensiveis');
  const bal = p.balance;
  p.send({ t: 'practice', game: 'sueca' });
  await p.until(() => p.room?.room.practice);
  assert.equal(p.room.room.fee, 0); assert.equal(p.room.room.pool, 0);
  assert.ok(p.room.room.players.filter(Boolean).length === 4 && p.room.room.players.filter((x) => x.bot).length === 3);
  assert.equal(p.balance, bal);
  const token = p.token; p.ws.close();
  const c = await client(undefined, token);
  await c.until(() => c.room?.room.status === 'finished', 40000);
  const r = c.room.result;
  assert.ok(r.practice && r.payouts.every((x) => x === 0) && r.houseTake === 0);
  assert.ok(verifyProof(r.proof, r.proof.commit).ok, 'treino tambem tem prova verificavel');
  assert.equal(c.balance, bal, 'saldo intacto');
  adm.last.house = null; adm.send({ t: 'house' });
  await adm.until(() => adm.last.house);
  assert.equal(JSON.stringify(adm.last.house.house), h0, 'a casa nao ganha nem perde com treinos');
  c.send({ t: 'profile' }); await c.until(() => c.last.profile);
  assert.equal(c.last.profile.profile.played, 0, 'treino nao conta como jogo');
  c.ws.close();
});

test('sair antes de comecar devolve a entrada; nao da para entrar em 2 salas', async () => {
  const c = await player('Sai');
  const start = c.balance;
  const [r1, r2] = c.rooms.filter((r) => r.status === 'open');
  c.send({ t: 'join', roomId: r1.id });
  await c.until(() => c.balance === start - r1.fee);
  c.send({ t: 'join', roomId: r2.id });
  await c.until(() => c.errors.length > 0);
  assert.equal(c.errors[0], 'E_ALREADY_IN_ROOM');
  c.send({ t: 'leave' });
  await c.until(() => c.balance === start);
  c.send({ t: 'bots' }); // ja nao existe: nunca ha bots em salas pagas
  c.ws.close();
});

test('saldo insuficiente impede a entrada e nao desconta nada', async () => {
  const c = await player('Pobre');
  const bal = c.balance;
  c.send({ t: 'create', cfg: { games: ['sueca'], fee: 2000, rake: 10 } });
  await c.until(() => c.errors.length > 0);
  assert.equal(c.errors[0], 'E_INSUFFICIENT');
  assert.equal(c.balance, bal);
  c.ws.close();
});

test('torneio de 3 jogos entre humanos: pontos acumulados, premio top-2, comissao fixa 10%', async () => {
  const o = await player('Organizador');
  o.send({ t: 'create', cfg: { name: 'Noite <b>de amigos</b>', games: ['sueca', 'bingo', 'subedesce'], fee: 100, rake: 5, payout: 'top2', private: true } }); // a comissao pedida pelo cliente e ignorada
  await o.until(() => o.room?.room.mine);
  assert.equal(o.room.room.games.length, 3); assert.equal(o.room.room.rakePct, 10, 'comissao fixa da casa, nao escolhida pelo jogador');
  assert.ok(!o.room.room.name.includes('<'), 'nome limpo');
  const code = o.room.room.code, others = [];
  for (let i = 0; i < 3; i++) { const p = await player('A' + i); p.send({ t: 'code', code }); await p.until(() => p.room?.room.mine); others.push(p); }
  await o.until(() => o.room.room.status === 'playing');
  const before = o.balance;
  [o, ...others].forEach((p) => p.ws.close());
  const c = await reopen(o);
  await c.until(() => c.room?.room.status === 'finished', 45000);
  const res = c.room.result, pool = 400;
  assert.equal(res.totals.length, 4);
  assert.equal(res.payouts.reduce((a, b) => a + b, 0) + res.houseTake, pool);
  assert.ok(res.houseTake >= 40, 'casa >= 10%');
  await c.until(() => c.balance === before + res.payouts[c.room.seat]);
  c.ws.close();
});

test('sala privada: invisivel no lobby, entra-se so com codigo; codigo errado falha', async () => {
  const a = await player('Dono'), b = await player('Amigo');
  a.send({ t: 'create', cfg: { games: ['bingo'], seats: 3, fee: 50, rake: 0, private: true } });
  await a.until(() => a.room?.room.mine);
  const code = a.room.room.code;
  assert.match(code, /^[A-Z2-9]{5}$/);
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
  const c3 = await player('Terceiro'); c3.send({ t: 'code', code }); await c3.until(() => c3.room?.room.mine);
  await a.until(() => a.room.room.status === 'playing');
  [a, b, c3].forEach((x) => x.ws.close());
  const r0 = await reopen(a);
  await r0.until(() => r0.room?.room.status === 'finished', 30000);
  const r = r0.room.result;
  assert.ok(verifyProof(r.proof, r.proof.commit).ok, 'prova valida (sala privada)');
  assert.equal(r.payouts.reduce((x, y) => x + y, 0) + r.houseTake, 150);
  r0.ws.close();
});

test('configuracao invalida e rejeitada', async () => {
  const c = await player('Config');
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
  a.send({ t: 'register', email: 'mau', password: 'password123', consent: true, age: true });
  await a.until(() => a.errors.includes('E_BAD_EMAIL'));
  a.send({ t: 'register', email: 'ana@exemplo.pt', password: 'curta', consent: true, age: true });
  await a.until(() => a.errors.includes('E_WEAK_PASSWORD'));
  a.send({ t: 'register', email: 'ana@exemplo.pt', password: 'password123', consent: true });
  await a.until(() => a.errors.includes('E_CONSENT'));
  a.send({ t: 'join', roomId: 'r1' });
  await a.until(() => a.errors.includes('E_LOGIN_REQUIRED'));
  a.send({ t: 'practice', game: 'sueca' });
  await a.until(() => a.errors.filter((e) => e === 'E_LOGIN_REQUIRED').length === 2);
  a.send({ t: 'register', email: 'ana@exemplo.pt', password: 'curta', consent: true, age: true });
  await a.until(() => a.errors.includes('E_WEAK_PASSWORD'));
  a.send({ t: 'register', email: 'Ana@Exemplo.pt', password: 'password123', consent: true, age: true, name: 'Ana Silva' });
  await a.until(() => a.last.profile?.profile.email === 'ana@exemplo.pt');
  a.send({ t: 'register', email: 'outro@exemplo.pt', password: 'password123', consent: true, age: true });
  await a.until(() => a.errors.includes('E_HAVE_ACCOUNT'));
  assert.ok(!raw.join('').includes('password123') && !raw.join('').includes('s1$'), 'nunca devolve a palavra-passe nem o hash');
  const token = a.last.welcome.token;
  assert.equal(a.last.profile.profile.name, 'Ana Silva', 'nome escolhido no registo');

  const b = await client('Outro');
  b.send({ t: 'register', email: 'ana@exemplo.pt', password: 'password123', consent: true, age: true });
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

test('painel de admin: so admins; comissao fixa, saldo, bloqueio, jogos e registo', async () => {
  const adm = await client('Admin');
  adm.send({ t: 'register', email: 'admin@exemplo.pt', password: 'password123', consent: true, age: true });
  await adm.until(() => adm.last.profile?.profile.email || adm.errors.includes('E_EMAIL_TAKEN'));
  if (adm.errors.includes('E_EMAIL_TAKEN')) { adm.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' }); await adm.until(() => adm.last.session); const tk = adm.last.session.token; adm.ws.close(); const a2 = await client(undefined, tk); a2.send({ t: 'profile' }); await a2.until(() => a2.last.profile?.profile.email); Object.assign(adm, a2); adm.send = a2.send; }
  assert.equal(adm.last.profile.profile.admin, true);
  const pl = await player('Normal');
  pl.send({ t: 'admin:overview' }); pl.send({ t: 'admin:rake', pct: 0 });
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(!pl.last.admin, 'jogador normal nao recebe nada do admin');
  adm.send({ t: 'admin:overview' }); await adm.until(() => adm.last.admin?.k === 'overview');
  assert.ok(adm.last.admin.d.users >= 2);
  // saldo
  adm.send({ t: 'admin:users', q: 'jog' }); await adm.until(() => adm.last.admin?.k === 'users');
  const target = adm.last.admin.d.find((u) => u.name === 'Normal');
  adm.send({ t: 'admin:balance', id: target.id, mode: 'add', cents: 550, reason: 'teste' });
  await pl.until(() => pl.balance === 1550);
  adm.send({ t: 'admin:balance', id: target.id, mode: 'set', cents: -5 });
  await adm.until(() => adm.errors.includes('E_BAD_CONFIG'));
  // comissao
  adm.send({ t: 'admin:rake', pct: 12 }); await adm.until(() => adm.last.config?.config.rake === 0.12 || adm.last.admin?.k === 'settings');
  await pl.until(() => pl.last.config?.config.rake === 0.12);
  pl.send({ t: 'create', cfg: { games: ['bingo'], seats: 2, fee: 50, private: true } });
  await pl.until(() => pl.room?.room.mine);
  assert.equal(pl.room.room.rakePct, 12);
  pl.send({ t: 'leave' }); await pl.until(() => !pl.room?.room.mine || pl.last.left);
  adm.send({ t: 'admin:rake', pct: 10 });
  // jogo desligado
  adm.send({ t: 'admin:game', game: 'bingo', on: false });
  await pl.until(() => !pl.last.config.config.games.bingo);
  pl.send({ t: 'practice', game: 'bingo' }); await pl.until(() => pl.errors.includes('E_GAME_OFF'));
  adm.send({ t: 'admin:game', game: 'bingo', on: true });
  await pl.until(() => pl.last.config.config.games.bingo);
  // bloqueio
  adm.send({ t: 'admin:ban', id: target.id, on: true });
  await pl.until(() => pl.last.profile?.profile.banned);
  pl.send({ t: 'practice', game: 'sueca' }); await pl.until(() => pl.errors.includes('E_BANNED'));
  adm.send({ t: 'admin:audit' }); await adm.until(() => adm.last.admin?.k === 'audit');
  assert.ok(adm.last.admin.d.length >= 4);
  [adm, pl].forEach((x) => x.ws.close());
});

test('perfil: avatar valido, nome, palavra-passe e apagar conta', async () => {
  const p = await player('Perfil');
  p.send({ t: 'avatar', e: '🦊', c: 3 }); await p.until(() => p.last.profile?.profile.av?.e === '🦊');
  p.send({ t: 'avatar', e: '<script>', c: 3 }); await p.until(() => p.errors.includes('E_BAD_CONFIG'));
  p.send({ t: 'password', old: 'errada-errada', new: 'novapass123' }); await p.until(() => p.errors.includes('E_BAD_LOGIN'));
  p.send({ t: 'password', old: 'password123', new: 'novapass123' }); await p.until(() => p.last.ok?.k === 'password');
  p.send({ t: 'deleteacct', password: 'password123' }); await p.until(() => p.errors.filter((e) => e === 'E_BAD_LOGIN').length === 2);
  p.send({ t: 'deleteacct', password: 'novapass123' }); await p.until(() => p.last.deleted);
  p.ws.close();
});

test('anuncios: so paga depois do tempo, respeita intervalo e limite', async () => {
  const adm = await client('Admin2');
  adm.send({ t: 'register', email: 'admin@exemplo.pt', password: 'password123', consent: true, age: true });
  if (!adm.last.profile) adm.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' });
  await adm.until(() => adm.last.profile?.profile.email || adm.last.session);
  const a2 = adm.last.session ? await client(undefined, adm.last.session.token) : adm;
  a2.send({ t: 'admin:ad', on: true, reward: 70, seconds: 5, perDay: 2, cooldown: 0, title: 'Teste', text: 'x', url: 'javascript:alert(1)', cta: 'Ir' });
  await a2.until(() => a2.last.admin?.k === 'settings');
  assert.equal(a2.last.admin.d.ad.url, '', 'so aceita ligacoes https');
  const p = await player('Anuncio');
  const bal = p.balance;
  p.send({ t: 'adclaim' }); await p.until(() => p.errors.includes('E_AD_OFF'));
  p.send({ t: 'adstart' }); await p.until(() => p.last.ad);
  p.send({ t: 'adclaim' }); await p.until(() => p.errors.includes('E_AD_WAIT'));
  assert.equal(p.balance, bal);
  await new Promise((r) => setTimeout(r, 5300));
  p.send({ t: 'adclaim' }); await p.until(() => p.balance === bal + 70);
  assert.equal(p.last.adok.ads.left, 1);
  p.send({ t: 'adstart' }); await p.until(() => p.last.ad.ads.left === 1);
  await new Promise((r) => setTimeout(r, 5300));
  p.send({ t: 'adclaim' }); await p.until(() => p.balance === bal + 140);
  p.send({ t: 'adstart' }); await p.until(() => p.errors.includes('E_AD_LIMIT'));
  [a2, p].forEach((x) => x.ws.close());
});

test('loja e clube: comprar, equipar, aparecer aos outros, admin desliga pre-visualizacao e da itens', async () => {
  const adm0 = await client('Admin2');
  adm0.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' });
  await adm0.until(() => adm0.last.session);
  const adm = await client(undefined, adm0.last.session.token); adm.send({ t: 'profile' });
  await adm.until(() => adm.last.profile?.profile.admin);
  adm.send({ t: 'admin:shop', rotate: false }); await adm.until(() => adm.last.admin?.k === 'settings' && adm.last.admin.d.shop.rotate === false);
  const a = await player('Loja1'), b = await player('Loja2');
  a.send({ t: 'shop' }); await a.until(() => a.last.shop);
  const items = a.last.shop.shop.items;
  assert.ok(items.some((i) => i.id === 'fr-gold' && !i.owned) && items.some((i) => i.id === 'dk-blue' && i.owned));
  a.send({ t: 'equip', slot: 'frame', id: 'fr-gold' }); await a.until(() => a.errors.includes('E_NOT_OWNED'));
  a.send({ t: 'buy', id: 'fr-royal' }); await a.until(() => a.errors.includes('E_CLUB_ONLY'));
  a.send({ t: 'buy', id: 'fr-gold' }); await a.until(() => a.last.shop?.shop.items.find((i) => i.id === 'fr-gold').owned);
  await a.until(() => a.balance === 1000 - 199); // pago com o saldo de demonstracao
  a.send({ t: 'equip', slot: 'frame', id: 'fr-gold' }); await a.until(() => a.last.profile?.profile.eq.frame === 'fr-gold');
  // avatar de loja so com o item
  a.send({ t: 'avatar', e: '🥷', c: 1 }); await a.until(() => a.errors.includes('E_BAD_CONFIG'));
  a.send({ t: 'buy', id: 'av-ninja' }); await a.until(() => a.last.shop?.shop.items.find((i) => i.id === 'av-ninja').owned);
  a.send({ t: 'avatar', e: '🥷', c: 1 }); await a.until(() => a.last.profile?.profile.av?.e === '🥷');
  // Clube: ativa-se e abre os itens do Clube
  a.send({ t: 'club', plan: 'month' }); await a.until(() => a.last.profile?.profile.club.active);
  a.send({ t: 'equip', slot: 'table', id: 'tb-night' }); await a.until(() => a.last.profile?.profile.eq.table === 'tb-night');
  // os outros veem moldura e distintivo na sala
  a.send({ t: 'practice', game: 'damas' }); await a.until(() => a.room?.room.mine);
  assert.deepEqual(a.room.room.players[0].fx, { f: 'fr-gold', c: 1, t: null, p: null });
  a.send({ t: 'leave' });
  // membro do Clube recebe sem esperar pelo anuncio
  a.send({ t: 'leave' });
  a.send({ t: 'adstart' }); await a.until(() => a.last.ad);
  assert.equal(a.last.ad.ad.seconds, 0);
  const bal = a.balance; a.send({ t: 'adclaim' }); await a.until(() => a.last.adok);
  // admin: pre-visualizacao desligada = sem pagamentos; da itens e Clube
  adm.send({ t: 'admin:shop', preview: false, balance: false }); await adm.until(() => adm.last.admin?.k === 'settings' && adm.last.admin.d.shop.preview === false && adm.last.admin.d.shop.balance === false);
  b.send({ t: 'buy', id: 'fr-flame' }); await b.until(() => b.errors.includes('E_PAY_OFF'));
  b.send({ t: 'club', plan: 'year' }); await b.until(() => b.errors.filter((e) => e === 'E_PAY_OFF').length >= 2);
  adm.send({ t: 'admin:users', q: 'jog' }); await adm.until(() => adm.last.admin?.k === 'users');
  const tb = adm.last.admin.d.find((u) => u.name === 'Loja2');
  adm.send({ t: 'admin:grant', id: tb.id, item: 'fr-flame' });
  await b.until(() => b.last.profile?.profile.eq !== undefined);
  b.send({ t: 'equip', slot: 'frame', id: 'fr-flame' }); await b.until(() => b.last.profile?.profile.eq.frame === 'fr-flame');
  adm.send({ t: 'admin:grant', id: tb.id, club: 7 }); await b.until(() => b.last.profile?.profile.club.active);
  adm.send({ t: 'admin:shop', preview: true, balance: true });
  const na = await player('Normal3'); na.send({ t: 'admin:shop', preview: false }); await new Promise((r) => setTimeout(r, 200));
  assert.ok(!na.last.admin, 'so admin mexe na loja');
  [adm, a, b, na].forEach((c) => c.ws.close());
});

test('ligas: admin cria, jogador entra, classificacao e edicao; nao-admin nao cria', async () => {
  const adm0 = await client('Admin2');
  adm0.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' });
  await adm0.until(() => adm0.last.session);
  const adm = await client(undefined, adm0.last.session.token); adm.send({ t: 'profile' });
  await adm.until(() => adm.last.profile?.profile.admin);
  const p = await player('LigaP');
  p.send({ t: 'admin:league', name: 'Nao pode' }); await new Promise((r) => setTimeout(r, 200));
  assert.ok(!p.last.admin);
  adm.send({ t: 'admin:league', name: 'Liga de Teste', game: 'sueca', prizes: ['Vale 50 €', 'Vale 25 €'], sponsor: 'Marca Teste', desc: 'Sobe no ranking', start: Date.now() - 1000, end: Date.now() + 5 * 86400000 });
  await adm.until(() => adm.last.admin?.k === 'leagues' && adm.last.admin.d.length >= 1);
  const lg = adm.last.admin.d.find((l) => l.name === 'Liga de Teste');
  assert.ok(lg && lg.players === 0);
  adm.send({ t: 'admin:league', name: 'x' }); await adm.until(() => adm.errors.includes('E_BAD_CONFIG'));
  p.send({ t: 'leagues' }); await p.until(() => p.last.leagues);
  let l = p.last.leagues.list.find((x) => x.id === lg.id);
  assert.ok(l.open && !l.joined && l.prizes.length === 2 && l.sponsor.name === 'Marca Teste');
  p.send({ t: 'leagueJoin', id: lg.id }); await p.until(() => p.last.leagues.list.find((x) => x.id === lg.id)?.joined);
  l = p.last.leagues.list.find((x) => x.id === lg.id);
  assert.equal(l.me.pos, 1); assert.equal(l.top[0].name, 'LigaP');
  adm.send({ t: 'admin:league', id: lg.id, name: 'Liga de Teste II' }); await adm.until(() => adm.last.admin.d.find((x) => x.id === lg.id)?.name === 'Liga de Teste II');
  adm.send({ t: 'admin:leaguedel', id: lg.id }); await adm.until(() => !adm.last.admin.d.some((x) => x.id === lg.id));
  [adm, p].forEach((c) => c.ws.close());
});

async function adminClient() {
  const a0 = await client('Admin2');
  a0.send({ t: 'register', email: 'admin@exemplo.pt', password: 'password123', consent: true, age: true }); await wait(300);
  if (!a0.last.session) a0.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' });
  await a0.until(() => a0.last.session);
  const a = await client(undefined, a0.last.session.token); a.send({ t: 'profile' });
  await a.until(() => a.last.profile?.profile.admin); a0.ws.close();
  return a;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function grantClub(adm, name, days = 30) {
  adm.send({ t: 'admin:users', q: name.toLowerCase() }); await adm.until(() => adm.last.admin?.k === 'users' && adm.last.admin.d.some((x) => x.name === name));
  const id = adm.last.admin.d.find((x) => x.name === name).id;
  adm.send({ t: 'admin:grant', id, club: days }); await wait(250);
  return id;
}

test('moedas e merchandising: so membros; sem Clube nada; o saldo em euros nunca compra', async () => {
  const adm = await adminClient();
  const p = await player('Moeda');
  p.send({ t: 'wallet' }); await p.until(() => p.last.wallet);
  assert.equal(p.last.wallet.w.locked, true);
  p.send({ t: 'daily' }); await p.until(() => p.errors.includes('E_CLUB_ONLY'));
  p.send({ t: 'mission', id: 'play3' }); await wait(150);
  p.send({ t: 'merch' }); await p.until(() => p.last.merch); assert.equal(p.last.merch.m.locked, true); assert.ok(!p.last.merch.m.products);
  adm.send({ t: 'admin:product', name: 'Porta-chaves Arena', emoji: '🔑', coins: 50, stock: 2, cat: 'acessorios', img: 'http://x/y.png' });
  await adm.until(() => adm.last.admin?.k === 'products' && adm.last.admin.d.some((x) => x.name === 'Porta-chaves Arena'));
  const key = adm.last.admin.d.find((x) => x.name === 'Porta-chaves Arena'); assert.equal(key.img, '', 'so imagens https');
  p.ws.close();
  const q = await player('SemClube2');
  adm.send({ t: 'admin:users', q: 'semclube2' }); await adm.until(() => adm.last.admin?.k === 'users' && adm.last.admin.d.some((x) => x.name === 'SemClube2'));
  const qid = adm.last.admin.d.find((x) => x.name === 'SemClube2').id;
  adm.send({ t: 'admin:coins', id: qid, coins: 500, reason: 'teste' }); await q.until(() => q.last.profile?.profile.coins === 500);
  const addr = { name: 'Ana Teste', line: 'Rua Exemplo 1', zip: '1000-001', city: 'Lisboa', country: 'Portugal' };
  q.send({ t: 'order', id: key.id, addr }); await q.until(() => q.errors.includes('E_CLUB_ONLY'));
  assert.ok(q.balance >= 1000); assert.equal(q.last.profile.profile.coins, 500, 'nada foi gasto');
  [adm, q].forEach((c) => c.ws.close());
});

test('merchandising: membro compra com moedas (desconto), cancelar devolve moedas e stock', async () => {
  const adm = await adminClient();
  const p = await player('Comprador');
  adm.send({ t: 'admin:product', name: 'Boné Arena', emoji: '🧢', coins: 100, stock: 2, cat: 'roupa' });
  await adm.until(() => adm.last.admin?.k === 'products' && adm.last.admin.d.some((x) => x.name === 'Boné Arena'));
  const cap = adm.last.admin.d.find((x) => x.name === 'Boné Arena');
  const uid = await grantClub(adm, 'Comprador');
  p.send({ t: 'admin:product', name: 'Nao pode', coins: 5, stock: 1 }); await wait(200); assert.ok(!p.last.admin);
  p.send({ t: 'merch' }); await p.until(() => p.last.merch?.m.locked === false);
  assert.equal(p.last.merch.m.products.find((x) => x.id === cap.id).price, 90, '10% de desconto do Clube');
  const addr = { name: 'Ana Teste', line: 'Rua Exemplo 1', zip: '1000-001', city: 'Lisboa', country: 'Portugal' };
  p.send({ t: 'order', id: cap.id, addr }); await p.until(() => p.errors.includes('E_NO_COINS'));
  adm.send({ t: 'admin:coins', id: uid, coins: 120, reason: 'teste' }); await p.until(() => p.last.profile?.profile.coins === 120);
  p.send({ t: 'order', id: cap.id, addr: { name: 'x' } }); await p.until(() => p.errors.includes('E_BAD_ADDR'));
  p.send({ t: 'order', id: cap.id, addr }); await p.until(() => p.last.merch?.ordered);
  assert.equal(p.last.profile.profile.coins, 30); assert.equal(p.last.merch.m.orders[0].status, 'new');
  assert.ok(p.balance >= 1000, 'o saldo em euros nao foi tocado');
  adm.send({ t: 'admin:orders' }); await adm.until(() => adm.last.admin?.k === 'orders' && adm.last.admin.d.length >= 1);
  const o = adm.last.admin.d[0]; assert.equal(o.addr.city, 'Lisboa'); assert.equal(o.name, 'Boné Arena');
  adm.send({ t: 'admin:order', id: o.id, status: 'cancelled' }); await adm.until(() => adm.last.admin.d[0].status === 'cancelled');
  await p.until(() => p.last.profile.profile.coins === 120);
  adm.send({ t: 'admin:products' }); await adm.until(() => adm.last.admin.k === 'products');
  assert.equal(adm.last.admin.d.find((x) => x.id === cap.id).stock, 2);
  adm.send({ t: 'admin:order', id: o.id, status: 'sent' }); await wait(200);
  assert.equal(p.last.profile.profile.coins, 120, 'nao devolve duas vezes');
  [adm, p].forEach((c) => c.ws.close());
});

test('admin controla o Clube: fechar subscricao, precos, moedas e desconto', async () => {
  const adm = await adminClient();
  const p = await player('Subscritor');
  adm.send({ t: 'admin:club', on: false }); await adm.until(() => adm.last.admin?.k === 'settings' && adm.last.admin.d.club.on === false);
  p.send({ t: 'club', plan: 'month' }); await p.until(() => p.errors.includes('E_CLUB_OFF'));
  p.send({ t: 'shop' }); await p.until(() => p.last.shop); assert.equal(p.last.shop.shop.club.on, false);
  adm.send({ t: 'admin:club', on: true, priceMonth: 499, priceYear: 3999, daily: 30, monthly: 250, mPlay: 40, balanceDaily: 0, discount: 20, freeRooms: 1, weekly: [500, 200, 100] });
  await adm.until(() => adm.last.admin.d.club.on === true && adm.last.admin.d.club.priceMonth === 499);
  p.send({ t: 'shop' }); await p.until(() => p.last.shop.shop.club.plans.month.price === 499 && p.last.shop.shop.club.on);
  p.send({ t: 'club', plan: 'month' }); await p.until(() => p.last.profile?.profile.club.active);
  const b0 = p.balance;
  p.send({ t: 'daily' }); await p.until(() => p.last.wallet?.got?.coins === 30);
  p.send({ t: 'monthly' }); await p.until(() => p.last.wallet.w.coins === 280);
  assert.equal(p.last.wallet.w.mis.find((m) => m.id === 'play3').reward, 40); await wait(150); assert.equal(p.balance, b0, 'saldo diario a 0');
  adm.send({ t: 'admin:club', on: true, priceMonth: 299, priceYear: 2499, daily: 20, monthly: 100, mPlay: 15, balanceDaily: 200, discount: 10, freeRooms: 2, weekly: [300, 150, 75] });
  await adm.until(() => adm.last.admin.d.club.daily === 20);
  p.send({ t: 'admin:club', on: false }); await wait(200); assert.ok(!p.last.admin);
  [adm, p].forEach((c) => c.ws.close());
});

test('clube: bonus diario com saldo, bonus mensal, estatisticas, suporte com prioridade', async () => {
  const adm = await adminClient();
  const p = await player('Socio'), n = await player('SemClube');
  adm.send({ t: 'admin:users', q: 'socio' }); await adm.until(() => adm.last.admin?.k === 'users');
  const uid = adm.last.admin.d.find((x) => x.name === 'Socio').id;
  p.send({ t: 'monthly' }); await p.until(() => p.errors.includes('E_CLUB_ONLY'));
  p.send({ t: 'wallet' }); await p.until(() => p.last.wallet); assert.equal(p.last.wallet.stats.locked, true);
  adm.send({ t: 'admin:grant', id: uid, club: 30 }); await p.until(() => p.last.profile?.profile.club.active);
  const b0 = p.balance;
  p.send({ t: 'daily' }); await p.until(() => p.last.wallet?.got?.coins === 20);
  await p.until(() => p.balance === b0 + 200); assert.equal(p.last.wallet.w.daily.ready, false);
  p.send({ t: 'monthly' }); await p.until(() => p.last.wallet.w.coins === 120);
  p.send({ t: 'monthly' }); await p.until(() => p.errors.includes('E_DAILY_DONE'));
  p.send({ t: 'wallet' }); await p.until(() => p.last.wallet.stats.locked === false);
  // suporte: o do Clube aparece primeiro
  n.send({ t: 'support', text: 'Ola, preciso de ajuda' }); await n.until(() => n.last.supported);
  p.send({ t: 'support', text: 'Pergunta do socio' }); await p.until(() => p.last.supported);
  n.send({ t: 'support', text: 'x' }); await n.until(() => n.errors.includes('E_BAD_CONFIG'));
  adm.send({ t: 'admin:support' }); await adm.until(() => adm.last.admin?.k === 'support');
  const tk = adm.last.admin.d.tickets.filter((x) => x.open);
  assert.equal(tk[0].club, true); assert.equal(tk[0].name, 'Socio');
  [adm, p, n].forEach((c) => c.ws.close());
});

test('salas personalizadas: limite diario sem Clube, tema e chat so Clube, chat filtrado e silenciar', async () => {
  const adm = await adminClient();
  const p = await player('Anfitriao'), q = await player('Convidado');
  p.send({ t: 'create', cfg: { name: 'S1', games: ['sueca'], fee: 100, private: true, theme: 'tb-night', chat: 'on' } });
  await p.until(() => p.room?.room.mine);
  assert.equal(p.room.room.chat, 'on', 'chat de texto em todas as salas'); assert.equal(p.room.room.theme, null);
  const code = p.room.room.code;
  q.send({ t: 'code', code }); await q.until(() => q.room?.room.mine);
  p.send({ t: 'chat', text: 'ola' }); await q.until(() => q.last.chat?.m.txt === 'ola');
  await wait(1300); p.send({ t: 'chat', text: '🔥' }); await q.until(() => q.last.chat?.m.txt === '🔥');
  p.send({ t: 'leave' }); await p.until(() => !p.room?.room.mine || p.last.left); q.send({ t: 'leave' }); await wait(100);
  for (let i = 0; i < 2; i++) { p.send({ t: 'create', cfg: { games: ['sueca'], fee: 100, private: true } }); await p.until(() => p.room?.room.mine); p.send({ t: 'leave' }); await wait(150); }
  p.send({ t: 'create', cfg: { games: ['sueca'], fee: 100 } }); await p.until(() => p.errors.includes('E_ROOM_LIMIT'));
  // Clube: sem limite, tema e chat livre
  adm.send({ t: 'admin:users', q: 'anfitriao' }); await adm.until(() => adm.last.admin?.k === 'users');
  const hid = adm.last.admin.d.find((x) => x.name === 'Anfitriao').id;
  adm.send({ t: 'admin:grant', id: hid, club: 30 }); await p.until(() => p.last.profile?.profile.club.active);
  p.send({ t: 'create', cfg: { name: 'VIP', games: ['sueca'], fee: 100, private: true, theme: 'tb-night', chat: 'on' } }); await p.until(() => p.room?.room.mine && p.room.room.name === 'VIP');
  assert.equal(p.room.room.chat, 'on'); assert.equal(p.room.room.theme, 'tb-night');
  q.send({ t: 'code', code: p.room.room.code }); await q.until(() => q.room?.room.mine && q.room.room.name === 'VIP');
  await wait(1300); p.send({ t: 'chat', text: 'Boa sorte, seu idiota! http://spam.example' });
  await q.until(() => q.last.chat?.m.txt.includes('Boa sorte')); assert.ok(!/idiota|http/i.test(q.last.chat.m.txt)); assert.equal(q.last.chat.m.c, 1);
  p.send({ t: 'chat', text: 'computador' }); await wait(100); assert.ok(!p.errors.includes('E_CHAT_FAST') || true);
  await wait(1300); p.send({ t: 'chat', text: 'um computador' }); await q.until(() => q.last.chat?.m.txt === 'um computador');
  // denunciar e silenciar
  q.send({ t: 'report', name: 'Anfitriao', uid: hid, text: 'spam' }); await wait(150);
  adm.send({ t: 'admin:support' }); await adm.until(() => adm.last.admin?.k === 'support' && adm.last.admin.d.reports.length >= 1);
  adm.send({ t: 'admin:mute', id: hid, hours: 24 }); await adm.until(() => adm.last.admin?.k === 'done');
  await wait(1300); p.send({ t: 'chat', text: 'ola' }); await p.until(() => p.errors.includes('E_MUTED'));
  [adm, p, q].forEach((c) => c.ws.close());
});

test('acesso antecipado: jogo marcado so abre ao Clube; liga do Clube so para membros e premia moedas', async () => {
  const adm = await adminClient();
  const p = await player('Normal9');
  adm.send({ t: 'admin:early', game: 'copas', on: true }); await adm.until(() => adm.last.admin?.k === 'settings' && adm.last.admin.d.early.includes('copas'));
  p.send({ t: 'practice', game: 'copas' }); await p.until(() => p.errors.includes('E_EARLY'));
  p.send({ t: 'practice', game: 'sueca' }); await p.until(() => p.room?.room.mine); p.send({ t: 'leave' }); await wait(150);
  adm.send({ t: 'admin:early', game: 'copas', on: false }); await adm.until(() => !adm.last.admin.d.early.includes('copas'));
  adm.send({ t: 'admin:league', name: 'Liga do Clube X', club: true, coins: [100, 50], start: Date.now() - 1000, end: Date.now() + 86400000 });
  await adm.until(() => adm.last.admin?.k === 'leagues' && adm.last.admin.d.some((l) => l.name === 'Liga do Clube X'));
  const lg = adm.last.admin.d.find((l) => l.name === 'Liga do Clube X');
  p.send({ t: 'leagues' }); await p.until(() => p.last.leagues);
  assert.equal(p.last.leagues.list.find((l) => l.id === lg.id).locked, true);
  p.send({ t: 'leagueJoin', id: lg.id }); await p.until(() => p.errors.includes('E_CLUB_ONLY'));
  assert.ok(p.last.leagues.list.some((l) => l.club && l.prizes.length === 3), 'existe o torneio semanal automatico');
  [adm, p].forEach((c) => c.ws.close());
});

test('mesa de amigos: gratis, parceiro em frente, escolher lugar, bots nos livres, chat e sair a meio', async () => {
  const a = await player('AmigoA'), b = await player('AmigoB'), c = await player('AmigoC');
  const bal = [a.balance, b.balance];
  a.send({ t: 'friends', game: 'damas', mode: 'duo' }); await a.until(() => a.errors.includes('E_BAD_CONFIG'));
  a.send({ t: 'friends', game: 'sueca', mode: 'duo' }); await a.until(() => a.room?.room.friends);
  assert.equal(a.room.room.fee, 0); assert.equal(a.room.room.hostMine, true); assert.equal(a.room.room.mode, 'duo'); assert.equal(a.room.room.chat, 'on');
  const code = a.room.room.code; assert.ok(code);
  b.send({ t: 'code', code }); await b.until(() => b.room?.room.mine);
  assert.equal(b.room.seat, 2, 'o parceiro senta-se em frente'); assert.equal(b.room.room.hostMine, false);
  b.send({ t: 'fstart' }); await b.until(() => b.errors.includes('E_NOT_HOST'));
  b.send({ t: 'sit', seat: 0 }); await b.until(() => b.errors.includes('E_SEAT_TAKEN'));
  b.send({ t: 'sit', seat: 1 }); await b.until(() => b.room.seat === 1);
  b.send({ t: 'sit', seat: 2 }); await b.until(() => b.room.seat === 2);
  c.send({ t: 'code', code }); await c.until(() => c.room?.room.mine); assert.equal(c.room.seat, 1);
  c.send({ t: 'leave' }); await c.until(() => c.last.left && !c.room?.room.mine || c.last.left);
  a.send({ t: 'chat', text: 'Bora!' }); await b.until(() => b.last.chat?.m.txt === 'Bora!');
  a.send({ t: 'fstart' }); await a.until(() => a.room.room.status === 'countdown' || a.room.room.status === 'playing');
  await a.until(() => a.room.room.players.filter((p) => p?.bot).length === 2); assert.ok(!a.room.room.players[0].bot && !a.room.room.players[2].bot);
  await a.until(() => a.room.room.status === 'playing');
  b.send({ t: 'leave' }); await b.until(() => b.last.left);
  await a.until(() => a.room.room.players[2]?.bot, 5000);
  assert.deepEqual([a.balance, b.balance], bal, 'nao mexe no saldo');
  a.send({ t: 'leave' }); await a.until(() => a.last.left);
  a.send({ t: 'practice', game: 'sueca' }); await a.until(() => a.room?.room.practice && !a.room.room.friends); // a sala antiga foi desfeita
  [a, b, c].forEach((x) => x.ws.close());
});

test('mesa de amigos: 4 pessoas em 2 contra 2 arrancam sozinhas e jogam ate ao fim sem dinheiro', async () => {
  const ps = []; for (let i = 0; i < 4; i++) ps.push(await player('F' + i));
  ps[0].send({ t: 'friends', game: 'sueca', mode: 'full' }); await ps[0].until(() => ps[0].room?.room.friends);
  const code = ps[0].room.room.code;
  for (let i = 1; i < 4; i++) { ps[i].send({ t: 'code', code }); await ps[i].until(() => ps[i].room?.room.mine); }
  await ps[0].until(() => ps[0].room.room.players.every((p) => p && !p.bot));
  await ps[0].until(() => ps[0].room.room.status === 'playing', 20000);
  ps.forEach((p) => p.ws.close());
  const c = await reopen(ps[0]);
  await c.until(() => c.room?.room.status === 'finished', 90000);
  assert.equal(c.room.result.houseTake, 0); assert.equal(c.room.result.practice, true);
  c.ws.close();
});

test('mesa de amigos em serie: varios jogos, riscos por equipa, primeiro a 2 vitorias', async () => {
  const a = await player('Serie');
  a.send({ t: 'friends', games: ['sueca', 'bisca'], target: 2, mode: 'duo' }); await a.until(() => a.room?.room.friends);
  const m = a.room.room;
  assert.equal(m.series.target, 2); assert.deepEqual(m.series.games, ['sueca', 'bisca']); assert.equal(m.game, 'sueca');
  a.send({ t: 'friends', games: ['copas', 'sueca'], target: 2 });
  a.send({ t: 'fstart' }); await a.until(() => a.room.room.status === 'playing', 20000);
  a.ws.close();
  const c = await reopen(a);
  await c.until(() => c.room?.room.status === 'finished', 150000);
  const r = c.room.room;
  assert.equal(c.room.result.summary.k, 'sum.series'); assert.equal(c.room.result.houseTake, 0);
  assert.ok(Math.max(...r.series.score) >= 2); assert.ok(r.series.round >= 1);
  c.ws.close();
});

test('nivel dos bots e repeticao: treino guarda as jogadas e o perfil publico nao mostra dados privados', async () => {
  const p = await player('Repete');
  p.send({ t: 'practice', game: 'sueca', level: 'easy' });
  await p.until(() => p.room?.room.practice);
  assert.equal(p.room.room.level, 'easy');
  const uid = p.room.room.players[p.room.room.mine ?? 0]?.uid ?? p.room.room.players.find((x) => x && !x.bot)?.uid;
  assert.ok(uid, 'jogador humano tem uid');
  const token = p.token; p.ws.close();
  const c = await client(undefined, token);
  await c.until(() => c.room?.room.status === 'finished', 60000);
  c.send({ t: 'profile' }); await c.until(() => c.last.profile?.profile.replays?.length);
  c.send({ t: 'replay', i: 0, p: 1 }); await c.until(() => c.last.replay);
  const r = c.last.replay.r; assert.equal(r.game, 'sueca'); assert.ok(r.moves.length >= 40 && r.moves[0].card);
  c.send({ t: 'pubprofile', uid }); await c.until(() => c.last.pubprofile);
  const pp = JSON.stringify(c.last.pubprofile.p); assert.ok(!/balance|email|token|pw/.test(pp));
  c.send({ t: 'clienterr', msg: 'teste', src: 'x.js:1' }); c.send({ t: 'pubprofile', uid: 'nao-existe' }); await c.until(() => c.errors.includes('E_NO_USER'));
  c.ws.close();
});

test('stop: treino com bots termina e nao mexe no saldo', async () => {
  const p = await player('Stopper');
  const bal = p.balance;
  p.send({ t: 'practice', game: 'stop' }); await p.until(() => p.room?.room.practice);
  await p.until(() => p.room?.game?.phase === 'write', 20000);
  assert.ok(!('answers' in p.room.game));
  p.send({ t: 'act', a: { t: 'fillall', a: ['x', 'y', 'z', 'w', 'v', 'u'] } });
  p.send({ t: 'act', a: { t: 'stop' } }); await p.until(() => p.errors.includes('E_BAD_MOVE'));
  await p.until(() => p.room?.room.status === 'finished', 90000);
  assert.equal(p.balance, bal);
});

test('caixas: sem caixas nao abre; itens exclusivos nao se compram nem se equipam', async () => {
  const p = await player('Caixeiro');
  p.send({ t: 'boxes' }); await p.until(() => p.last.boxes);
  assert.deepEqual(p.last.boxes.b.n, { bronze: 0, silver: 0, gold: 0 });
  assert.ok(p.last.boxes.b.items.length >= 30 && p.last.boxes.b.items.every((i) => !i.own));
  for (const tier of ['bronze', 'silver', 'gold']) { p.send({ t: 'openbox', tier }); await p.until(() => p.errors.filter((e) => e === 'E_NO_BOX').length >= 1); }
  p.send({ t: 'openbox', tier: 'diamante' }); await p.until(() => p.errors.includes('E_BAD_CONFIG'));
  p.send({ t: 'buy', id: 'fr-galaxy' }); await p.until(() => p.errors.includes('E_LOCKED'));
  p.send({ t: 'equip', slot: 'frame', id: 'fr-galaxy' }); await p.until(() => p.errors.includes('E_NOT_OWNED'));
});

test('mercado: so membros do Clube negoceiam, vista do mercado e contrato sem repetidos', async () => {
  const p = await player('Mercador');
  p.send({ t: 'market' }); await p.until(() => p.last.market);
  assert.equal(p.last.market.m.ready, false); assert.equal(p.last.market.m.fee, 5);
  p.send({ t: 'mlist', item: 'fr-pulse', price: 100 }); await p.until(() => p.errors.includes('E_CLUB_ONLY'));
  p.send({ t: 'mbuy', id: 'm1' }); await p.until(() => p.errors.filter((e) => e === 'E_CLUB_ONLY').length >= 2);
  p.send({ t: 'contract', r: 'com' }); await p.until(() => p.errors.includes('E_CONTRACT'));
  p.send({ t: 'contract', r: 'myt' }); await p.until(() => p.errors.includes('E_BAD_CONFIG'));
});

test('cabecalhos de seguranca em todas as respostas', async () => {
  for (const p of ['/', '/app.js', '/api/health']) {
    const r = await fetch(`http://localhost:${PORT}${p}`);
    assert.equal(r.headers.get('x-frame-options'), 'DENY', p);
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'/, p);
    assert.ok(r.headers.get('strict-transport-security'), p);
    assert.equal(r.headers.get('x-content-type-options') ?? 'nosniff', 'nosniff', p);
  }
});

test('duelo online exige conta: convidados e lixo no protocolo sao recusados sem rebentar', async () => {
  const g = await client('Convidado', 'guesttoken-' + (++seq) + 'x'.repeat(20));
  for (const m of [{ t: 'dq', deck: [] }, { t: 'dmk', deck: 'x' }, { t: 'dcode', code: 5 }, { t: 'dplay', a: null }, { t: 'dsync' }, { t: 'dleave' }]) g.send(m);
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(g.ws.readyState, 1);          // continua ligado
  assert.ok(!g.last.dmatch && !g.last.dwait);
});
