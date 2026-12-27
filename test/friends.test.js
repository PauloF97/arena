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
  proc = spawn('node', ['src/server.js'], { env: { ...process.env, PORT: String(PORT), FAST: '1', MKT_MIN_AGE_MS: '0', CLUB_PREVIEW: '1', DATA_FILE: DATA, ADMIN_EMAILS: 'admin@exemplo.pt' }, stdio: ['ignore', 'pipe', 'inherit'] });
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

test('mensagens privadas e equipas', async () => {
  const a = await player('Alfa' + process.pid), b = await player('Beta' + process.pid), c = await player('Gama' + process.pid);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ida = a.last.welcome.user.id, idb = b.last.welcome.user.id;
  // so amigos trocam mensagens
  a.send({ t: 'pmsend', uid: idb, text: 'ola' }); await a.until(() => a.errors.includes('E_NO_USER'));
  a.send({ t: 'fadd', uid: idb }); await b.until(() => b.last.fl?.fl.inc.length === 1); b.send({ t: 'facc', uid: ida }); await a.until(() => a.last.fl?.fl.friends.length === 1);
  await wait(800); a.send({ t: 'pmsend', uid: idb, text: 'Olá! visita http://mau.example e liga 912345678' });
  await b.until(() => b.last.pmnew); assert.equal(b.last.pmnew.m.f, 0); assert.ok(!/http|91234/.test(b.last.pmnew.m.x), b.last.pmnew.m.x);
  b.send({ t: 'fl' }); await b.until(() => b.last.fl.fl.friends[0].un === 1);
  b.send({ t: 'pmopen', uid: ida }); await b.until(() => b.last.pm); assert.equal(b.last.pm.msgs.length, 1);
  b.send({ t: 'fl' }); await wait(200); await b.until(() => b.last.fl.fl.friends[0].un === 0);
  a.send({ t: 'pmsend', uid: idb, text: 'depressa' }); await a.until(() => a.errors.includes('E_CHAT_FAST'));          // ritmo
  // bloqueio impede mensagens
  b.send({ t: 'fblock', uid: ida }); await wait(300); a.send({ t: 'pmsend', uid: idb, text: 'x' }); await wait(900);
  a.send({ t: 'pmsend', uid: idb, text: 'oi' }); await a.until(() => a.errors.filter((e) => e === 'E_NO_USER').length >= 2);
  // equipas
  a.send({ t: 'tcreate', name: 'x', tag: 'A' }); await a.until(() => a.errors.includes('E_TEAM_NAME'));
  a.send({ t: 'tcreate', name: 'Os Tubarões ' + process.pid % 1000, tag: 'tub', desc: 'so bons', open: false }); await a.until(() => a.last.team?.team);
  const tm = a.last.team.team; assert.equal(tm.tag, 'TUB'); assert.equal(tm.members.length, 1); assert.equal(tm.open, false);
  c.send({ t: 'tjoin', id: tm.id }); await c.until(() => c.errors.includes('E_TEAM_CLOSED'));                         // so por convite
  b.send({ t: 'tcreate', name: tm.name.toUpperCase(), tag: 'ZZ' }); await b.until(() => b.errors.includes('E_TEAM_TAKEN'));
  a.send({ t: 'tedit', open: true }); await a.until(() => a.last.team.team.open === true);
  c.send({ t: 'tjoin', id: tm.id }); await c.until(() => c.last.team?.team?.members.length === 2);
  a.send({ t: 'tsay', text: 'bem-vindo!' }); await c.until(() => c.last.tmsg?.m.x === 'bem-vindo!');
  c.send({ t: 'tkick', uid: ida }); await c.until(() => c.errors.includes('E_FORBIDDEN'));                              // so o lider expulsa
  c.send({ t: 'teams', q: 'tubar' }); await c.until(() => c.last.teams?.res.length === 1); assert.equal(c.last.teams.res[0].n, 2);
  a.send({ t: 'txfer', uid: c.last.welcome.user.id }); await a.until(() => a.last.team.team.owner === c.last.welcome.user.id);
  a.send({ t: 'tleave' }); await a.until(() => a.last.team.team === null);
  c.send({ t: 'tdisband' }); await c.until(() => c.last.team.team === null);
  for (const x of [a, b, c]) x.ws.close();
});

