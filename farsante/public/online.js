// Salas à distância: cada um no seu telemóvel. A sala de espera é a mesma para todos os jogos
// (o anfitrião escolhe qual jogar e pode mudar sem sair), há conversa e reações, e aqui estão
// os ecrãs do Eu Nunca, Quem É Mais Provável, Na Testa e Adivinha o Número (o Stop está em stop.js).
import { enumerar, lingua } from './i18n.js';
import { criarStop, nomeCat, STOP_CATS, STOP_DEFEITO, STOP_MIN, STOP_MAX, STOP_LETRAS_CAT, STOP_MINHAS, STOP_MIN_LETRAS, LETRAS, LETRAS_DE, ICONES_CAT, iconeCat } from './stop.js';
import { tocar } from './sons.js';
import { botaoAjuda } from './regras.js';
import { IMG } from './images.js';
import { figura } from './loja.js';
import { NA_LOJA, moderar, escolherPessoa } from './lojas.js';

export const JOGOS_ONLINE = {
  farsante: { nome: 'Farsante', min: 3, lema: 'Há um impostor entre vocês' },
  nunca: { nome: 'Eu Nunca', min: 2, lema: 'Cada um confessa no seu telemóvel' },
  provavel: { nome: 'Quem É Mais Provável', min: 3, lema: 'Voto secreto, todos ao mesmo tempo' },
  testa: { nome: 'Na Testa', min: 2, lema: 'Os outros veem a palavra e dão pistas' },
  numero: { nome: 'Adivinha o Número', min: 2, lema: 'Duelo de 2, os outros assistem' },
  stop: { nome: 'Stop', min: 2, lema: 'Uma letra, várias categorias. Quem acabar primeiro diz STOP!' },
};
const REACOES = ['😂', '😮', '🔥', '👏', '🤔', '😈', '❤️', '💀'];

