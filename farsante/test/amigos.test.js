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

test('estado online, inventário do amigo e privacidade', async () => {
  const { armazem, api, criar } = montar(), ana = await criar('ana'), rui = await criar('rui'), zeca = await criar('zeca');
  await api('amigopedir', { sessao: ana.sessao, codigo: rui.codigo });
  await api('amigoresponder', { sessao: rui.sessao, codigo: ana.codigo, aceito: true });
  const c = await armazem.porId(rui.id);
  await armazem.gravarDados(rui.id, { ...c.dados, inv: ['b-rei', 'm-fogo'], troc: { 'b-rei': 2 }, fixo: ['m-fogo'] }, c.versao);
  const ver = async () => (await api('amigos', { sessao: ana.sessao })).amigos[0];
  assert.equal((await ver()).online, false);
  await api('presente', { sessao: rui.sessao });
  assert.equal((await ver()).online, true);
  let a = (await api('amigover', { sessao: ana.sessao, codigo: rui.codigo })).amigo;
  assert.deepEqual(a.itens, [{ id: 'b-rei', troc: 2 }, { id: 'm-fogo', troc: 0 }]);
  assert.ok(!('moedas' in a) && !JSON.stringify(a).includes('@'));
  // só amigos veem
  assert.ok((await api('amigover', { sessao: zeca.sessao, codigo: rui.codigo })).erro);
  const r = await api('definicoes', { sessao: rui.sessao, priv: { inventario: false, online: false, pedidos: false, soAmigos: true, admin: true, n_trocas: 'não' } });
  assert.deepEqual([r.conta.priv.inventario, r.conta.priv.n_trocas, 'admin' in r.conta.priv], [false, true, false]);
  a = (await api('amigover', { sessao: ana.sessao, codigo: rui.codigo })).amigo;
  assert.equal(a.itens, null);
  assert.deepEqual([(await ver()).online, (await ver()).ha], [false, null]);
  assert.match((await api('amigopedir', { sessao: zeca.sessao, codigo: rui.codigo })).erro, /não está a aceitar/);
  assert.match((await api('propor', { sessao: zeca.sessao, para: rui.codigo, dou: ['b-rei'], quero: ['m-fogo'] })).erro, /só aceita trocas de amigos/);
  assert.match((await api('propor', { sessao: ana.sessao, para: 'FFFFFFFF', dou: ['b-rei'], quero: ['m-fogo'] })).erro, /Não há ninguém/);
});

test('noite de jogos: pontos do Stop num só telemóvel', async () => {
  const { pontosStop } = await import('../public/noite.js');
  const r = [['Ana', 'Águia'], ['ana', 'Burro'], ['Rui', '']];
  assert.deepEqual(pontosStop(r, 'A'), [[5, 10], [5, 0], [0, 0]]);
  assert.deepEqual(pontosStop(r, 'A', new Set(['1:0'])), [[10, 10], [0, 0], [0, 0]]);
});

test('aviso de instalar: reconhece o iPhone e os navegadores de dentro de outras aplicações', async () => {
  const { eIPhone, dentroDeApp } = await import('../public/instalar.js');
  const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const insta = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0';
  assert.ok(eIPhone(safari) && eIPhone(insta) && !eIPhone('Mozilla/5.0 (Linux; Android 15) Chrome/130 Safari/537.36'));
  assert.ok(!dentroDeApp(safari) && dentroDeApp(insta));
});