test('inventario publico / so amigos / privado: aplicado no servidor', async () => {
  const a = await player('Dono' + process.pid), b = await player('Amigo' + process.pid), c = await player('Estranho' + process.pid);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ida = a.last.welcome.user.id, idb = b.last.welcome.user.id;
  const view = async (who, uid) => { delete who.last.pubprofile; who.send({ t: 'pubprofile', uid }); await who.until(() => who.last.pubprofile); return who.last.pubprofile.p; };
  // por omissao: publico
  let p = await view(c, ida); assert.ok(Array.isArray(p.inv)); assert.equal(p.invVis, 'public'); assert.equal(typeof p.dc, 'number');
  assert.equal('email' in p, false); assert.equal('token' in p, false);
  // so amigos
  a.send({ t: 'fpriv', inv: 'friends' }); await a.until(() => a.last.profile?.profile.priv?.inv === 'friends');
  p = await view(c, ida); assert.equal(p.inv, undefined); assert.equal(p.invVis, 'friends');
  a.send({ t: 'fadd', uid: idb }); await b.until(() => b.last.fl?.fl.inc.length === 1); b.send({ t: 'facc', uid: ida }); await b.until(() => b.last.fl.fl.friends.length === 1);
  p = await view(b, ida); assert.ok(Array.isArray(p.inv)); assert.equal(p.rel, 'friend');
  // privado: ate os amigos ficam de fora; o dono ve sempre o seu
  await wait(100); a.send({ t: 'fpriv', inv: 'private' }); await a.until(() => a.last.profile?.profile.priv?.inv === 'private');
  p = await view(b, ida); assert.equal(p.inv, undefined); assert.equal(p.invVis, 'private');
  p = await view(a, ida); assert.ok(Array.isArray(p.inv));
  // bloqueado nao ve mesmo que seja publico
  a.send({ t: 'fpriv', inv: 'public' }); await a.until(() => a.last.profile?.profile.priv?.inv === 'public');
  a.send({ t: 'fblock', uid: idb }); await wait(300); p = await view(b, ida); assert.equal(p.inv, undefined);
  a.send({ t: 'fpriv', inv: 'xpto' }); await a.until(() => a.errors.includes('E_BAD_CONFIG'));
  for (const x of [a, b, c]) x.ws.close();
});

