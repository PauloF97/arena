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
  assert.ok(!JSON.stringify(copia).match(/s1\$|sessoes/));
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
