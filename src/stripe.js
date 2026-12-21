// Pagamentos do Clube com Stripe Checkout (subscricao). Sem SDK: so fetch + HMAC.
// Variaveis de ambiente: STRIPE_SECRET_KEY (sk_...), STRIPE_WEBHOOK_SECRET (whsec_...), PUBLIC_URL (opcional).
import { note } from './ops.js';
import { applyPayment, WAIVER } from './packs.js';
import crypto from 'node:crypto';

const API = 'https://api.stripe.com/v1';
export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_WEBHOOK_SECRET;

const form = (o, pre = '', out = []) => {
  for (const [k, v] of Object.entries(o)) {
    const key = pre ? `${pre}[${k}]` : k;
    if (v && typeof v === 'object') form(v, key, out); else if (v !== undefined && v !== null) out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return out;
};
async function call(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: { authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' }, body: form(body).join('&') });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message || `stripe ${r.status}`);
  return j;
}
const base = (origin) => (process.env.PUBLIC_URL || origin || '').replace(/\/$/, '');

// plan: 'month' | 'year'; cfg: clubCfg (precos em centimos)
export async function createCheckout(user, plan, cfg, origin) {
  const month = plan === 'month', amount = month ? cfg.priceMonth : cfg.priceYear;
  if (!(amount >= 50)) throw new Error('bad price');
  const b = base(origin);
  const s = await call('/checkout/sessions', {
    mode: 'subscription', client_reference_id: user.id,
    line_items: { 0: { quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: 'inclusive', recurring: { interval: month ? 'month' : 'year' }, product_data: { tax_code: 'txcd_10000000', name: month ? 'Clube Arena · mensal' : 'Clube Arena · anual' } } } },
    metadata: { userId: user.id, plan }, subscription_data: { metadata: { userId: user.id, plan } },
    success_url: `${b}/?club=ok`, cancel_url: `${b}/?club=cancel`, allow_promotion_codes: 'true', automatic_tax: { enabled: 'true' }, billing_address_collection: 'required',
    ...(user.club?.stripe?.customer ? { customer: user.club.stripe.customer, customer_update: { address: 'auto' } } : {}),
  });
  return s.url;
}
// pagamento unico (pacote de cosmeticos ou codigo-presente do Clube)
export async function createPayment(user, { name, amount, metadata, ok }, origin) {
  if (!(amount >= 50)) throw new Error('bad price');
  const b = base(origin);
  const s = await call('/checkout/sessions', {
    mode: 'payment', client_reference_id: user.id,
    line_items: { 0: { quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: 'inclusive', product_data: { tax_code: 'txcd_10000000', name } } } },
    metadata: { userId: user.id, ...metadata }, payment_intent_data: { metadata: { userId: user.id, ...metadata } },
    success_url: `${b}/?${ok}=ok`, cancel_url: `${b}/?${ok}=cancel`, automatic_tax: { enabled: 'true' }, billing_address_collection: 'required',
    custom_text: { submit: { message: WAIVER } },
    ...(user.club?.stripe?.customer ? { customer: user.club.stripe.customer, customer_update: { address: 'auto' } } : {}),
  });
  return s.url;
}
export async function createPortal(user, origin) {
  const c = user.club?.stripe?.customer; if (!c) throw new Error('no customer');
  return (await call('/billing_portal/sessions', { customer: c, return_url: `${base(origin)}/` })).url;
}

// verifica o cabecalho Stripe-Signature (t=...,v1=...) com tolerancia de 5 minutos
export function verifyWebhook(raw, header, secret, now = Date.now()) {
  const parts = Object.fromEntries(String(header || '').split(',').map((x) => x.split('=')).filter((x) => x.length === 2));
  const t = Number(parts.t), v1 = String(header || '').split(',').filter((x) => x.startsWith('v1=')).map((x) => x.slice(3));
  if (!t || !v1.length || Math.abs(now / 1000 - t) > 300) return null;
  const exp = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  const ok = v1.some((s) => s.length === exp.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(exp)));
  if (!ok) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

// aplica o evento ao utilizador: devolve true se alterou algo
export function applyEvent(ev, store) {
  const o = ev?.data?.object; if (!o) return false;
  const dayMs = 86400000;
  const find = (id) => id && store.users.get(id);
  if (ev.type === 'checkout.session.completed' && o.mode === 'payment') return applyPayment(o, store);
  if (ev.type === 'checkout.session.completed' && o.mode === 'subscription') {
    const u = find(o.client_reference_id || o.metadata?.userId); if (!u) return false;
    if (o.payment_status && o.payment_status !== 'paid' && o.payment_status !== 'no_payment_required') return false;
    const plan = o.metadata?.plan === 'month' ? 'month' : 'year';
    const key = 'cs:' + o.id; (u.club ??= {}); if (u.club.seen?.includes(key)) return false;
    u.club.seen = [...(u.club.seen ?? []).slice(-9), key];
    u.club.stripe = { customer: o.customer, sub: o.subscription };
    u.club.until = Math.max(Date.now(), u.club.until ?? 0) + (plan === 'month' ? 31 : 366) * dayMs;   // margem de 1 dia; a renovacao corrige
    u.club.plan = plan; store.house.clubPaid = (store.house.clubPaid ?? 0) + 1; return true;
  }
  if (ev.type === 'invoice.paid') {
    const uid = o.subscription_details?.metadata?.userId || o.lines?.data?.[0]?.metadata?.userId;
    const u = find(uid) ?? [...store.users.values()].find((x) => x.club?.stripe?.customer && x.club.stripe.customer === o.customer); if (!u) return false;
    const end = (o.lines?.data?.[0]?.period?.end ?? 0) * 1000; if (!end) return false;
    const key = 'in:' + o.id; (u.club ??= {}); if (u.club.seen?.includes(key)) return false;
    u.club.seen = [...(u.club.seen ?? []).slice(-9), key];
    u.club.until = Math.max(u.club.until ?? 0, end + dayMs); note(store.house, 'club', Number(o.amount_paid) || 0); return true;
  }
  if (ev.type === 'customer.subscription.deleted') {   // o Clube mantem-se ate ao fim do periodo ja pago
    const u = find(o.metadata?.userId); if (!u?.club) return false; u.club.cancelled = true; return true;
  }
  return false;
}
