import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { criarServidor } from '../server.js';

const srv = criarServidor();
await new Promise((r) => srv.listen(0, r));
const porta = srv.address().port;
const abertos = [];
after(() => { abertos.forEach((w) => w.terminate()); srv.close(); });

async function cliente() {
  const ws = new WebSocket(`ws://localhost:${porta}/ws`);
  abertos.push(ws);
  const c = { ws, sala: null, erro: null, enviar: (m) => ws.send(JSON.stringify(m)) };
  ws.on('message', (b) => { const m = JSON.parse(b); if (m.t === 'sala') c.sala = m.sala; else c.erro = m.msg; });
  await new Promise((r) => ws.on('open', r));
  return c;
}
async function ate(f) {
  for (let i = 0; i < 200; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 10)); }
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

test('não serve ficheiros fora da pasta pública', async () => {
  const r = await fetch(`http://localhost:${porta}/..%2fserver.js`);
  assert.notEqual(r.status, 200);
});
