// Noite de Jogos: o grupo escreve os nomes uma vez, a aplicação alterna entre jogos
// e há uma pontuação geral. Cada desafio dá 3, 2 e 1 pontos aos três melhores.
import { enumerar } from './i18n.js';
import { tocar } from './sons.js';
import { IMG } from './images.js';
import { LETRAS, STOP_DEFEITO, nomeCat, respostaServe } from './stop.js';

export const MIN_NOITE = 3, MAX_NOITE = 12;
export const DESAFIOS = {
  farsante: { nome: 'Farsante', emoji: '🎭', como: 'Uma ronda: descubram o impostor.' },
  testa: { nome: 'Na Testa', emoji: '📱', como: 'Cada um joga 30 segundos com o telemóvel na testa.' },
  nunca: { nome: 'Eu Nunca', emoji: '🙊', como: '6 frases. Quem ficar com mais vidas ganha.' },
  provavel: { nome: 'Quem É Mais Provável', emoji: '👑', como: '5 perguntas. Ganha quem levar mais votos.' },
  stop: { nome: 'Stop', emoji: '✋', como: 'A mesma letra para todos: cada um escreve à vez, às escondidas.' },
};

// 3, 2 e 1 pontos pelos lugares; empatados ficam no mesmo lugar e quem fez zero não ganha nada
export const pontuar = (brutos) => brutos.map((v) => (v > 0 ? Math.max(0, 3 - brutos.filter((o) => o > v).length) : 0));
// Stop num só telemóvel: respostas[jogador][categoria]; fora = «jogador:categoria» recusadas pelo grupo.
// Vale 10 se for única, 5 se repetida e 0 se vazia, com outra letra ou recusada.
export const STOP_SEGUNDOS = 60;
const igual = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function pontosStop(respostas, letra, fora = new Set()) {
  const vale = (j, c) => respostaServe(respostas[j][c], letra) && !fora.has(`${j}:${c}`);
  return respostas.map((r, j) => r.map((t, c) => (!vale(j, c) ? 0 : respostas.some((o, k) => k !== j && vale(k, c) && igual(o[c]) === igual(t)) ? 5 : 10)));
}
// os jogadores por ordem, com o lugar de cada um
export const classificacao = (nomes, pontos) => nomes.map((nome, i) => ({ nome, i, pontos: pontos[i] }))
  .sort((a, b) => b.pontos - a.pontos || a.i - b.i)
  .map((p) => ({ ...p, lugar: 1 + pontos.filter((x) => x > p.pontos).length }));

const ler = () => { try { return JSON.parse(localStorage.getItem('jogatana.noite')); } catch { return null; } };
const guardar = (v) => { try { v ? localStorage.setItem('jogatana.noite', JSON.stringify(v)) : localStorage.removeItem('jogatana.noite'); } catch { /* modo privado */ } };

