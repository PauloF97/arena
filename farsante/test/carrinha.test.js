import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { juntar, podeJogar , semFuturo } from '../carrinha.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');
async function montar() {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false });
  const ids = {};
  const entrar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 0, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, admEm: { [sha(sessao)]: Date.now() } }, 0);
    ids[nome] = c.id;
    return sessao;
  };
  const chefe = await entrar('Chefe', 'chefe@exemplo.pt'), rui = await entrar('Rui', 'rui@exemplo.pt');
  const admin = (acao, dados = {}) => contas.executar('admin', { sessao: chefe, acao, ...dados }, '1');
  return { armazem, contas, admin, chefe, rui, ids, carrinha: (sessao, dados = {}) => contas.executar('carrinha', { sessao, ...dados }, '1') };
}

test('quem pode jogar: ninguém, só o admin, os escolhidos ou todos', async () => {
  assert.ok(podeJogar({}, { email: 'a@b.pt' }, true) && !podeJogar({}, { email: 'a@b.pt' }, false), 'de origem é só para o admin');
  assert.ok(!podeJogar({ carrinha: { modo: 'alguns', emails: ['a@b.pt'] } }, { email: 'a@b.pt', dados: { ativar: {} } }, false), 'email por confirmar não conta');
  const { admin, chefe, rui, carrinha } = await montar();
  assert.ok((await carrinha(chefe)).classificacao);
  assert.ok((await carrinha(rui)).fechado);
  const r = await admin('guardarcarrinha', { modo: 'alguns', emails: ' RUI@exemplo.pt\nnao-e-email ' });
  assert.deepEqual(r.carrinha, { modo: 'alguns', emails: ['rui@exemplo.pt'] });
  assert.ok((await carrinha(rui)).classificacao);
  await admin('guardarcarrinha', { modo: 'off' });
  assert.ok((await carrinha(chefe)).fechado);
  await admin('guardarcarrinha', { modo: 'todos' });
  assert.ok((await carrinha(rui)).classificacao);
  assert.ok((await carrinha('nada')).erro);
});

test('o progresso junta-se sem perder níveis e a classificação é só entre amigos', async () => {
  const j = juntar({ max: 4, e: '331', t: 5, ajudas: { heli: 1 } }, { max: 2, e: '1', t: 1, ajudas: { heli: 9 } });
  assert.equal(j.max, 4); assert.equal(j.e, '331'); assert.equal(j.ajudas.heli, 1);
  assert.equal(juntar(null, { max: 900, e: '3' }).max, 2, 'não se salta para um nível sem ter passado os outros');
  assert.equal(juntar(null, { e: 'abc', max: 'x' }).max, 1);

  const { armazem, admin, chefe, rui, ids, carrinha } = await montar();
  await admin('guardarcarrinha', { modo: 'todos' });
  await carrinha(rui, { prog: { max: 5, e: '3333', t: 1 }, ganhou: true });
  assert.equal((await carrinha(chefe)).classificacao.length, 1, 'quem não é amigo não aparece');
  const c = await armazem.porId(ids.Chefe);
  await armazem.gravarDados(ids.Chefe, { ...c.dados, amigos: [ids.Rui] }, c.versao);
  const lista = (await carrinha(chefe, { prog: { max: 2, e: '2', t: 1 } })).classificacao;
  assert.deepEqual(lista.map((x) => [x.nome, x.nivel, x.estrelas, x.eu]), [['Rui', 5, 12, false], ['Chefe', 2, 2, true]]);
  assert.ok(!('email' in lista[0]));
  assert.equal((await carrinha(chefe)).prog.max, 2, 'o progresso ficou guardado na conta');
});

test('ajudas compradas: entram uma vez, gastam-se no servidor e saem com o reembolso', async () => {
  const eco = await import('../economia.js');
  const d = {};
  const compra = { sessao: 'cs_teste_1', pack: 'ajudas-5', valor: 199 };
  assert.ok(eco.entregarPack(d, compra));
  assert.ok(!eco.entregarPack(d, compra), 'a mesma sessão só conta uma vez');
  assert.deepEqual(d.compradas, { desfazer: 5, ordenar: 5, heli: 5, remix: 5 });
  assert.deepEqual(eco.retirarPack(d, compra), { valor: 199 });
  assert.deepEqual(d.compradas, { desfazer: 0, ordenar: 0, heli: 0, remix: 0 });
  assert.equal(eco.retirarPack(d, compra), null);
  const e = {};
  eco.retirarPack(e, compra);
  assert.ok(!eco.entregarPack(e, compra) && !e.compradas?.heli, 'reembolso antes da entrega: não entrega');

  const { armazem, chefe, ids, carrinha } = await montar();
  let r = await carrinha(chefe, { usadas: { heli: 2 }, compradas: { heli: 99 } });
  assert.equal(r.saldo.usadas.heli, 2);
  assert.equal(r.saldo.compradas.heli, 0, 'o telemóvel não dá ajudas a si próprio');
  r = await carrinha(chefe, { usadas: { heli: 1 } });
  assert.equal(r.saldo.usadas.heli, 2, 'o gasto não volta atrás');
  assert.ok((await armazem.porId(ids.Chefe)).dados.usadas);
});

