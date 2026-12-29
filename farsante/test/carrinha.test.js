import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { juntar, podeJogar } from '../carrinha.js';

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
