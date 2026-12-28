import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as eco from '../economia.js';
import { paga, verificarAviso, ligados } from '../pagamentos.js';
import { ITENS, ITEM, VENDA, CAIXAS, PACKS, conteudoDoPack, CATS_PREMIUM, precoPara } from '../public/catalogo.js';
import { estado, entregarPack } from '../economia.js';
import { PREMIUM } from '../premium.js';
import { criarServidor } from '../server.js';
import { emMemoria } from '../contas.js';
import { IMG } from '../public/images.js';

test('catálogo coerente: probabilidades, sacos das caixas, packs e palavras pagas', () => {
  for (const c of Object.values(CAIXAS)) assert.equal(Object.values(c.odds).reduce((a, b) => a + b), 100);
  for (const r of ['com', 'rar', 'epi', 'len']) assert.ok(ITENS.some((i) => i.caixa && i.r === r), r);
  assert.ok(ITENS.filter((i) => i.pack).every((i) => !i.caixa), 'o que é de pack só se obtém no pack');
  assert.ok(ITENS.every((i) => !i.preco), 'nenhum item se compra com moedas na loja');
  assert.ok(ITENS.filter((i) => i.tipo === 'boneco').every((i) => IMG.extras[i.id]));
  assert.equal(new Set(ITENS.map((i) => i.id)).size, ITENS.length);
  assert.deepEqual(PREMIUM.map((c) => c.id), CATS_PREMIUM.map((c) => c.id));
  assert.ok(PREMIUM.every((c) => c.palavras.length === 30 && c.palavras.every((p) => p.p && p.d) && c.perguntas.length === 16));
  assert.equal(conteudoDoPack('tudo').itens.length, ITENS.length, 'o Tudo desbloqueia 100%');
});

test('rondas, limites diários, prenda, missões e caixas: as moedas são difíceis de juntar', () => {
  const d = {};
  let caixas = [];
  for (let i = 0; i < 25; i++) caixas.push(...eco.premiarRonda(d, false).caixas);
  assert.equal(d.moedas, 2 * eco.RONDAS_MOEDAS);
  assert.equal(caixas.length, Math.floor(eco.RONDAS_DIA / eco.PONTOS_CAIXA));
  assert.equal(d.tot.rondas, 25);
  assert.ok(eco.prenda(d));
  assert.equal(eco.prenda(d), null);
  assert.ok(eco.missao(d, 'jogar3'));
  assert.equal(eco.missao(d, 'jogar3'), null);
  assert.equal(eco.missao(d, 'ganhar1'), null);
  const antes = d.caixas.bronze;
  const r = eco.abrirCaixa(d, 'bronze', () => 0);
  assert.equal(d.caixas.bronze, antes - 1);
  assert.ok(d.inv.includes(r.id));
  // o repetido fica guardado: vende-se um de cada vez
  const moedas = d.moedas;
  assert.equal(eco.abrirCaixa(d, 'bronze', () => 0).repetido, true);
  assert.equal(d.moedas, moedas);
  assert.equal(d.troc[r.id], 2);
  assert.equal(eco.abrirCaixa(d, 'ouro'), null);
  assert.equal(eco.equipar(d, ITEM[r.id].tipo, r.id), true);
  assert.equal(eco.vender(d, r.id).moedas, VENDA.com);
  assert.ok(d.inv.includes(r.id));
  assert.ok(eco.vender(d, r.id));
  assert.equal(eco.vender(d, r.id), null);
  assert.ok(!d.inv.includes(r.id));
  assert.equal(d.eq[ITEM[r.id].tipo], undefined, 'o que se vende deixa de estar em uso');
});

test('o que é de pack, ou já existia antes, não se vende', () => {
  const d = { inv: ['m-menta'] };
  eco.estado(d);
  assert.equal(eco.vender(d, 'm-menta'), null);
  eco.entregarPack(d, { sessao: 's1', pack: 'tudo', valor: 999 });
  for (const i of ITENS) assert.equal(eco.vender(d, i.id), null, i.id);
  assert.equal(d.moedas, 0);
});

test('um pagamento só entrega uma vez e o aviso da Stripe tem de estar assinado', () => {
  const sessao = { id: 'cs_test_12345678', mode: 'payment', payment_status: 'paid', client_reference_id: 'u1', metadata: { app: 'jogatana', pack: 'palavras' }, amount_total: 299 };
  const d = {};
  assert.equal(eco.entregarPack(d, paga(sessao)), true);
  assert.equal(eco.entregarPack(d, paga(sessao)), false);
  assert.equal(d.cats.length, 12);
  assert.equal(paga({ ...sessao, payment_status: 'unpaid' }), null);
  assert.equal(paga({ ...sessao, metadata: { pack: 'neon', kind: 'pack' } }), null, 'pagamentos do Arena ficam de fora');
  const corpo = JSON.stringify({ type: 'x' }), t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', 'whsec_teste').update(`${t}.${corpo}`).digest('hex');
  assert.ok(verificarAviso(corpo, `t=${t},v1=${v1}`, 'whsec_teste'));
  assert.equal(verificarAviso(corpo + ' ', `t=${t},v1=${v1}`, 'whsec_teste'), null);
  assert.equal(ligados({ STRIPE_SECRET_KEY: 'x' }), false);
  assert.ok(PACKS.every((p) => p.preco >= 50));
});

