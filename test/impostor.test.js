import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import WebSocket from 'ws';
import * as Imp from '../src/impostor.js';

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


const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('impostor (motor): papéis, privacidade das vistas, pistas e votação', () => {
  let seed = 5; const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (const [n, k] of [[3, 1], [4, 5], [5, 2], [8, 9]]) {
    const st = Imp.newImpostor(n, rng, { impostors: k, hints: false });
    assert.equal(st.imp.filter(Boolean).length, Math.min(k, Imp.maxImpostors(n)));
  }
  const st = Imp.newImpostor(5, rng, { impostors: 2, hints: false }); Imp.start(st, 1000);
  const imp = st.imp.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), crew = st.imp.map((x, i) => (!x ? i : -1)).filter((i) => i >= 0);
  const vi = Imp.view(st, imp[0]), vc = Imp.view(st, crew[0]);
  assert.equal(vc.word, st.word); assert.equal(vi.word, null); assert.equal(vi.cat, null);              // sem dicas: o impostor nao sabe a categoria
  assert.equal(JSON.stringify(vi).includes(st.word), false); assert.equal('reveal' in vc, false);
  assert.equal(Imp.view(Imp.start(Imp.newImpostor(5, rng, { impostors: 1, hints: true }), 1000), 0).cat !== undefined, true);
  // pistas: so quem tem a vez; nao pode dizer a palavra nem repetir
  const turn = st.order[0], other = st.order[1];
  assert.equal(Imp.act(st, other, { t: 'clue', w: 'oi' }, 1100).error, 'E_NOT_TURN');
  assert.equal(Imp.act(st, turn, { t: 'clue', w: st.word }, 1100).error, 'E_BAD_MOVE');
  assert.equal(Imp.act(st, turn, { t: 'clue', w: '  ' }, 1100).error, 'E_BAD_MOVE');
  assert.equal(Imp.act(st, turn, { t: 'clue', w: 'amarelo cor' }, 1100).ok, true);                   // fica so a primeira palavra
  assert.equal(st.clues[0].w, 'amarelo');
  assert.equal(Imp.act(st, other, { t: 'clue', w: 'Amarelo' }, 1100).error, 'E_BAD_MOVE');
  for (const s of st.order.slice(1)) assert.equal(Imp.act(st, s, { t: 'clue', w: 'p' + s + 'xx' }, 1200).ok, true);
  assert.equal(st.phase, 'talk');
  for (let s = 0; s < 5; s++) Imp.act(st, s, { t: 'ready' }, 1300);
  Imp.tick(st, 1400); assert.equal(st.phase, 'vote');
  // todos votam nos 2 impostores: apanhados -> ultima hipotese; um erra, outro acerta -> impostores ganham
  crew.forEach((s, i) => assert.equal(Imp.act(st, s, { t: 'vote', seat: imp[i % 2] }, 1500).ok, true));
  assert.equal(Imp.act(st, imp[0], { t: 'vote', seat: imp[0] }, 1500).error, 'E_BAD_ACTION');         // nao se vota em si
  Imp.act(st, imp[0], { t: 'vote', seat: imp[1] }, 1500); Imp.act(st, imp[1], { t: 'vote', seat: -1 }, 1500);
  Imp.tick(st, 1600); assert.equal(st.phase, 'guess'); assert.deepEqual(st.accused.slice().sort(), imp.slice().sort());
  assert.equal(Imp.act(st, crew[0], { t: 'guess', w: st.word }, 1700).error, 'E_CANT_PLAY');          // so os apanhados adivinham
  assert.equal(Imp.act(st, imp[0], { t: 'guess', w: 'errada' }, 1700).ok, true);
  assert.equal(Imp.act(st, imp[1], { t: 'guess', w: st.word.toUpperCase() }, 1700).ok, true);
  Imp.tick(st, 1800); assert.equal(st.phase, 'reveal'); assert.equal(st.winner, 'imp'); assert.equal(st.reason, 'guess');
  assert.equal(Imp.view(st, crew[0]).reveal.imp.length, 2);
  Imp.tick(st, 1800 + Imp.TIME.REVEAL + 10); assert.equal(st.done, true);
  assert.deepEqual(Imp.result(st).winners.sort(), imp.sort());
});

