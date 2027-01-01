import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { criarSalas } from '../salas.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');

test('amigos a partir da sala, recusa de convite e jogo atual', async () => {
  const armazem = emMemoria(), contas = criarContas(armazem), sala = criarSalas({ armazem, contas, difundir: async () => {}, demais: async () => false });
  const criar = async (nome) => {
    const c = await armazem.criar({ email: `${nome}@x.pt`, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 1, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true }, 0);
    return sessao;
  };
  const faz = (op, sessao, extra = {}) => contas.executar(op, { sessao, ...extra }, '1');
  const ana = await criar('Ana'), rui = await criar('Rui'), eva = await criar('Eva');
  const a = await sala({ t: 'criar', jogo: 'stop', nome: 'Ana', id: 'aparelho-ana', sessao: ana }, '1');
  const codigo = a.sala.codigo;
  await sala({ t: 'entrar', codigo, nome: 'Rui', id: 'aparelho-rui', sessao: rui }, '1');

  assert.deepEqual((await faz('salaamigos', ana, { sala: codigo })).jogadores.map((x) => x.estado), [null, 'pode']);
  assert.ok((await faz('salaamigos', eva, { sala: codigo })).erro, 'quem não está na sala não vê');
  assert.equal((await faz('amigosala', ana, { sala: codigo, n: 1 })).jogadores[1].estado, 'pedido');
  assert.equal((await faz('salaamigos', rui, { sala: codigo })).jogadores[0].estado, 'recebido');
  assert.equal((await faz('amigosala', rui, { sala: codigo, n: 0 })).jogadores[0].estado, 'amigo');

  await faz('presente', rui, { jogo: 'stop' });
  assert.equal((await faz('amigos', ana)).amigos[0].jogo, 'stop');
  await faz('definicoes', rui, { priv: { jogo: false } });
  assert.equal((await faz('amigos', ana)).amigos[0].jogo, undefined);

  const codRui = (await faz('amigos', ana)).amigos[0].codigo;
  assert.ok((await faz('convitesala', ana, { codigo: codRui, sala: codigo })).ok);
  const chegou = (await faz('amigos', rui)).convites;
  assert.equal(chegou[0].jogo, 'stop');
  await faz('conviterecusar', rui, { de: chegou[0].de });
  assert.equal((await faz('presente', ana)).recusas, 1);
  const v = await faz('amigos', ana);
  assert.equal(v.recusas[0].nome, 'Rui');
  assert.equal((await faz('amigos', ana)).recusas.length, 0);
  assert.equal((await faz('amigos', rui)).convites.length, 0);
});
