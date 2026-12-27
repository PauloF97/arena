import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';
import { premios } from '../public/grupo.js';
import { PACKS, ITENS } from '../public/catalogo.js';
import { entregarPack, estado } from '../economia.js';
import { CARTAS } from '../public/grupo-cartas.js';
import { GRUPO_PREMIUM } from '../grupo-premium.js';

const srv = criarServidor();
await new Promise((r) => srv.listen(0, r));
after(() => { srv.close(); srv.closeAllConnections(); });
const api = async (op, corpo = {}) => (await fetch(`http://localhost:${srv.address().port}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();

test('prémios: quem leva mais votos é a estrela e os empates contam para todos', () => {
  const r = premios(['Ana', 'Rui', 'Eva'], [{ pergunta: 'a', votos: [2, 1, 0] }, { pergunta: 'b', votos: [3, 0, 0] }, { pergunta: 'c', votos: [0, 1, 1] }]);
  assert.equal(r[0].nome, 'Ana');
  assert.equal(r[0].titulo, 'Estrela do grupo');
  assert.deepEqual(r.find((x) => x.nome === 'Rui').ganhas, ['c']);
  assert.equal(r.find((x) => x.nome === 'Eva').titulo, 'Discrição total');
});

test('baralhos: ids únicos, os trancados batem certo e não há nada +18', async () => {
  const todos = [...CARTAS, ...GRUPO_PREMIUM];
  assert.equal(new Set(todos.map((b) => b.id)).size, todos.length);
  for (const b of todos) assert.ok(b.palavras.length >= 20 && b.palavras.every((c) => c && !c.endsWith('?')), b.id);
  const criar = async (email, nasc) => (await api('registar', { nome: 'x', email, pass: 'segredo-123', consentimento: true, nasc })).sessao;
  const adulto = await api('palavras', { sessao: await criar('a@exemplo.pt', '1990-01-01') });
  const menor = await api('palavras', { sessao: await criar('m@exemplo.pt', '2012-01-01') });
  assert.deepEqual(adulto.testa.map((b) => b.id), []);
  assert.deepEqual(menor.testa, []);
  // nada +18 aparece trancado nem à venda
  assert.ok([...adulto.trancados, ...menor.trancados].every((b) => b.pack === 'palavras' && !b.id.includes('18')));
  assert.equal(adulto.trancados.length, menor.trancados.length);
  assert.ok(menor.trancados.some((b) => b.pack === 'palavras'));
});

test('nada +18 à venda, e o Pack Tudo desbloqueia tudo o que há', () => {
  assert.ok(PACKS.every((p) => !/\+18|filtros|adult/i.test(p.nome + p.lema)));
  const d = {};
  entregarPack(d, { sessao: 's1', pack: 'tudo', valor: 999 });
  assert.equal(d.inv.length, ITENS.length);
  assert.equal(d.cats.length, 12);
  d.inv = []; d.cats = [];
  assert.equal(estado(d).inv.length, 0, 'entrega uma vez: nada é acrescentado depois');
});