test('impostor (motor): empate no limite = impostores escapam; apanhados e ninguém adivinha = equipa ganha', () => {
  let seed = 9; const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const run = (votesFn) => {
    const st = Imp.newImpostor(4, rng, { impostors: 1, hints: true }); Imp.start(st, 1); st.phase = 'vote'; st.start = 1; st.end = 5000; st.votes = Array(4).fill(null);
    votesFn(st); Imp.tick(st, 100); return st;
  };
  const a = run((st) => { const i = st.imp.indexOf(true), o = [0, 1, 2, 3].filter((x) => x !== i); st.votes = st.votes.map((_, s) => (s === i ? o[0] : s === o[0] ? o[1] : i)); });
  // s=impostor vota o0; o0 vota o1; restantes votam no impostor (2 votos) vs 1 e 1 -> impostor apanhado
  assert.equal(a.phase, 'guess');
  const b = run((st) => { st.votes = [1, 0, 3, 2]; });
  assert.equal(b.phase, 'reveal'); assert.equal(b.winner, 'imp'); assert.equal(b.reason, 'escaped'); assert.equal(b.tie, true);
  a.guesses = {}; a.accused.forEach((s) => (a.guesses[s] = { w: 'nada', ok: false })); Imp.tick(a, 200);
  assert.equal(a.phase, 'reveal'); assert.equal(a.winner, 'crew');
});

test('impostor (mesa de amigos): dois jogadores + bots jogam uma partida completa, sem fugas de informação', async () => {
  const a = await player('Ana' + process.pid), b = await player('Bia' + process.pid);
  const bal0 = a.balance;
  a.send({ t: 'friends', games: ['impostor'], seats: 5, impostors: 2, hints: false, talk: 60, level: 'normal' });
  await a.until(() => a.room?.room.friends && a.room.room.code);
  const rm = a.room.room; assert.equal(rm.seats, 5); assert.equal(rm.imp.k, 2); assert.equal(rm.imp.hints, false); assert.equal(rm.game, 'impostor');
  b.send({ t: 'code', code: rm.code }); await b.until(() => b.room?.room.filled === 2);
  b.send({ t: 'fstart' }); await wait(100); assert.equal(b.errors.includes('E_NOT_HOST'), true);
  a.send({ t: 'fstart' });
  await a.until(() => a.room.room.status === 'playing' && a.room.game?.game === 'impostor', 8000);
  await b.until(() => b.room?.game?.game === 'impostor', 8000);
  // ve so o proprio papel
  const ga = a.room.game, gb = b.room.game;
  for (const g of [ga, gb]) { assert.equal(g.k, 2); assert.equal(g.phase, 'clues'); assert.equal('reveal' in g, false); assert.equal(g.role === 'imp' ? g.word === null : typeof g.word === 'string', true); }
  // joga: pistas, vota, e espera pelo fim
  const clue = (c) => { const g = c.room.game; if (g.phase === 'clues' && g.turn === g.you) c.send({ t: 'act', a: { t: 'clue', w: 'dica' + g.clues.length } }); };
  const voter = (c) => { const g = c.room.game; if (g.phase === 'vote' && g.mine == null) c.send({ t: 'act', a: { t: 'vote', seat: (g.you + 1) % g.n } }); if (g.phase === 'talk' && !g.ready.includes(g.you)) c.send({ t: 'act', a: { t: 'ready' } }); if (g.phase === 'guess' && g.canGuess) c.send({ t: 'act', a: { t: 'guess', w: 'qualquer' } }); };
  const iv = setInterval(() => { for (const c of [a, b]) { clue(c); voter(c); } }, 60);
  try { await a.until(() => a.room.room.status === 'finished' && a.room.result, 40000); } finally { clearInterval(iv); }
  const r = a.room.result; assert.equal(r.practice, true); assert.equal(r.summary.k.startsWith('sum.imp.'), true);
  assert.equal(r.summary.imps.length, 2); assert.equal(r.payouts.every((x) => x === 0), true);          // gratis: nada de fichas
  assert.equal(a.balance, bal0);
});

test('impostor (treino com bots): arranca sozinho e conclui', async () => {
  const a = await player('Cris' + process.pid);
  a.send({ t: 'practice', game: 'impostor', level: 'easy' });
  await a.until(() => a.room?.room.practice && a.room.room.seats === 5);
  assert.equal(a.room.room.imp.k, 1);
  await a.until(() => a.room.game?.game === 'impostor', 8000);
  const iv = setInterval(() => { const g = a.room.game; if (!g) return; if (g.phase === 'clues' && g.turn === g.you) a.send({ t: 'act', a: { t: 'clue', w: 'pista' + g.clues.length } }); if (g.phase === 'talk' && !g.ready.includes(g.you)) a.send({ t: 'act', a: { t: 'ready' } }); if (g.phase === 'vote' && g.mine == null) a.send({ t: 'act', a: { t: 'vote', seat: (g.you + 1) % g.n } }); if (g.phase === 'guess' && g.canGuess) a.send({ t: 'act', a: { t: 'guess', w: 'x' } }); }, 60);
  try { await a.until(() => a.room.room.status === 'finished', 40000); } finally { clearInterval(iv); }
  assert.equal(a.room.result.summary.k.startsWith('sum.imp.'), true);
});
