import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');

test('procurar amigos pelo nome: só quem pode ser encontrado, sem códigos, e com pedido', async () => {
  const armazem = emMemoria(), contas = criarContas(armazem);
  const criar = async (nome, extra = {}) => {
    const c = await armazem.criar({ email: `${sha(nome).slice(0, 8)}@x.pt`, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 1, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, nasc: '1990-01-01', ...extra }, 0);
    return { sessao, id: c.id };
  };
  const ana = await criar('Ana'), joao = await criar('João');
  await criar('Joana menor', { nasc: '2012-05-05' });
  await criar('Joaquim', { priv: { pesquisa: false } });
  await criar('Joel sem data', { nasc: undefined });
  await criar('Joca bloqueia', { bloqueios: [ana.id] });
  const op = (nome, quem, args) => contas.executar(nome, { sessao: quem.sessao, ...args }, '1');

  assert.ok((await op('amigoprocurar', ana, { nome: 'jo' })).erro, 'pelo menos 3 letras');
  const r = await op('amigoprocurar', ana, { nome: 'joa' });
  assert.deepEqual(r.achados.map((p) => p.nome), ['João']);
  assert.deepEqual(Object.keys(r.achados[0]).sort(), ['avatar', 'eq', 'estado', 'n', 'nivel', 'nome']);
  assert.equal(r.achados[0].estado, 'pode');
  const p = await op('amigoachado', ana, { n: 0 });
  assert.equal(p.achados[0].estado, 'pedido');
  assert.equal((await op('amigos', joao, {})).pedidos[0].nome, 'Ana');
  assert.ok((await op('amigoachado', ana, { n: 7 })).erro);
  assert.ok((await op('amigoachado', ana, { n: 0, acao: 'denunciar', motivo: 'outro' })).ok);
  const b = await op('amigoachado', ana, { n: 0, acao: 'bloquear' });
  assert.deepEqual(b.achados, []);
  assert.deepEqual((await op('amigoprocurar', ana, { nome: 'joão' })).achados, []);
});
