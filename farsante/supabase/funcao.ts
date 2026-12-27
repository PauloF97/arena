// A função «jogatana» do Supabase: contas, loja, mercado, pagamentos e salas.
// Só aceita pedidos de outros sites se forem o nosso (CORS).
import { criarNucleo } from '../nucleo.js';
import { noSupabase } from '../contas.js';
import { extra } from '../ambiente.js';

declare const Deno: any;
declare const EdgeRuntime: any;

const URL_PROJETO = Deno.env.get('SUPABASE_URL');
const SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const SEGREDOS = ['JOGATANA_STRIPE_KEY', 'JOGATANA_STRIPE_WEBHOOK', 'JOGATANA_MAIL_TOKEN'];

const armazem = noSupabase({ url: URL_PROJETO, chave: SERVICO, segredo: '' });

// avisa todos os telemóveis de uma vez, pelo Realtime
async function difundir(mensagens: { para: string; dados: unknown }[]) {
  if (!mensagens.length) return;
  const r = await fetch(`${URL_PROJETO}/realtime/v1/api/broadcast`, {
    method: 'POST', headers: { apikey: SERVICO, authorization: `Bearer ${SERVICO}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messages: mensagens.map((m) => ({ topic: m.para, event: 'm', payload: m.dados, private: false })) }),
    signal: AbortSignal.timeout(8000),
  }).catch((e) => ({ ok: false, status: String(e) }) as any);
  if (!r.ok) console.error('realtime:', r.status);
}

let nucleo: any = null, lido = 0;
async function preparar() {
  if (nucleo && Date.now() - lido < 300_000) return nucleo;
  const guardado = await armazem.ambienteLer();
  Object.assign(extra, guardado);
  for (const k of SEGREDOS) { const v = Deno.env.get(k); if (v) (extra as any)[k] = v.trim(); }
  lido = Date.now();
  nucleo ??= criarNucleo({ armazem, difundir, exigeConta: true, adiar: (p: Promise<unknown>) => { EdgeRuntime.waitUntil(p); return p; } });
  return nucleo;
}

const origemBoa = (o: string) => /^https:\/\/(www\.)?jogatana\.com$|^https:\/\/[a-z0-9-]+\.hostingersite\.com$/.test(o);

Deno.serve(async (req: Request) => {
  const origem = req.headers.get('origin') ?? '';
  const cors: Record<string, string> = origemBoa(origem)
    ? { 'access-control-allow-origin': origem, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, apikey, x-region', 'access-control-max-age': '86400', vary: 'origin' }
    : {};
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const op = new URL(req.url).pathname.match(/\/jogatana\/([a-z]+)$/)?.[1];
  const responder = (estado: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status: estado, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (!op) return responder(404, { erro: 'Não existe.' });
  try {
    if (Number(req.headers.get('content-length') ?? 0) > (op === 'admin' ? 450_000 : 200_000)) return responder(413, { erro: 'Pedido demasiado grande.' });
    const texto = await req.text();
    const n = await preparar();
    const r = await n.tratar(op, {
      metodo: req.method, tipo: req.headers.get('content-type'), texto, assinatura: req.headers.get('stripe-signature'),
      ip: String(req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for') ?? '?').split(',')[0].trim(),
    });
    return responder(r.estado, r.corpo);
  } catch (e) {
    console.error(op, (e as Error).message);
    return responder(503, { erro: 'O serviço está indisponível. Tenta daqui a pouco.' });
  }
});
