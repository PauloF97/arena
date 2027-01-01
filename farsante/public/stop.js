// Stop: uma letra, várias categorias, cada um escreve no seu telemóvel. As regras estão em
// sala-jogos.js (servidor); aqui estão as categorias e os ecrãs.
import { tocar } from './sons.js';
import { lingua } from './i18n.js';
import { IMG } from './images.js';

export const STOP_CATS = { nome: 'Nome', animal: 'Animal', pais: 'País ou cidade', comida: 'Comida', objeto: 'Objeto', profissao: 'Profissão', cor: 'Cor', marca: 'Marca', filme: 'Filme ou série', desporto: 'Desporto', corpo: 'Parte do corpo', famoso: 'Famoso' };
export const STOP_DEFEITO = ['nome', 'animal', 'pais', 'comida', 'objeto', 'profissao'];
// quem joga não tem limite; o máximo é só uma proteção do servidor
export const STOP_MIN = 3, STOP_MAX = 200, STOP_LETRAS_CAT = 24;
export const STOP_MINHAS = 150;
export const STOP_MIN_LETRAS = 3;
// as categorias criadas por quem joga vão como «+Nome»; as de origem pelo id
export const nomeCat = (c) => (c[0] === '+' ? c.slice(1).split('|')[0] : STOP_CATS[c]);
// quem cria uma categoria pode dar-lhe um destes ícones; vai junto do nome: «+Nome|animais»
export const ICONES_CAT = ['animais', 'natureza', 'comida', 'lugares', 'profissoes', 'familia', 'cinema', 'celebridades', 'personagens', 'futebol', 'atletas', 'marcas', 'passatempos', 'educacao', 'festa', 'natal', 'halloween', 'namoro'];
export const iconeCat = (c) => (c[0] === '+' ? c.split('|')[1] ?? null : null);
// sem K, Q, W, X, Y e Z: quase não há respostas em português
export const LETRAS = 'ABCDEFGHIJLMNOPRSTUV';
// cada língua usa as letras em que há palavras que cheguem
export const LETRAS_DE = { pt: LETRAS, en: 'ABCDEFGHIJKLMNOPRSTW', es: 'ABCDEFGHIJLMNOPRSTUV' };
export const ABECEDARIO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// as que podem sair: as da língua, menos as que o anfitrião tirou, mais as que acrescentou
export const letrasQuePodem = (lingua, o = {}) => { const base = LETRAS_DE[lingua] ?? LETRAS; return [...ABECEDARIO].filter((l) => (base.includes(l) ? !o.fora?.includes(l) : !!o.extra?.includes(l))); };

const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const respostaServe = (texto, letra) => { const t = simples(texto); return t.length >= 2 && t.startsWith(simples(letra)); };