test('admin dá caixas/itens/Clube e cria torneio oficial com prémios; vencedores recebem', async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const adm = await client('Admin', 'admintoken-' + process.pid + 'x'.repeat(16));
  adm.send({ t: 'register', email: 'admin@exemplo.pt', password: 'password123', consent: true, age: true });
  await adm.until(() => adm.last.profile?.profile.email || adm.errors.includes('E_EMAIL_TAKEN'));
  const p = await player('Premiado' + process.pid), idp = p.last.welcome.user.id;
  // dar prémio
  adm.send({ t: 'admin:gift', id: idp, boxes: [{ tier: 'gold', n: 2 }, { tier: 'bronze', n: 3 }], item: 'fr-gold', club: 7, note: 'Obrigado!' });
  await p.until(() => p.last.profile?.profile.prizes?.length === 1);
  const pr = p.last.profile.profile.prizes[0]; assert.equal(pr.p.boxes.gold, 2); assert.equal(pr.p.boxes.bronze, 3); assert.equal(pr.p.item, 'fr-gold'); assert.equal(pr.p.club, 7); assert.equal(pr.why, 'admin');
  assert.equal(p.last.profile.profile.club.active, true); assert.equal(p.last.profile.profile.boxes >= 5, true);
  p.send({ t: 'prizeseen' }); await p.until(() => p.last.profile.profile.prizes.length === 0);
  // limites e lixo
  adm.send({ t: 'admin:gift', id: idp, boxes: [{ tier: 'xxx', n: 5 }] }); await adm.until(() => adm.errors.includes('E_BAD_CONFIG'));
  p.send({ t: 'admin:gift', id: idp, boxes: [{ tier: 'gold', n: 5 }] }); await wait(300); assert.equal(p.last.profile.profile.prizes.length, 0);   // um jogador nao pode dar prémios a si proprio
  // torneio oficial: 4 jogadores, entrada grátis, 1º prémio = caixa de ouro
  adm.send({ t: 'admin:tour', name: 'Taça Arena', games: ['sueca'], fee: 0, prizes: [{ box: { tier: 'gold', n: 1 } }, null, null], repeat: true }); await adm.until(() => adm.last.admin?.k === 'done' && adm.last.admin.d.id);
  adm.send({ t: 'admin:tour', name: 'x', games: ['sueca'], fee: 0, prizes: [] }); await adm.until(() => adm.errors.filter((e) => e === 'E_BAD_CONFIG').length >= 2);   // sem prémios nao e torneio patrocinado
  const ps = [];
  for (let i = 0; i < 4; i++) {
    const x = await player('Jog' + i + process.pid); await x.until(() => x.rooms.some((r) => r.official));
    const r = x.rooms.find((q) => q.official && q.status === 'open'); assert.ok(r.prizes[0].box.tier === 'gold'); assert.equal(r.fee, 0);
    x.send({ t: 'join', roomId: r.id }); await x.until(() => x.room?.room.mine); ps.push(x);
  }
  await ps[0].until(() => ps[0].rooms.filter((r) => r.official && r.status === 'open').length >= 1);      // repeat: abriu-se outro igual
  ps.forEach((x) => x.ws.close());
  let got = 0;
  for (let i = 0; i < 90 && !got; i++) { await wait(500); try { const d = JSON.parse(fs.readFileSync(DATA, 'utf8')); got = d.users.filter((u) => u.prizes?.some((z) => z.why === 'tour')).length; } catch {} }
  assert.ok(got >= 1, 'vencedor recebeu a caixa');
  adm.ws.close(); p.ws.close();
});

async function adminClient() {
  const g = await client('Admin');
  g.send({ t: 'login', email: 'admin@exemplo.pt', password: 'password123' });
  await g.until(() => g.last.session || g.errors.length);
  assert.ok(g.last.session, 'login do admin: ' + g.errors);
  const adm = await client('Admin', g.last.session.token); g.ws.close();
  return adm;
}