test('comprar ajudas: a Stripe recebe o preço certo e o aviso assinado entrega-as uma vez', async () => {
  const { createHmac } = await import('node:crypto');
  const chaves = { JOGATANA_STRIPE_KEY: 'sk_teste', JOGATANA_STRIPE_WEBHOOK: 'whsec_teste', JOGATANA_VENDEDOR: 'V', JOGATANA_CONTACTO: 'v@exemplo.pt' };
  Object.assign(process.env, chaves);
  const original = globalThis.fetch;
  let enviado;
  globalThis.fetch = async (_url, o) => { enviado = new URLSearchParams(o.body); return new Response(JSON.stringify({ url: 'https://checkout.stripe.test/x' })); };
  try {
    const { armazem, contas, chefe, rui, ids, carrinha } = await montar();
    const comprar = (sessao, pack = 'ajudas-15', aceito = true) => contas.executar('checkout', { sessao, pack, aceito, lingua: 'pt' }, '1');
    assert.ok((await comprar(rui)).erro, 'quem não pode jogar não compra');
    assert.ok((await comprar(chefe, 'ajudas-15', false)).erro, 'tem de aceitar as condições');
    assert.ok((await comprar(chefe)).url);
    assert.equal(enviado.get('line_items[0][price_data][unit_amount]'), '449');
    assert.match(enviado.get('success_url'), /\/carrinha\/\?compra=\{CHECKOUT_SESSION_ID\}$/);
    const corpo = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_teste_abcdefgh', mode: 'payment', payment_status: 'paid', client_reference_id: ids.Chefe, amount_total: 449, metadata: { app: 'jogatana', pack: 'ajudas-15' } } } });
    const t = Math.floor(Date.now() / 1000), assinatura = `t=${t},v1=${createHmac('sha256', 'whsec_teste').update(`${t}.${corpo}`).digest('hex')}`;
    assert.equal(await contas.aviso(corpo, assinatura), 200);
    assert.equal(await contas.aviso(corpo, assinatura), 200);
    const r = await carrinha(chefe);
    assert.deepEqual(r.saldo.compradas, { desfazer: 15, ordenar: 15, heli: 15, remix: 15 });
    assert.deepEqual(r.venda.packs.map((p) => p.preco), [199, 449]);
    assert.ok((await armazem.porId(ids.Chefe)).dados.compras.length === 1);
  } finally {
    globalThis.fetch = original;
    for (const k of Object.keys(chaves)) delete process.env[k];
  }
});

test('reembolso de um pack já gasto não come a compra seguinte', async () => {
  const { estado, entregarPack, retirarPack } = await import('../economia.js');
  const d = estado({}), saldo = () => d.compradas.heli - (d.usadas?.heli ?? 0);
  entregarPack(d, { sessao: 'a', pack: 'ajudas-5', valor: 199 });
  d.usadas = { desfazer: 0, ordenar: 0, heli: 4 };
  retirarPack(d, { sessao: 'a', pack: 'ajudas-5' });
  assert.equal(saldo(), 0);
  entregarPack(d, { sessao: 'b', pack: 'ajudas-5', valor: 199 });
  assert.equal(saldo(), 5);
});

test('sem confirmar o email joga-se na mesma, mas não se aparece na classificação mundial', async () => {
  const { armazem, admin, rui, ids, carrinha } = await montar();
  await admin('guardarcarrinha', { modo: 'todos' });
  const c = await armazem.porId(ids.Rui);
  await armazem.gravarDados(ids.Rui, { ...c.dados, emailOk: false, ativar: { h: '', ate: 0, n: 0 } }, c.versao);
  const r = await carrinha(rui, { prog: { max: 3, e: '33', t: 1 }, ganhou: true });
  assert.ok(!r.erro, r.erro);
  assert.equal(r.prog.max, 3);
  assert.equal((await carrinha(rui, { aba: 'mundo' })).ranking?.lista.some((x) => x.eu) ?? false, false);
});

test('os desafios do dia juntam-se sem perder progresso nem repetir o baú', () => {
  const a = { t: 5, desafios: { dia: 20, p: { niveis: 2, x: 4 }, visto: true } };
  const b = { t: 9, desafios: { dia: 20, p: { niveis: 1, combo: 1 }, bau: true } };
  assert.deepEqual(juntar(a, b).desafios, { dia: 20, bau: true, visto: true, p: { niveis: 2, combo: 1 } });
  assert.deepEqual(juntar(b, { t: 10, desafios: { dia: 21, p: { cheias: 3 } } }).desafios, { dia: 21, bau: false, visto: false, p: { cheias: 3 } });
  assert.equal(juntar({ t: 99, desafios: { dia: 'x', p: 'y' } }, b).desafios.dia, 20, 'lixo não apaga o dia de hoje');
});

test('não se guardam dias que ainda não chegaram', () => {
  const agora = Date.UTC(2027, 0, 2, 12), hoje = Math.floor(agora / 86_400_000);
  const p = semFuturo({ recompensa: { dia: hoje + 30, n: 1 }, desafios: { dia: hoje }, evento: { mes: 2027 * 12 + 9 }, diario: { dia: hoje + 1 } }, agora);
  assert.equal(p.recompensa.dia, hoje + 1);
  assert.equal(p.desafios.dia, hoje);
  assert.equal(p.diario.dia, hoje + 1);
  assert.equal(p.evento.mes, 2027 * 12 + 1);
});
