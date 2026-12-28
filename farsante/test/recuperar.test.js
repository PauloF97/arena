import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';

const enviados = [];
const srv = criarServidor({ email: { ligado: () => true, enviar: async (m) => enviados.push(m) } });
await new Promise((r) => srv.listen(0, r));
after(() => { srv.close(); srv.closeAllConnections(); });
const api = async (op, corpo) => (await fetch(`http://localhost:${srv.address().port}/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).json();

test('recuperar a palavra-passe com o código do email', async () => {
  const antiga = await api('registar', { nome: 'Rui', email: 'rui@exemplo.pt', pass: 'antiga-123', consentimento: true, nasc: '1990-05-20' });
  assert.deepEqual(await api('recuperar', { email: 'ninguem@exemplo.pt' }), { ok: true });
  const jaForam = enviados.length;
  assert.equal(jaForam, 0, 'registar não envia email');
  assert.deepEqual(await api('recuperar', { email: 'Rui@exemplo.pt' }), { ok: true });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  const errado = codigo === '000000' ? '111111' : '000000';
  assert.ok((await api('redefinir', { email: 'rui@exemplo.pt', codigo: errado, pass: 'nova-12345' })).erro);
  const r = await api('redefinir', { email: 'rui@exemplo.pt', codigo, pass: 'nova-12345' });
  assert.equal(r.conta.nome, 'Rui');
  assert.equal(r.conta.recup, undefined);
  assert.equal((await api('eu', { sessao: antiga.sessao })).conta, null, 'as sessões antigas caem');
  assert.ok((await api('entrar', { email: 'rui@exemplo.pt', pass: 'antiga-123' })).erro);
  assert.ok((await api('entrar', { email: 'rui@exemplo.pt', pass: 'nova-12345' })).sessao);
  assert.ok((await api('redefinir', { email: 'rui@exemplo.pt', codigo, pass: 'outra-12345' })).erro, 'o código só serve uma vez');
});

test('o código deixa de valer ao fim de 5 tentativas', async () => {
  await api('registar', { nome: 'Eva', email: 'eva@exemplo.pt', pass: 'antiga-123', consentimento: true, nasc: '1990-05-20' });
  await api('recuperar', { email: 'eva@exemplo.pt' });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  for (let i = 0; i < 5; i++) await api('redefinir', { email: 'eva@exemplo.pt', codigo: 'x', pass: 'nova-12345' });
  assert.ok((await api('redefinir', { email: 'eva@exemplo.pt', codigo, pass: 'nova-12345' })).erro);
});

test('conta por ativar: joga logo, mas prendas, mercado, amigos e compras pedem o email', async () => {
  const antes = enviados.length;
  const r = await api('registar', { nome: '<b>Ze', email: 'ze@exemplo.pt', pass: 'segredo-123', consentimento: true, nasc: '1990-05-20' });
  assert.equal(r.conta.porAtivar, true);
  assert.equal(enviados.length, antes, 'o registo não gasta um email');
  assert.ok((await api('perfil', { sessao: r.sessao, avatar: 1 })).conta, 'joga sem ativar');
  assert.ok((await api('ronda', { sessao: r.sessao, vitoria: true })).conta);
  assert.ok((await api('sala', { t: 'criar', nome: 'Ze', id: 'telefone-ze-1', sessao: r.sessao })).sala?.codigo, 'cria salas sem ativar');
  for (const op of ['prenda', 'mercado', 'amigos', 'mensagens', 'checkout', 'confirmar']) assert.ok((await api(op, { sessao: r.sessao })).erro, `${op} pede o email`);
  assert.deepEqual(await api('reenviar', { sessao: r.sessao }), { ok: true });
  const email = enviados[antes];
  assert.equal(email.para, 'ze@exemplo.pt');
  assert.ok(email.html.includes('&lt;b&gt;Ze') && !email.html.includes('<b>Ze'), 'o nome vai escapado');
  const codigo = email.texto.match(/\b\d{6}\b/)[0];
  assert.ok((await api('ativar', { sessao: r.sessao, codigo: 'x' })).erro);
  assert.deepEqual(await api('reenviar', { sessao: r.sessao }), { ok: true });
  assert.ok((await api('ativar', { sessao: r.sessao, codigo })).erro, 'o código antigo deixa de valer');
  const novo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  assert.equal((await api('ativar', { sessao: r.sessao, codigo: novo })).conta.porAtivar, false);
  assert.match(enviados.at(-1).assunto, /Bem-vindo/);
  assert.ok((await api('prenda', { sessao: r.sessao })).conta);
  assert.ok((await api('apagar', { sessao: r.sessao, pass: 'segredo-123' })).ok);
  assert.match(enviados.at(-1).assunto, /apagada/);
});