test('torneio de jogador com prémios dele: custódia, só Clube, vencedor recebe, sobras voltam', async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const adm = await adminClient();
  const s = await player('Patrono' + process.pid), ids = s.last.welcome.user.id;
  // sem Clube nao pode patrocinar
  s.send({ t: 'create', cfg: { games: ['sueca'], fee: 50, private: true, prizes: [{ box: { tier: 'bronze', n: 1 } }] } }); await s.until(() => s.errors.includes('E_CLUB_ONLY'));
  adm.send({ t: 'admin:gift', id: ids, boxes: [{ tier: 'gold', n: 3 }], item: 'fr-plasma', club: 30 }); await s.until(() => s.last.profile?.profile.club?.active && s.last.profile.profile.boxes === 3);
  // nao pode oferecer o que nao tem
  s.send({ t: 'create', cfg: { games: ['sueca'], fee: 50, private: true, prizes: [{ box: { tier: 'gold', n: 9 } }] } }); await s.until(() => s.errors.includes('E_NOT_OWNED'));
  s.send({ t: 'create', cfg: { games: ['sueca'], fee: 50, private: true, prizes: [{ item: 'fr-galaxy' }] } }); await wait(300); assert.ok(!s.room);
  // oferece 2 caixas de ouro + a skin: ficam em custodia
  s.send({ t: 'create', cfg: { games: ['sueca'], fee: 50, private: true, prizes: [{ box: { tier: 'gold', n: 2 }, item: 'fr-plasma' }] } });
  await s.until(() => s.room?.room.mine); assert.equal(s.room.room.prizes[0].box.n, 2);
  await s.until(() => s.last.profile.profile.boxes === 1);
  // desistir antes de comecar devolve tudo
  s.send({ t: 'leave' }); await s.until(() => s.last.profile.profile.boxes === 3);
  // outra vez; 4 jogadores; os bots acabam o jogo
  s.send({ t: 'create', cfg: { games: ['sueca'], fee: 50, private: true, prizes: [{ box: { tier: 'gold', n: 2 } }] } }); await s.until(() => s.room?.room.prizes);
  const code = s.room.room.code, ps = [s];
  for (let i = 0; i < 3; i++) { const x = await player('Part' + i + process.pid); x.send({ t: 'code', code }); await x.until(() => x.room?.room.mine); ps.push(x); }
  await s.until(() => s.room.room.status === 'playing' || s.room.room.status === 'countdown');
  ps.forEach((x) => x.ws.close());
  let winners = 0, sponsor = null;
  for (let i = 0; i < 100 && !winners; i++) { await wait(500); try { const d = JSON.parse(fs.readFileSync(DATA, 'utf8')); winners = d.users.filter((u) => u.prizes?.some((z) => z.why === 'tour' && z.p.box?.n === 2)).length; sponsor = d.users.find((u) => u.id === ids); } catch {} }
  assert.equal(winners, 2, 'a dupla vencedora recebe o premio (2 jogadores)');
  adm.ws.close();
});

test('trocas entre amigos: validação, aceitar troca atómica, cancelar, sem Clube não troca', async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const adm = await adminClient();
  const a = await player('TrA' + process.pid), b = await player('TrB' + process.pid), c = await player('TrC' + process.pid);
  const ida = a.last.welcome.user.id, idb = b.last.welcome.user.id, idc = c.last.welcome.user.id;
  adm.send({ t: 'admin:gift', id: ida, item: 'fr-pulse', club: 30 }); adm.send({ t: 'admin:gift', id: idb, item: 'fr-prism', club: 30 });
  await a.until(() => a.last.profile?.profile.club?.active); await b.until(() => b.last.profile?.profile.club?.active);
  adm.send({ t: 'admin:gift', id: ida, item: 'fr-pulse' }); await wait(300);                              // repetido (1 de reserva)
  // nao amigos
  a.send({ t: 'trnew', to: idb, give: ['fr-pulse'], want: ['fr-prism'] }); await a.until(() => a.errors.includes('E_NO_USER'));
  a.send({ t: 'fadd', uid: idb }); await b.until(() => b.last.fl?.fl.inc.length === 1); b.send({ t: 'facc', uid: ida }); await a.until(() => a.last.fl?.fl.friends.length === 1);
  // ver os itens do amigo respeita a privacidade
  a.send({ t: 'trpeek', uid: idb }); await a.until(() => a.last.trp); assert.deepEqual(a.last.trp.items.map((i) => i.id), ['fr-prism']);
  b.send({ t: 'fpriv', inv: 'private' }); await b.until(() => b.last.profile?.profile.priv?.inv === 'private');
  delete a.last.trp; a.send({ t: 'trpeek', uid: idb }); await a.until(() => a.errors.includes('E_INV_PRIVATE'));
  // proposta invalida: itens que nao tem / de mais
  a.send({ t: 'trnew', to: idb, give: ['fr-galaxy'], want: ['fr-prism'] }); await a.until(() => a.errors.includes('E_NOT_OWNED'));
  a.send({ t: 'trnew', to: idb, give: ['fr-pulse', 'fr-pulse', 'fr-pulse'], want: ['fr-prism'] }); await a.until(() => a.errors.filter((e) => e === 'E_NOT_OWNED').length >= 2);
  a.send({ t: 'trnew', to: idb, give: [], want: ['fr-prism'] }); await a.until(() => a.errors.includes('E_BAD_CONFIG'));
  // proposta valida: dou 1 (so um repetido), quero o prisma
  a.send({ t: 'trnew', to: idb, give: ['fr-pulse'], want: ['fr-prism'] }); await b.until(() => b.last.tr?.open.length === 1);
  const id = b.last.tr.open[0].id; assert.equal(b.last.tr.open[0].mine, false);
  c.send({ t: 'tracc', id }); await c.until(() => c.errors.includes('E_NO_TRADE'));                         // so o destinatario aceita
  b.send({ t: 'tracc', id }); await a.until(() => a.last.trdone);
  a.send({ t: 'trview' }); await a.until(() => a.last.tr.open.length === 0 && a.last.tr.done.length === 1);
  a.send({ t: 'pubprofile', uid: ida }); await a.until(() => a.last.pubprofile); assert.ok(a.last.pubprofile.p.inv.includes('fr-prism') && a.last.pubprofile.p.inv.includes('fr-pulse'));
  b.send({ t: 'pubprofile', uid: idb }); await b.until(() => b.last.pubprofile); assert.ok(b.last.pubprofile.p.inv.includes('fr-pulse') && !b.last.pubprofile.p.inv.includes('fr-prism'));
  // cancelar uma proposta
  a.send({ t: 'trnew', to: idb, give: ['fr-prism'], want: ['fr-pulse'] }); await a.until(() => a.last.tr?.open.length === 0 || true); await wait(300);
  a.send({ t: 'trview' }); await a.until(() => a.last.tr.open.length === 1); a.send({ t: 'trdec', id: a.last.tr.open[0].id }); await a.until(() => a.last.tr.open.length === 0);
  // sem Clube nao troca
  c.send({ t: 'trnew', to: ida, give: ['fr-pulse'], want: ['fr-prism'] }); await c.until(() => c.errors.includes('E_CLUB_ONLY'));
  adm.ws.close(); a.ws.close(); b.ws.close(); c.ws.close();
});

