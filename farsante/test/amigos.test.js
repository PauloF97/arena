import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarContas, emMemoria } from '../contas.js';
import { pontuar, classificacao } from '../public/noite.js';

const email = { ligado: () => false, enviar: async () => {} };
function montar() {
  const armazem = emMemoria(), contas = criarContas(armazem, email);
  let n = 0;
  const api = (op, corpo) => contas.executar(op, corpo, `ip${n}`);
  const criar = async (nome, extra = {}) => { n++; const r = await api('registar', { nome, email: `${nome}@exemplo.pt`, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01', ...extra }); return { sessao: r.sessao, codigo: r.conta.codigo, id: (await armazem.porEmail(`${nome}@exemplo.pt`)).id }; };
  return { armazem, contas, api, criar };
}

test('amigos: pedir, aceitar, remover, e o email nunca passa', async () => {
  const { api, criar } = montar(), ana = await criar('ana'), rui = await criar('rui');
  assert.ok((await api('amigopedir', { sessao: ana.sessao, codigo: ana.codigo })).erro);
  assert.ok((await api('amigopedir', { sessao: ana.sessao, codigo: 'ZZZZ' })).erro);
  assert.equal((await api('amigopedir', { sessao: ana.sessao, codigo: rui.codigo })).aviso, 'Pedido enviado.');
  const v = await api('amigos', { sessao: rui.sessao });
  assert.deepEqual(v.pedidos.map((p) => p.nome), ['ana']);
  assert.ok(!JSON.stringify(v.pedidos).includes('@'));
  assert.deepEqual((await api('amigoresponder', { sessao: rui.sessao, codigo: ana.codigo, aceito: true })).amigos.map((p) => p.nome), ['ana']);
  assert.deepEqual((await api('amigos', { sessao: ana.sessao })).amigos.map((p) => p.nome), ['rui']);
  assert.ok((await api('amigopedir', { sessao: ana.sessao, codigo: rui.codigo })).erro);
  assert.equal((await api('amigoremover', { sessao: ana.sessao, codigo: rui.codigo })).amigos.length, 0);
  assert.equal((await api('amigos', { sessao: rui.sessao })).amigos.length, 0);
});

test('convite para sala: só de amigos e só para a sala onde se está', async () => {
  const { armazem, api, criar } = montar(), ana = await criar('ana'), rui = await criar('rui');
  await armazem.salaCriar('1234', { jogadores: [{ conta: ana.id }] });
  assert.ok((await api('convitesala', { sessao: ana.sessao, codigo: rui.codigo, sala: '1234' })).erro);
  await api('amigopedir', { sessao: ana.sessao, codigo: rui.codigo });
  await api('amigopedir', { sessao: rui.sessao, codigo: ana.codigo });
  assert.ok((await api('convitesala', { sessao: ana.sessao, codigo: rui.codigo, sala: '9999' })).erro);
  assert.ok((await api('convitesala', { sessao: rui.sessao, codigo: ana.codigo, sala: '1234' })).erro);
  assert.ok((await api('convitesala', { sessao: ana.sessao, codigo: rui.codigo, sala: '1234' })).ok);
  const v = await api('amigos', { sessao: rui.sessao });
  assert.deepEqual(v.convites, [{ de: ana.codigo, nome: 'ana', sala: '1234' }]);
  assert.equal(v.conta.nConvites, 1);
  await api('convitefechar', { sessao: rui.sessao, de: ana.codigo });
  assert.equal((await api('amigos', { sessao: rui.sessao })).convites.length, 0);
});

test('trazer um amigo: o prémio só vem quando joga, uma vez, e com limite por dia', async () => {
  const { armazem, api, criar } = montar(), chefe = await criar('chefe');
  const caixas = async (id) => (await armazem.porId(id)).dados.caixas ?? { bronze: 0, prata: 0, ouro: 0 };
  const novos = [];
  for (const nome of ['um', 'dois', 'tres']) novos.push(await criar(nome, { convite: chefe.codigo }));
  assert.equal((await caixas(chefe.id)).prata, 0);
  const r = await api('ronda', { sessao: novos[0].sessao, vitoria: false, jogo: 'testa' });
  assert.ok(r.premio.caixas.includes('bronze'));
  assert.equal((await caixas(chefe.id)).prata, 1);
  assert.deepEqual((await api('amigos', { sessao: chefe.sessao })).amigos.map((a) => a.nome), ['um']);
  // a segunda ronda não volta a dar; e por dia só contam 2
  await armazem.porId(novos[0].id);
  for (const p of novos.slice(1)) await api('ronda', { sessao: p.sessao, vitoria: true, jogo: 'testa' });
  assert.equal((await caixas(chefe.id)).prata, 2);
  assert.equal((await armazem.porId(chefe.id)).dados.trazidos, 3);
  // um código que não existe não estraga o registo
  assert.ok((await criar('quatro', { convite: 'FFFFFFFF' })).sessao);
});

test('noite de jogos: 3, 2 e 1 pontos, com empates, e zero não pontua', () => {
  assert.deepEqual(pontuar([10, 5, 3, 1]), [3, 2, 1, 0]);
  assert.deepEqual(pontuar([4, 4, 2]), [3, 3, 1]);
  assert.deepEqual(pontuar([0, 0, 1]), [0, 0, 3]);
  assert.deepEqual(classificacao(['A', 'B', 'C'], [2, 5, 2]).map((p) => [p.nome, p.lugar]), [['B', 1], ['A', 2], ['C', 2]]);
});

test('todos os pedidos têm nomes que o servidor encaminha (só minúsculas)', () => {
  const contas = criarContas(emMemoria(), email);
  for (const op of ['amigos', 'amigopedir', 'amigoresponder', 'amigoremover', 'convitesala', 'convitefechar', 'amigoligacao']) assert.ok(contas.existe(op) && /^[a-z]+$/.test(op), op);
});
