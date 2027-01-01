import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');
process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';

test('Papões: só o administrador, skins pagas com moedas e recorde que só sobe', async () => {
  const armazem = emMemoria(), contas = criarContas(armazem);
  const criar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 1, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, moedas: 400, admEm: { [sha(sessao)]: Date.now() } }, 0);
    return sessao;
  };
  const outro = await criar('Rita', 'r@exemplo.pt'), chefe = await criar('Paulo', 'chefe@exemplo.pt');
  assert.equal((await contas.executar('papoes', { sessao: outro, comprar: 'melancia' }, '1')).fechado, true);
  let r = await contas.executar('papoes', { sessao: chefe, usar: 'lava' }, '1');
  assert.equal(r.skin, 'amarelo');
  r = await contas.executar('papoes', { sessao: chefe, comprar: 'melancia' }, '1');
  assert.deepEqual([r.moedas, r.skin, r.minhas], [100, 'melancia', ['amarelo', 'melancia']]);
  r = await contas.executar('papoes', { sessao: chefe, comprar: 'melancia' }, '1');
  assert.equal(r.moedas, 100);
  r = await contas.executar('papoes', { sessao: chefe, comprar: 'bola' }, '1');
  assert.equal(r.moedas, 100);
  assert.ok(r.erro);
  r = await contas.executar('papoes', { sessao: chefe, comprar: 'rei' }, '1');
  assert.ok(!r.minhas.includes('rei'));
  await contas.executar('papoes', { sessao: chefe, recorde: 500, nome: 'Chefão' }, '1');
  r = await contas.executar('papoes', { sessao: chefe, recorde: 200 }, '1');
  assert.deepEqual([r.recorde, r.nome, r.classificacao[0].recorde], [500, 'Chefão', 500]);
});
