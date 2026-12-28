// Visitas (sem identificar ninguém), aviso de manutenção e ecrã de manutenção.
const emHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
import { IMG } from './images.js';

const ANTES = 48 * 3_600_000;
const hora = (t) => new Date(t).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function criarEstado({ api, config, conta, reler }) {
  // só vale o que foi lido agora do servidor: sem internet os jogos continuam a abrir
  let man = null, passar = false, fechado = null;

  function elemento(id) {
    let e = document.getElementById(id);
    if (!e) { e = document.createElement('div'); e.id = id; document.body.append(e); }
    return e;
  }
  function pintar() {
    const agora = Date.now(), m = man;
    const ativa = !!m && (m.ligada || !!(m.de && m.ate && m.de <= agora && agora < m.ate));
    const admin = !!conta()?.admin;
    const ecra = document.getElementById('manutencao');
    if (ativa && !admin && !passar) {
      const foto = config().capas?.manutencao ?? IMG.logo;
      const e = elemento('manutencao');
      const html = `<img src="${emHtml(foto)}" alt=""><h2>Voltamos já!</h2><p>${emHtml(m.texto || 'Estamos a fazer melhorias na Jogatana.')}</p>${m.ate && m.ate > agora ? `<p class="nota">Previsão: ${hora(m.ate)}</p>` : ''}<button class="ligacao" id="sou-admin">Sou o administrador</button>`;
      if (e.dataset.html !== html) {
        e.innerHTML = html; e.dataset.html = html;
        e.querySelector('#sou-admin').onclick = () => { passar = true; pintar(); };
      }
    } else ecra?.remove();

    // faixa: manutenção marcada para breve, ou lembrete ao administrador
    const chave = `${m?.de}|${m?.ligada}`;
    const texto = ativa && admin ? '🔧 Manutenção ligada: só tu consegues usar o site.'
      : !ativa && m?.de > agora && m.de - agora < ANTES ? `🔧 Manutenção a ${hora(m.de)}${m.texto ? `. ${m.texto}` : ''}` : '';
    const faixa = document.getElementById('faixa');
    if (!texto || fechado === chave) return faixa?.remove();
    const f = elemento('faixa');
    if (f.dataset.texto !== texto) {
      f.innerHTML = `<span>${emHtml(texto)}</span><button aria-label="Fechar">✕</button>`; f.dataset.texto = texto;
      f.querySelector('button').onclick = () => { fechado = chave; pintar(); };
    }
  }

  // conta as visitas: uma por abertura, e diz se é a primeira de hoje ou de sempre
  function visita() {
    if (conta()?.admin) return;
    try {
      if (sessionStorage.getItem('visita')) return;
      sessionStorage.setItem('visita', '1');
      const hoje = new Date().toISOString().slice(0, 10), antes = localStorage.getItem('visita');
      localStorage.setItem('visita', hoje);
      api('visita', { primeira: antes !== hoje, nova: !antes });
    } catch { /* sem armazenamento não se conta */ }
  }

  setTimeout(visita, 1200);
  setInterval(() => { if (document.visibilityState === 'visible') { reler(); pintar(); } }, 90_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reler(); });
  return { aplicar: (m) => { man = m ?? null; pintar(); }, pintar };
}
