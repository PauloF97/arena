import { test, after } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';

process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
const enviados = [];
const srv = criarServidor({ email: { ligado: () => true, enviar: async (m) => enviados.push(m) } });
await new Promise((r) => srv.listen(0, r));
after(() => { srv.close(); srv.closeAllConnections(); });
const api = async (op, corpo = {}) => (await fetch(`http://localhost:${srv.address().port}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();
const registar = (email) => api('registar', { nome: email.split('@')[0], email, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' });
const criar = async (email) => {
  const r = await registar(email);
  await api('reenviar', { sessao: r.sessao });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  return { sessao: r.sessao, ...(await api('ativar', { sessao: r.sessao, codigo })) };
};

test('painel: só o dono do email, e o que muda faz efeito', async () => {
  const chefe = await registar('chefe@exemplo.pt'), rui = await criar('rui@exemplo.pt');
  // ter o email na lista não chega: é preciso provar que se lê
  assert.equal(chefe.conta.admin, false);
  assert.ok((await api('admin', { sessao: chefe.sessao, acao: 'resumo' })).erro);
  await api('recuperar', { email: 'chefe@exemplo.pt' });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  const { sessao, conta } = await api('redefinir', { email: 'chefe@exemplo.pt', codigo, pass: 'nova-12345' });
  assert.equal(conta.admin, true);
  assert.ok((await api('admin', { sessao: rui.sessao, acao: 'resumo' })).erro);
  const adm = (acao, corpo) => api('admin', { sessao, acao, ...corpo });

  await api('ronda', { sessao: rui.sessao, vitoria: true, jogo: 'testa' });
  const resumo = await adm('resumo');
  assert.equal(resumo.totais.contas, 2);
  assert.equal(resumo.totais.ativas7, 2);
  assert.equal(resumo.hoje.registo, 2);
  assert.equal(resumo.hoje.ronda_testa, 1);

  const id = (await adm('jogadores', { q: 'rui' })).contas[0].id;
  const antes = (await adm('jogador', { id })).ficha.moedas;
  assert.equal((await adm('dar', { id, moedas: 500 })).ficha.moedas, antes + 500);
  assert.equal((await adm('dar', { id, pack: 'palavras' })).ficha.packsPalavras, true);
  assert.equal((await adm('resumo')).totais.receita, 0, 'uma oferta não é venda');
  await adm('bloquear', { id, bloqueado: true });
  assert.equal((await api('eu', { sessao: rui.sessao })).conta, null);
  assert.ok((await api('entrar', { email: 'rui@exemplo.pt', pass: 'segredo-123' })).erro);
  await adm('bloquear', { id, bloqueado: false });
  assert.ok((await api('entrar', { email: 'rui@exemplo.pt', pass: 'segredo-123' })).sessao);

  await adm('guardar', { pack: 'arranque', preco: 149, ativo: true });
  await adm('guardar', { aviso: 'Olá a todos', jogo: 'testa', ativo: false });
  await adm('guardar', { categoria: 'natal', ativo: false });
  await adm('guardar', { baralho: 'animais', escondido: true });
  await adm('guardarBaralho', { dados: { nome: 'Do chefe', acesso: 'gratis', palavras: ['um', 'dois', 'três', 'quatro', 'cinco'] } });
  await adm('guardarBaralho', { dados: { nome: 'Pago', acesso: 'pago', palavras: ['a', 'b', 'c', 'd', 'e'] } });
  const cfg = await api('config');
  assert.equal(cfg.packs.arranque.preco, 149);
  assert.equal(cfg.aviso, 'Olá a todos');
  assert.equal(cfg.jogos.testa, false);
  assert.deepEqual(cfg.categorias, ['natal']);
  assert.deepEqual(cfg.escondidos, ['animais']);
  assert.deepEqual(cfg.baralhos.map((b) => b.nome), ['Do chefe'], 'os pagos não vão na configuração pública');
  await adm('dar', { id: (await adm('jogadores', { q: 'chefe' })).contas[0].id, pack: 'palavras' });
  assert.ok((await api('palavras', { sessao })).testa.some((b) => b.nome === 'Pago'));
  assert.ok((await adm('guardar', { pack: 'arranque', preco: 10 })).erro);

  await adm('guardar', { registos: false });
  assert.ok((await registar('outro@exemplo.pt')).erro);
});

test('painel: grelha ou lista, e a foto de capa de cada jogo', async () => {
  const chefe = await registar('chefe@exemplo.pt');
  await api('recuperar', { email: 'chefe@exemplo.pt' });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  const { sessao } = await api('redefinir', { email: 'chefe@exemplo.pt', codigo, pass: 'nova-12345' });
  const adm = (acao, corpo) => api('admin', { sessao: sessao ?? chefe.sessao, acao, ...corpo });
  assert.equal((await api('config')).disposicao, 'grelha');
  await adm('guardar', { disposicao: 'lista' });
  assert.equal((await api('config')).disposicao, 'lista');
  const jpeg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64')}`;
  assert.equal((await adm('capa', { jogo: 'testa', imagem: jpeg })).capas.testa, jpeg);
  assert.ok((await adm('capa', { jogo: 'testa', imagem: 'data:image/jpeg;base64,QUJD' })).erro, 'não é uma imagem');
  assert.ok((await adm('capa', { jogo: 'outro', imagem: jpeg })).erro);
  assert.equal((await api('config')).capas.testa, jpeg);
  await adm('capa', { jogo: 'testa', imagem: null });
  assert.deepEqual((await api('config')).capas, {});
  assert.equal((await adm('capa', { jogo: 'caixa-ouro', imagem: jpeg })).capas['caixa-ouro'], jpeg);
  await adm('capa', { jogo: 'caixa-ouro', imagem: null });
  assert.equal((await adm('capa', { jogo: 'boneco-b-chef', imagem: jpeg })).capas['boneco-b-chef'], jpeg);
  assert.ok((await adm('capa', { jogo: 'boneco-99', imagem: jpeg })).erro);
  await adm('capa', { jogo: 'boneco-b-chef', imagem: null });
  for (const k of ['moldura-m-ouro', 'cortina-c-lava', 'festa-f-coroas']) {
    assert.equal((await adm('capa', { jogo: k, imagem: jpeg })).capas[k], jpeg);
    await adm('capa', { jogo: k, imagem: null });
  }
  await adm('guardar', { titulo: 't-lenda', nomeTitulo: '  <b>Rei da festa  ' });
  assert.equal((await api('config')).titulos['t-lenda'], 'bRei da festa/b'.replace('/b', ''));
  await adm('guardar', { titulo: 't-lenda', nomeTitulo: '' });
  assert.deepEqual((await api('config')).titulos, {});
});

// o Supabase (Deno) não tem Buffer sem o importar; no computador o erro não aparece
test('o código do servidor importa o Buffer que usa', () => {
  const raiz = new URL('..', import.meta.url);
  for (const f of readdirSync(raiz).filter((n) => n.endsWith('.js') && n !== 'server.js')) {
    const s = readFileSync(new URL(f, raiz), 'utf8');
    if (/\bBuffer\./.test(s)) assert.match(s, /from 'node:buffer'/, f);
  }
});
