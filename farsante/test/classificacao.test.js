import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { subirNaClassificacao } from '../carrinha.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');

test('o nível na classificação não salta logo para o topo', () => {
  const agora = Date.parse('2030-01-01T00:00:00Z'), criado = new Date(agora - 60_000).toISOString();
  const r = subirNaClassificacao(undefined, { max: 900, e: '3'.repeat(899) }, criado, agora);
  assert.equal(r.n, 10);
  assert.equal(r.e, 27);
  assert.equal(subirNaClassificacao(r, { max: 900, e: '' }, criado, agora + 150_000).n, 25);
  assert.equal(subirNaClassificacao(r, { max: 3, e: '' }, criado, agora + 150_000).n, 10);   // nunca desce
});

test('mundo e país: quem se esconde, foi tirado ou bloqueado não aparece', async () => {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false });
  const entrar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 0, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, admEm: { [sha(sessao)]: Date.now() } }, 0);
    return { sessao, id: c.id };
  };
  const chefe = await entrar('Chefe', 'chefe@exemplo.pt'), rui = await entrar('Rui', 'rui@exemplo.pt'), ana = await entrar('Ana', 'ana@exemplo.pt');
  const admin = (acao, dados) => contas.executar('admin', { sessao: chefe.sessao, acao, ...dados }, '1');
  await admin('guardarcarrinha', { modo: 'todos' });
  const jogar = (q, dados) => contas.executar('carrinha', { sessao: q.sessao, ...dados }, '1');
  const nomes = async (q, aba) => (await jogar(q, { aba })).ranking.lista.map((x) => x.nome);
  await jogar(rui, { regiao: 'PT', prog: { max: 4, e: '333' } });
  await jogar(ana, { regiao: 'BR', prog: { max: 3, e: '33' } });
  assert.deepEqual(await nomes(rui, 'mundo'), ['Rui', 'Ana']);
  assert.deepEqual(await nomes(rui, 'pais'), ['Rui']);
  await jogar(ana, { meuPais: 'PT', regiao: 'BR' });
  assert.deepEqual(await nomes(rui, 'pais'), ['Rui', 'Ana']);
  await jogar(ana, { ocultar: true });
  assert.deepEqual(await nomes(rui, 'mundo'), ['Rui']);
  await jogar(ana, { ocultar: false });
  await admin('tirarClassificacao', { id: ana.id, fora: true });
  assert.deepEqual(await nomes(rui, 'mundo'), ['Rui']);
  await admin('tirarClassificacao', { id: ana.id, fora: false });
  const codigoAna = (await jogar(rui, { aba: 'mundo' })).ranking.lista[1].codigo;
  assert.ok(!(await contas.executar('bloquear', { sessao: rui.sessao, codigo: codigoAna }, '1')).erro);
  assert.deepEqual(await nomes(rui, 'mundo'), ['Rui']);
  assert.deepEqual(await nomes(ana, 'mundo'), ['Ana']);
});
