// Farsante dentro da Arena: salas multidispositivo em /farsante/ws e ficheiros em /farsante/.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import WebSocket from 'ws';

const porta = 3700 + Math.floor(Math.random() * 300);
const DATA = path.join(os.tmpdir(), `arena-farsante-${process.pid}.json`);
let proc;
const abertos = [];

before(async () => {
  fs.writeFileSync(DATA, JSON.stringify({ users: [], house: {} }));
  proc = spawn('node', ['src/server.js'], { env: { ...process.env, PORT: String(porta), FAST: '1', DATA_FILE: DATA, ADMIN_EMAILS: 'admin@exemplo.pt' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res, rej) => { proc.stdout.on('data', (d) => String(d).includes('a correr') && res()); setTimeout(() => rej(new Error('server timeout')), 5000); });
});
after(() => { abertos.forEach((w) => w.terminate()); proc.kill(); fs.rmSync(DATA, { force: true }); });

async function cliente() {
  const ws = new WebSocket(`ws://localhost:${porta}/farsante/ws`);
  abertos.push(ws);
  const c = { ws, sala: null, erro: null, enviar: (m) => ws.send(JSON.stringify(m)) };
  ws.on('message', (b) => { const m = JSON.parse(b); if (m.t === 'sala') c.sala = m.sala; else c.erro = m.msg; });
  await new Promise((r) => ws.on('open', r));
  return c;
}
async function ate(f) {
  for (let i = 0; i < 300; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 10)); }
  throw new Error('não aconteceu a tempo');
}

test('ronda completa em três telemóveis', async () => {
  const [a, b, c] = [await cliente(), await cliente(), await cliente()];
  a.enviar({ t: 'criar', nome: 'Ana', id: 'id-aaaaaaaa' });
  await ate(() => a.sala);
  const codigo = a.sala.codigo;
  b.enviar({ t: 'entrar', codigo, nome: 'Bruno', id: 'id-bbbbbbbb' });
  await ate(() => b.sala);
  a.enviar({ t: 'comecar' });
  await ate(() => a.erro);
  c.enviar({ t: 'entrar', codigo, nome: 'ana', id: 'id-cccccccc' });
  await ate(() => c.erro);
  c.enviar({ t: 'entrar', codigo, nome: 'Carla', id: 'id-cccccccc' });
  await ate(() => a.sala.jogadores.length === 3);

  const todos = [a, b, c];
  b.enviar({ t: 'comecar' }); // só o anfitrião pode
  a.enviar({ t: 'comecar' });
  await ate(() => todos.every((x) => x.sala.fase === 'papel'));
  const imps = todos.filter((x) => x.sala.papel.impostor);
  assert.equal(imps.length, 1);
  assert.ok(!('palavra' in imps[0].sala.papel));
  assert.equal(imps[0].sala.resultado, undefined);

  todos.forEach((x) => x.enviar({ t: 'pronto' }));
  await ate(() => a.sala.fase === 'conversa');
  a.enviar({ t: 'avancar' });
  await ate(() => todos.every((x) => x.sala.fase === 'voto'));
  const alvo = imps[0].sala.eu;
  todos.forEach((x) => x.enviar({ t: 'voto', escolhas: [x === imps[0] ? (alvo + 1) % 3 : alvo] }));
  await ate(() => a.sala.fase === 'fim');
  assert.equal(a.sala.resultado.apanhados, true);
  assert.deepEqual(a.sala.resultado.impostores, [alvo]);
});

test('respostas ficam escondidas até todos entregarem, e quem cai pode voltar', async () => {
  const cs = [await cliente(), await cliente(), await cliente()];
  cs[0].enviar({ t: 'criar', nome: 'A', id: 'id-11111111', cfg: { modo: 'perguntas' } });
  await ate(() => cs[0].sala);
  const codigo = cs[0].sala.codigo;
  cs[1].enviar({ t: 'entrar', codigo, nome: 'B', id: 'id-22222222' });
  cs[2].enviar({ t: 'entrar', codigo, nome: 'C', id: 'id-33333333' });
  await ate(() => cs[0].sala.jogadores.length === 3);
  cs[0].enviar({ t: 'comecar' });
  await ate(() => cs.every((x) => x.sala?.fase === 'papel'));
  cs[0].enviar({ t: 'pronto', entrega: 'sete' });
  await ate(() => cs[1].sala.jogadores[0].pronto);
  assert.equal(cs[1].sala.respostas, undefined);

  cs[2].ws.close();
  await ate(() => !cs[0].sala.jogadores[2].ligado);
  const volta = await cliente();
  volta.enviar({ t: 'entrar', codigo, nome: 'C', id: 'id-33333333' });
  await ate(() => volta.sala?.fase === 'papel');
  cs[1].enviar({ t: 'pronto', entrega: 'oito' });
  volta.enviar({ t: 'pronto', entrega: 'nove' });
  await ate(() => cs[0].sala.fase === 'conversa');
  assert.deepEqual(cs[0].sala.respostas, ['sete', 'oito', 'nove']);
});

