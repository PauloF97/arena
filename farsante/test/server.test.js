import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { criarServidor } from '../server.js';

const srv = criarServidor();
await new Promise((r) => srv.listen(0, r));
const porta = srv.address().port;
const abertos = [];
after(() => { abertos.forEach((w) => w.terminate()); srv.close(); });

// um «telemóvel»: pede por HTTP, um de cada vez, e escuta o seu canal como o Realtime
async function cliente() {
  const c = { ws: null, sala: null, erro: null, riscos: [], chave: null, codigo: null, n: -1, fila: Promise.resolve() };
  const tratar = (m) => {
    if (m.t === 'risco') return c.riscos.push(m);
    if (m.t !== 'sala' || m.n < c.n) return;
    c.n = m.n; c.sala = m.sala;
  };
  const pedir = async (corpo) => (await fetch(`http://localhost:${porta}/api/sala`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();
  c.enviar = (m) => (c.fila = c.fila.then(async () => {
    const entra = m.t === 'criar' || m.t === 'entrar';
    const r = await pedir(entra ? m : { ...m, codigo: c.codigo, chave: c.chave });
    if (r.erro) c.erro = r.erro;
    if (entra && r.chave) {
      Object.assign(c, { chave: r.chave, codigo: r.sala.codigo, n: -1 });
      const ws = new WebSocket(`ws://localhost:${porta}/realtime/v1/websocket`);
      abertos.push(ws); c.ws = ws;
      ws.on('message', (b) => { const x = JSON.parse(b); if (x.event === 'broadcast') tratar(x.payload.payload); });
      await new Promise((ok) => ws.on('open', ok));
      await new Promise((ok) => { ws.once('message', ok); ws.send(JSON.stringify({ topic: `realtime:${r.chave}`, event: 'phx_join', payload: {}, ref: '1' })); });
      // o que aconteceu antes de haver canal
      const e = await pedir({ t: 'vivo', codigo: c.codigo, chave: c.chave });
      tratar({ t: 'sala', n: e.n, sala: e.sala });
    }
    if (r.sala) tratar({ t: 'sala', n: r.n, sala: r.sala });
  }));
  c.fechar = () => c.enviar({ t: 'ausente' });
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
  // descoberto: última hipótese antes de revelar, sem a palavra à vista
  await ate(() => todos.every((x) => x.sala.fase === 'ultima'));
  assert.deepEqual(a.sala.descobertos, [alvo]);
  assert.equal(imps[0].sala.resultado, undefined);
  const inocente = todos.find((x) => x !== imps[0]);
  imps[0].enviar({ t: 'adivinhar', texto: inocente.sala.papel.palavra });
  await ate(() => todos.every((x) => x.sala.fase === 'fim'));
  assert.equal(a.sala.resultado.ultima.certo, true);
  assert.deepEqual(a.sala.resultado.impostores, [alvo]);
  assert.deepEqual(a.sala.jogadores.map((j) => j.pontos), [1, 1, 1]);
  assert.equal(a.sala.resultado.votos.length, 3);
  // o placar soma e o anfitrião pode zerá-lo
  a.enviar({ t: 'zerar' });
  await ate(() => a.sala.jogadores.every((j) => j.pontos === 0));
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

  cs[2].fechar();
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
  await ate(() => cs[outro].riscos.length === 1);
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

test('não serve ficheiros fora da pasta pública', async () => {
  const r = await fetch(`http://localhost:${porta}/..%2fserver.js`);
  assert.notEqual(r.status, 200);
});