export function criarNoite({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, guardarNomes, ligado, iniciar, partilhar, ganhar }) {
  let n = ler(), escolhidos = ['farsante', 'testa', 'nunca', 'provavel', 'stop'], total = 6, aCorrer = null, st = null, relogio = null;
  const vibrar = (ms) => navigator.vibrate?.(ms);
  const retrato = (i) => `<img src="${IMG.avatares[i % IMG.avatares.length]}" alt="">`;
  const cabecalho = (t) => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1><span class="icb"></span></header>`;
  const disponiveis = () => Object.keys(DESAFIOS).filter(ligado);
  const abas = (lista, atual, acao) => `<div class="abas">${lista.map(([v, t]) => `<button class="${v === atual ? 'on' : ''}" data-a="${acao}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const tabela = (ganhos) => `<ul class="respostas">${classificacao(n.nomes, n.pontos).map((p) => `<li class="${p.lugar === 1 && p.pontos ? 'lider' : ''}"><b>${p.lugar}. ${esc(p.nome)}</b><span>${ganhos?.[p.i] ? `<small>+${ganhos[p.i]}</small> ` : ''}${p.pontos} ${p.pontos === 1 ? 'ponto' : 'pontos'}</span></li>`).join('')}</ul>`;
  const seguinte = () => n.ordem[n.feitos % n.ordem.length];

  function preparar() {
    while (E.nomes.length < MIN_NOITE) E.nomes.push('');
    const jogos = disponiveis();
    escolhidos = escolhidos.filter((j) => jogos.includes(j));
    ecra(null, 'grelha', `${cabecalho('Noite de Jogos')}
      <p class="centro">Vários jogos seguidos e <b>uma pontuação geral</b>. No fim há um campeão.</p>
      ${botao('online', '🌍 Cada um em casa? Criem uma sala', 'fantasma')}
      <div class="lista">${E.nomes.map((nome, i) => `<div class="pilula nome"><span class="num">${i + 1}</span><input data-noitenome="${i}" value="${esc(nome)}" maxlength="14" autocomplete="off" placeholder="Nome do jogador ${i + 1}">${E.nomes.length > MIN_NOITE ? `<button class="x" data-a="noiteTirar" data-i="${i}" aria-label="Remover">✕</button>` : ''}</div>`).join('')}
        ${E.nomes.length < MAX_NOITE ? '<button class="pilula mais" data-a="noiteJuntar"><span>＋</span> Adicionar jogador</button>' : ''}</div>
      <p class="centro">Jogos da noite</p>
      <div class="chips">${jogos.map((j) => `<button class="chip ${escolhidos.includes(j) ? 'on' : ''}" data-a="noiteJogo" data-v="${j}" aria-pressed="${escolhidos.includes(j)}">${DESAFIOS[j].emoji} ${DESAFIOS[j].nome}</button>`).join('')}</div>
      <p class="centro">Quantos desafios</p>${abas([[4, '4'], [6, '6'], [8, '8'], [12, '12']], total, 'noiteTotal')}
      <p class="centro nota">Cada desafio: 3 pontos ao melhor, 2 ao segundo e 1 ao terceiro. Cada jogo usa os baralhos e as categorias que já escolheste nesse jogo.</p>
      <footer>${botao('noiteComecar', 'Começar a noite', 'claro')}<small>Para ${MIN_NOITE} a ${MAX_NOITE} jogadores</small></footer>`);
    document.querySelectorAll('#app [data-noitenome]').forEach((c) => c.addEventListener('input', () => { E.nomes[Number(c.dataset.noitenome)] = c.value; guardarNomes(); }));
  }

  function final() {
    const ordem = classificacao(n.nomes, n.pontos), campeoes = ordem.filter((p) => p.lugar === 1);
    const podio = [ordem[1], ordem[0], ordem[2]].filter(Boolean), max = ordem[0].pontos || 1;
    ecra(null, 'grelha ganhou', `${cabecalho('Fim da noite')}
      <p class="centro trofeu">🏆</p>
      <p class="centro grande">${campeoes.length > 1 ? `Empate: ${enumerar(campeoes.map((p) => esc(p.nome)))}` : `${esc(campeoes[0].nome)} ganhou a noite!`}</p>
      <div class="podio">${podio.map((p) => `<figure class="l${Math.min(p.lugar, 3)}">${p.lugar === 1 ? '<i>👑</i>' : ''}${retrato(p.i)}<figcaption><b>${esc(p.nome)}</b><span style="height:${Math.round(40 + (80 * p.pontos) / max)}px">${p.pontos}</span></figcaption></figure>`).join('')}</div>
      ${tabela()}
      <footer>${botao('noitePartilhar', '📸 Partilhar o resultado', 'ouro')}${botao('noiteOutra', 'Nova noite com os mesmos', 'claro')}${botao('noiteNova', 'Terminar', 'fantasma')}</footer>`);
  }

  // ---------- o desafio de Stop ----------
  const cats = STOP_DEFEITO.map(nomeCat);
  const comecarStop = () => {
    st = { nomes: [...n.nomes], letra: LETRAS[Math.floor(Math.random() * LETRAS.length)], i: 0, fase: 'vez', respostas: n.nomes.map(() => cats.map(() => '')), fora: new Set() };
    ir('stopNoite');
  };
  function guardarEscrito() {
    document.querySelectorAll('#app [data-stn]').forEach((c) => { st.respostas[st.i][Number(c.dataset.stn)] = c.value.trim(); });
  }
  function acabarVez() {
    clearInterval(relogio);
    if (!st) return;
    guardarEscrito();
    if (st.i + 1 < st.nomes.length) { st.i++; st.fase = 'vez'; } else st.fase = 'validar';
    ir('stopNoite');
  }
  function contar() {
    clearInterval(relogio);
    const ate = Date.now() + STOP_SEGUNDOS * 1000;
    let antes = null;
    const pintar = () => {
      const el = document.querySelector('#app #stn-tempo');
      if (!el || !st) return clearInterval(relogio);
      const s = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      el.classList.toggle('fim', s <= 10);
      if (s !== antes && antes !== null && s <= 5) tocar(s ? 'tique' : 'tempo');
      antes = s;
      if (!s) { vibrar([200, 100, 200]); acabarVez(); }
    };
    relogio = setInterval(pintar, 200);
    pintar();
  }
  const letraMini = () => `<div class="st-letra mini">${st.letra}</div>`;
  function ecraStop() {
    if (!st) return ir('noite');
    const quem = esc(st.nomes[st.i]);
    if (st.fase === 'vez') {
      ecra(null, 'grelha', `${cabecalho('Stop')}<img class="boneco medio" src="${IMG.avatares[st.i % IMG.avatares.length]}" alt="">
        <p class="centro grande">Passa o telemóvel a <b>${quem}</b></p>
        <p class="centro">Tens ${STOP_SEGUNDOS} segundos para escrever uma palavra em cada categoria. Os outros não espreitam.</p>
        <footer>${botao('stnComecar', `Sou ${quem}, começar`, 'claro')}<small>Jogador ${st.i + 1} de ${st.nomes.length}</small></footer>`);
      return;
    }
    if (st.fase === 'escrever') {
      if (!ecra(`stn-${st.i}`, 'grelha', `${cabecalho(quem)}<div class="st-topo">${letraMini()}<div class="cronometro pequeno" id="stn-tempo"></div></div>
        ${cats.map((c, i) => `<label class="st-cat"><span>${esc(c)}</span><input data-stn="${i}" maxlength="30" autocomplete="off" enterkeyhint="next" placeholder="Começa por ${st.letra}"></label>`).join('')}
        <footer>${botao('stnFeito', 'Feito', 'claro')}</footer>`)) return;
      document.querySelectorAll('#app [data-stn]').forEach((c) => c.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const seguinte = document.querySelector(`#app [data-stn="${Number(c.dataset.stn) + 1}"]`);
        if (seguinte) seguinte.focus(); else c.blur();
      }));
      contar();
      return;
    }
    const pts = pontosStop(st.respostas, st.letra, st.fora);
    const linha = (c, j) => {
      const texto = st.respostas[j][c], k = `${j}:${c}`, veta = respostaServe(texto, st.letra);
      return `<div class="st-resp"><b>${texto ? esc(texto) : '—'}<small>${esc(st.nomes[j])}${texto && !veta ? ` · <i class="dito">Não começa por ${st.letra}</i>` : st.fora.has(k) ? ' · <i class="dito">Recusada</i>' : ''}</small></b>
        <i class="${pts[j][c] === 10 ? '' : pts[j][c] ? 'meio' : 'zero'}">${pts[j][c] ? `+${pts[j][c]}` : '0'}</i>${veta ? `<button class="${st.fora.has(k) ? 'on' : ''}" data-a="stnVeto" data-v="${k}" aria-label="Não vale">👎</button>` : '<span class="st-sem"></span>'}</div>`;
    };
    ecra(null, 'grelha', `${cabecalho('Stop')}<div class="st-topo">${letraMini()}<span>Vejam as respostas</span></div>
      <p class="centro nota">Toquem em 👎 no que não vale. Única vale 10, repetida vale 5.</p>
      ${cats.map((c, i) => `<h2 class="centro">${esc(c)}</h2>${st.nomes.map((_, j) => linha(i, j)).join('')}`).join('')}
      <footer>${botao('stnPontuar', 'Dar os pontos', 'claro')}</footer>`);
  }

  const ECRAS = {
    stopNoite: ecraStop,
    noite() {
      if (!n) return preparar();
      if (n.feitos >= n.total) return final();
      const j = seguinte(), d = DESAFIOS[j], ultimo = n.ultimo;
      ecra(null, 'grelha', `${cabecalho(`Desafio ${n.feitos + 1} de ${n.total}`)}
        ${ultimo ? `<p class="centro nota">${ultimo.saltado ? 'Desafio saltado.' : `${DESAFIOS[ultimo.jogo].nome}: ${ultimo.ganhos.some(Boolean) ? 'pontos entregues!' : 'ninguém pontuou.'}`}</p>` : ''}
        <div class="painel desafio"><span>${d.emoji}</span><h2>${d.nome}</h2><p>${d.como}</p></div>
        ${botao('noiteDesafio', `Jogar ${d.nome}`, 'claro')}
        <h2 class="centro">Placar da noite</h2>${tabela(ultimo?.ganhos)}
        <footer>${botao('noiteSaltar', 'Saltar este jogo', 'fantasma')}${n.feitos ? botao('noiteTerminar', 'Terminar a noite agora', 'fantasma') : ''}${botao('noiteNova', 'Apagar e começar de novo', 'fantasma')}</footer>`);
    },
  };

  // um desafio acabou: brutos = resultado de cada jogador naquele jogo
  function receber(brutos) {
    if (!aCorrer || !n) return;
    const ganhos = pontuar(brutos);
    ganhos.forEach((g, i) => (n.pontos[i] += g));
    n.ultimo = { jogo: aCorrer, ganhos };
    n.feitos++; aCorrer = null; guardar(n);
    if (n.feitos >= n.total) { vibrar([80, 60, 160]); tocar('vitoria'); }
    ir('noite');
  }

  const redesenhar = () => { const y = scrollY; ir('noite'); scrollTo(0, y); };
  function nova(nomes, jogos, quantos) {
    // começa num jogo à sorte e segue a ordem, para não repetir o mesmo seguido
    const inicio = Math.floor(Math.random() * jogos.length);
    n = { nomes, ordem: [...jogos.slice(inicio), ...jogos.slice(0, inicio)], total: quantos, feitos: 0, pontos: nomes.map(() => 0), ultimo: null };
    guardar(n); ir('noite');
  }

  const ACOES = {
    noiteJogo: (d) => { escolhidos = escolhidos.includes(d.v) ? escolhidos.filter((x) => x !== d.v) : [...escolhidos, d.v]; redesenhar(); },
    noiteTotal: (d) => { total = Number(d.v); redesenhar(); },
    noiteJuntar: () => { E.nomes.push(''); guardarNomes(); redesenhar(); },
    noiteTirar: (d) => { E.nomes.splice(Number(d.i), 1); guardarNomes(); redesenhar(); },
    noiteComecar: () => {
      const nomes = E.nomes.map((x) => x.trim()).filter(Boolean);
      if (nomes.length < MIN_NOITE) return aviso(`São precisos pelo menos ${MIN_NOITE} nomes.`);
      if (new Set(nomes.map((x) => x.toLowerCase())).size !== nomes.length) return aviso('Há nomes repetidos.');
      if (!escolhidos.length) return aviso('Escolhe pelo menos um jogo.');
      nova(nomes, Object.keys(DESAFIOS).filter((j) => escolhidos.includes(j)), total);
    },
    noiteDesafio: () => { aCorrer = seguinte(); E.nomes = [...n.nomes]; guardarNomes(); if (aCorrer === 'stop') return comecarStop(); iniciar(aCorrer, [...n.nomes]); },
    stnComecar: () => { st.fase = 'escrever'; ir('stopNoite'); },
    stnFeito: () => acabarVez(),
    stnVeto: (d) => { const y = scrollY; vibrar(30); if (!st.fora.delete(d.v)) st.fora.add(d.v); ir('stopNoite'); scrollTo(0, y); },
    stnPontuar: () => { const totais = pontosStop(st.respostas, st.letra, st.fora).map((l) => l.reduce((a, b) => a + b, 0)); st = null; ganhar?.(); receber(totais); },
    noiteSaltar: () => {
      // passa ao jogo seguinte sem gastar um desafio
      n.ordem.push(...n.ordem.splice(n.feitos % n.ordem.length, 1));
      n.ultimo = { saltado: true, ganhos: [] }; guardar(n); ir('noite');
    },
    noiteTerminar: async () => { if (await confirmar('Terminar a noite agora e ver quem ganhou?')) { n.total = n.feitos; guardar(n); ir('noite'); } },
    noiteNova: async () => { if (n.feitos < n.total && !(await confirmar('Apagar esta noite?'))) return; n = null; guardar(null); ir('noite'); },
    noiteOutra: () => nova(n.nomes, n.ordem, n.total),
    noitePartilhar: () => partilhar({ titulo: 'Noite de Jogos', subtitulo: `${n.total} desafios`, lista: classificacao(n.nomes, n.pontos).map((p) => ({ nome: p.nome, valor: `${p.pontos} pontos`, img: IMG.avatares[p.i % IMG.avatares.length] })) }),
  };

  return { ECRAS, ACOES, receber, aCorrer: () => aCorrer, parar: () => { aCorrer = null; st = null; clearInterval(relogio); } };
}
