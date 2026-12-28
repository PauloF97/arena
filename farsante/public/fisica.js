// Produtos físicos na Loja e o código de desbloqueio que vai com eles.
// Só aparece a quem o dono quiser (ver painel → Produtos) e nunca dentro da aplicação das lojas.
import { NA_LOJA } from './lojas.js';
import { ITEM } from './catalogo.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
const euros = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;
export const verFisica = (modo, conta) => !NA_LOJA && !!conta && (modo === 'todos' || (modo === 'admin' && !!conta.admin));

export function criarFisica({ E, $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, previa, abas, foto, modo }) {
  let dados = null;
  const carregar = () => api('produtos').then((r) => { if (r.erro) return aviso(r.erro); dados = r; if (E.ecra === 'produtos') ir('produtos'); });

  const ECRAS = {
    produtos() {
      if (!verFisica(modo(), conta())) return ir('loja');
      if (!dados) carregar();
      const cartoes = (dados?.produtos ?? []).map((p) => {
        const img = foto(`produto-${p.id}`), item = ITEM[p.item];
        return `<div class="pack produto">${img ? `<img class="pack-foto" src="${esc(img)}" alt="${esc(p.nome)}">` : ''}<b>${esc(p.nome)}</b>${p.desc ? `<small>${esc(p.desc)}</small>` : ''}
          ${item ? `<div class="oferta"><span class="pv">${previa(item)}</span><small>Vem com um código que desbloqueia <b>${esc(item.nome)}</b> no jogo.</small></div>` : ''}
          <button class="btn ouro" data-a="encomendar" data-v="${p.id}" ${dados.aberta ? '' : 'disabled'}>${euros(p.preco)}${dados.aberta ? '' : ' · em breve'}</button><small>+ ${euros(dados.portes)} de portes (Portugal)</small></div>`;
      }).join('');
      const minhas = (dados?.encomendas ?? []).map((e) => `<li><b>${esc(e.nome)}</b><span>${new Date(e.quando).toLocaleDateString('pt-PT')} · ${esc(e.estado)}</span></li>`).join('');
      ecra(null, 'hub com-nav', `${cabecalho('Loja', moedas())}${abas('produtos')}
        ${modo() === 'admin' ? '<p class="recado">👀 Só tu vês isto. Liga para todos em Painel → Produtos.</p>' : ''}
        ${botao('codigo', '🎟️ Tenho um código', 'claro')}
        ${!dados ? '<p class="centro">A abrir…</p>' : cartoes || '<p class="centro">Ainda não há produtos.</p>'}
        ${minhas ? `<h2 class="centro">As tuas encomendas</h2><ul class="respostas">${minhas}</ul>` : ''}
        ${nav('loja')}`);
    },
    codigo() {
      if (!verFisica(modo(), conta())) return ir('perfil');
      ecra(null, 'hub', `${cabecalho('Código')}<p class="centro">Escreve o código que veio com o teu produto Jogatana.</p>
        <input class="campo codigo-campo" id="codigoProduto" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" aria-label="Código">
        <footer>${botao('resgatar', 'Desbloquear', 'ouro')}</footer>`);
    },
  };

  let voltaCodigo = 'perfil';
  const ACOES = {
    codigo: () => { voltaCodigo = E.ecra === 'produtos' ? 'produtos' : 'perfil'; ir('codigo'); },
    encomendar: async (d) => {
      const p = dados?.produtos.find((x) => x.id === d.v);
      if (!p) return;
      if (!(await confirmar(`${p.nome}: ${euros(p.preco)} mais ${euros(dados.portes)} de portes, com IVA. A seguir indicas a morada e pagas. Se tens menos de 18 anos, pede primeiro aos teus pais. Continuar?`))) return;
      const r = await api('encomendar', { produto: p.id, aceito: true });
      if (r.erro) return aviso(r.erro);
      location.href = r.url;
    },
    resgatar: async () => {
      const r = await api('resgatar', { codigo: $('#codigoProduto').value });
      if (r.erro) return aviso(r.erro);
      definir(r.conta); aviso(`Desbloqueado: ${ITEM[r.item].nome}!`); ir('armario');
    },
  };
  return { ECRAS, ACOES, voltarCodigo: () => voltaCodigo, esquecer: () => { dados = null; }, recarregar: () => { dados = null; } };
}