test('no site as salas exigem conta, e abrir a mesma caixa ao mesmo tempo só dá uma', async () => {
  const armazem = emMemoria();
  const srv = criarServidor({ armazem, exigeConta: true });
  await new Promise((r) => srv.listen(0, r));
  const base = `localhost:${srv.address().port}`;
  const api = async (op, corpo) => (await fetch(`http://${base}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();
  assert.match((await api('sala', { t: 'criar', nome: 'Ana', id: 'id-muito-grande' })).erro, /conta/);
  const { sessao } = await api('registar', { nome: 'Ana', email: 'a@exemplo.pt', pass: 'segredo-123', consentimento: true, nasc: '1990-05-20' });
  assert.ok((await api('prenda', { sessao })).conta);
  const duas = await Promise.all([api('abrir', { sessao, tipo: 'bronze' }), api('abrir', { sessao, tipo: 'bronze' })]);
  assert.equal(duas.filter((x) => x.premio).length, 1);
  assert.deepEqual((await api('palavras', { sessao })).categorias, []);
  assert.ok((await api('checkout', { sessao, pack: 'arranque', aceito: true })).erro);
  const primeira = await fetch(`http://${base}/app.js`);
  const depois = await fetch(`http://${base}/app.js`, { headers: { 'if-none-match': primeira.headers.get('etag') } });
  assert.equal(depois.status, 304);
  assert.doesNotMatch(await (await fetch(`http://${base}/sw.js`)).text(), /__VERSAO__/);
  assert.equal((await fetch(`http://${base}/premium.js`)).status, 404);
  srv.close(); srv.closeAllConnections();
});

test('o Pack Tudo não inclui expansões futuras, e quem o tem paga-as a metade', () => {
  const antes = conteudoDoPack('tudo');
  const d = {};
  entregarPack(d, { sessao: 's1', pack: 'tudo', valor: 999 });
  const exp = { id: 'exp-teste', nome: 'Expansão', preco: 299, expansao: true, cats: ['cat-nova'] };
  PACKS.push(exp); ITENS.push({ id: 'item-novo', nome: 'Novo', tipo: 'titulo', r: 'com', pack: 'exp-teste' }); CATS_PREMIUM.push({ id: 'cat-nova', nome: 'Nova' });
  try {
    estado(d);
    assert.ok(!d.inv.includes('item-novo') && !d.cats.includes('cat-nova'));
    assert.deepEqual(conteudoDoPack('tudo'), antes);
    assert.deepEqual(conteudoDoPack('exp-teste'), { itens: ['item-novo'], cats: ['cat-nova'], tudo: false });
    assert.ok(!conteudoDoPack('palavras').cats.includes('cat-nova'));
    assert.equal(precoPara(exp, true), 150);
    assert.equal(precoPara(exp, false), 299);
    assert.equal(precoPara(PACKS[0], true), PACKS[0].preco);
  } finally { PACKS.pop(); ITENS.pop(); CATS_PREMIUM.pop(); }
});

test('coleções: o prémio só sai com tudo junto, fica fixo e sai no reembolso', async () => {
  const eco = await import('../economia.js');
  const { COLECOES, ITEM } = await import('../public/catalogo.js');
  for (const c of COLECOES) assert.ok([...c.itens, c.premio].every((i) => ITEM[i]), c.id);
  const d = eco.estado({});
  const mar = COLECOES.find((c) => c.id === 'mar');
  mar.itens.slice(1).forEach((i) => eco.dar(d, i));
  assert.equal(eco.reclamar(d, 'mar'), null);
  eco.dar(d, mar.itens[0]);
  assert.deepEqual(eco.reclamar(d, 'mar'), { id: 't-capitao' });
  assert.equal(eco.reclamar(d, 'mar'), null);
  assert.equal(eco.tirar(d, 't-capitao'), false);
  eco.tirar(d, mar.itens[0]);
  assert.ok(d.inv.includes('t-capitao'), 'o prémio recebido fica');

  const comprou = eco.estado({});
  eco.entregarPack(comprou, { sessao: 's1', pack: 'tudo', valor: 999 });
  assert.ok(comprou.inv.includes('m-colecao'));
  eco.retirarPack(comprou, { sessao: 's1', pack: 'tudo' });
  assert.ok(!comprou.inv.includes('m-colecao') && !comprou.inv.includes('t-capitao'));
});

test('estatísticas: vitórias como impostor e melhor série', async () => {
  const eco = await import('../economia.js');
  const d = eco.estado({});
  eco.premiarRonda(d, true, Date.now(), { impostor: true });
  eco.premiarRonda(d, true);
  eco.premiarRonda(d, false, Date.now(), { impostor: true });
  assert.equal(d.tot.escapou, 1);
  assert.equal(d.tot.melhor, 2);
});
