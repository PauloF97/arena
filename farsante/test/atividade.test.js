import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { anotar, resumoDe, MAX_ATIVIDADE } from '../atividade.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');

test('o registo fica curto e conta o que já havia antes dele', () => {
  const d = { stats: { testa: { rondas: 4 } }, tot: { rondas: 4 } };
  for (let i = 0; i < MAX_ATIVIDADE + 20; i++) anotar(d, 'numero', 'abriu', i + 1);
  assert.equal(d.atividade.length, MAX_ATIVIDADE);
  assert.ok(!anotar(d, 'inventado', 'abriu'));
  const r = resumoDe({ jogos: 0, dados: d });
  assert.equal(r.total, 4, 'as rondas antigas aparecem');
  assert.equal(r.jogos.numero.abriu, MAX_ATIVIDADE + 20);
});

test('o painel vê os jogos num só telemóvel, mesmo sem prémio', async () => {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false });
  const entrar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 0, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, admEm: { [sha(sessao)]: Date.now() } }, 0);
    return { sessao, id: c.id };
  };
  const chefe = await entrar('Chefe', 'chefe@exemplo.pt'), rui = await entrar('Rui', 'rui@exemplo.pt');
  const op = (nome, quem, dados = {}) => contas.executar(nome, { sessao: quem.sessao, ...dados }, '1');
  await op('atividade', rui, { jogo: 'numero' });
  await op('ronda', rui, { vitoria: true, jogo: 'testa' });
  assert.ok((await op('ronda', rui, { vitoria: true, jogo: 'testa' })).erro, 'a segunda é rápida demais para dar prémio');
  const lista = await op('admin', chefe, { acao: 'jogadores' });
  assert.equal(lista.contas.find((c) => c.id === rui.id).jogos, 2);
  const { ficha } = await op('admin', chefe, { acao: 'jogador', id: rui.id });
  assert.equal(ficha.porJogo.testa.acabou, 2);
  assert.equal(ficha.porJogo.numero.abriu, 1);
  assert.equal(ficha.atividade.length, 3);
});
