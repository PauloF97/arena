import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { emMemoria, criarContas } from '../contas.js';
import { estado, entregarPack, retirarPack, dar } from '../economia.js';
import { conteudoDoPack } from '../public/catalogo.js';

test('reembolso tira só o que aquele pack dava e não volta a entregar', () => {
  const d = estado({});
  entregarPack(d, { sessao: 'cs_a', pack: 'tudo', valor: 999 });
  const [item] = conteudoDoPack('tudo').itens;
  dar(d, conteudoDoPack('tudo').itens[1]); // a mesma coisa saiu numa caixa
  assert.deepEqual(retirarPack(d, { sessao: 'cs_a', pack: 'tudo' }), { valor: 999 });
  assert.ok(!d.inv.includes(item) && !d.tudo && !d.cats.length);
  assert.ok(d.inv.includes(conteudoDoPack('tudo').itens[1]));
  assert.equal(retirarPack(d, { sessao: 'cs_a', pack: 'tudo' }), null);
  assert.equal(entregarPack(d, { sessao: 'cs_a', pack: 'tudo', valor: 999 }), false);
});

test('administrador: a palavra-passe sozinha não chega', async () => {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const enviados = [];
  const contas = criarContas(emMemoria(), { ligado: () => true, enviar: async (m) => enviados.push(m) });
  const op = (o, c) => contas.executar(o, c, '1.1.1.1');
  const dados = { email: 'chefe@exemplo.pt', pass: 'segredo-123' };
  await op('registar', { ...dados, nome: 'Chefe', consentimento: true, nasc: '1990-01-01' });
  const r = await op('entrar', dados);
  assert.deepEqual(r, { pedirCodigo: true });
  const codigo = enviados.at(-1).texto.match(/\b\d{6}\b/)[0];
  assert.ok((await op('entrar', { ...dados, codigo: codigo === '000000' ? '000001' : '000000' })).erro);
  const bom = await op('entrar', { ...dados, codigo });
  assert.equal(bom.conta.admin, true);
  const { copia } = await op('admin', { sessao: bom.sessao, acao: 'copia' });
  assert.equal(copia.contas.length, 1);
  assert.ok(!JSON.stringify(copia).match(/s1\$|sessoes|admEm/));
  // ao fim de 30 dias a sessão do administrador deixa de valer
  const agora = Date.now;
  Date.now = () => agora() + 29 * 86_400_000;
  assert.equal((await op('eu', { sessao: bom.sessao })).conta.admin, true);
  Date.now = () => agora() + 31 * 86_400_000;
  assert.equal((await op('eu', { sessao: bom.sessao })).conta, null);
  assert.ok((await op('admin', { sessao: bom.sessao, acao: 'copia' })).erro);
  Date.now = agora;
  delete process.env.JOGATANA_ADMIN;
});

test('aviso de reembolso sem assinatura certa é recusado', async () => {
  process.env.JOGATANA_STRIPE_WEBHOOK = 'whsec_teste';
  const contas = criarContas(emMemoria());
  const corpo = JSON.stringify({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'x' } } });
  const t = Math.floor(Date.now() / 1000);
  assert.equal(await contas.aviso(corpo, `t=${t},v1=00`), 400);
  assert.equal(await contas.aviso(corpo, `t=${t},v1=${createHmac('sha256', 'whsec_teste').update(`${t}.${corpo}`).digest('hex')}`), 200);
  delete process.env.JOGATANA_STRIPE_WEBHOOK;
});

test('pedir códigos tem limite por dia, por rede e no total', async () => {
  const enviados = [];
  const contas = criarContas(emMemoria(), { ligado: () => true, enviar: async (m) => enviados.push(m) });
  const op = (o, c, ip) => contas.executar(o, c, ip);
  const emails = Array.from({ length: 90 }, (_, i) => `j${i}@exemplo.pt`);
  for (const [i, email] of emails.entries()) await op('registar', { nome: `J${i}`, email, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' }, `10.0.1.${i}`);
  // emails que não existem não gastam o total do dia
  for (let i = 0; i < 100; i++) await op('recuperar', { email: `x${i}@exemplo.pt` }, `10.0.2.${i}`);
  // a mesma rede pára aos 15
  let passaram = 0;
  for (const email of emails.slice(0, 20)) passaram += (await op('recuperar', { email }, '10.0.3.1')).ok ? 1 : 0;
  assert.equal(passaram, 10, 'ao fim de uma hora cheia já não passa');
  for (const [i, email] of emails.entries()) await op('recuperar', { email }, `10.0.4.${i}`);
  assert.equal(enviados.length, 80);
});
