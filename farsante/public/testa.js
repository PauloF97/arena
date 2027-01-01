import { enumerar } from './i18n.js';
import { tocar, semSom, mudarSom } from './sons.js';
import { botaoRegras } from './regras.js';
import { IMG, desenhoBaralho } from './images.js';
// Na Testa: o telemóvel vai à testa, os outros dão pistas. Inclinar o ecrã para o teto = acertou, para o chão = passar.
const DURACOES = [30, 60, 90, 120];
const EQUIPAS = ['Laranjas', 'Azuis', 'Rosas', 'Roxos'];
const MIN_PROPRIAS = 5;
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('jogatana.testa.' + k)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem('jogatana.testa.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };
export const baralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// quanto o ecrã olha para o teto (1) ou para o chão (-1); na vertical dá 0, deitado ou de pé
export const paraCima = (beta, gamma) => Math.cos((beta * Math.PI) / 180) * Math.cos((gamma * Math.PI) / 180);
// de que lado está o alto, com o telemóvel de lado: > 0 é o lado direito do ecrã, < 0 o esquerdo
export const ladoDeCima = (beta, gamma) => -Math.cos((beta * Math.PI) / 180) * Math.sin((gamma * Math.PI) / 180);
// o que fazer com cada leitura do sensor: só responde depois de voltar à testa, e só com uma palavra no ecrã
export function inclinou(ronda, z) {
  // o sensor só conta depois de o telemóvel estar de pé na testa: assim um portátil ou um tablet pousado ficam com os botões
  ronda.z = z;
  if (Math.abs(z) < 0.35) ronda.temSensor = true;
  if (!ronda.aberta) { ronda.armado = false; return null; }
  if (Math.abs(z) < 0.35) ronda.armado = true;
  else if (ronda.armado && Math.abs(z) > 0.7) { ronda.armado = false; return z > 0; }
  return null;
}
// quando aparece a palavra: se o telemóvel já está na testa, o movimento seguinte conta logo
export function abrir(ronda) { ronda.aberta = true; ronda.armado = Math.abs(ronda.z ?? 1) < 0.35; }
// computador: rato e teclado, ninguém o põe na testa
const computador = () => !!globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
// palavras ainda não saídas primeiro; quando acabam, recomeça
export function fila(palavras, usadas, mistura = baralhar) {
  const novas = palavras.filter((p) => !usadas.includes(p));
  return [...mistura(novas), ...mistura(palavras.filter((p) => usadas.includes(p)))];
}

export function criarTesta({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, gratis, premiados, trancados, ganhar, partilhar, fimNoite }) {
  let esc0 = ler('escolha', ['animais']), dur = ler('duracao', 60), nEquipas = ler('equipas', 0);
  let proprias = ler('proprias', []);
  let editar = null, partida = null, ronda = null;
  const vibrar = (ms) => navigator.vibrate?.(ms);

  const meus = () => proprias.map((p) => ({ ...p, emoji: '✏️', cor: 5, lema: 'As vossas palavras', minha: true }));
  const todos = () => [...meus(), ...gratis(), ...premiados()];
  const marcados = () => todos().filter((b) => esc0.includes(b.id) && b.palavras.length >= MIN_PROPRIAS);
  // na Noite de Jogos, sem baralho escolhido usa-se o primeiro
  const escolhidos = () => (marcados().length || !partida?.noite ? marcados() : gratis().slice(0, 1));

  /* ---------- sensores, ecrã ligado, limpeza ---------- */
  let timers = [], ouvinte = null, tecla = null, trava = null, turno = 0;
  function parar() {
    turno++;
    timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = [];
    if (ouvinte) removeEventListener('deviceorientation', ouvinte);
    ouvinte = null;
    if (tecla) removeEventListener('keydown', tecla);
    tecla = null;
    trava?.release?.().catch(() => {}); trava = null;
    screen.orientation?.lock?.('portrait')?.catch(() => {});
  }
  // o iPhone só dá os sensores depois de um pedido feito num toque; sem autorização não chegam eventos e ficam os botões
  async function pedirSensor() {
    try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch { /* sem sensores */ }
  }

  /* ---------- ecrãs ---------- */
  const cabecalho = (t, direita = '<span class="icb"></span>') => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1>${direita}</header>`;
  const botaoSom = () => `<button class="icb som" data-a="testaSom" aria-label="Som">${semSom() ? '🔇' : '🔊'}</button>`;
  const carta = (b) => `<button class="baralho cor${Number(b.cor) || 0} ${esc0.includes(b.id) ? 'on' : ''}" data-a="testaBaralho" data-v="${b.id}" aria-pressed="${esc0.includes(b.id)}">${desenhoBaralho(b.id, esc(b.emoji))}<b>${esc(b.nome)}</b><small>${esc(b.lema)}</small></button>`;

  const ECRAS = {
    testa() {
      partida = null;
      const n = escolhidos().length;
      ecra(null, 'grelha', `${cabecalho('Na Testa', botaoSom())}
        ${botaoRegras('testa')}${botao('online', '🌍 Cada um no seu telemóvel', 'fantasma')}
        <p class="centro">Escolham um ou vários baralhos</p>
        <div class="baralhos">
          <button class="baralho novo" data-a="testaNovo"><span>➕</span><b>Criar baralho</b><small>Com as vossas palavras</small></button>
          ${meus().map((b) => `<div class="meu">${carta(b)}<button class="lapis" data-a="testaEditar" data-v="${b.id}" aria-label="Editar ${esc(b.nome)}">✏️</button></div>`).join('')}
          ${[...gratis(), ...premiados()].map(carta).join('')}${trancados()}
        </div>
        <footer class="fixo">${botao('testaOpcoes', n ? `Continuar (${n})` : 'Escolhe um baralho', 'claro', n ? '' : 'disabled')}</footer>`);
    },
    testaOpcoes() {
      ecra(null, 'grelha', `${cabecalho('Preparar', botaoSom())}
        <p class="centro grande">${escolhidos().map((b) => `${esc(b.emoji)} ${esc(b.nome)}`).join(' · ')}</p>
        <p class="centro">Tempo por ronda</p>
        <div class="abas">${DURACOES.map((d) => `<button class="${d === dur ? 'on' : ''}" data-a="testaDur" data-v="${d}">${d} s</button>`).join('')}</div>
        <p class="centro">Equipas</p>
        <div class="abas">${[0, 2, 3, 4].map((n) => `<button class="${n === nEquipas ? 'on' : ''}" data-a="testaEquipas" data-v="${n}">${n || 'Sem'}</button>`).join('')}</div>
        <p class="centro nota">${nEquipas ? 'Jogam à vez. Ganha quem acertar mais ao fim das voltas que quiserem.' : 'Cada um joga a sua ronda e tenta bater o recorde.'}</p>
        <footer>${botaoRegras('testa')}${botao('online', '🌍 Cada um no seu telemóvel', 'fantasma')}${botao('testaPartida', 'Jogar', 'claro')}</footer>`);
    },
    testaPronto() {
      const eq = partida.equipas;
      const marcador = eq ? `<ul class="marcador">${eq.map((p, i) => `<li class="${i === partida.vez ? 'on' : ''}"><span>${EQUIPAS[i]}</span><b>${p}</b></li>`).join('')}</ul>` : partida.recorde ? `<p class="centro">Recorde: <b>${partida.recorde}</b></p>` : '';
      ecra(null, 'grelha testa-pronto', `${cabecalho(partida.noite ? `Vez de ${esc(partida.noite.nomes[partida.noite.i])}` : eq ? `Vez dos ${EQUIPAS[partida.vez]}` : 'Prontos?', botaoSom())}
        ${computador() ? `<div class="no-pc">🖥️ 👥</div>
        <p class="centro grande">Quem adivinha senta-se de costas para o ecrã. Os outros dão as pistas.</p>
        <p class="centro grande"><b class="ok">Tecla ⬆: acertou</b><br><b class="nao">Tecla ⬇: passa</b></p>` : `<div class="na-testa">📱<span>🙂</span></div>
        <p class="centro grande">Põe o telemóvel na testa, deitado, com o ecrã virado para os outros.</p>
        <p class="centro"><b class="ok">⬆ para o teto: acertei</b><br><b class="nao">⬇ para o chão: passo</b></p>`}
        ${marcador}
        <footer>${botao('testaComecar', 'Começar', 'claro')}${eq && eq.some((p) => p > 0) ? botao('testaTerminar', 'Terminar jogo', 'fantasma') : ''}<button class="ligacao" data-a="regras" data-v="testa">Como se joga?</button></footer>`);
    },
    testaJogo() {
      ecra('testa-jogo', 'testa-jogo', `<div class="palco-testa" id="palco"><b id="tempo"></b><p id="palavra"></p><small id="pontos"></small>
        <div class="toques" id="toques" hidden><button data-a="testaPassar"><kbd>↓</kbd> <span>Passar</span></button><button data-a="testaCerto"><kbd>↑</kbd> <span>Acertou</span></button></div></div>`);
    },
    testaFim() {
      const certas = ronda.saidas.filter((s) => s.certo).length;
      const eq = partida.equipas;
      ecra(null, 'grelha', `${cabecalho('Resultado')}
        <p class="centro pontuacao">${certas}</p>
        <p class="centro grande">${certas === 1 ? 'palavra certa' : 'palavras certas'}${eq ? ` · ${EQUIPAS[partida.vez]}` : ''}</p>
        ${ronda.saidas.length ? '<p class="centro nota">Toca numa palavra para corrigir.</p>' : ''}
        <ul class="saidas">${ronda.saidas.map((s, i) => `<li><button class="${s.certo ? 'ok' : 'nao'}" data-a="testaCorrigir" data-v="${i}">${s.certo ? '✓' : '✕'} ${esc(s.p)}</button></li>`).join('')}</ul>
        <footer class="fixo">${partida.noite
    ? botao('testaSeguinte', partida.noite.i + 1 < partida.noite.nomes.length ? `Vez de ${esc(partida.noite.nomes[partida.noite.i + 1])}` : 'Ver o placar da noite', 'claro')
    : `${botao('testaSeguinte', eq ? 'Próxima equipa' : 'Outra ronda', 'claro')}${eq ? '' : botao('testaPartilharRonda', '📸 Partilhar', 'ouro')}${botao('testaBaralhos', 'Mudar baralhos', 'fantasma')}`}</footer>`);
    },
    testaFinal() {
      const max = Math.max(...partida.equipas);
      const vencedores = partida.equipas.flatMap((p, i) => (p === max ? [EQUIPAS[i]] : []));
      ecra(null, 'grelha ganhou', `${cabecalho('Fim do jogo')}
        <p class="centro trofeu">🏆</p>
        <p class="centro grande">${vencedores.length > 1 ? `Empate: ${enumerar(vencedores)}` : `Ganham os ${vencedores[0]}!`}</p>
        <ul class="marcador">${partida.equipas.map((p, i) => `<li class="${p === max ? 'on' : ''}"><span>${EQUIPAS[i]}</span><b>${p}</b></li>`).join('')}</ul>
        <footer>${botao('testaPartilhar', '📸 Partilhar o resultado', 'ouro')}${botao('testaPartida', 'Desforra', 'claro')}${botao('testaBaralhos', 'Mudar baralhos', 'fantasma')}</footer>`);
    },
    testaBaralho() {
      const b = editar;
      ecra(null, 'grelha', `${cabecalho(b.id ? 'Editar' : 'Novo baralho')}
        <input class="campo" id="nomeBaralho" maxlength="24" placeholder="Nome (ex.: A família)" value="${esc(b.nome)}">
        <textarea class="campo area" id="palavrasBaralho" rows="10" placeholder="Uma palavra por linha, ou separadas por vírgulas">${esc(b.palavras.join('\n'))}</textarea>
        <p class="centro nota">Pelo menos ${MIN_PROPRIAS} palavras. Ficam guardadas neste telemóvel.</p>
        <footer>${botao('testaGravar', 'Guardar', 'claro')}${b.id ? botao('testaApagar', 'Apagar baralho', 'fantasma') : ''}</footer>`);
    },
  };

  /* ---------- a ronda ---------- */
  function novaPartida() {
    partida = { equipas: nEquipas ? Array(nEquipas).fill(0) : null, vez: 0, recorde: ler('recorde', 0) };
    ir('testaPronto');
  }

  // Noite de Jogos: cada um joga 30 segundos, um a seguir ao outro
  function noite(lista) {
    partida = { equipas: null, vez: 0, recorde: ler('recorde', 0), noite: { nomes: lista, i: 0, certas: [] } };
    ir('testaPronto');
  }
  function seguinteDaNoite() {
    const m = partida.noite;
    m.certas[m.i] = ronda.saidas.filter((s) => s.certo).length;
    fechar(); m.i++;
    if (m.i < m.nomes.length) return ir('testaPronto');
    fimNoite(m.certas);
  }
  async function comecar() {
    await pedirSensor();
    if (E.ecra !== 'testaPronto') return;
    ir('testaJogo');
    const meu = turno;
    if (!computador()) screen.orientation?.lock?.('landscape').catch(() => {});
    navigator.wakeLock?.request('screen').then((t) => { if (meu === turno) trava = t; else t.release(); }).catch(() => {});

    const usadas = ler('usadas', []);
    const palavras = [...new Set(escolhidos().flatMap((b) => b.palavras))];
    ronda = { saidas: [], fila: fila(palavras, usadas), palavras, atual: null, aberta: false, armado: false, temSensor: false };

    ouvinte = (e) => {
      if (e.beta == null) return;
      const certo = inclinou(ronda, paraCima(e.beta, e.gamma));
      if (ronda.temSensor) $('#toques').hidden = true;
      // sem rodar o ecrã (rotação bloqueada), a palavra vira-se para o lado certo
      const lado = ladoDeCima(e.beta, e.gamma);
      if (Math.abs(lado) > 0.5) $('#palco').classList.toggle('virado', lado < 0);
      if (certo !== null) responder(certo);
    };
    // no computador: seta para cima acertou, seta para baixo passa
    tecla = (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      if (!e.repeat) responder(e.key === 'ArrowUp');
    };
    addEventListener('keydown', tecla);
    addEventListener('deviceorientation', ouvinte);

    let n = 3;
    const palavra = $('#palavra');
    const conta = () => {
      if (n > 0) { palavra.classList.remove('longa'); palavra.textContent = n--; tocar('tique'); timers.push(setTimeout(conta, 1000)); return; }
      tocar('revelar');
      if (!ronda.temSensor) $('#toques').hidden = false;
      const fim = Date.now() + (partida.noite ? 30 : dur) * 1000;
      let antes = 0;
      const relogio = () => {
        const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
        if (s !== antes) { antes = s; $('#tempo').textContent = s; if (s <= 5 && s > 0) tocar('tique'); }
        if (s === 0) acabar();
      };
      abrir(ronda); seguinte(); relogio();
      timers.push(setInterval(relogio, 200));
    };
    // primeiro dá tempo para levar o telemóvel à testa
    palavra.textContent = computador() ? 'De costas!' : 'Na testa!'; palavra.classList.add('longa');
    timers.push(setTimeout(conta, 1800));
  }

  function seguinte() {
    if (!ronda.fila.length) ronda.fila = baralhar(ronda.palavras);
    ronda.atual = ronda.fila.shift();
    const el = $('#palavra');
    el.textContent = ronda.atual;
    el.classList.toggle('longa', ronda.atual.length > 14);
    const certas = ronda.saidas.filter((s) => s.certo).length;
    $('#pontos').textContent = `${certas} ${certas === 1 ? 'certa' : 'certas'}`;
  }

  function responder(certo) {
    if (!ronda?.aberta) return;
    ronda.aberta = false;
    ronda.saidas.push({ p: ronda.atual, certo });
    vibrar(certo ? 120 : [60, 60, 60]);
    tocar(certo ? 'certo' : 'passar');
    const palco = $('#palco');
    palco.classList.add(certo ? 'certo' : 'passou');
    $('#palavra').textContent = certo ? 'Certo!' : 'Passo';
    $('#palavra').classList.remove('longa');
    timers.push(setTimeout(() => { palco.classList.remove('certo', 'passou'); abrir(ronda); seguinte(); }, 700));
  }

  function acabar() {
    const r = ronda;
    // a palavra que estava no ecrã quando o tempo acabou não conta
    tocar('tempo'); vibrar(500);
    const usadas = [...ler('usadas', []).filter((p) => !r.saidas.some((s) => s.p === p)), ...r.saidas.map((s) => s.p)];
    guardar('usadas', usadas.slice(-1500));
    ir('testaFim');
  }

  // conta a ronda (pontos, recorde, moedas) só quando se sai do resultado, já com as correções
  function fechar() {
    const certas = ronda.saidas.filter((s) => s.certo).length;
    if (partida.equipas) { partida.equipas[partida.vez] += certas; partida.vez = (partida.vez + 1) % partida.equipas.length; }
    else if (certas > partida.recorde) { partida.recorde = certas; guardar('recorde', certas); }
    if (ronda.saidas.length >= 3) ganhar(certas >= 5);
    ronda = null;
  }

  const ACOES = {
    testaSom: () => { $('.som').textContent = mudarSom() ? '🔇' : '🔊'; },
    testaBaralho: (d, el) => {
      esc0 = esc0.includes(d.v) ? esc0.filter((x) => x !== d.v) : [...esc0, d.v];
      guardar('escolha', esc0);
      el.classList.toggle('on', esc0.includes(d.v)); el.setAttribute('aria-pressed', esc0.includes(d.v));
      const n = escolhidos().length, b = $('[data-a=testaOpcoes]');
      b.disabled = !n; b.textContent = n ? `Continuar (${n})` : 'Escolhe um baralho';
    },
    testaOpcoes: () => ir('testaOpcoes'),
    testaDur: (d) => { dur = Number(d.v); guardar('duracao', dur); ir('testaOpcoes'); },
    testaEquipas: (d) => { nEquipas = Number(d.v); guardar('equipas', nEquipas); ir('testaOpcoes'); },
    testaPartida: novaPartida,
    testaComecar: comecar,
    testaCerto: () => responder(true),
    testaPassar: () => responder(false),
    testaCorrigir: (d) => { const s = ronda.saidas[Number(d.v)]; s.certo = !s.certo; const y = scrollY; ir('testaFim'); scrollTo(0, y); },
    testaSeguinte: () => { if (partida.noite) return seguinteDaNoite(); fechar(); ir('testaPronto'); },
    testaPartilhar: () => partilhar({ titulo: 'Na Testa', subtitulo: 'Resultado das equipas', lista: partida.equipas.map((p, i) => ({ nome: EQUIPAS[i], valor: `${p} palavras`, p, img: IMG.avatares[i] })).sort((a, b) => b.p - a.p) }),
    testaPartilharRonda: () => { const c = ronda.saidas.filter((s) => s.certo).length; partilhar({ titulo: 'Na Testa', subtitulo: 'Consegues fazer melhor?', lista: [{ nome: `${c} ${c === 1 ? 'palavra certa' : 'palavras certas'}`, valor: '', img: IMG.avatares[0] }] }); },
    testaBaralhos: () => { if (ronda) fechar(); ir('testa'); },
    testaTerminar: () => ir('testaFinal'),
    testaNovo: () => { editar = { id: null, nome: '', palavras: [] }; ir('testaBaralho'); },
    testaEditar: (d) => { editar = structuredClone(proprias.find((p) => p.id === d.v)); ir('testaBaralho'); },
    testaGravar: () => {
      const nome = $('#nomeBaralho').value.trim();
      const palavras = [...new Set($('#palavrasBaralho').value.split(/[\n,;]+/).map((p) => p.trim().slice(0, 40)).filter(Boolean))].slice(0, 500);
      if (!nome) return aviso('Dá um nome ao baralho.');
      if (palavras.length < MIN_PROPRIAS) return aviso(`Faltam palavras: pelo menos ${MIN_PROPRIAS}.`);
      const id = editar.id ?? `meu-${Date.now().toString(36)}`;
      proprias = [...proprias.filter((p) => p.id !== id), { id, nome, palavras }];
      guardar('proprias', proprias);
      if (!esc0.includes(id)) { esc0.push(id); guardar('escolha', esc0); }
      ir('testa');
    },
    testaApagar: async () => {
      if (!(await confirmar('Apagar este baralho?'))) return;
      proprias = proprias.filter((p) => p.id !== editar.id); guardar('proprias', proprias);
      ir('testa');
    },
  };

  // botão de voltar; devolve false quando é para sair do jogo
  async function voltar() {
    if (E.ecra === 'testa') return false;
    if (E.ecra === 'testaJogo') { if (await confirmar('Parar esta ronda?')) { parar(); ronda = null; ir('testaPronto'); } return true; }
    if (E.ecra === 'testaFim') { ACOES.testaBaralhos(); return true; }
    ir(E.ecra === 'testaPronto' ? 'testaOpcoes' : 'testa');
    return true;
  }

  return { ECRAS, ACOES, voltar, parar, noite };
}
