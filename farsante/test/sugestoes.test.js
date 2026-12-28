import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarContas, emMemoria } from '../contas.js';
import { PRIVACIDADE } from '../privacidade.js';

test('uma sugestão chega ao painel, tem limite e pode ser arquivada', async () => {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false, enviar: async () => {} });
  const api = (op, corpo) => contas.executar(op, corpo, 'ip');
  const criar = async (nome) => (await api('registar', { nome, email: `${nome.toLowerCase()}@exemplo.pt`, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' })).sessao;
  const chefe = await criar('Chefe'), ana = await criar('Ana');
  const dono = await armazem.porEmail('chefe@exemplo.pt');
  await armazem.gravarDados(dono.id, { ...dono.dados, emailOk: true }, dono.versao);
  assert.ok((await api('sugestao', { sessao: ana, texto: 'oi' })).erro);
  for (let i = 0; i < 5; i++) assert.deepEqual(await api('sugestao', { sessao: ana, tipo: 'problema', texto: `ideia número ${i}` }), { ok: true });
  assert.ok((await api('sugestao', { sessao: ana, texto: 'mais uma ideia' })).erro);
  assert.ok((await api('admin', { sessao: ana, acao: 'sugestoes' })).erro);
  const { lista } = await api('admin', { sessao: chefe, acao: 'sugestoes' });
  assert.equal(lista.length, 5);
  assert.equal(lista[0].nome, 'Ana');
  const depois = await api('admin', { sessao: chefe, acao: 'arquivarsugestao', id: lista[0].conta, sugestao: lista[0].id });
  assert.equal(depois.lista.length, 4);
  // os avisos ao dono só chegam se o tipo existir nas escolhas de notificações
  assert.equal(PRIVACIDADE.n_admin, true);
});
