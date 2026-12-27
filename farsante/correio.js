import { env as ambiente } from './ambiente.js';
// Envio de email pela API de email da Hostinger (o plano gratuito do Render bloqueia o SMTP).
// Variáveis: JOGATANA_MAIL_TOKEN (token da API de email) e JOGATANA_MAIL_CAIXA (ID da caixa que envia).
export const ligado = (env = ambiente) => !!(env.JOGATANA_MAIL_TOKEN && env.JOGATANA_MAIL_CAIXA);

export async function enviar({ para, assunto, texto, html }, env = ambiente) {
  const r = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${encodeURIComponent(env.JOGATANA_MAIL_CAIXA)}/send`, {
    method: 'POST', headers: { authorization: `Bearer ${env.JOGATANA_MAIL_TOKEN}`, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ to: [para], subject: assunto, text: texto, html, displayName: 'Jogatana' }), signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`correio ${r.status} ${(await r.text()).slice(0, 200)}`);
}
