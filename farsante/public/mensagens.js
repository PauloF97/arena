// Caixa de mensagens da Jogatana: avisos e ofertas enviados pelo administrador.
import { lingua, LOCAIS, t } from './i18n.js';
import { ITEM, CAIXAS } from './catalogo.js';
import { IMG } from './images.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
export const NOMES_AJUDAS = { desfazer: 'Desfazer', ordenar: 'Ordenar', heli: 'Levar', remix: 'Remix' };
export const textoOferta = (o) => [o?.moedas && `🪙 ${o.moedas} moedas`, o?.caixa && `🎁 ${CAIXAS[o.caixa]?.nome ?? o.caixa}`, o?.item && `✨ ${ITEM[o.item]?.nome ?? o.item}`, ...Object.entries(o?.ajudas ?? {}).map(([k, n]) => `🚚 ${t(NOMES_AJUDAS[k] ?? k)} ×${n}`)].filter(Boolean).join(' + ');

export function criarMensagensJogador({ E, ecra, ir, aviso, confirmar, api, cabecalho, conta, definir, aoMudar }) {
  let lista = [], carregada = false;
  const porVer = () => (conta() ? lista.filter((m) => !m.lida || (m.oferta && !m.recebida)).length : 0);

  async function atualizar() {
    if (!conta()) { lista = []; return; }
    const antes = porVer(), r = await api('mensagens');
    if (!r.lista) return;
    lista = r.lista; carregada = true;
    if (porVer() !== antes) aoMudar();
    avisarNova();
  }
  // uma vez por mensagem, e só na página principal
  async function avisarNova() {
    const m = lista.find((x) => !x.lida);
    if (!m || E.ecra !== 'hub' || document.getElementById('dialogo').innerHTML || document.getElementById('folha').innerHTML) return;
    try { if (localStorage.getItem('msgAvisada') === m.id) return; localStorage.setItem('msgAvisada', m.id); } catch { return; }
    if (await confirmar(`📬 Mensagem nova da Jogatana: «${m.titulo}». Queres ler?`)) ir('mensagens');
  }
  async function abrirMensagens() {
    const r = await api('mensagens', { marcar: true });
    if (r.lista) { lista = r.lista; carregada = true; if (E.ecra === 'mensagens') desenhar(); }
    else if (r.erro) aviso(r.erro);
  }
  function desenhar() {
    const foto = IMG.mensagem;
    ecra(null, 'hub', `${cabecalho('Mensagens')}${lista.map((m) => `<article class="mensagem">
        ${foto ? `<img src="${esc(foto)}" alt="">` : '<span class="envelope">📬</span>'}
        <b>${esc(m.titulo)}</b><small>${new Date(m.quando).toLocaleDateString(LOCAIS[lingua])}</small><p>${esc(m.texto)}</p>
        ${m.oferta ? `<p class="oferta">${esc(textoOferta(m.oferta))}</p>${m.recebida ? '<p class="nota">Oferta recebida ✓</p>' : `<button class="btn ouro" data-a="msgReceber" data-v="${esc(m.id)}">Receber</button><p class="nota">Até ${new Date(m.expira).toLocaleDateString(LOCAIS[lingua])}.</p>`}` : ''}
      </article>`).join('') || `<p class="centro nota">${carregada ? 'Não tens mensagens.' : 'A carregar…'}</p>`}`);
  }

  return {
    porVer, atualizar, esquecer: () => { lista = []; carregada = false; },
    ECRAS: { mensagens: () => { desenhar(); if (!E.suave) abrirMensagens(); } },
    ACOES: {
      mensagens: () => ir('mensagens'),
      msgReceber: async (d) => {
        const r = await api('mensagemreceber', { id: d.v });
        if (r.erro) return aviso(r.erro);
        lista = r.lista; definir(r.conta); desenhar(); aviso('Recebido!');
      },
    },
  };
}
