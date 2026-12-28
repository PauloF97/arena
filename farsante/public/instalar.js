// Aviso no iPhone para pôr a Jogatana no ecrã principal. A Apple não deixa o site instalar sozinho,
// por isso só se explicam os passos; dentro do Instagram e afins diz-se para abrir no Safari.
import { IMG } from './images.js';
import { NA_LOJA } from './lojas.js';

const ESPERA = 20; // segundos na página principal
const DE_NOVO = 7 * 24 * 60 * 60 * 1000;
const CHAVE = 'jogatana.instalar';

export const eIPhone = (ua, toques = 0) => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1);
// navegadores de dentro de outras aplicações, onde não há «Adicionar ao ecrã principal»
export const dentroDeApp = (ua) => /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat/i.test(ua) || !/Safari\//.test(ua);

const PARTILHAR = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 6.5 12 2.8l4 3.7M7 10H5v11h14V10h-2"/></svg>';
const MAIS = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const passo = (n, desenho, texto) => `<li><b>${n}</b><span>${texto}</span><i>${desenho}</i></li>`;

function conteudo(noutraApp) {
  const [titulo, texto, passos, acao, rotulo] = noutraApp
    ? ['Abre no Safari', 'Aqui dentro desta aplicação não dá para instalar.',
      passo(1, '···', 'Toca nos <strong>três pontos</strong> no canto de cima') + passo(2, '🧭', 'Escolhe <strong>Abrir no navegador</strong>') + passo(3, MAIS, 'No Safari, mostramos como instalar'),
      'instalarCopiar', 'Copiar o link']
    : ['Põe a Jogatana no teu iPhone', 'Fica com ícone próprio e em ecrã inteiro.',
      passo(1, PARTILHAR, 'Toca em <strong>Partilhar</strong><br><small>(ou dentro do botão ···)</small>') + passo(2, MAIS, 'Escolhe <strong>Adicionar ao ecrã principal</strong>') + passo(3, '✓', 'Toca em <strong>Adicionar</strong>'),
      'instalarFechar', 'Percebi'];
  return `<div class="veu" data-a="instalarFechar"></div><div class="folha instalar"><img src="${IMG.icone}" alt=""><h2>${titulo}</h2><p>${texto}</p><ol>${passos}</ol>
    <button class="btn claro" data-a="${acao}">${rotulo}</button><button class="btn fantasma" data-a="instalarFechar">Agora não</button></div>`;
}

export function criarInstalar({ E, $, aviso, esbater }) {
  const ua = navigator.userAgent;
  const instalada = () => navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const fechar = () => { esbater($('#folha')); document.body.classList.remove('preso'); };
  const visto = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return Date.now(); } };

  if (!NA_LOJA && eIPhone(ua, navigator.maxTouchPoints) && !instalada() && Date.now() - visto() > DE_NOVO) {
    let segundos = 0;
    const relogio = setInterval(() => {
      // só conta o tempo na página principal, sem jogo nem outra janela à frente
      if (document.hidden || E.ecra !== 'hub' || E.noJogo || $('#folha').innerHTML || $('#dialogo').innerHTML) return;
      if (++segundos < ESPERA) return;
      clearInterval(relogio);
      try { localStorage.setItem(CHAVE, String(Date.now())); } catch { return; }
      $('#folha').innerHTML = conteudo(dentroDeApp(ua));
      document.body.classList.add('preso');
    }, 1000);
  }

  return {
    ACOES: {
      instalarFechar: fechar,
      instalarCopiar: async () => {
        try { await navigator.clipboard.writeText(location.origin); aviso('Link copiado. Cola-o no Safari.'); fechar(); }
        catch { aviso(`Abre o Safari e escreve ${location.host}`); }
      },
    },
  };
}