export function criarOnline({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, enviar, perguntar, ligado, qr, correr, partilhar, farsante }) {
  const sala = () => E.sala;
  const manda = () => sala().eu === sala().anfitriao;
  const boneco = (j, i) => figura(j?.avatar ?? i % IMG.avatares.length, j?.eq ?? {});
  const vibrar = (ms) => navigator.vibrate?.(ms);
  const cab = (t) => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Sair">${icone('voltar')}</button><h1>${t}</h1>${botaoAjuda(sala().jogo)}</header>`;
  // redesenha sem saltar para o topo
  const desenho = (chave, classe, html) => { const y = scrollY; const novo = ecra(chave, classe, html); if (novo && !chave) scrollTo(0, y); return novo; };
  const abas = (lista, atual, acao) => `<div class="abas">${lista.map(([v, t]) => `<button class="${v === atual ? 'on' : ''}" data-a="${acao}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const tempo = () => '<div class="cronometro pequeno" id="crono"></div>';
  const acabar = () => (manda() ? botao('onlineTerminar', 'Terminar o jogo', 'fantasma') : '');

  const stop = criarStop({ $, esc, botao, enviar, sala, manda, desenho, acabar, vibrar, boneco: (j, i) => boneco(j, i), ajuda: () => botaoAjuda('stop') });

  /* ---------- os baralhos criados neste telemóvel ---------- */
  const COM_MEUS = { nunca: 'jogatana.grupo.proprias', provavel: 'jogatana.grupo.proprias', testa: 'jogatana.testa.proprias' };
  let enviados = '';
  // o anfitrião leva os seus baralhos para a sala (uma vez por sala e por jogo)
  function levarBaralhos() {
    const s = sala(), chave = `${s.codigo}|${s.jogo}|${s.anfitriao}`;
    if (!manda() || !COM_MEUS[s.jogo] || enviados === chave) return;
    enviados = chave;
    let meus = [];
    try { meus = JSON.parse(localStorage.getItem(COM_MEUS[s.jogo])) ?? []; } catch { /* sem baralhos */ }
    meus = meus.filter((b) => s.jogo === 'testa' || b.jogo === s.jogo).map(({ id, nome, palavras }) => ({ id, nome, palavras }));
    enviar({ t: 'meus', baralhos: meus });
  }

  /* ---------- categorias do Stop: as de origem e as criadas neste telemóvel ---------- */
  const MINHAS_CATS = 'jogatana.stop.cats', MAX_MINHAS = STOP_MINHAS;
  const minhasCats = () => { try { return JSON.parse(localStorage.getItem(MINHAS_CATS)).filter((x) => typeof x === 'string'); } catch { return []; } };
  const guardarCats = (l) => { try { localStorage.setItem(MINHAS_CATS, JSON.stringify(l.slice(-MAX_MINHAS))); } catch { /* sem espaço */ } };
  let novaCat = '';
  document.addEventListener('input', (e) => { if (e.target.id === 'novaCat') novaCat = e.target.value; });
  function categoriasStop(o) {
    const chip = (v, n) => `<button class="chip ${o.cats.includes(v) ? 'on' : ''}" data-a="onlineStopCat" data-v="${esc(v)}">${esc(n)}</button>`;
    const minhas = asMinhas(o.cats);
    const todas = todasCats(o.cats).every((c) => o.cats.includes(c));
    return `<p class="centro">Categorias (${o.cats.length} escolhidas, mínimo ${STOP_MIN})</p>
      <button class="chip" data-a="onlineStopTodas">${todas ? '↺ Voltar às de origem' : '✓ Selecionar todas'}</button>
      <div class="chips">${Object.entries(STOP_CATS).map(([id, n]) => chip(id, n)).join('')}</div>
      ${minhas.length ? `<p class="centro nota">As tuas categorias</p><div class="chips">${minhas.map((c) => `<span class="st-minha"><button class="st-trocar" data-a="onlineStopIcone" data-v="${esc(c)}" aria-label="Mudar o ícone">${desenhoCat(iconeCat(c))}</button>${chip(c, nomeCat(c))}<button class="st-apagar" data-a="onlineStopApagar" data-v="${esc(c)}" aria-label="Apagar ${esc(nomeCat(c))}">✕</button></span>`).join('')}</div>` : ''}
      <form class="enviar" data-envio="categoria"><input class="campo" id="novaCat" maxlength="${STOP_LETRAS_CAT}" autocomplete="off" placeholder="Criar categoria (ex.: Cidade)" aria-label="Nova categoria" value="${esc(novaCat)}"><button class="btn claro" aria-label="Acrescentar">＋</button></form>
      <p class="centro nota">Ícone (se quiseres)</p><div class="st-icones">${ICONES_CAT.map((id) => `<button class="${novoIcone === id ? 'on' : ''}" data-a="onlineStopNovoIcone" data-v="${id}" aria-pressed="${novoIcone === id}">${desenhoCat(id)}</button>`).join('')}</div>
      <p class="centro">Letras que podem sair</p><p class="centro nota">Toca numa letra para a tirar.</p>
      <div class="chips st-abc">${[...(LETRAS_DE[lingua] ?? LETRAS)].map((l) => `<button class="chip ${o.fora?.includes(l) ? 'fora' : 'on'}" data-a="onlineStopLetra" data-v="${l}" aria-pressed="${!o.fora?.includes(l)}">${l}</button>`).join('')}</div>`;
  }
  // as de origem e todas as criadas, incluindo as que estão na sala
  const todasCats = (atuais) => [...new Set([...Object.keys(STOP_CATS), ...asMinhas(atuais), ...atuais])];
  // o ícone que cada categoria criada leva, guardado neste telemóvel
  const ICONES_MINHAS = 'jogatana.stop.icones';
  let novoIcone = null;
  const icones = () => { try { return JSON.parse(localStorage.getItem(ICONES_MINHAS)) ?? {}; } catch { return {}; } };
  const guardarIcone = (nome, id) => { const t = icones(); if (id) t[nome] = id; else delete t[nome]; try { localStorage.setItem(ICONES_MINHAS, JSON.stringify(t)); } catch { /* sem espaço */ } };
  const comIcone = (nome) => (icones()[nome] ? `+${nome}|${icones()[nome]}` : `+${nome}`);
  // as criadas: as que já estão na sala ficam como lá estão, as outras levam o ícone guardado
  const asMinhas = (atuais) => {
    const m = new Map(atuais.filter((c) => c[0] === '+').map((c) => [nomeCat(c), c]));
    for (const n of minhasCats()) if (!m.has(n)) m.set(n, comIcone(n));
    return [...m.values()];
  };
  const desenhoCat = (id) => `<img src="${esc(IMG.categorias[id] ?? IMG.stop.outra)}" alt="">`;
  function escolherIcone(cat) {
    const nome = nomeCat(cat);
    document.body.insertAdjacentHTML('beforeend', `<div id="st-folha"><div><button class="st-x" data-a="stopFechar" aria-label="Fechar">✕</button><h2>${esc(nome)}</h2>
      <div class="st-icones">${ICONES_CAT.map((id) => `<button class="${iconeCat(cat) === id ? 'on' : ''}" data-a="onlineStopPorIcone" data-v="${id}" data-c="${esc(cat)}">${desenhoCat(id)}</button>`).join('')}</div>
      <button class="btn fantasma" data-a="onlineStopPorIcone" data-v="" data-c="${esc(cat)}">Sem ícone</button></div></div>`);
  }
  function criarCategoria(texto) {
    const nome = texto.replace(/\s+/g, ' ').trim().slice(0, STOP_LETRAS_CAT), igual = (a, b) => a.localeCompare(b, 'pt', { sensitivity: 'base' }) === 0;
    if (nome.length < 2) return aviso('Escreve o nome da categoria.');
    const origem = Object.keys(STOP_CATS).find((id) => igual(STOP_CATS[id], nome));
    const guardada = minhasCats().find((n) => igual(n, nome));
    if (!origem && !guardada) guardarCats([...minhasCats(), nome]);
    if (!origem && novoIcone) guardarIcone(guardada ?? nome, novoIcone);
    novoIcone = null;
    const atuais = sala().opc.stop.cats, ja = atuais.find((c) => c[0] === '+' && igual(nomeCat(c), nome));
    const v = origem ?? comIcone(guardada ?? nome);
    // a categoria já lá estava: só pode ter mudado o ícone
    if (ja && ja !== v) { novaCat = ''; return opcao((o) => (o.cats = o.cats.map((c) => (c === ja ? v : c)))); }
    novaCat = '';
    if (atuais.includes(v)) return espera();
    opcao((o) => (o.cats = [...atuais, v]));
  }

  /* ---------- sala de espera ---------- */
  function opcoesDoJogo() {
    const s = sala(), o = s.opc?.[s.jogo];
    if (s.jogo === 'farsante') return farsante();
    if (!manda()) return '';
    const baralhos = !s.decks?.length ? '' : `<p class="centro">Baralhos</p><div class="chips">${s.decks.map((b, i) => `<button class="chip ${o.decks.includes(b.id) || (!o.decks.some((d) => s.decks.some((x) => x.id === d)) && !i) ? 'on' : ''}" data-a="onlineBaralho" data-v="${b.id}">${esc(b.emoji)} ${esc(b.nome)}</button>`).join('')}</div>`;
    const linha = (t, campo, valores) => `<p class="centro">${t}</p>${abas(valores, o[campo], `onlineOpcao" data-campo="${campo}`)}`;
    if (s.jogo === 'nunca') return linha('Vidas de cada um', 'vidas', [[3, '3 ❤️'], [5, '5 ❤️'], [10, '10 ❤️']]) + linha('Frases', 'rondas', [[10, '10'], [20, '20'], [30, '30']]) + baralhos;
    if (s.jogo === 'provavel') return linha('Perguntas', 'rondas', [[5, '5'], [10, '10'], [15, '15'], [20, '20']]) + baralhos;
    if (s.jogo === 'testa') return linha('Tempo de cada vez', 'dur', [[30, '30 s'], [60, '60 s'], [90, '90 s']]) + linha('Voltas', 'voltas', [[1, '1'], [2, '2'], [3, '3']]) + baralhos;
    if (s.jogo === 'stop') return categoriasStop(o) + linha('Rondas', 'rondas', [[3, '3'], [5, '5'], [8, '8']]) + linha('Tempo máximo', 'tempo', [[0, 'Sem tempo'], [60, '60 s'], [90, '90 s'], [120, '120 s']]);
    return linha('Números de 1 até', 'max', [[50, '50'], [100, '100'], [1000, '1000']]);
  }
  function espera() {
    const s = sala(), jogo = JOGOS_ONLINE[s.jogo], url = `${location.origin}${location.pathname}?sala=${s.codigo}`;
    const chips = s.jogadores.map((j, i) => `<span class="chip ${j.eq?.moldura ?? ''} ${j.ligado ? '' : 'off'}"><img src="${boneco(j, i)}" alt="">${i !== s.eu ? `<button class="quem" data-a="onlineModerar" data-n="${esc(j.nome)}">${esc(j.nome)}</button>` : esc(j.nome)}${i === s.anfitriao ? ' ★' : ''}${j.noite ? ` <b class="pts">${j.noite}⭐</b>` : ''}${manda() && i !== s.eu ? `<button class="tirar" data-a="onlineExpulsar" data-v="${i}" aria-label="Retirar ${esc(j.nome)}">✕</button>` : ''}</span>`).join('');
    const escolher = manda() ? `<div class="chips jogos-sala">${Object.entries(JOGOS_ONLINE).filter(([id]) => ligado(id)).map(([id, x]) => `<button class="chip ${id === s.jogo ? 'on' : ''}" data-a="onlineJogo" data-v="${id}">${x.nome}</button>`).join('')}</div>` : '';
    const n = s.jogadores.filter((j) => j.ligado).length;
    levarBaralhos();
    desenho(null, 'grelha', `${cab('Sala ' + s.codigo)}<div class="qr">${qr(url)}<b>${s.codigo}</b>${botao('convidar', 'Partilhar convite', 'fantasma', `data-url="${esc(url)}"`)}${botao('convidarAmigo', '👥 Convidar um amigo', 'fantasma')}</div>
      <div class="chips">${chips}</div>
      <p class="centro grande">${jogo.nome}</p><p class="centro nota">${jogo.lema}</p>${escolher}${opcoesDoJogo()}
      <p class="centro nota">Longe uns dos outros? Falem pela conversa 💬 ou façam uma chamada de grupo.</p>
      <footer>${manda() ? botao('iniciarSala', 'Começar', 'claro', n < jogo.min ? 'disabled' : '') : ''}<small>${manda() ? `Mínimo ${jogo.min} jogadores` : 'À espera que o anfitrião comece…'}</small></footer>`);
  }

  /* ---------- Eu Nunca e Quem É Mais Provável ---------- */
  const frase = (m) => `<div class="frase cor${m.n % 8}"><small>${m.jogo === 'nunca' ? 'Eu nunca…' : 'Quem é mais provável…'}</small><p class="${m.carta.length > 60 ? 'longa' : ''}">${esc(m.carta)}${m.jogo === 'nunca' ? '' : '?'}</p></div>`;
  const vidas = (v) => (v ? (v > 5 ? `❤️ ${v}` : '❤️'.repeat(v)) : '💀');
  function cartas() {
    const m = sala().m, nunca = m.jogo === 'nunca', feitos = m.respondeu.filter(Boolean).length;
    const titulo = cab(`${nunca ? 'Frase' : 'Pergunta'} ${m.n} de ${m.total}`);
    if (m.fase === 'responder') {
      const posso = m.eu >= 0 && (!nunca || m.vidas[m.eu] > 0), respondi = m.meu !== undefined;
      let meio;
      if (!posso) meio = `<p class="centro grande">${m.eu < 0 ? 'Entras no próximo jogo.' : 'Ficaste sem vidas. Agora só assistes.'}</p>`;
      else if (nunca) meio = `<div class="linha duas resposta"><button class="btn ${m.meu === true ? 'ouro' : 'preto'}" data-a="onlineFiz" data-v="1">🙋 Já fiz</button><button class="btn ${m.meu === false ? 'ouro' : 'fantasma'}" data-a="onlineFiz" data-v="0">😇 Nunca</button></div>`;
      else meio = `<p class="centro">${respondi ? 'Podes mudar até todos votarem.' : 'Toca em quem achas.'}</p><div class="votos">${m.jogadores.map((j, i) => `<button class="voto ${m.meu === i ? 'on' : ''}" data-a="onlineVoto" data-v="${i}"><img src="${boneco(j, i)}" alt=""><b>${esc(j.nome)}</b></button>`).join('')}</div>`;
      const quem = `<div class="chips">${m.jogadores.map((j, i) => `<span class="chip ${j.ligado ? '' : 'off'}">${m.respondeu[i] ? '✅' : '⏳'} ${esc(j.nome)}${nunca ? ` ${vidas(m.vidas[i])}` : ''}</span>`).join('')}</div>`;
      desenho(null, 'grelha', `${titulo}${tempo()}${frase(m)}${meio}${quem}
        <footer><small>${feitos} de ${m.jogadores.length} responderam</small>${manda() ? `<div class="linha duas">${botao('forcar', 'Revelar já', 'fantasma')}${botao('onlineSaltar', 'Trocar', 'fantasma')}</div>` : ''}</footer>`);
      correr(m.ate);
      return;
    }
    let corpo;
    if (nunca) {
      const quantos = m.fez.filter(Boolean).length;
      corpo = `<p class="centro grande">${quantos ? `${quantos} ${quantos === 1 ? 'já fez' : 'já fizeram'} 👀` : 'Ninguém! Que santos 😇'}</p>
        <ul class="respostas">${m.jogadores.map((j, i) => `<li class="${m.fez[i] ? 'lider' : ''}"><b>${m.fez[i] ? '🙋' : '😇'} ${esc(j.nome)}</b><span>${vidas(m.vidas[i])}</span></li>`).join('')}</ul>`;
    } else {
      const ordem = m.votos.map((v, i) => ({ v, i })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v), max = ordem[0]?.v ?? 0;
      const podio = [ordem[1], ordem[0], ordem[2]].filter(Boolean);
      corpo = !ordem.length ? '<p class="centro grande">Ninguém votou 🤷</p>' : `<div class="podio">${podio.map((x) => `<figure class="l${ordem.findIndex((o) => o.v === x.v) + 1}">${x.v === max ? '<i>👑</i>' : ''}<img src="${boneco(m.jogadores[x.i], x.i)}" alt=""><figcaption><b>${esc(m.jogadores[x.i].nome)}</b><span style="height:${Math.round(40 + (80 * x.v) / max)}px">${x.v} ${x.v === 1 ? 'voto' : 'votos'}</span></figcaption></figure>`).join('')}</div>`;
    }
    desenho(null, 'grelha ganhou', `${titulo}${frase(m)}${corpo}<footer>${manda() ? botao('forcar', m.n >= m.total ? 'Ver quem ganhou' : 'Seguinte', 'claro') + (m.n < m.total ? botao('onlineTerminar', 'Terminar já', 'fantasma') : '') : '<small>À espera do anfitrião…</small>'}</footer>`);
  }

  /* ---------- Na Testa à distância ---------- */
  const linhaConversa = (c) => `<li class="${c.certo ? 'certo' : ''} ${c.e ? 'reacao' : ''}"><b>${esc(c.nome)}</b> <span>${c.e ?? esc(c.texto)}${c.certo ? ' ✓' : ''}</span></li>`;
  function registo() {
    const r = $('#registo');
    if (r) r.innerHTML = sala().chat.slice(-5).map(linhaConversa).join('');
  }
  function testa() {
    const m = sala().m, adivinha = m.eu === m.quem, quem = m.jogadores[m.quem];
    const titulo = cab(`Vez ${m.turno} de ${m.turnos}`);
    const palavras = (l) => `<ul class="respostas">${l.map((x) => `<li class="${x.certo ? 'certo' : ''}"><b>${esc(x.p)}</b><span>${x.certo ? '✓' : '✗'}</span></li>`).join('')}</ul>`;
    if (m.fase === 'pronto') {
      desenho(null, 'grelha', `${titulo}<img class="boneco medio" src="${boneco(quem, m.quem)}" alt="">
        <p class="centro grande">${adivinha ? 'És tu a adivinhar!' : `Vai adivinhar: <b>${esc(quem.nome)}</b>`}</p>
        <p class="centro">${adivinha ? 'Os outros veem a palavra e tu não. Ouve as pistas e escreve ou diz o que achas que é.' : 'Vais ver a palavra. Dá pistas sem a dizer, por voz ou a escrever.'}</p>
        <footer>${adivinha ? botao('onlineVez', 'Começar a minha vez', 'claro') : ''}${manda() && !adivinha ? botao('forcar', 'Saltar esta vez', 'fantasma') : ''}${acabar()}</footer>`);
      return;
    }
    if (m.fase === 'resumo') {
      desenho(null, 'grelha ganhou', `${titulo}<p class="centro grande">${esc(quem.nome)} acertou <b>${m.certas}</b></p>${palavras(m.saidas)}
        <footer>${manda() || adivinha ? botao('forcar', m.turno >= m.turnos ? 'Ver quem ganhou' : 'Próximo', 'claro') : '<small>À espera do anfitrião…</small>'}${acabar()}</footer>`);
      return;
    }
    const chave = `testa${m.turno}-${adivinha}`;
    const novo = desenho(chave, 'grelha', `${titulo}${tempo()}
      ${adivinha ? '<div class="palavra-online secreta">❓❓❓</div>' : '<div class="palavra-online" id="palavra"></div>'}
      <p class="centro"><b id="certas">0</b> certas</p>
      ${adivinha ? botao('onlinePassar', 'Passar', 'fantasma') : botao('onlineCerto', '✓ Acertou!', 'ouro')}
      <ul class="registo" id="registo"></ul>
      <form class="enviar" data-envio="jogo"><input class="campo" maxlength="80" autocomplete="off" placeholder="${adivinha ? 'O teu palpite' : 'Dá uma pista'}" aria-label="Escrever"><button class="btn claro" aria-label="Enviar">➤</button></form>`);
    if (novo) { correr(m.ate); if (adivinha) { vibrar(150); tocar('revelar'); } }
    const p = $('#palavra');
    if (p) p.textContent = m.palavra;
    $('#certas').textContent = m.certas;
    registo();
  }

  /* ---------- Adivinha o Número ---------- */
  function numero() {
    const m = sala().m, eu = m.eu, nome = (i) => esc(m.jogadores[i].nome), minha = eu === m.vez;
    const cartoes = `<div class="duelo">${[0, 1].map((i) => `<div class="${i === m.vez ? 'on' : ''}"><img src="${boneco(m.jogadores[i], i)}" alt=""><b>${nome(i)}${i === eu ? ' (tu)' : ''}</b><span>${m.numeros[i] ?? '?'}</span></div>`).join('')}</div>`;
    const historia = m.hist.length ? `<ul class="respostas">${m.hist.slice().reverse().map((h) => `<li class="${h.sim ? 'certo' : ''}"><b>${nome(h.de)}: <i class="dito">${esc(h.texto)}</i></b><span>${h.sim ? 'Sim' : 'Não'}</span></li>`).join('')}</ul>` : '';
    let acao, classe = 'grelha';
    if (eu < 0) acao = `<p class="centro grande">Estás a assistir. Vez de ${nome(m.vez)}.</p>${m.pergunta ? `<p class="centro">«<i class="dito">${esc(m.pergunta.texto)}</i>»</p>` : ''}`;
    else if (m.fase === 'perguntar' && minha && E.aArriscar === m.hist.length) acao = `<p class="centro grande">Qual é o teu número?</p><form class="enviar" data-envio="arriscar"><input class="campo codigo" inputmode="numeric" maxlength="4" placeholder="?" aria-label="O teu número"><button class="btn claro">É este!</button></form>${botao('onlineCancelar', 'Cancelar', 'fantasma')}`;
    else if (m.fase === 'perguntar' && minha) acao = `<p class="centro grande">É a tua vez. Pergunta sobre o teu número.</p>
      <div class="chips">${['É par?', `É maior que ${m.max / 2}?`, 'Acaba em 5 ou 0?'].map((q) => `<button class="chip" data-a="onlinePergunta" data-v="${q}">${q}</button>`).join('')}</div>
      <form class="enviar" data-envio="pergunta"><input class="campo" maxlength="80" autocomplete="off" placeholder="Outra pergunta de sim ou não" aria-label="Pergunta"><button class="btn claro" aria-label="Perguntar">➤</button></form>
      ${botao('onlinePergunta', 'Já perguntei em voz alta', 'fantasma', 'data-v=""')}${botao('onlineArriscar', '🎯 Acho que sei o meu número', 'preto')}`;
    else if (m.fase === 'responder' && !minha) acao = `<p class="centro grande">${nome(m.vez)} pergunta:</p><p class="centro grande">«<i class="dito">${esc(m.pergunta.texto)}</i>»</p><p class="centro nota">O número de ${nome(m.vez)} é ${m.numeros[m.vez]}.</p>
      <div class="linha duas resposta">${botao('onlineSim', 'Sim', 'ouro', 'data-v="1"')}${botao('onlineSim', 'Não', 'preto', 'data-v="0"')}</div>`;
    else acao = `<p class="centro grande">${minha ? `À espera que ${nome(1 - eu)} responda…` : `${nome(m.vez)} está a pensar…`}</p>`;
    const chave = `num${sala().ronda ?? ''}-${m.hist.length}-${m.vez}-${m.fase}-${E.aArriscar === m.hist.length}-${m.jogadores.map((j) => +j.ligado).join('')}`;
    if (desenho(chave, classe, `${cab('Adivinha o Número')}${cartoes}${acao}${historia}<footer>${manda() ? botao('onlineTerminar', 'Terminar', 'fantasma') : ''}</footer>`) && minha && m.fase === 'perguntar') vibrar(100);
  }

  /* ---------- fim de um jogo ---------- */
  function fim() {
    const s = sala(), r = s.resultado, jogo = JOGOS_ONLINE[r.jogo];
    const noite = s.jogadores.map((j, i) => ({ j, i })).filter((x) => x.j.noite > 0).sort((a, b) => b.j.noite - a.j.noite);
    const top = r.linhas.filter((l) => l.noite === 3);
    const novo = desenho(`fim-${s.anfitriao}-${r.linhas.map((l) => l.bruto).join('.')}-${s.jogadores.map((j) => j.noite).join('.')}`, 'grelha ganhou', `${cab(jogo.nome)}<p class="centro trofeu">🏆</p>
      <p class="centro grande">${top.length ? `${enumerar(top.map((l) => esc(l.nome)))} ${top.length > 1 ? 'ganharam' : 'ganhou'}!` : 'Fim do jogo'}</p>
      <ul class="respostas">${r.linhas.map((l) => `<li class="${l.noite === 3 ? 'lider' : ''}"><b>${esc(l.nome)}</b><span>${l.noite ? `<small>+${l.noite}⭐</small> ` : ''}${l.valor}</span></li>`).join('')}</ul>
      ${r.jogo === 'numero' ? r.linhas.map((l) => `<p class="centro">${esc(l.nome)}: o número era <b>${l.numero}</b></p>`).join('') : ''}
      ${noite.length ? `<h2 class="centro">Placar da sala</h2><p class="centro nota">Soma de todos os jogos desta sala</p><ul class="respostas">${noite.map((x, l) => `<li class="${x.j.noite === noite[0].j.noite ? 'lider' : ''}"><b>${l + 1}. ${esc(x.j.nome)}</b><span>${x.j.noite} ⭐</span></li>`).join('')}</ul>` : ''}
      <footer>${botao('onlinePartilhar', '📸 Partilhar o resultado', 'ouro')}${manda() ? botao('iniciarSala', 'Jogar outra vez', 'claro') + botao('voltarSala', 'Mudar de jogo', 'fantasma') : '<small>À espera do anfitrião…</small>'}</footer>`);
    if (novo) { vibrar([80, 60, 160]); tocar('vitoria'); }
  }

  function desenhar() {
    const s = sala();
    if (s.fase === 'sala') return espera();
    if (s.fase === 'fim') return fim();
    return ({ nunca: cartas, provavel: cartas, testa, numero, stop: stop.desenhar })[s.m.jogo]();
  }

  /* ---------- conversa e reações (por cima de qualquer ecrã da sala) ---------- */
  const caixa = document.createElement('div');
  caixa.id = 'conversa';
  caixa.hidden = true;
  caixa.innerHTML = `<div class="baloes" aria-live="polite"></div>
    <button class="bola" data-a="conversaAbrir" aria-label="Conversa">💬<i hidden></i></button>
    <div class="painel" hidden><header><b>Conversa</b><button class="bandeira" data-a="onlineDenunciar">🚩 Denunciar</button><button data-a="conversaFechar" aria-label="Fechar">✕</button></header>
      <ul></ul><div class="reacoes">${REACOES.map((e) => `<button data-a="reagir" data-v="${e}">${e}</button>`).join('')}</div>
      <form class="enviar" data-envio="conversa"><input class="campo" maxlength="80" autocomplete="off" placeholder="Escreve aos outros" aria-label="Mensagem"><button class="btn claro" aria-label="Enviar">➤</button></form></div>`;
  document.body.append(caixa);
  const painel = $('.painel', caixa), lista = $('ul', painel), ponto = $('i', caixa);
  let visto = null, novas = 0;
  const marcar = () => {
    for (const p of [ponto, $('#app .st-novas')].filter(Boolean)) { p.hidden = !novas; p.textContent = novas > 9 ? '9+' : novas; }
  };
  function pintarConversa() {
    lista.innerHTML = sala().chat.length ? sala().chat.map(linhaConversa).join('') : '<li><span>Ainda ninguém escreveu.</span></li>';
    lista.scrollTop = lista.scrollHeight;
  }
  // numa sala o ecrã não se apaga sozinho (e não se perde o lugar)
  let trava = null, aceso = false;
  function manterAceso(sim) {
    aceso = sim;
    if (!sim) { trava?.release().catch(() => {}); trava = null; return; }
    if (trava && !trava.released) return;
    navigator.wakeLock?.request('screen').then((t) => { if (aceso && (!trava || trava.released)) trava = t; else t.release(); }).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && aceso) manterAceso(true); });
  // mostra a barra só dentro da sala e avisa do que chegou
  function conversa() {
    const s = E.ecra === 'sala' && sala();
    if (!sala()) enviados = '';
    manterAceso(!!s);
    caixa.hidden = !s;
    if (!s || s.fase !== 'jogo' || s.jogo !== 'stop') { stop.limpar(); document.body.classList.remove('no-stop'); } else document.body.classList.add('no-stop');
    document.body.classList.toggle('com-conversa', !!s);
    if (!s) { painel.hidden = true; visto = null; novas = 0; return marcar(); }
    const ultimo = s.chat.at(-1)?.n ?? 0;
    if (visto === null) visto = ultimo;   // ao entrar não se anuncia o que é antigo
    const chegadas = s.chat.filter((c) => c.n > visto);
    // o Na Testa: a palavra acertada ouve-se em todos os telemóveis
    if (chegadas.some((c) => c.certo)) tocar('certo');
    visto = ultimo;
    if (!painel.hidden) return pintarConversa();
    registo();
    // no Na Testa a conversa já está no ecrã
    if (s.fase === 'jogo' && s.m?.jogo === 'testa' && s.m.fase === 'jogar') return;
    for (const c of chegadas.filter((c) => c.de !== s.eu)) {
      const b = document.createElement('p');
      if (c.e) b.className = 'emoji';
      else { novas++; tocar('mensagem'); }
      b.innerHTML = c.e ? `${c.e}<small>${esc(c.nome)}</small>` : `<b>${esc(c.nome)}</b> ${esc(c.texto)}`;
      $('.baloes', caixa).append(b);
      setTimeout(() => b.remove(), c.e ? 2200 : 4000);
    }
    marcar();
  }

  document.addEventListener('submit', (e) => {
    const tipo = e.target.dataset.envio;
    if (!tipo || !sala()) return;
    e.preventDefault();
    const campo = $('input', e.target), texto = campo.value.trim();
    if (!texto) return;
    if (tipo === 'categoria') return criarCategoria(texto);
    if (tipo === 'arriscar') {
      const n = Number(texto);
      if (!Number.isInteger(n) || n < 1 || n > sala().m.max) return aviso(`Escreve um número de 1 a ${sala().m.max}.`);
      return enviar({ t: 'arriscar', n });
    }
    enviar(tipo === 'pergunta' ? { t: 'perguntar', texto } : { t: 'chat', texto });
    campo.value = '';
  });

  const opcao = (mudar) => { const s = sala(), o = structuredClone(s.opc); mudar(o[s.jogo], o); enviar({ t: 'opcoes', o }); };
  // denunciar ou bloquear alguém da sala
  const moderarNaSala = (nome) => {
    const pedir = async (corpo) => {
      const quem = sala()?.jogadores.findIndex((j) => j.nome === nome) ?? -1;
      return quem < 0 ? { erro: 'Esse jogador já não está na sala.' } : perguntar({ ...corpo, quem });
    };
    moderar({ nome, aviso, denunciar: (motivo) => pedir({ t: 'denunciar', motivo }), bloquear: () => pedir({ t: 'bloquear' }) });
  };
  const ACOES = {
    onlineModerar: (d) => moderarNaSala(d.n),
    onlineDenunciar: () => escolherPessoa(sala().jogadores.filter((_, i) => i !== sala().eu).map((j) => j.nome), moderarNaSala),
    onlineJogo: (d) => enviar({ t: 'jogo', jogo: d.v }),
    onlineOpcao: (d) => opcao((o) => (o[d.campo] = Number(d.v))),
    onlineBaralho: (d) => opcao((o) => {
      const s = sala(), atuais = o.decks.filter((x) => s.decks.some((b) => b.id === x));
      const base = atuais.length ? atuais : [s.decks[0].id];
      o.decks = base.includes(d.v) ? base.filter((x) => x !== d.v) : [...base, d.v];
    }),
    ...stop.ACOES,
    onlineStopCat: (d) => {
      const atuais = sala().opc.stop.cats, tem = atuais.includes(d.v);
      if (tem && atuais.length <= STOP_MIN) return aviso(`São precisas pelo menos ${STOP_MIN} categorias.`);
      opcao((o) => (o.cats = tem ? atuais.filter((x) => x !== d.v) : [...atuais, d.v]));
    },
    onlineStopLetra: (d) => {
      const fora = sala().opc.stop.fora ?? [], sai = fora.includes(d.v);
      const ficam = [...(LETRAS_DE[lingua] ?? LETRAS)].filter((l) => !fora.includes(l)).length;
      if (!sai && ficam <= STOP_MIN_LETRAS) return aviso(`São precisas pelo menos ${STOP_MIN_LETRAS} letras.`);
      opcao((o) => (o.fora = sai ? fora.filter((l) => l !== d.v) : [...fora, d.v]));
    },
    onlineStopTodas: () => {
      const atuais = sala().opc.stop.cats, todas = todasCats(atuais);
      opcao((o) => (o.cats = todas.every((c) => atuais.includes(c)) ? [...STOP_DEFEITO] : todas));
    },
    onlineStopNovoIcone: (d) => { novoIcone = novoIcone === d.v ? null : d.v; espera(); },
    onlineStopIcone: (d) => escolherIcone(d.v),
    onlineStopPorIcone: (d) => {
      const nome = nomeCat(d.c);
      guardarIcone(nome, d.v);
      if (!minhasCats().includes(nome)) guardarCats([...minhasCats(), nome]);
      document.getElementById('st-folha')?.remove();
      if (!sala().opc.stop.cats.includes(d.c)) return espera();
      opcao((o) => (o.cats = o.cats.map((c) => (c === d.c ? comIcone(nome) : c))));
    },
    onlineStopApagar: (d) => {
      guardarCats(minhasCats().filter((n) => n !== nomeCat(d.v)));
      guardarIcone(nomeCat(d.v), null);
      const atuais = sala().opc.stop.cats;
      if (!atuais.includes(d.v)) return espera();
      // se ficar com poucas, o servidor volta às de origem
      opcao((o) => (o.cats = atuais.filter((x) => x !== d.v)));
    },
    onlineExpulsar: async (d) => { const j = sala().jogadores[d.v]; if (j && (await confirmar(`Retirar ${j.nome} da sala?`))) enviar({ t: 'expulsar', quem: Number(d.v) }); },
    onlineFiz: (d) => { vibrar(30); enviar({ t: 'responder', v: d.v === '1' }); },
    onlineVoto: (d) => { vibrar(30); enviar({ t: 'responder', v: Number(d.v) }); },
    onlineSim: (d) => enviar({ t: 'responder', v: d.v === '1' }),
    onlineSaltar: () => enviar({ t: 'saltar' }),
    onlineTerminar: async () => { if (await confirmar('Terminar este jogo?')) enviar({ t: 'terminar' }); },
    onlineVez: () => enviar({ t: 'vez' }),
    onlinePassar: () => enviar({ t: 'passar' }),
    onlineCerto: () => enviar({ t: 'certo', p: sala().m.palavra }),
    onlinePergunta: (d) => enviar({ t: 'perguntar', texto: d.v }),
    onlineArriscar: () => { E.aArriscar = sala().m.hist.length; desenhar(); },
    onlineCancelar: () => { E.aArriscar = null; desenhar(); },
    onlinePartilhar: () => {
      const s = sala(), r = s.resultado;
      partilhar({ titulo: JOGOS_ONLINE[r.jogo].nome, subtitulo: 'À distância', lista: r.linhas.map((l) => { const i = s.jogadores.findIndex((j) => j.nome === l.nome); return { nome: l.nome, valor: l.valor, img: boneco(s.jogadores[i], Math.max(0, i)) }; }) });
    },
    conversaAbrir: () => { painel.hidden = !painel.hidden; novas = 0; marcar(); if (!painel.hidden) pintarConversa(); },
    conversaFechar: () => { painel.hidden = true; },
    reagir: (d) => { enviar({ t: 'reagir', e: d.v }); painel.hidden = true; },
  };

  // o botão «voltar» fecha primeiro a conversa
  const fechar = () => { if (painel.hidden) return false; painel.hidden = true; return true; };

  return { desenhar, ACOES, conversa, fechar };
}
