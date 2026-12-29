// Compra de packs com Stripe Checkout (sem SDK). Só fica ligado com as variáveis todas:
// STRIPE_SECRET_KEY, JOGATANA_VENDEDOR (nome e NIF) e JOGATANA_CONTACTO (email).
// STRIPE_WEBHOOK_SECRET garante a entrega mesmo que a pessoa feche o browser depois de pagar.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { env as ambiente } from './ambiente.js';
import { tradutorServidor } from './lingua-servidor.js';

export const vendedor = (env = ambiente) => ({ nome: env.JOGATANA_VENDEDOR ?? '', contacto: env.JOGATANA_CONTACTO ?? '' });
export const ligados = (env = ambiente) => !!((env.JOGATANA_STRIPE_KEY || env.STRIPE_SECRET_KEY) && (env.JOGATANA_STRIPE_WEBHOOK || env.STRIPE_WEBHOOK_SECRET) && env.JOGATANA_VENDEDOR && env.JOGATANA_CONTACTO);
const base = (env) => (env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/$/, '');

async function stripe(caminho, campos, env) {
  const r = await fetch(`https://api.stripe.com/v1${caminho}`, {
    method: campos ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${env.JOGATANA_STRIPE_KEY || env.STRIPE_SECRET_KEY}`, ...(campos && { 'content-type': 'application/x-www-form-urlencoded' }) },
    body: campos ? new URLSearchParams(campos).toString() : undefined, signal: AbortSignal.timeout(15000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message || `stripe ${r.status}`);
  return j;
}

// p: o pack com o nome e o preço atuais
export async function criarCompra(contaId, p, env = ambiente, lingua = 'pt') {
  // a página de pagamento da Stripe abre na língua de quem compra
  const t = tradutorServidor(lingua), locale = ['en', 'es'].includes(lingua) ? lingua : 'pt';
  const s = await stripe('/checkout/sessions', {
    mode: 'payment', locale, client_reference_id: contaId, 'payment_intent_data[statement_descriptor_suffix]': 'JOGATANA', 'metadata[app]': 'jogatana', 'metadata[pack]': p.id,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(p.preco),
    'line_items[0][price_data][product_data][name]': `Jogatana · ${t(p.nome)}`,
    success_url: `${base(env)}/${p.volta ?? ''}?compra={CHECKOUT_SESSION_ID}`, cancel_url: `${base(env)}/${p.volta ?? ''}?compra=cancelada`,
    'custom_text[submit][message]': t('Ao pagar pedes a entrega imediata do conteúdo digital e perdes o direito de livre resolução de 14 dias.'),
  }, env);
  return s.url;
}

// produto físico: a Stripe pede a morada, que só lá fica
export async function criarEncomenda(contaId, p, portes, env = ambiente, lingua = 'pt') {
  const t = tradutorServidor(lingua), locale = ['en', 'es'].includes(lingua) ? lingua : 'pt';
  const s = await stripe('/checkout/sessions', {
    mode: 'payment', locale, client_reference_id: contaId, 'payment_intent_data[statement_descriptor_suffix]': 'JOGATANA', 'metadata[app]': 'jogatana', 'metadata[produto]': p.id, 'metadata[nome]': p.nome,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(p.preco),
    'line_items[0][price_data][product_data][name]': `Jogatana · ${t(p.nome)}`,
    'shipping_address_collection[allowed_countries][0]': 'PT', 'shipping_options[0][shipping_rate_data][type]': 'fixed_amount',
    'shipping_options[0][shipping_rate_data][display_name]': t('Portes (Portugal)'), 'shipping_options[0][shipping_rate_data][fixed_amount][amount]': String(portes),
    'shipping_options[0][shipping_rate_data][fixed_amount][currency]': 'eur',
    success_url: `${base(env)}/?compra={CHECKOUT_SESSION_ID}`, cancel_url: `${base(env)}/?compra=cancelada`,
  }, env);
  return s.url;
}
export function encomendaPaga(s) {
  if (s?.metadata?.app !== 'jogatana' || s.mode !== 'payment' || s.payment_status !== 'paid' || !s.client_reference_id || !s.metadata?.produto) return null;
  return { conta: s.client_reference_id, sessao: s.id, produto: s.metadata.produto, nome: s.metadata.nome ?? s.metadata.produto, valor: s.amount_total };
}

// devolve { conta, sessao, pack, valor } se a sessão está paga, senão null
export function paga(s) {
  // a conta Stripe é partilhada com o Arena: só aceita os pagamentos da Jogatana
  if (s?.metadata?.app !== 'jogatana' || s.mode !== 'payment' || s.payment_status !== 'paid' || !s.client_reference_id || !s.metadata?.pack) return null;
  return { conta: s.client_reference_id, sessao: s.id, pack: s.metadata.pack, valor: s.amount_total };
}
export const procurarSessao = async (id, env = ambiente) => (/^cs_[A-Za-z0-9_]{8,200}$/.test(id) ? stripe(`/checkout/sessions/${id}`, null, env) : null);

// reembolsos e contestações só trazem o pagamento: a sessão diz de quem era e que pack
export async function sessaoDoPagamento(pagamento, env = ambiente) {
  if (!/^pi_[A-Za-z0-9_]{8,200}$/.test(pagamento ?? '')) return null;
  const s = (await stripe(`/checkout/sessions?payment_intent=${pagamento}&limit=1`, null, env)).data?.[0];
  return s?.metadata?.app === 'jogatana' && s.client_reference_id && (s.metadata.pack || s.metadata.produto) ? { conta: s.client_reference_id, sessao: s.id, ...(s.metadata.pack ? { pack: s.metadata.pack } : { produto: s.metadata.produto }) } : null;
}

export function verificarAviso(corpo, cabecalho, segredo, agora = Date.now()) {
  const partes = String(cabecalho ?? '').split(',').map((x) => x.split('='));
  const t = Number(partes.find(([k]) => k === 't')?.[1]);
  if (!segredo || !t || Math.abs(agora / 1000 - t) > 300) return null;
  const certo = Buffer.from(createHmac('sha256', segredo).update(`${t}.${corpo}`).digest('hex'));
  const ok = partes.some(([k, v]) => k === 'v1' && v?.length === certo.length && timingSafeEqual(Buffer.from(v), certo));
  if (!ok) return null;
  try { return JSON.parse(corpo); } catch { return null; }
}
