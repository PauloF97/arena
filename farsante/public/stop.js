// Stop: uma letra, várias categorias, cada um escreve no seu telemóvel. As regras estão em
// sala-jogos.js (servidor); aqui estão as categorias e os ecrãs.
import { tocar } from './sons.js';
import { lingua } from './i18n.js';

export const STOP_CATS = { nome: 'Nome', animal: 'Animal', pais: 'País ou cidade', comida: 'Comida', objeto: 'Objeto', profissao: 'Profissão', cor: 'Cor', marca: 'Marca', filme: 'Filme ou série', desporto: 'Desporto', corpo: 'Parte do corpo', famoso: 'Famoso' };
export const STOP_DEFEITO = ['nome', 'animal', 'pais', 'comida', 'objeto', 'profissao'];
// quem joga não tem limite; o máximo é só uma proteção do servidor
export const STOP_MIN = 3, STOP_MAX = 200, STOP_LETRAS_CAT = 24;
export const STOP_MINHAS = 150;
export const STOP_MIN_LETRAS = 3;
// as categorias criadas por quem joga vão como «+Nome»; as de origem pelo id
export const nomeCat = (c) => (c[0] === '+' ? c.slice(1) : STOP_CATS[c]);
// sem K, Q, W, X, Y e Z: quase não há respostas em português
export const LETRAS = 'ABCDEFGHIJLMNOPRSTUV';
// cada língua usa as letras em que há palavras que cheguem
export const LETRAS_DE = { pt: LETRAS, en: 'ABCDEFGHIJKLMNOPRSTW', es: 'ABCDEFGHIJLMNOPRSTUV' };

const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const respostaServe = (texto, letra) => { const t = simples(texto); return t.length >= 2 && t.startsWith(simples(letra)); };

