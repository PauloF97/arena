import { env as ambiente } from './ambiente.js';
import { tradutorServidor } from './lingua-servidor.js';
// Todos os emails da Jogatana, com a identidade do site. Cada um devolve { assunto, texto, html }.
// Quando houver logótipo, basta pôr o ficheiro em public/img/logo.png (PNG, horizontal) que aparece aqui.

const site = () => (ambiente.PUBLIC_URL || 'https://jogatana.com').replace(/\/$/, '');
const temLogo = true;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LETRA = "Fredoka,'Trebuchet MS',Verdana,sans-serif";

const topo = () => (temLogo
  ? `<img src="${site()}/img/logo.png" width="320" alt="Jogatana" style="display:block;margin:0 auto;max-width:100%;height:auto;border:0">`
  : `<img src="${site()}/img/icon-192.png" width="72" height="72" alt="" style="display:block;margin:0 auto 10px;border-radius:18px;border:0"><div style="font-size:34px;font-weight:700;color:#fff">Jogatana</div>`);

// partes: { p } parágrafo, { codigo }, { linhas: [[rótulo, valor]] }, { nota }
function montar({ assunto, titulo, nome, partes, botao = 'Abrir a Jogatana', vendedor, lingua = 'pt' }) {
  const t = tradutorServidor(lingua);
  [assunto, titulo, botao] = [assunto, titulo, botao].map((x) => t(x));
  partes = partes.map((x) => (x.p ? { p: t(x.p) } : x.nota ? { nota: t(x.nota) } : x.linhas ? { linhas: x.linhas.map(([a, b]) => [t(a), t(b)]) } : x));
  const ola = t(`Olá ${nome},`), lema = t('Jogos para jogar com amigos');
  const corpo = partes.map((x) => {
    if (x.codigo) return `<div style="margin:20px 0;padding:18px;background:#fff4d1;border:2px dashed #ffc21c;border-radius:18px;text-align:center;font-size:40px;font-weight:700;letter-spacing:10px;color:#241b3a">${esc(x.codigo)}</div>`;
    if (x.linhas) return `<table role="presentation" width="100%" style="margin:16px 0;border-collapse:collapse">${x.linhas.map(([a, b]) => `<tr><td style="padding:9px 0;border-bottom:1px solid #e8e3f7;color:#6b6486">${esc(a)}</td><td align="right" style="padding:9px 0;border-bottom:1px solid #e8e3f7;font-weight:700">${esc(b)}</td></tr>`).join('')}</table>`;
    if (x.nota) return `<p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#6b6486">${esc(x.nota)}</p>`;
    return `<p style="margin:12px 0;font-size:16px;line-height:1.55">${esc(x.p)}</p>`;
  }).join('');
  const quem = [vendedor?.nome, vendedor?.contacto].filter(Boolean).join(' · ');
  const html = `<!doctype html><html lang="${lingua === 'pt' ? 'pt-PT' : lingua}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(assunto)}</title></head>
<body style="margin:0;padding:0;background:#241b3a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#241b3a" style="background:#241b3a;font-family:${LETRA}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td align="center" bgcolor="#5b3fd1" style="background:#5b3fd1;background-image:linear-gradient(160deg,#4b36c4,#6d42d8 55%,#9a4bd0);border-radius:28px 28px 0 0;padding:28px 20px 24px">${topo()}</td></tr>
<tr><td bgcolor="#ffffff" style="background:#fff;color:#241b3a;border-radius:0 0 28px 28px;padding:28px 26px 30px">
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.25">${esc(titulo)}</h1>
<p style="margin:12px 0;font-size:16px">${esc(ola)}</p>${corpo}
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:24px auto 0"><tr><td bgcolor="#ffc21c" style="background:#ffc21c;border-radius:40px"><a href="${site()}" style="display:inline-block;padding:15px 32px;font-size:18px;font-weight:700;color:#241b3a;text-decoration:none">${esc(botao)}</a></td></tr></table>
</td></tr>
<tr><td align="center" style="padding:18px 10px;font-size:12px;line-height:1.6;color:#b9b2d6">Jogatana · ${esc(lema)}<br><a href="${site()}" style="color:#ffc21c;text-decoration:none">${esc(site().replace(/^https?:\/\//, ''))}</a>${quem ? `<br>${esc(quem)}` : ''}</td></tr>
</table></td></tr></table></body></html>`;
  const texto = [titulo, '', ola, '', ...partes.map((x) => (x.codigo ? t(`Código: ${x.codigo}`) : x.linhas ? x.linhas.map((l) => l.join(': ')).join('\n') : x.p ?? x.nota)), '', site(), 'Jogatana', ...(quem ? [quem] : [])].join('\n');
  return { assunto, texto, html };
}

