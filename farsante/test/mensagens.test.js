import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { emManutencao } from '../mensagens.js';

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
  const op = (nome, sessao, dados = {}) => contas.executar(nome, { sessao, ...dados }, '1');
  return { contas, armazem, entrar, chefe, rui, op, admin: (acao, dados = {}) => op('admin', chefe, { acao, ...dados }) };
}
const msg = { titulo: 'Prenda', texto: 'Obrigado por jogares', dias: 7, moedas: 50, caixa: 'ouro', item: 'b-pirata' };

test('mensagem para todos: a oferta recebe-se uma vez, e contas novas não a apanham', async () => {
  const { admin, rui, op, entrar } = await montar();
  assert.ok((await op('admin', rui, { acao: 'enviarmensagem', ...msg })).erro, 'só o admin envia');
  assert.ok((await admin('enviarmensagem', { ...msg, moedas: 999_999 })).erro);
  await admin('enviarmensagem', msg);
  const [m] = (await op('mensagens', rui)).lista;
  assert.equal(m.lida, false);
  const r = await op('mensagemreceber', rui, { id: m.id });
  assert.equal(r.conta.moedas, 50);
  assert.equal(r.conta.caixas.ouro, 1);
  assert.ok(r.conta.inv.includes('b-pirata'));
  assert.match((await op('mensagemreceber', rui, { id: m.id })).erro, /Já recebeste/);
  await op('mensagens', rui, { marcar: true });
  const vista = (await admin('mensagens')).mensagens[0];
  assert.equal(vista.lidas, 1);
  assert.equal(vista.recebidas, 1);
  await new Promise((ok) => setTimeout(ok, 5));
  const novo = await entrar('Nova', 'nova@exemplo.pt');
  assert.equal((await op('mensagens', novo)).lista.length, 0);
});

test('mensagem só para uma conta', async () => {
  const { admin, chefe, rui, op } = await montar();
  assert.ok((await admin('enviarmensagem', { ...msg, para: 'ninguem@exemplo.pt' })).erro);
  await admin('enviarmensagem', { ...msg, para: 'rui@exemplo.pt' });
  assert.equal((await op('mensagens', chefe)).lista.length, 0);
  assert.equal((await op('mensagens', rui)).lista.length, 1);
});

test('manutenção: só o admin usa; marcada só vale na hora certa', async () => {
  const { admin, chefe, rui, op, contas } = await montar();
  const agora = Date.now();
  assert.ok((await admin('guardarmanutencao', { ligada: false, de: agora + 1000, ate: null })).erro);
  await admin('guardarmanutencao', { ligada: false, texto: '', de: agora + 3_600_000, ate: agora + 7_200_000 });
  assert.equal(await contas.emManutencao(), false);
  assert.equal(emManutencao({ manutencao: { de: agora - 1, ate: agora + 1000 } }, agora), true);
  await admin('guardarmanutencao', { ligada: true, texto: 'Volto já' });
  assert.equal((await op('mensagens', rui)).manutencao, true);
  assert.ok((await op('mensagens', chefe)).lista);
  assert.ok((await op('eu', rui)).conta, 'entrar e ver a conta continua');
  await admin('guardarmanutencao', { ligada: false });
  assert.ok((await op('mensagens', rui)).lista);
});

test('visitas: contam-se sem identificar ninguém', async () => {
  const { admin, op } = await montar();
  await op('visita', null, { primeira: true, nova: true });
  await op('visita', null, { primeira: false, nova: false });
  const r = await admin('resumo');
  assert.equal(r.hoje.visitante, 1);
  assert.equal(r.hoje.visitante_novo, 1);
  assert.equal(r.hoje.abertura, 2);
  assert.equal(typeof r.online, 'number');
});

test('ajudas da Carrinha Cheia: só chegam a quem se escolhe, uma vez, ou a toda a gente', async () => {
  const { admin, chefe, rui, op, entrar, armazem } = await montar();
  const ana = await entrar('Ana', 'ana@exemplo.pt');
  const idRui = (await armazem.porEmail('rui@exemplo.pt')).id;
  assert.ok((await admin('darajudas', { tipos: [], n: 5, todos: true })).erro);
  assert.ok((await admin('darajudas', { tipos: ['heli'], n: 500, todos: true })).erro);
  assert.ok((await admin('darajudas', { tipos: ['heli'], n: 5, ids: [] })).erro);
  assert.ok((await admin('darajudas', { tipos: ['heli', 'inventada'], n: 5, ids: [idRui] })).ok);
  assert.equal((await op('mensagens', ana)).lista.length, 0, 'quem não foi escolhido não vê');
  const [m] = (await op('mensagens', rui)).lista;
  assert.deepEqual(m.oferta, { ajudas: { heli: 5 } });
  await op('mensagemreceber', rui, { id: m.id });
  assert.ok((await op('mensagemreceber', rui, { id: m.id })).erro);
  assert.equal((await armazem.porId(idRui)).dados.compradas.heli, 5);
  assert.ok((await admin('darajudas', { tipos: ['desfazer'], n: 2, todos: true })).ok);
  assert.equal((await op('mensagens', ana)).lista.length, 1);
});
