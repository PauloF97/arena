import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { emMemoria } from '../contas.js';
import { criarServidor } from '../server.js';
import { RONDAS_MERCADO, TAXA } from '../public/catalogo.js';

const cifrar = async (p) => {
  const sal = randomBytes(16);
  return `s1$${sal.toString('hex')}$${(await promisify(scrypt)(p, sal, 32)).toString('hex')}`;
};
const sha = (t) => createHash('sha256').update(t).digest('hex');

async function preparar() {
  const armazem = emMemoria();
  const srv = criarServidor({ armazem, exigeConta: true });
  await new Promise((r) => srv.listen(0, r));
  after(() => { srv.close(); srv.closeAllConnections(); });
  const chamar = async (op, corpo) => (await fetch(`http://localhost:${srv.address().port}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();
  const contas = { api: new Proxy({}, { get: (_, op) => (corpo) => chamar(op, corpo) }) };
  const criar = async (nome, extra) => {
    const c = await armazem.criar({ email: `${nome}@x.pt`, nome, pass: await cifrar('segredo-segredo') });
    const sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 0, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { moedas: 500, inv: [], troc: {}, fixo: [], tot: { rondas: RONDAS_MERCADO, vitorias: 0, caixas: 0, vendas: 0, trocas: 0, impostor: 0 }, ...extra }, 0);
    return { id: c.id, sessao };
  };
  const conta = async (j) => (await armazem.porId(j.id)).dados;
  return { contas, criar, conta, armazem };
}

test('mercado: o item sai ao anunciar, só um comprador o leva, e há taxa', async () => {
  const { contas, criar, conta } = await preparar();
  const ana = await criar('ana', { inv: ['b-rei'], troc: { 'b-rei': 1 } });
  const rui = await criar('rui', { moedas: 1000 }), eva = await criar('eva', { moedas: 1000 });
  assert.match((await contas.api.anunciar({ sessao: ana.sessao, id: 'b-rei', preco: 5 })).erro, /entre/);
  const r = await contas.api.anunciar({ sessao: ana.sessao, id: 'b-rei', preco: 400 });
  assert.equal(r.anuncios.length, 1);
  assert.deepEqual((await conta(ana)).inv, []);
  assert.ok((await contas.api.anunciar({ sessao: ana.sessao, id: 'b-rei', preco: 400 })).erro, 'não se vende duas vezes');
  const anuncio = r.anuncios[0].id;
  assert.ok((await contas.api.comprar({ sessao: ana.sessao, anuncio })).erro);
  const [a, b] = await Promise.all([contas.api.comprar({ sessao: rui.sessao, anuncio }), contas.api.comprar({ sessao: eva.sessao, anuncio })]);
  assert.equal([a, b].filter((x) => !x.erro).length, 1);
  assert.equal([await conta(rui), await conta(eva)].filter((d) => d.inv.includes('b-rei')).length, 1);
  assert.equal((await conta(rui)).moedas + (await conta(eva)).moedas, 1600);
  assert.equal((await conta(ana)).moedas, 500 + 400 - 400 * TAXA);
});

test('trocas: passam os dois itens de uma vez; recusar e apagar a conta devolvem', async () => {
  const { contas, criar, conta } = await preparar();
  const ana = await criar('ana', { inv: ['b-rei'], troc: { 'b-rei': 2 } });
  const rui = await criar('rui', { inv: ['m-fogo'], troc: { 'm-fogo': 1 } });
  const codigo = (await contas.api.eu({ sessao: rui.sessao })).conta.codigo;
  let r = await contas.api.propor({ sessao: ana.sessao, para: codigo.toLowerCase(), dou: 'b-rei', quero: 'm-fogo' });
  assert.ok(r.trocas[0].minha);
  const troca = r.trocas[0].id;
  assert.ok((await contas.api.aceitar({ sessao: ana.sessao, troca })).erro, 'quem propõe não aceita por si');
  r = await contas.api.aceitar({ sessao: rui.sessao, troca });
  assert.equal(r.trocas.length, 0);
  assert.deepEqual((await conta(ana)).troc, { 'b-rei': 1, 'm-fogo': 1 });
  assert.deepEqual((await conta(rui)).troc, { 'b-rei': 1 });

  r = await contas.api.propor({ sessao: ana.sessao, para: codigo, dou: 'm-fogo', quero: 'b-rei' });
  await contas.api.recusar({ sessao: rui.sessao, troca: r.trocas[0].id });
  assert.equal((await conta(ana)).troc['m-fogo'], 1);

  // o rui propõe à ana e apaga a conta: a proposta desaparece; e o que a ana lhe propõe volta
  await contas.api.propor({ sessao: ana.sessao, para: codigo, dou: 'm-fogo', quero: 'b-rei' });
  assert.ok(!(await contas.api.apagar({ sessao: rui.sessao, pass: 'segredo-segredo' })).erro);
  assert.equal((await conta(ana)).troc['m-fogo'], 1);
  assert.equal((await contas.api.mercado({ sessao: ana.sessao })).trocas.length, 0);
});

test('sem rondas jogadas não há mercado', async () => {
  const { contas, criar } = await preparar();
  const novo = await criar('novo', { inv: ['b-rei'], troc: { 'b-rei': 1 }, tot: { rondas: 0, vitorias: 0, caixas: 0, vendas: 0, trocas: 0, impostor: 0 } });
  assert.match((await contas.api.anunciar({ sessao: novo.sessao, id: 'b-rei', preco: 400 })).erro, /rondas/);
});
