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
  assert.equal(enviados.length, 0);
  assert.deepEqual(await api('recuperar', { email: 'Rui@exemplo.pt' }), { ok: true });
  const codigo = enviados[0].texto.match(/\b\d{6}\b/)[0];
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
