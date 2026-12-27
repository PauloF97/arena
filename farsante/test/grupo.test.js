import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';
import { premios } from '../public/grupo.js';
import { conteudoDoPack } from '../public/catalogo.js';
import { entregarPack } from '../economia.js';
import { CARTAS } from '../public/grupo-cartas.js';
import { GRUPO_PREMIUM } from '../grupo-premium.js';
import { GRUPO_ADULTOS } from '../grupo-adultos.js';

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

test('baralhos: ids únicos, os trancados batem certo e os +18 só vão para adultos', async () => {
  const todos = [...CARTAS, ...GRUPO_PREMIUM, ...GRUPO_ADULTOS];
  assert.equal(new Set(todos.map((b) => b.id)).size, todos.length);
  for (const b of todos) assert.ok(b.palavras.length >= 20 && b.palavras.every((c) => c && !c.endsWith('?')), b.id);
  const criar = async (email, nasc) => (await api('registar', { nome: 'x', email, pass: 'segredo-123', consentimento: true, nasc })).sessao;
  const adulto = await api('palavras', { sessao: await criar('a@exemplo.pt', '1990-01-01') });
  const menor = await api('palavras', { sessao: await criar('m@exemplo.pt', '2012-01-01') });
  assert.deepEqual(adulto.testa.map((b) => b.id), ['t-18', 'n-18', 'p-18']);
  assert.deepEqual(menor.testa, []);
  // o Sem filtros aparece trancado aos adultos e nem isso aos menores
  assert.ok(adulto.trancados.some((b) => b.id === 'n-18x' && b.pack === 'picante'));
  assert.ok(!menor.trancados.some((b) => b.pack === 'picante'));
  assert.ok(menor.trancados.some((b) => b.pack === 'palavras'));
});

test('pack +18: abre os Sem filtros a adultos e não a menores', async () => {
  const d = {};
  entregarPack(d, { sessao: 's1', pack: 'tudo', valor: 599 });
  assert.equal(d.picante, true);
  assert.equal(d.cats.length, 12);
  assert.equal(conteudoDoPack('palavras').picante, false);
});
