import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { criarSalas } from '../salas.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');
process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';

test('jogo em manutenção: só o administrador entra e volta sozinho no fim do prazo', async (t) => {
  const armazem = emMemoria(), contas = criarContas(armazem), sala = criarSalas({ armazem, contas, difundir: async () => {}, demais: async () => false });
  const criar = async (nome, email) => {
    const c = await armazem.criar({ email, nome, pass: 'x' }), sessao = sha(nome);
    await armazem.gravar(c.id, { nome, avatar: 1, sessoes: [sha(sessao)] });
    await armazem.gravarDados(c.id, { emailOk: true, admEm: { [sha(sessao)]: Date.now() } }, 0);
    return sessao;
  };
  const chefe = await criar('Paulo', 'chefe@exemplo.pt'), ana = await criar('Ana', 'a@x.pt');
  const admin = (dados) => contas.executar('admin', { sessao: chefe, acao: 'guardar', ...dados }, '1');
  const nova = (sessao, nome, jogo = 'stop') => sala({ t: 'criar', jogo, nome, id: `aparelho-${nome}`, sessao }, '1');
  const antes = await nova(ana, 'Ana', 'nunca');

  assert.ok((await admin({ jogo: 'stop', estado: 'manut', ate: Date.now() - 1 })).erro, 'prazo no passado');
  await admin({ jogo: 'stop', estado: 'manut', ate: Date.now() + 30 * 60_000 });
  const cfg = await contas.executar('config', {}, '1');
  assert.ok(cfg.manut.stop.ate > Date.now());
  assert.notEqual(cfg.jogos.stop, false, 'continua à vista');
  assert.match((await nova(ana, 'Ana')).erro, /manutenção/);
  const minha = await nova(chefe, 'Paulo');
  assert.ok(minha.sala, 'o administrador cria a sala');
  assert.match((await sala({ t: 'entrar', codigo: minha.sala.codigo, nome: 'Ana', id: 'aparelho-Ana', sessao: ana }, '1')).erro, /manutenção/);
  assert.ok((await sala({ t: 'jogo', jogo: 'stop', codigo: antes.sala.codigo, chave: antes.chave }, '1')).erro, 'não se muda para o jogo parado');

  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 31 * 60_000 });
  assert.equal((await contas.executar('config', {}, '1')).manut.stop, undefined);
  t.mock.timers.reset();

  await admin({ jogo: 'stop', estado: 'desligado' });
  assert.equal((await contas.executar('config', {}, '1')).jogos.stop, false);
  await admin({ jogo: 'carrinha', estado: 'manut' });
  await admin({ jogo: 'stop', estado: 'ligado' });
  const fim = await contas.executar('config', {}, '1');
  assert.deepEqual(Object.keys(fim.manut), ['carrinha']);
  assert.equal(fim.jogos.stop, true);
});