export const ativacao = ({ nome, codigo, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: `${codigo} é o teu código para confirmar o email`, titulo: 'Confirma o teu email', botao: 'Abrir a Jogatana',
  partes: [{ p: 'Escreve este código na aplicação:' }, { codigo }, { p: 'Vale durante 30 minutos.' }, { nota: 'Se não criaste nenhuma conta na Jogatana, ignora este email.' }] });

export const boasVindas = ({ nome, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: 'Bem-vindo à Jogatana 🎉', titulo: 'Email confirmado!', botao: 'Começar a jogar',
  partes: [{ p: 'Já podes usar o mercado, os amigos, as prendas e as compras.' }, { p: 'Entra todos os dias para abrires a tua prenda, e ganha moedas e caixas a jogar.' }] });

export const recuperacao = ({ nome, codigo, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: `${codigo} é o teu código da Jogatana`, titulo: 'Nova palavra-passe', botao: 'Abrir a Jogatana',
  partes: [{ p: 'Pediste para definir uma palavra-passe nova. Este é o teu código:' }, { codigo }, { p: 'Vale durante 15 minutos.' }, { nota: 'Se não foste tu a pedir, ignora este email: a tua palavra-passe continua igual.' }] });

export const entradaAdmin = ({ nome, codigo, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: `${codigo} é o teu código de administrador`, titulo: 'Entrada no painel', botao: 'Abrir a Jogatana',
  partes: [{ p: 'Alguém escreveu a palavra-passe certa da conta de administrador. Para entrar, escreve este código:' }, { codigo }, { p: 'Vale durante 15 minutos.' }, { nota: 'Se não foste tu, muda já a palavra-passe em «Esqueci-me da palavra-passe».' }] });

export const passeMudada = ({ nome, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: 'A tua palavra-passe foi alterada', titulo: 'Palavra-passe alterada',
  partes: [{ p: 'A palavra-passe da tua conta Jogatana acabou de ser alterada. As outras sessões abertas foram terminadas.' }, { nota: 'Se não foste tu, pede já uma palavra-passe nova em «Esqueci-me da palavra-passe» e responde a este email.' }] });

export const compra = ({ nome, pack, valor, quando, referencia, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: `Compra confirmada: ${pack}`, titulo: 'Obrigado pela tua compra!', botao: 'Ver o meu armário',
  partes: [{ p: 'O pagamento está confirmado e o pack já está na tua conta.' }, { linhas: [['Pack', pack], ['Valor (IVA incluído)', `${(valor / 100).toFixed(2).replace('.', ',')} €`], ['Data', quando], ['Referência', referencia]] },
    { nota: 'Pediste a entrega imediata do conteúdo digital e aceitaste que, por isso, perdes o direito de livre resolução de 14 dias. Guarda este email como comprovativo. Para qualquer problema com a compra, responde a este email.' }] });

export const contaApagada = ({ nome, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: 'A tua conta foi apagada', titulo: 'Conta apagada', botao: 'Voltar à Jogatana',
  partes: [{ p: 'A tua conta Jogatana foi apagada, com as moedas, os itens e as compras. Obrigado por teres jogado connosco.' }] });

const euros = (v) => `${(v / 100).toFixed(2).replace('.', ',')} €`;
export const encomenda = ({ nome, produto, valor, referencia, vendedor, lingua }) => montar({ vendedor, lingua, nome, assunto: `Encomenda recebida: ${produto}`, titulo: 'Obrigado pela tua encomenda!',
  partes: [{ p: 'O pagamento está confirmado. Vamos preparar a tua encomenda e enviá-la para a morada que indicaste.' }, { linhas: [['Produto', produto], ['Total com portes', euros(valor)], ['Referência', referencia]] },
    { nota: 'Tens 14 dias, a contar de quando a recebes, para desistir da compra. Para qualquer assunto, responde a este email.' }] });
export const encomendaNova = ({ nome, produto, valor, referencia, vendedor, lingua }) => montar({ vendedor, lingua, nome: vendedor?.nome || 'dono', assunto: `Nova encomenda: ${produto}`, titulo: 'Tens uma encomenda para enviar',
  partes: [{ linhas: [['Produto', produto], ['Cliente', nome], ['Total', euros(valor)], ['Referência', referencia]] }, { p: 'A morada está no pagamento, no painel da Stripe. Marca como enviada em Painel → Produtos.' }] });
