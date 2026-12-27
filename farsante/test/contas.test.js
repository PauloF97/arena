import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';
import { emMemoria } from '../contas.js';

const armazem = emMemoria();
const srv = criarServidor({ armazem });
await new Promise((r) => srv.listen(0, r));
const base = `http://localhost:${srv.address().port}`;
after(() => srv.close());
const api = async (op, corpo, tipo = 'application/json') => {
  const r = await fetch(`${base}/api/${op}`, { method: 'POST', headers: { 'content-type': tipo }, body: JSON.stringify(corpo) });
  return { estado: r.status, ...(await r.json()) };
};
const ana = { nome: 'Ana', email: 'Ana@Exemplo.pt', pass: 'segredo-123', consentimento: true, nasc: '1990-05-20' };

test('registo exige consentimento e palavra-passe decente, e não a guarda em claro', async () => {
  assert.ok((await api('registar', { ...ana, consentimento: false })).erro);
  assert.ok((await api('registar', { ...ana, pass: '123' })).erro);
  const r = await api('registar', ana);
  assert.equal(r.conta.email, 'ana@exemplo.pt');
  assert.equal(r.conta.pass, undefined);
  assert.ok(!(await armazem.porEmail('ana@exemplo.pt')).pass.includes(ana.pass));
  assert.ok((await api('registar', ana)).erro);
});

test('entrar, editar o perfil, sair e apagar', async () => {
  const { sessao } = await api('entrar', { email: ana.email, pass: ana.pass });
  assert.equal((await api('perfil', { sessao, nome: 'Aninha', avatar: 5 })).conta.avatar, 5);
  assert.equal((await api('eu', { sessao })).conta.nome, 'Aninha');
  await api('sair', { sessao });
  assert.equal((await api('eu', { sessao })).conta, null);
  const outra = (await api('entrar', { email: ana.email, pass: ana.pass })).sessao;
  assert.ok((await api('apagar', { sessao: outra, pass: 'errada-errada' })).erro);
  assert.equal((await api('apagar', { sessao: outra, pass: ana.pass })).ok, true);
  assert.equal(await armazem.porEmail('ana@exemplo.pt'), null);
});

test('trava tentativas repetidas e pedidos que não são JSON', async () => {
  for (let i = 0; i < 5; i++) await api('entrar', { email: 'x@exemplo.pt', pass: 'errada' });
  assert.match((await api('entrar', { email: 'x@exemplo.pt', pass: 'errada' })).erro, /Muitas/);
  assert.equal((await api('entrar', {}, 'text/plain')).estado, 415);
});
