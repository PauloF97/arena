import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { idade } from '../idade.js';
import { criarServidor } from '../server.js';

const srv = criarServidor();
await new Promise((r) => srv.listen(0, r));
after(() => { srv.close(); srv.closeAllConnections(); });
const api = async (op, corpo) => (await fetch(`http://localhost:${srv.address().port}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();
const nascidoHa = (anos, dias = 0) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - anos); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };

test('idade certa no dia de anos e datas impossíveis', () => {
  const agora = Date.parse('2026-12-27T12:00:00Z');
  assert.equal(idade('2008-12-27', agora), 18);
  assert.equal(idade('2008-12-28', agora), 17);
  for (const mau of ['', '2008-02-30', '2030-01-01', '1800-01-01', 'ontem', undefined]) assert.equal(idade(mau, agora), null);
});

test('o +18 só existe se for ligado no painel, e só para maiores', async () => {
  const criar = (email, nasc) => api('registar', { nome: 'X', email, pass: 'segredo-123', consentimento: true, nasc });
  const baralhos = async (sessao) => (await api('palavras', { sessao })).testa.map((b) => b.id);
  assert.ok((await criar('sem@exemplo.pt')).erro);
  assert.ok((await criar('novo@exemplo.pt', nascidoHa(12))).erro);
  const menor = await criar('menor@exemplo.pt', nascidoHa(18, 2));
  const maior = await criar('maior@exemplo.pt', nascidoHa(18));
  assert.equal(menor.conta.adulto, false);
  assert.equal(maior.conta.adulto, true);
  assert.deepEqual(await baralhos(menor.sessao), []);
  assert.deepEqual(await baralhos(maior.sessao), [], 'desligado por defeito');
  await srv.gestao.gravar((c) => { c.adultos = true; });
  assert.deepEqual(await baralhos(maior.sessao), ['t-18', 'n-18', 'p-18']);
  await srv.gestao.gravar((c) => { c.semFiltros = true; });
  assert.deepEqual((await baralhos(maior.sessao)).sort(), ['n-18', 'n-18x', 'p-18', 'p-18x', 't-18', 't-18x']);
  assert.deepEqual(await baralhos(menor.sessao), []);
  assert.ok((await api('nascimento', { sessao: menor.sessao, nasc: '1980-01-01' })).erro, 'a data não se muda');
});
