import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { limparCodigo, novoCodigo, podeVer } from '../produtos.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');
async function montar() {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false });
  const entrar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 0, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true }, 0);
    return sessao;
  };
  const chefe = await entrar('Chefe', 'chefe@exemplo.pt'), rui = await entrar('Rui', 'rui@exemplo.pt');
  const admin = (acao, dados = {}) => contas.executar('admin', { sessao: chefe, acao, ...dados }, '1');
  return { contas, admin, chefe, rui, op: (nome, sessao, dados = {}) => contas.executar(nome, { sessao, ...dados }, '1') };
}

test('códigos: forma, limpeza e quem vê', () => {
  assert.match(novoCodigo(), /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(limparCodigo(' abcd efgh-jkmn '), 'ABCD-EFGH-JKMN');
  assert.equal(limparCodigo('curto'), null);
  assert.ok(!podeVer({}, true) && podeVer({ fisica: { modo: 'admin' } }, true) && !podeVer({ fisica: { modo: 'admin' } }, false) && podeVer({ fisica: { modo: 'todos' } }, false));
});

test('produtos: desligados ninguém vê; só o admin; depois todos. Cada código usa-se uma vez', async () => {
  const { admin, chefe, rui, op } = await montar();
  assert.ok((await op('produtos', chefe)).erro);
  await admin('guardarproduto', { id: '', nome: 'Porta-chaves', desc: '', preco: 500, item: 'b-pirata', ativo: true });
  const { novos } = await admin('gerarcodigos', { item: 'b-pirata', quantos: 2 });
  assert.equal(novos.length, 2);
  assert.ok((await op('resgatar', chefe, { codigo: novos[0] })).erro, 'desligado');

  await admin('guardarfisica', { modo: 'admin', portes: 300 });
  assert.equal((await op('produtos', chefe)).produtos.length, 1);
  assert.ok((await op('produtos', rui)).erro);
  assert.ok((await op('resgatar', rui, { codigo: novos[0] })).erro);

  await admin('guardarfisica', { modo: 'todos' });
  assert.equal((await op('produtos', rui)).portes, 300);
  const r = await op('resgatar', rui, { codigo: novos[0].toLowerCase().replaceAll('-', ' ') });
  assert.equal(r.item, 'b-pirata');
  assert.ok(r.conta.inv.includes('b-pirata') && r.conta.fixo.includes('b-pirata'));
  assert.match((await op('resgatar', chefe, { codigo: novos[0] })).erro, /já foi usado/);
  assert.match((await op('resgatar', rui, { codigo: novos[1] })).erro, /por usar/);
  assert.equal((await op('resgatar', chefe, { codigo: novos[1] })).item, 'b-pirata');
});
