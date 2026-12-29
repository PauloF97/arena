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
    await armazem.gravarDados(c.id, { emailOk: true, admEm: { [sha(sessao)]: Date.now() } }, 0);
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

test('encomenda: o aviso da Stripe regista uma vez; o reembolso marca como devolvida', async () => {
  const { createHmac } = await import('node:crypto');
  process.env.JOGATANA_STRIPE_WEBHOOK = 'segredo';
  process.env.JOGATANA_STRIPE_KEY = 'x';
  const { contas, admin, rui, op } = await montar();
  await admin('guardarfisica', { modo: 'todos' });
  const id = (await op('eu', rui)).conta && (await admin('jogadores', { q: 'rui@' })).contas[0].id;
  const s = { id: 'cs_test_12345678', mode: 'payment', payment_status: 'paid', client_reference_id: id, amount_total: 990, metadata: { app: 'jogatana', produto: 'p1', nome: 'Porta-chaves' } };
  const avisar = (type, object) => {
    const corpo = JSON.stringify({ type, data: { object } }), t = Math.floor(Date.now() / 1000);
    return contas.aviso(corpo, `t=${t},v1=${createHmac('sha256', 'segredo').update(`${t}.${corpo}`).digest('hex')}`);
  };
  assert.equal(await avisar('checkout.session.completed', s), 200);
  assert.equal(await avisar('checkout.session.completed', s), 200);
  let lista = (await admin('fisica')).encomendas;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].estado, 'por enviar');
  assert.equal((await admin('encomendaenviada', { id, ref: s.id })).encomendas[0].estado, 'enviada');

  const antes = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ data: [s] }), { status: 200 });
  try { assert.equal(await avisar('charge.refunded', { refunded: true, payment_intent: 'pi_12345678' }), 200); } finally { globalThis.fetch = antes; }
  assert.equal((await admin('fisica')).encomendas[0].estado, 'devolvida');
});