test('desenho por turnos na mesma tela e palpite do impostor', async () => {
  const cs = [await cliente(), await cliente(), await cliente()];
  const riscos = [[], [], []];
  cs.forEach((c, i) => c.ws.on('message', (b) => { const m = JSON.parse(b); if (m.t === 'risco') riscos[i].push(m); }));
  cs[0].enviar({ t: 'criar', nome: 'A', id: 'id-44444444', cfg: { modo: 'desenho' } });
  await ate(() => cs[0].sala);
  cs[1].enviar({ t: 'entrar', codigo: cs[0].sala.codigo, nome: 'B', id: 'id-55555555' });
  cs[2].enviar({ t: 'entrar', codigo: cs[0].sala.codigo, nome: 'C', id: 'id-66666666' });
  await ate(() => cs[0].sala.jogadores.length === 3);
  cs[0].enviar({ t: 'comecar' });
  await ate(() => cs.every((x) => x.sala?.fase === 'papel'));
  cs.forEach((x) => x.enviar({ t: 'pronto' }));
  await ate(() => cs.every((x) => x.sala.fase === 'desenho'));

  const vez = cs[0].sala.vez, outro = (vez + 1) % 3;
  cs[outro].enviar({ t: 'risco', novo: true, pts: [[1, 1]] }); // fora da vez: ignorado
  cs[vez].enviar({ t: 'risco', novo: true, pts: [[10, 10], [20, 20]] });
  await ate(() => riscos[outro].length === 1);
  cs[vez].enviar({ t: 'feito' });
  await ate(() => cs[0].sala.turno === 1);
  assert.equal(cs[0].sala.riscos.length, 1);

  const imp = cs.find((x) => x.sala.papel.impostor), crew = cs.find((x) => !x.sala.papel.impostor);
  crew.enviar({ t: 'adivinhar', texto: crew.sala.papel.palavra }); // só o impostor
  imp.enviar({ t: 'adivinhar', texto: crew.sala.papel.palavra.toUpperCase() });
  await ate(() => cs.every((x) => x.sala.fase === 'fim'));
  assert.equal(cs[0].sala.resultado.palpite.certo, true);
  assert.equal(cs[0].sala.resultado.apanhados, false);
});

test('a página do Farsante e o caminho antigo', async () => {
  const r = await fetch(`http://localhost:${porta}/farsante/`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<title>Farsante<\/title>/);
  const j = await fetch(`http://localhost:${porta}/farsante/game.js`);
  assert.equal(j.status, 200);
  const f = await fetch(`http://localhost:${porta}/farsante/fonts/fredoka-latin-600-normal.woff2`);
  assert.equal(f.headers.get('content-type'), 'font/woff2');
  const red = await fetch(`http://localhost:${porta}/farsante`, { redirect: 'manual' });
  assert.equal(red.status, 301);
  assert.equal(red.headers.get('location'), '/farsante/');
});

test('o websocket da Arena continua a funcionar e outros caminhos são recusados', async () => {
  const arena = new WebSocket(`ws://localhost:${porta}/ws`); abertos.push(arena);
  const m = await new Promise((res, rej) => { arena.on('open', () => arena.send(JSON.stringify({ t: 'hello', name: 'Teste', token: '' }))); arena.on('message', (b) => res(JSON.parse(b))); arena.on('error', rej); });
  assert.ok(m.t);
  const mau = new WebSocket(`ws://localhost:${porta}/farsante/outro`); abertos.push(mau);
  await new Promise((res) => { mau.on('error', res); mau.on('close', res); });
  assert.notEqual(mau.readyState, WebSocket.OPEN);
});

test('não serve ficheiros fora da pasta pública', async () => {
  const r = await fetch(`http://localhost:${porta}/farsante/..%2f..%2fsrc%2fserver.js`);
  assert.notEqual(r.status, 200);
});