export function criarStop({ $, esc, botao, enviar, sala, manda, cab, desenho, acabar, vibrar }) {
  let rasc = null, envio = null, ultimo = null, relogio = null, roda = null;

  const mini = (l) => `<div class="st-letra mini">${l}</div>`;
  const mandar = () => { clearTimeout(envio); envio = null; if (rasc) enviar({ t: 'respostas', r: rasc }); };
  const cheio = (letra) => rasc?.every((t) => respostaServe(t, letra));

  function contar(ate) {
    clearInterval(relogio);
    let antes = null;
    const pintar = () => {
      const el = $('#st-tempo');
      if (!el) return clearInterval(relogio);
      const s = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      el.classList.toggle('fim', s <= 10);
      if (s !== antes && antes !== null && s <= 5) tocar(s ? 'tique' : 'tempo');
      antes = s;
    };
    relogio = setInterval(pintar, 200);
    pintar();
  }

  function letra(m) {
    rasc = null;
    const chave = `stop-letra-${m.n}`;
    if (!desenho(chave, 'grelha', `${cab(`Ronda ${m.n} de ${m.total}`)}<p class="centro grande">A letra é…</p><div class="st-letra" id="st-roda">?</div><p class="centro grande" id="st-comeca">A sortear…</p>`)) return;
    clearInterval(roda);
    const paraEm = Date.now() + 1500;
    roda = setInterval(() => {
      const el = $('#st-roda');
      if (!el) return clearInterval(roda);
      if (Date.now() < paraEm) { const fora = sala()?.opc?.stop?.fora ?? [], abc = [...(LETRAS_DE[lingua] ?? LETRAS)].filter((l) => !fora.includes(l) || l === m.letra); el.textContent = abc[Math.floor(Math.random() * abc.length)]; return; }
      clearInterval(roda);
      el.textContent = m.letra; el.classList.add('parou');
      $('#st-comeca').textContent = 'Prepara-te!';
      tocar('revelar'); vibrar(80);
    }, 90);
  }

  function escrever(m) {
    const chave = `stop-escrever-${m.n}`, parou = m.fase === 'parou';
    rasc ??= m.cats.map((_, i) => m.minhas?.[i] ?? '');
    const novo = desenho(chave, 'grelha', `${cab(`Ronda ${m.n} de ${m.total}`)}<div id="st-aviso"></div>
      <div class="st-topo">${mini(m.letra)}<div class="cronometro pequeno" id="st-tempo"></div></div>
      ${m.cats.map((c, i) => `<label class="st-cat"><span>${esc(c)}</span><input data-stop="${i}" maxlength="30" autocomplete="off" enterkeyhint="next" placeholder="Começa por ${m.letra}" value="${esc(rasc[i])}" ${m.eu < 0 ? 'disabled' : ''}></label>`).join('')}
      <footer>${m.eu < 0 ? '<small>Entras no próximo jogo.</small>' : '<button class="st-stop" data-a="stopParar">STOP!</button><small id="st-dica">Preenche tudo para poderes carregar</small>'}${m.semTempo && manda() && m.fase === 'escrever' ? botao('forcar', 'Acabar a ronda', 'fantasma st-acabar') : ''}${acabar()}</footer>`);
    if (novo) {
      ultimo = null;
      if (m.semTempo && !parou) { clearInterval(relogio); $('#st-tempo').textContent = '∞'; }
      else contar(m.ate);
    }
    botaoStop(m);
    // alguém carregou em STOP (ou o tempo acabou): manda já o que está escrito e o que ainda vier
    if (parou && ultimo !== chave) {
      ultimo = chave;
      const quem = m.parou == null ? null : m.jogadores[m.parou];
      $('#st-aviso').innerHTML = `<div class="st-aviso">${quem ? `✋ ${m.parou === m.eu ? 'Disseste' : `${esc(quem.nome)} disse`} STOP!` : m.semTempo ? '✋ Ronda acabada!' : '⏰ Tempo!'}<small>${quem ? 'Tens 5 segundos para acabar' : 'A guardar as respostas…'}</small></div>`;
      contar(m.ate);
      vibrar([120, 60, 120]); tocar('tempo');
      if (m.eu >= 0) { mandar(); setTimeout(mandar, Math.max(0, m.ate - Date.now() - 900)); }
    }
  }

  function botaoStop(m) {
    const b = $('.st-stop'), d = $('#st-dica');
    if (!b) return;
    b.hidden = d.hidden = m.fase === 'parou';
    const fim = $('.st-acabar');
    if (fim) fim.hidden = m.fase === 'parou';
    b.disabled = !cheio(m.letra);
    d.textContent = b.disabled ? 'Preenche tudo para poderes carregar' : 'Já podes!';
  }

  function validar(m) {
    mandarFeito();
    const motivo = { vazio: 'Sem resposta', letra: `Não começa por ${m.letra}`, recusada: 'Recusada' };
    const linhas = m.itens.map((x) => {
      const j = m.jogadores[x.j], meu = x.j === m.eu;
      return `<div class="st-resp"><b>${x.texto ? esc(x.texto) : '—'}<small>${meu ? `${esc(j.nome)} (tu)` : `<button class="quem" data-a="onlineModerar" data-n="${esc(j.nome)}">${esc(j.nome)}</button>`}${x.motivo && x.motivo !== 'vazio' ? ` · <i class="dito">${motivo[x.motivo]}</i>` : ''}</small></b>
        <i class="${x.pts === 10 ? '' : x.pts ? 'meio' : 'zero'}">${x.pts ? `+${x.pts}` : '0'}</i>${meu || !x.podeVetar || m.eu < 0 ? '<span class="st-sem"></span>' : `<button class="${x.vetei ? 'on' : ''}" data-a="stopVeto" data-v="${x.j}" data-sim="${x.vetei ? '' : '1'}" aria-label="Não vale">👎</button>`}</div>`;
    }).join('');
    desenho(null, 'grelha', `${cab(esc(m.cats[m.cat]))}<div class="st-topo">${mini(m.letra)}<span>${m.cat + 1} de ${m.cats.length} categorias</span></div>
      <p class="centro nota">Toca em 👎 se não vale. Se a maioria recusar, fica com zero.</p>${linhas}
      <p class="centro nota">Repetida vale 5, única vale 10, vazia vale 0.</p>
      <footer>${m.eu >= 0 ? botao('stopVisto', m.euVi ? 'À espera dos outros…' : 'Está visto', 'claro', m.euVi ? 'disabled' : '') : ''}<small>${m.vistos} de ${m.quantos} já viram</small>${manda() ? botao('forcar', 'Avançar sem esperar', 'fantasma') : ''}${acabar()}</footer>`);
  }
  // o que ficou por enviar já não serve
  const mandarFeito = () => { clearTimeout(envio); clearInterval(relogio); rasc = null; };

  function parcial(m) {
    mandarFeito();
    const ordem = m.jogadores.map((j, i) => ({ nome: j.nome, ronda: m.ronda[i], total: m.pontos[i] })).sort((a, b) => b.total - a.total);
    desenho(`stop-parcial-${m.n}`, 'grelha', `${cab(`Ronda ${m.n} de ${m.total}`)}<p class="centro grande">Placar</p>
      <ul class="respostas">${ordem.map((x, i) => `<li class="${i === 0 ? 'lider' : ''}"><b>${esc(x.nome)}</b><span><small>+${x.ronda}</small> ${x.total} pontos</span></li>`).join('')}</ul>
      <footer>${manda() ? botao('forcar', m.n >= m.total ? 'Ver quem ganhou' : 'Próxima letra', 'claro') : '<small>À espera do anfitrião…</small>'}${acabar()}</footer>`);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('input', (e) => {
      const i = e.target.dataset?.stop, m = sala()?.m;
      if (i === undefined || !rasc || m?.jogo !== 'stop') return;
      rasc[Number(i)] = e.target.value;
      botaoStop(m);
      clearTimeout(envio);
      envio = setTimeout(mandar, m.fase === 'parou' ? 300 : 1200);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.dataset?.stop === undefined) return;
      e.preventDefault();
      const seguinte = $(`[data-stop="${Number(e.target.dataset.stop) + 1}"]`);
      if (seguinte) seguinte.focus(); else e.target.blur();
    });
  }

  return {
    desenhar() { const m = sala().m; return ({ letra, escrever, parou: escrever, validar, parcial })[m.fase](m); },
    ACOES: {
      stopParar: () => { if (cheio(sala().m.letra)) { clearTimeout(envio); enviar({ t: 'stop', r: rasc }); } },
      stopVeto: (d) => { vibrar(30); enviar({ t: 'veto', cat: sala().m.cat, de: Number(d.v), sim: d.sim === '1' }); },
      stopVisto: () => enviar({ t: 'visto', cat: sala().m.cat }),
    },
  };
}