export function criarStop({ $, esc, botao, enviar, sala, manda, desenho, acabar, vibrar, boneco, ajuda }) {
  let rasc = null, envio = null, ultimo = null, relogio = null, roda = null;

  const mandar = () => { clearTimeout(envio); envio = null; if (rasc) enviar({ t: 'respostas', r: rasc }); };
  const cheio = (letra) => rasc?.every((t) => respostaServe(t, letra));

  const ICO = {
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="3"/><rect x="9.5" y="10" width="5" height="12" rx="2.5"/></svg>',
    jogadores: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="5"/><path d="M3 22c0-6 4-9 9-9s9 3 9 9z"/></svg>',
    conversa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6 3 2 6.700 2 11c0 2.300 1.200 4.400 3 5.800L4 22l5.500-3.200c.8.100 1.600.2 2.500.2 6 0 10-3.600 10-8S18 3 12 3z"/></svg>',
    taca: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12v3h4v2c0 3-2 5-4.500 5.400A6 6 0 0 1 13.500 16v2H17v4H7v-4h3.500v-2a6 6 0 0 1-4-3.600C4 12 2 10 2 7V5h4zM4 7c0 1.400.8 2.500 2 3V7zm16 0h-2v3c1.200-.5 2-1.600 2-3z"/></svg>',
  };
  // informação, jogadores, a letra e conversa; para sair é o ✕ da aplicação
  const topo = (m, meio = esc(m.letra)) => `<header class="st-cab">
    <button class="st-h" data-a="stopInfo" aria-label="Informação">${ICO.info}</button>
    <button class="st-h" data-a="stopJogadores" aria-label="Jogadores">${ICO.jogadores}<sup>${m.jogadores.length}</sup></button>
    <div class="st-h l">${meio}</div>
    <button class="st-h" data-a="conversaAbrir" aria-label="Conversa">${ICO.conversa}<sup class="st-novas" hidden></sup></button></header>`;

  const CORES = ['roxo', 'laranja', 'agua', 'rosa', 'azul', 'verde'];
  const idDe = (nome) => Object.keys(STOP_CATS).find((id) => STOP_CATS[id] === nome) ?? 'outra';
  const icone = (nome, escolhido) => `<img src="${esc(IMG.categorias[escolhido] ?? IMG.stop[idDe(nome)])}" alt="">`;

  // informação e jogadores: uma folha por cima, que não desaparece quando o ecrã se redesenha
  const fechar = () => document.getElementById('st-folha')?.remove();
  function folha(qual) {
    fechar();
    const s = sala(), m = s.m, o = s.opc.stop;
    const corpo = qual === 'info'
      ? `<h2>Informação</h2>
        <div class="st-dados"><p><small>Ronda</small><b>${m.n}/${m.total}</b></p><p><small>Tempo máximo</small><b>${m.semTempo ? '∞' : `${m.tempo} s`}</b></p></div>
        <p class="centro nota">Letras que podem sair</p>
        <p class="st-abc-lista">${letrasQuePodem(lingua, o).map((l) => `<span>${l}</span>`).join('')}</p>
        <div class="st-como">${ajuda()}</div>${manda() ? botao('onlineTerminar', 'Terminar o jogo', 'fantasma') : ''}`
      : `<h2>Jogadores</h2>${m.jogadores.map((j, i) => `<div class="st-j ${j.ligado ? '' : 'off'}"><img src="${boneco(j, i)}" alt="">
          ${i === m.eu ? `<b>${esc(j.nome)}</b>` : `<button class="quem" data-a="onlineModerar" data-n="${esc(j.nome)}">${esc(j.nome)}</button>`}<i>★ ${m.pontos[i]}</i></div>`).join('')}`;
    document.body.insertAdjacentHTML('beforeend', `<div id="st-folha"><div><button class="st-x" data-a="stopFechar" aria-label="Fechar">✕</button>${corpo}</div></div>`);
  }

  // a barra do tempo, com os segundos que faltam
  const barra = () => '<div class="st-barra"><span class="st-relogio"></span><u><i id="st-cheio"></i></u><b id="st-tempo"></b></div>';
  function contar(ate, total) {
    clearInterval(relogio);
    let antes = null;
    const pintar = () => {
      const el = $('#st-tempo');
      if (!el) return clearInterval(relogio);
      const s = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      el.classList.toggle('fim', s <= 10);
      $('#st-cheio').style.width = `${Math.max(0, Math.min(100, (100 * (ate - Date.now())) / total))}%`;
      if (s !== antes && antes !== null && s <= 5) tocar(s ? 'tique' : 'tempo');
      antes = s;
    };
    relogio = setInterval(pintar, 200);
    pintar();
  }

  function letra(m) {
    rasc = null;
    const chave = `stop-letra-${m.n}`;
    if (!desenho(chave, 'grelha st', `${topo(m, '?')}<p class="centro grande">Ronda ${m.n} de ${m.total}</p><p class="centro grande">A letra é…</p><div class="st-letra" id="st-roda">?</div><p class="centro grande" id="st-comeca">A sortear…</p>`)) return;
    fechar();
    clearInterval(roda);
    const paraEm = Date.now() + 1500;
    roda = setInterval(() => {
      const el = $('#st-roda');
      if (!el) return clearInterval(roda);
      if (Date.now() < paraEm) { const abc = [...new Set([...letrasQuePodem(lingua, sala()?.opc?.stop), m.letra])]; el.textContent = abc[Math.floor(Math.random() * abc.length)]; return; }
      clearInterval(roda);
      el.textContent = m.letra; el.classList.add('parou');
      $('#st-comeca').textContent = 'Prepara-te!';
      tocar('revelar'); vibrar(80);
    }, 90);
  }

  // o sinal gigante: passa depressa e não apanha toques, porque ainda há 5 segundos para escrever
  function sinal(m, quem) {
    document.querySelector('.st-sinal')?.remove();
    const frase = quem ? `✋ ${m.parou === m.eu ? 'Disseste' : `${esc(quem.nome)} disse`} STOP!` : m.semTempo ? '✋ Ronda acabada!' : '⏰ Tempo!';
    document.body.insertAdjacentHTML('beforeend', `<div class="st-sinal" aria-hidden="true"><span class="raios"></span><b>STOP</b>${quem ? `<img src="${boneco(quem, m.parou)}" alt="">` : ''}<p>${frase}</p></div>`);
    const el = document.querySelector('.st-sinal');
    setTimeout(() => el.remove(), 1600);
    return frase;
  }

  function escrever(m) {
    const chave = `stop-escrever-${m.n}`, parou = m.fase === 'parou';
    rasc ??= m.cats.map((_, i) => m.minhas?.[i] ?? '');
    const cartoes = m.cats.map((c, i) => `<label class="st-cat ${CORES[i % CORES.length]}">${icone(c, m.icones?.[i])}<span>${esc(c)}</span><input data-stop="${i}" maxlength="30" autocomplete="off" enterkeyhint="next" aria-label="Começa por ${m.letra}" value="${esc(rasc[i])}" ${m.eu < 0 ? 'disabled' : ''}></label>`).join('');
    const novo = desenho(chave, 'grelha st', `${topo(m)}<div id="st-aviso"></div>
      <div class="st-cartoes">${cartoes}</div>
      <footer class="st-pe">${m.eu < 0 ? '<small>Entras no próximo jogo.</small>' : '<button class="st-stop" data-a="stopParar">STOP!</button><small id="st-dica">Preenche tudo para poderes carregar</small>'}${m.semTempo && manda() && m.fase === 'escrever' ? botao('forcar', 'Acabar a ronda', 'fantasma st-acabar') : ''}${barra()}</footer>`);
    if (novo) {
      ultimo = null;
      if (m.semTempo && !parou) { clearInterval(relogio); $('#st-tempo').textContent = '∞'; }
      else if (!parou) contar(m.ate, m.tempo * 1000);
    }
    botaoStop(m);
    // sem tempo não há barra para mostrar (só nos 5 segundos depois do STOP)
    $('.st-barra').hidden = m.semTempo && !parou;
    // alguém carregou em STOP (ou o tempo acabou): manda já o que está escrito e o que ainda vier
    if (parou && ultimo !== chave) {
      ultimo = chave;
      const quem = m.parou == null ? null : m.jogadores[m.parou];
      const frase = sinal(m, quem);
      $('#st-aviso').innerHTML = `<div class="st-aviso">${frase}<small>${quem ? 'Tens 5 segundos para acabar' : 'A guardar as respostas…'}</small></div>`;
      contar(m.ate, 5000);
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
    const cartoes = m.itens.map((x) => {
      const j = m.jogadores[x.j], meu = x.j === m.eu;
      const votar = !meu && x.podeVetar && m.eu >= 0
        ? `<div class="st-voto"><button class="${x.vetei ? '' : 'on'}" data-a="stopVeto" data-v="${x.j}" data-sim="">👍 Vale</button><button class="nao ${x.vetei ? 'on' : ''}" data-a="stopVeto" data-v="${x.j}" data-sim="1" aria-label="Não vale">👎</button></div>` : '';
      return `<div class="st-resp ${x.motivo ? 'zero' : ''}"><em>+${x.pts}</em>
        <div class="st-quem"><img src="${boneco(j, x.j)}" alt="">${meu ? '<span>Tu</span>' : `<button class="quem" data-a="onlineModerar" data-n="${esc(j.nome)}">${esc(j.nome)}</button>`}</div>
        <b>${x.texto ? esc(x.texto) : '—'}</b>${x.motivo ? `<i class="dito">${motivo[x.motivo]}</i>` : ''}${votar}
        ${!meu && x.texto && x.motivo ? `<button class="st-denunciar" data-a="onlineModerar" data-n="${esc(j.nome)}">Denunciar</button>` : ''}</div>`;
    }).join('');
    desenho(null, 'grelha st', `${topo(m)}<div class="st-titulo">${icone(m.cats[m.cat], m.icones?.[m.cat])}<h2>${esc(m.cats[m.cat])}</h2></div>
      <p class="centro nota">${m.cat + 1} de ${m.cats.length} categorias</p>
      <div class="st-respostas">${cartoes}</div>
      <p class="centro nota">Toca em 👎 se não vale. Se a maioria recusar, fica com zero.</p>
      <p class="centro nota">Repetida vale 5, única vale 10, vazia vale 0.</p>
      <footer class="st-pe">${m.eu >= 0 ? botao('stopVisto', m.euVi ? 'À espera dos outros…' : 'Está visto', 'ouro', m.euVi ? 'disabled' : '') : ''}<small>${m.vistos} de ${m.quantos} já viram</small>${manda() ? botao('forcar', 'Avançar sem esperar', 'fantasma') : ''}${barra()}</footer>`);
    contar(m.ate, m.msValidar);
  }
  // o que ficou por enviar já não serve
  const mandarFeito = () => { clearTimeout(envio); clearInterval(relogio); rasc = null; };

  function parcial(m) {
    mandarFeito();
    const ordem = m.jogadores.map((j, i) => ({ j, i, ronda: m.ronda[i], total: m.pontos[i] })).sort((a, b) => b.total - a.total);
    const podio = [1, 0, 2].filter((k) => ordem[k]).map((k) => { const x = ordem[k]; return `<div class="st-lugar l${k + 1}"><img src="${boneco(x.j, x.i)}" alt=""><p>${esc(x.j.nome)}</p><div><b>${k + 1}</b><span>★ ${x.total}</span><small>+${x.ronda}</small></div></div>`; }).join('');
    const resto = ordem.slice(3).map((x, k) => `<div class="st-j"><em>${k + 4}</em><img src="${boneco(x.j, x.i)}" alt=""><b>${esc(x.j.nome)}</b><small>+${x.ronda}</small><i>★ ${x.total}</i></div>`).join('');
    const novo = desenho(null, 'grelha st', `${topo(m, ICO.taca)}<div class="st-titulo"><h2>Ronda ${m.n} de ${m.total}</h2></div><p class="centro nota">Classificação</p>
      <div class="st-podio">${podio}</div>${resto}
      <footer class="st-pe">${m.eu >= 0 ? botao('stopPronto', m.euPronto ? 'À espera dos outros…' : 'Estou pronto', 'ouro', m.euPronto ? 'disabled' : '') : ''}<small>${m.prontos} de ${m.quantos} prontos</small>${manda() ? botao('forcar', m.n >= m.total ? 'Ver quem ganhou' : 'Avançar sem esperar', 'fantasma') : ''}</footer>`);
    if (novo) fechar();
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
    // fora do Stop (ou já no fim) não fica nenhuma folha por cima
    limpar(naSala) { if (!(naSala && document.querySelector('#st-folha[data-sala]'))) fechar(); document.querySelector('.st-sinal')?.remove(); },
    ACOES: {
      stopInfo: () => folha('info'),
      stopJogadores: () => folha('jogadores'),
      stopFechar: fechar,
      stopPronto: () => enviar({ t: 'pronto' }),
      stopParar: () => { if (cheio(sala().m.letra)) { clearTimeout(envio); enviar({ t: 'stop', r: rasc }); } },
      stopVeto: (d) => { vibrar(30); enviar({ t: 'veto', cat: sala().m.cat, de: Number(d.v), sim: d.sim === '1' }); },
      stopVisto: () => enviar({ t: 'visto', cat: sala().m.cat }),
    },
  };
}