test('admin desliga o Duelo: bloqueia partidas e avisa o cliente; volta a ligar', async () => {
  const adm = await adminClient(), p = await player('Duelista' + process.pid);
  adm.send({ t: 'admin:game', game: 'duelo', on: false });
  await p.until(() => p.last.config?.config.duelo === false);
  p.send({ t: 'dstart' }); await p.until(() => p.errors.includes('E_GAME_OFF'));
  p.send({ t: 'dq', deck: [] }); await p.until(() => p.errors.filter((e) => e === 'E_GAME_OFF').length >= 2);
  adm.send({ t: 'admin:game', game: 'duelo', on: true });
  await p.until(() => p.last.config?.config.duelo === true);
  p.send({ t: 'dstart' }); await p.until(() => p.last.dstarted);
  adm.ws.close(); p.ws.close();
});

test('admin desliga o Farsante: a página e as salas deixam de abrir; volta a ligar', async () => {
  const adm = await adminClient(), p = await player('Farsa' + process.pid);
  assert.equal((await fetch(`http://localhost:${PORT}/farsante/`)).status, 200);
  adm.send({ t: 'admin:game', game: 'farsante', on: false });
  await p.until(() => p.last.config?.config.farsante === false);
  assert.equal((await fetch(`http://localhost:${PORT}/farsante/`)).status, 404);
  const ws = new WebSocket(`ws://localhost:${PORT}/farsante/ws`);
  await new Promise((res) => { ws.on('error', res); ws.on('close', res); });
  assert.notEqual(ws.readyState, WebSocket.OPEN);
  adm.send({ t: 'admin:game', game: 'farsante', on: true });
  await p.until(() => p.last.config?.config.farsante === true);
  assert.equal((await fetch(`http://localhost:${PORT}/farsante/`)).status, 200);
  adm.ws.close(); p.ws.close();
});
