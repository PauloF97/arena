import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyWebhook, applyEvent } from '../src/stripe.js';

const sign = (body, secret, t) => `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;
const mkStore = (u) => ({ users: new Map([[u.id, u]]), house: {} });

test('stripe: assinatura do webhook valida, rejeita adulterada e antiga', () => {
  const body = JSON.stringify({ id: 'evt_1', type: 'x', data: { object: {} } }), now = Date.now(), t = Math.floor(now / 1000);
  assert.ok(verifyWebhook(body, sign(body, 'whsec_a', t), 'whsec_a', now));
  assert.equal(verifyWebhook(body + ' ', sign(body, 'whsec_a', t), 'whsec_a', now), null);
  assert.equal(verifyWebhook(body, sign(body, 'whsec_b', t), 'whsec_a', now), null);
  assert.equal(verifyWebhook(body, sign(body, 'whsec_a', t - 3600), 'whsec_a', now), null);
  assert.equal(verifyWebhook(body, '', 'whsec_a', now), null);
});

test('stripe: pagamento ativa o Clube uma so vez e a renovacao prolonga', () => {
  const u = { id: 'u1' }, st = mkStore(u);
  const co = { type: 'checkout.session.completed', data: { object: { id: 'cs_1', mode: 'subscription', payment_status: 'paid', client_reference_id: 'u1', customer: 'cus_1', subscription: 'sub_1', metadata: { userId: 'u1', plan: 'month' } } } };
  assert.equal(applyEvent(co, st), true);
  assert.ok(u.club.until > Date.now() + 29 * 86400000); assert.equal(u.club.stripe.customer, 'cus_1');
  const first = u.club.until;
  assert.equal(applyEvent(co, st), false); assert.equal(u.club.until, first);   // repetido: ignora
  const end = Math.floor((Date.now() + 60 * 86400000) / 1000);
  assert.equal(applyEvent({ type: 'invoice.paid', data: { object: { id: 'in_2', customer: 'cus_1', lines: { data: [{ period: { end } }] } } } }, st), true);
  assert.ok(u.club.until >= end * 1000);
  assert.equal(applyEvent({ ...co, data: { object: { ...co.data.object, id: 'cs_2', payment_status: 'unpaid' } } }, st), false);
  assert.equal(applyEvent({ type: 'checkout.session.completed', data: { object: { id: 'cs_9', mode: 'subscription', payment_status: 'paid', client_reference_id: 'nobody' } } }, st), false);
});
