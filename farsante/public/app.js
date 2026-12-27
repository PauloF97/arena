import { CATEGORIAS } from './words.js';
import { IMG } from './images.js';
import { MODOS, MIN_JOGADORES, MAX_JOGADORES, maxImpostores, configurar, distribuir, papel, impostores, apanhados } from './game.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('farsante.' + k)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem('farsante.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };
const avatar = (i) => IMG.avatares[i % IMG.avatares.length];
const relogio = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const vibrar = (ms) => navigator.vibrate?.(ms);

const ICONES = {
  voltar: '<path d="M15 4 7 12l8 8"/>',
  info: '<circle cx="12" cy="12" r="11" fill="currentColor" stroke="none"/><path d="M12 11v6M12 7h.01" stroke="#5b3fd1"/>',
  grupo: '<g fill="currentColor" stroke="none"><circle cx="12" cy="9" r="4"/><path d="M5 21c0-5 3-7 7-7s7 2 7 7z"/><circle cx="4" cy="8" r="2.6"/><circle cx="20" cy="8" r="2.6"/><path d="M0 16c0-3 2-4.500 4-4.500l2 .5C4 13.500 3 15 3 16zM24 16c0-3-2-4.500-4-4.500l-2 .5c2 1.500 3 3 3 4z"/></g>',
  telefone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  telefones: '<rect x="8" y="6" width="11" height="16" rx="2.500"/><path d="M5 17V5a3 3 0 0 1 3-3h8"/>',
  cima: '<path d="M3 16l9-9 9 9"/>',
  seta: '<path d="M4 12h15M13 5l7 7-7 7"/>',
};
const icone = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

/* ---------- estado ---------- */
const E = {
  ecra: 'intro', passo: 0,
  nomes: ler('nomes', ['', '', '']),
  cfg: configurar(ler('cfg', {}), MAX_JOGADORES),
  separador: 'um',
  ronda: null, i: 0, entregas: [], escolhas: [], resultado: null, fim: 0, usadas: new Set(),
  sala: null, codigoEntrar: '', ultimaRonda: 0,
};
const nomes = () => E.nomes.map((n, i) => n.trim() || `Jogador ${i + 1}`);
const guardarCfg = () => guardar('cfg', E.cfg);

let timer = null, camara = null, chaveAtual = '';
function parar() {
  clearInterval(timer); timer = null;
  camara?.getTracks().forEach((t) => t.stop()); camara = null;
}

function aviso(msg) {
  const a = $('#aviso');
  a.textContent = msg; a.classList.add('on');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), 2600);
}

// monta um ecrã; chave igual = não mexe (para não apagar o que a pessoa está a escrever/desenhar)
function ecra(chave, classe, html) {
  if (chave && chave === chaveAtual) return false;
  parar();
  chaveAtual = chave ?? '';
  app.className = classe;
  app.innerHTML = html;
  window.scrollTo(0, 0);
  return true;
}
function ir(nome, extra = {}) { Object.assign(E, extra, { ecra: nome }); chaveAtual = ''; desenhar(); }
function desenhar() { ECRAS[E.ecra](); }

const topo = (titulo = '', direita = '') => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${titulo}</h1>${direita || '<span class="icb"></span>'}</header>`;
const botao = (a, texto, cls = '', extra = '') => `<button class="btn ${cls}" data-a="${a}" ${extra}>${texto}</button>`;

/* ---------- apresentação ---------- */
const INTRO = [
  ['verde', 'Diversão em<br>qualquer sítio!', 'Noite de jogos, viagem de carro ou um jantar sem conversa: o Farsante quebra o gelo e põe toda a gente a rir.', 'Bora!'],
  ['coral', 'Quem está<br>a fingir?', 'Há um farsante entre vocês. Os outros sabem a palavra. Conseguem apanhá-lo antes que seja tarde?', 'Percebi'],
  ['azul', 'Fala com manha<br>Adivinha melhor', 'Dá pistas sobre a palavra secreta sem a dizeres. Cuidado: o impostor está a ouvir e tenta disfarçar.', 'Vamos jogar!'],
];
function ecraIntro() {
  const [cor, t, txt, b] = INTRO[E.passo];
  ecra(null, `intro ${cor}`, `<img class="arte" src="${IMG.intro[E.passo]}" alt=""><h2>${t}</h2><p>${txt}</p>${botao('intro', b, 'escuro')}`);
}

/* ---------- jogadores ---------- */
function ecraJogadores() {
  const um = E.separador === 'um';
  const lista = E.nomes.map((n, i) => `<div class="pilula nome"><span class="num">${i + 1}</span><input data-nome="${i}" value="${esc(n)}" maxlength="14" autocomplete="off" placeholder="Nome do jogador ${i + 1}">${E.nomes.length > MIN_JOGADORES ? `<button class="x" data-a="tirar" data-i="${i}" aria-label="Remover">✕</button>` : ''}</div>`).join('');
  const preenchidos = E.nomes.filter((n) => n.trim()).length;
  ecra(null, 'grelha', `<header class="topo">${E.temHome ? `<button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button>` : '<span class="icb"></span>'}<h1>Jogadores</h1><span class="icb"></span></header>
    <div class="abas"><button class="${um ? 'on' : ''}" data-a="aba" data-v="um">${icone('telefone')} Um dispositivo</button><button class="${um ? '' : 'on'}" data-a="aba" data-v="multi">${icone('telefones')} Multidispositivo</button></div>
    ${um ? `<div class="lista">${lista}${E.nomes.length < MAX_JOGADORES ? '<button class="pilula mais" data-a="juntar"><span>＋</span> Adicionar jogador</button>' : ''}</div>
      <footer>${botao('continuarNomes', 'Continuar', 'claro', preenchidos < MIN_JOGADORES ? 'disabled' : '')}<small>Mínimo ${MIN_JOGADORES} jogadores para começar</small></footer>`
    : `<button class="cartao" data-a="criar"><img src="${avatar(2)}" alt=""><span><b>Criar uma sala</b><small>Sê o anfitrião e convida amigos</small></span><i>${icone('seta')}</i></button>
      <button class="cartao" data-a="irEntrar"><span class="qrmini">▦<em>7248</em></span><span><b>Entrar na sala</b><small>Escreve um código ou lê o QR</small></span><i>${icone('seta')}</i></button>`}`);
}

/* ---------- início ---------- */
function ecraInicio() {
  E.temHome = true;
  const sel = E.cfg.cats;
  const modos = Object.entries(MODOS).map(([id, m]) => `<button class="modo ${id} ${E.cfg.modo === id ? 'on' : ''}" data-a="modo" data-v="${id}">${id === 'perguntas' ? '<em>Novo</em>' : ''}<img src="${IMG.modos[id]}" alt=""><b>${m.nome}</b><small>${m.lema}</small></button>`).join('');
  const cats = CATEGORIAS.map((c) => `<button class="cat ${sel.includes(c.id) ? 'on' : ''}" data-a="cat" data-v="${c.id}" aria-pressed="${sel.includes(c.id)}"><img src="${IMG.categorias[c.id]}" alt=""><b>${c.nome}</b></button>`).join('');
  const rolagem = $('.modos')?.scrollLeft ?? 0, y = window.scrollY;
  ecra(null, 'grelha inicio', `<header class="topo"><button class="icb" data-a="jogadores" aria-label="Jogadores">${icone('grupo')}</button><h1 class="logo">Farsante</h1><button class="icb" data-a="ajuda" aria-label="Como se joga">${icone('info')}</button></header>
    <div class="modos">${modos}</div>
    <div class="titcat"><h2>Categorias</h2><span><b>${sel.length}</b> Selecionado${sel.length === 1 ? '' : 's'}</span></div>
    <div class="cats">${cats}</div>
    <footer class="fixo">${botao('paraOpcoes', sel.length ? 'Continuar' : 'Jogar com todas', 'claro')}</footer>`);
  $('.modos').scrollLeft = rolagem; window.scrollTo(0, y);
}

const TUTORIAL = [
  ['Revela o teu <mark>papel</mark>', 'Desliza para cima.<br>Palavra secreta ou impostor?', () => `<div class="tut-cartas"><span class="c1"><img src="${avatar(2)}" alt="">${icone('cima')}</span><span class="c2"><img src="${avatar(1)}" alt="">${icone('cima')}</span></div>`],
  ['Dá uma <mark>pista</mark>', 'No Clássico, diz a tua pista.<br>No Desenho, desenha-a.', () => `<div class="tut-palavra">Palavra secreta: <b>Banana</b></div><div class="tut-cartas peq"><span class="c3"><img src="${IMG.modos.classico}" alt="">CLÁSSICO</span><span class="c2"><img src="${IMG.modos.desenho}" alt="">DESENHO</span></div>`],
  ['Encontra o <mark>impostor</mark>', 'Quem está a fingir?<br>Vota para venceres!', () => `<div class="tut-palavra">Palavra secreta: <b>Banana</b></div><div class="tut-imp"><span><img src="${avatar(1)}" alt=""><i>Beto<b>IMPOSTOR</b></i></span><p>Os jogadores<br><b>vencem!</b></p></div>`],
];
function folha(n) {
  const f = $('#folha');
  if (n == null) { f.innerHTML = ''; document.body.classList.remove('preso'); guardar('tutorial', true); return; }
  const [t, txt, arte] = TUTORIAL[n];
  document.body.classList.add('preso');
  f.innerHTML = `<div class="veu" data-a="fecharFolha"></div><div class="folha"><div class="arte-tut">${arte()}</div><h2>${t}</h2><p>${txt}</p><div class="pontos">${TUTORIAL.map((_, i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>${botao('tutorial', n === TUTORIAL.length - 1 ? 'Percebi!' : 'Seguinte', 'claro', `data-n="${n + 1}"`)}</div>`;
}

/* ---------- opções ---------- */
function controlos(n) {
  const c = E.cfg = configurar(E.cfg, n);
  const passo = (rot, a, valor, menos, mais) => `<div class="pilula opc"><span>${rot}</span><button data-a="${a}" data-d="-1" ${menos ? '' : 'disabled'} aria-label="Menos">−</button><b>${valor}</b><button data-a="${a}" data-d="1" ${mais ? '' : 'disabled'} aria-label="Mais">＋</button></div>`;
  return passo('Impostores', 'nimp', c.impostores, c.impostores > 1, c.impostores < maxImpostores(n))
    + passo('Duração', 'dur', relogio(c.duracao), c.duracao > 30, c.duracao < 600)
    + (c.modo === 'perguntas' ? '' : `<button class="pilula opc" data-a="dicas" role="switch" aria-checked="${c.dicas}"><span>Dicas para Impostores</span><i class="interruptor ${c.dicas ? 'on' : ''}"></i></button>`);
}
const cabecalhoModo = () => `<div class="cab-modo"><img src="${IMG.modos[E.cfg.modo]}" alt="" class="${E.cfg.modo}"><h2>${MODOS[E.cfg.modo].titulo.replace(' ', '<br>')}</h2></div>`;
function ecraOpcoes() {
  ecra(null, 'grelha', `${topo('', `<button class="icb" data-a="ajuda" aria-label="Como se joga">${icone('info')}</button>`)}${cabecalhoModo()}<div class="lista">${controlos(E.nomes.length)}</div><footer>${botao('comecar', 'Continuar', 'claro')}</footer>`);
}

/* ---------- revelar o papel ---------- */
function segredo(p) {
  if (p.pergunta) return `<div class="ic-seg roxo">❓</div><h3 class="perg">${esc(p.pergunta)}</h3>`;
  if (p.impostor) return `<div class="ic-seg vermelho">🎭</div><h3>És o impostor</h3>${p.categoria ? `<p>Categoria: ${esc(p.categoria)}<br>Dica: <b>${esc(p.dica)}</b></p>` : '<p>Sem dicas. Ouve bem e disfarça!</p>'}`;
  return `<div class="ic-seg verde">${icone('grupo')}</div><h3>${esc(p.palavra)}</h3>`;
}
const COMO_REVELAR = { classico: 'para revelar a palavra secreta', desenho: 'para revelar a palavra secreta', perguntas: 'para veres a tua pergunta' };

// ecrã "desliza para cima": a cortina colorida sobe e mostra o segredo; ao largar, volta a tapar
function ecraSegredo(chave, i, nome, p, modo, depois) {
  if (!ecra(chave, 'revelar', `<div class="fundo-seg">${segredo(p)}</div>
    <div class="cortina cor${i % 8}">
      <button class="icb voltar" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button>
      <img class="boneco" src="${avatar(i)}" alt="">
      <div class="placa">${esc(nome)}</div>
      <div class="antes"><div class="gesto"><span></span><img src="${IMG.mao}" alt=""></div><div class="dica-gesto">Desliza para cima<br>${COMO_REVELAR[modo]}</div></div>
      <div class="depois">${depois}</div>
    </div>`)) return;
  const cortina = $('.cortina'), fundo = $('.fundo-seg');
  let y0 = null, dy = 0, visto = false;
  const mover = (v) => { dy = v; cortina.style.transform = `translateY(${-v}px)`; };
  const largar = () => {
    if (y0 == null) return;
    y0 = null; cortina.classList.remove('a-arrastar'); mover(0);
    if (visto) cortina.classList.add('visto');
  };
  cortina.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, textarea, canvas, .depois')) return;
    y0 = e.clientY; cortina.classList.add('a-arrastar'); cortina.setPointerCapture(e.pointerId);
  });
  cortina.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    mover(Math.max(0, Math.min(fundo.offsetHeight, y0 - e.clientY)));
    if (!visto && dy > fundo.offsetHeight * 0.6) { visto = true; vibrar(30); }
  });
  cortina.addEventListener('pointerup', largar);
  cortina.addEventListener('pointercancel', largar);
}

/* ---------- um dispositivo ---------- */
function novaRonda() {
  E.ronda = distribuir(E.nomes.length, E.cfg, Math.random, E.usadas);
  E.usadas.add(E.ronda.chave);
  E.entregas = []; E.resultado = null; E.escolhas = [];
  ir('passar', { i: 0 });
}
function ecraPassar() {
  const n = nomes(), ultimo = E.i === n.length - 1, m = E.ronda.modo;
  const seguinte = m === 'classico' ? (ultimo ? 'Começar' : 'Continuar') : m === 'desenho' ? 'Desenhar' : 'Responder';
  const frase = m !== 'classico' ? (m === 'desenho' ? 'Agora desenha a tua pista' : 'Agora responde em segredo') : ultimo ? 'Todos prontos!' : `Passa o telefone para ${esc(n[E.i + 1])}`;
  ecraSegredo(`passar${E.i}`, E.i, n[E.i], papel(E.ronda, E.i), m, `<p>${frase}</p>${botao('aposVer', seguinte, 'preto')}<span class="chev">${icone('cima')}</span>`);
}
function proximoJogador() {
  if (E.i < E.ronda.n - 1) return ir('passar', { i: E.i + 1 });
  ir('conversa', { fim: Date.now() + E.ronda.duracao * 1000 });
}

const CORES_TINTA = ['#241b3a', '#e4573d', '#2f7fd6', '#35a36b', '#f2a11f'];
function formEntrega(modo, pergunta, acao, texto) {
  if (modo === 'perguntas') {
    return `<p class="pergunta">${esc(pergunta)}</p><input class="campo" id="resposta" maxlength="60" autocomplete="off" placeholder="A tua resposta"><footer>${botao(acao, texto, 'claro')}</footer>`;
  }
  return `<canvas id="tela" width="480" height="480" aria-label="Zona de desenho"></canvas>
    <div class="tintas">${CORES_TINTA.map((c, i) => `<button class="${i ? '' : 'on'}" data-a="tinta" data-v="${c}" style="--c:${c}" aria-label="Cor ${i + 1}"></button>`).join('')}<button class="apagar" data-a="limparTela">Apagar</button></div>
    <footer>${botao(acao, texto, 'claro')}</footer>`;
}
let tinta = CORES_TINTA[0], riscou = false;
function limparTela() { const c = $('#tela'), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); riscou = false; }
function prepararTela() {
  const c = $('#tela');
  if (!c) return;
  tinta = CORES_TINTA[0]; limparTela();
  const x = c.getContext('2d'); let ant = null;
  const pos = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height]; };
  const risco = (a, b) => { x.strokeStyle = tinta; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); riscou = true; };
  c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); ant = pos(e); risco(ant, [ant[0] + 0.1, ant[1]]); });
  c.addEventListener('pointermove', (e) => { if (!ant) return; const p = pos(e); risco(ant, p); ant = p; });
  c.addEventListener('pointerup', () => (ant = null));
  c.addEventListener('pointercancel', () => (ant = null));
}
function lerEntrega(modo) {
  if (modo === 'perguntas') {
    const v = $('#resposta').value.trim();
    if (!v) aviso('Escreve uma resposta.');
    return v || null;
  }
  if (!riscou) { aviso('Faz pelo menos um risco.'); return null; }
  return $('#tela').toDataURL('image/png');
}
function ecraEntrega() {
  const n = nomes(), m = E.ronda.modo;
  const texto = E.i === E.ronda.n - 1 ? 'Pronto' : `Pronto, passa a ${esc(n[E.i + 1])}`;
  if (ecra(`entrega${E.i}`, 'grelha', `${topo(esc(n[E.i]))}${formEntrega(m, papel(E.ronda, E.i).pergunta, 'entregar', texto)}`)) prepararTela();
}

/* ---------- conversa, votação e resultado (comuns) ---------- */
function mural(modo, nomesL, pergunta, entregas) {
  if (modo === 'perguntas') return `<p class="pergunta">${esc(pergunta)}</p><ul class="respostas">${entregas.map((r, i) => `<li><b>${esc(nomesL[i])}</b><span>${esc(r || '—')}</span></li>`).join('')}</ul>`;
  if (modo === 'desenho') return `<div class="galeria">${entregas.map((d, i) => `<figure>${d ? `<img src="${esc(d)}" alt="Desenho de ${esc(nomesL[i])}">` : '<div>—</div>'}<figcaption>${esc(nomesL[i])}</figcaption></figure>`).join('')}</div>`;
  return '';
}
const COMO_CONVERSAR = { classico: 'Cada um diz uma pista, à vez. Depois discutam quem está a fingir.', desenho: 'Vejam os desenhos. Qual deles é de quem não sabe a palavra?', perguntas: 'Esta era a pergunta do grupo. Quem respondeu a outra coisa?' };
function corpoConversa(modo, nomesL, comeca, pergunta, entregas) {
  return `${modo === 'classico' ? `<img class="boneco medio" src="${avatar(comeca)}" alt=""><div class="placa">Começa ${esc(nomesL[comeca])}</div>` : mural(modo, nomesL, pergunta, entregas)}
    <div class="cronometro" id="crono"></div><p class="centro">${COMO_CONVERSAR[modo]}</p>`;
}
function correr(fim, aoAcabar) {
  const pintar = () => {
    const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    const el = $('#crono');
    if (el) { el.textContent = relogio(s); el.classList.toggle('fim', s <= 10); }
    if (!s) { clearInterval(timer); vibrar([200, 100, 200]); aoAcabar?.(); }
  };
  timer = setInterval(pintar, 250); pintar();
}
function ecraConversa() {
  const r = E.ronda;
  if (ecra('conversa', 'grelha', `${topo(MODOS[r.modo].nome)}${corpoConversa(r.modo, nomes(), r.comeca, r.pergunta, E.entregas)}<footer>${botao('votar', 'Votar agora', 'claro')}</footer>`)) correr(E.fim, () => ir('voto', { escolhas: [] }));
}

function grelhaVoto(nomesL, k, eu = -1) {
  return `<p class="centro grande">${k > 1 ? `Escolhe os ${k} impostores` : 'Quem é o impostor?'}</p><div class="votos">${nomesL.map((n, i) => (i === eu ? '' : `<button class="voto ${E.escolhas.includes(i) ? 'on' : ''}" data-a="escolher" data-i="${i}" data-k="${k}"><img src="${avatar(i)}" alt=""><b>${esc(n)}</b></button>`)).join('')}</div>`;
}
function ecraVoto() {
  const r = E.ronda;
  ecra(null, 'grelha', `${topo('Votação')}${grelhaVoto(nomes(), r.impostores)}<footer>${botao('confirmarVoto', 'Revelar', 'claro', E.escolhas.length === r.impostores ? '' : 'disabled')}<small>Decidam em grupo e escolham aqui</small></footer>`);
}

function corpoFim(nomesL, imps, ganhouGrupo, palavra, perguntaImp, total) {
  return `<h2 class="veredicto">${ganhouGrupo ? 'Os jogadores<br>vencem!' : imps.length > 1 ? 'Os impostores<br>vencem!' : 'O impostor<br>vence!'}</h2>
    <div class="revelados">${imps.map((i) => `<figure><img src="${avatar(i)}" alt=""><figcaption>${esc(nomesL[i])}<b>IMPOSTOR</b></figcaption></figure>`).join('')}</div>
    ${palavra ? `<div class="tut-palavra">Palavra secreta: <b>${esc(palavra)}</b></div>` : `<p class="centro">A pergunta do impostor era:<br><b>${esc(perguntaImp)}</b></p>`}
    ${total ? `<ul class="respostas">${nomesL.slice(0, total.length).map((n, i) => `<li><b>${esc(n)}</b><span>${total[i]} voto${total[i] === 1 ? '' : 's'}</span></li>`).join('')}</ul>` : ''}`;
}
function ecraFim() {
  const r = E.ronda;
  ecra(null, `grelha ${E.resultado ? 'ganhou' : 'perdeu'}`, `${topo()}${corpoFim(nomes(), impostores(r), E.resultado, r.palavra, r.perguntaImp)}<footer>${botao('comecar', 'Jogar outra vez', 'claro')}${botao('inicio', 'Início', 'fantasma')}</footer>`);
}

/* ---------- multidispositivo ---------- */
let ws = null, religar = null;
const meuId = ler('id', null) ?? (() => { const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`; guardar('id', id); return id; })();
const enviar = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
const meuNome = () => ler('meuNome', '') || E.nomes[0] || '';

function ligar(primeira) {
  ws?.close();
  const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws = s;
  s.onopen = () => s.send(JSON.stringify(primeira));
  s.onerror = () => aviso('Sem ligação ao servidor.');
  s.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.t === 'erro') return aviso(m.msg);
    const antes = E.sala;
    E.sala = m.sala;
    if (antes?.ronda !== m.sala.ronda || antes?.fase !== m.sala.fase) E.escolhas = [];
    E.ecra = 'sala';
    desenhar();
  };
  s.onclose = () => {
    if (ws !== s || !E.sala) return;
    aviso('A religar…');
    religar = setTimeout(() => ligar({ t: 'entrar', codigo: E.sala.codigo, nome: meuNome(), id: meuId }), 1500);
  };
}
function sairSala() {
  clearTimeout(religar);
  enviar({ t: 'sair' });
  E.sala = null; ws?.close(); ws = null;
  ir('jogadores');
}

const nomeProprio = () => `<div class="pilula nome"><span class="num">★</span><input id="meuNome" maxlength="14" autocomplete="off" placeholder="O teu nome" value="${esc(meuNome())}"></div>`;
function ecraCriar() {
  ecra(null, 'grelha', `${topo('Criar uma sala')}<div class="lista">${nomeProprio()}</div><footer>${botao('criarSala', 'Criar', 'claro')}</footer>`);
}
function ecraEntrar() {
  const leitor = 'BarcodeDetector' in window;
  ecra(null, 'grelha', `${topo('Entrar na sala')}<div class="lista">${nomeProprio()}<input class="campo codigo" id="codigo" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(E.codigoEntrar)}" aria-label="Código da sala">
    ${leitor ? botao('lerQr', 'Ler código QR', 'fantasma') : '<p class="centro">Ou aponta a câmara do telemóvel ao QR do anfitrião.</p>'}<video id="video" playsinline muted hidden></video></div>
    <footer>${botao('entrarSala', 'Entrar', 'claro')}</footer>`);
}
async function lerQr() {
  try {
    camara = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = $('#video'); v.hidden = false; v.srcObject = camara; await v.play();
    const det = new window.BarcodeDetector({ formats: ['qr_code'] });
    timer = setInterval(async () => {
      const [r] = await det.detect(v).catch(() => []);
      const c = r?.rawValue.match(/sala=(\d{4})/)?.[1];
      if (c) { E.codigoEntrar = c; $('#codigo').value = c; v.hidden = true; parar(); vibrar(50); }
    }, 300);
  } catch { aviso('Não foi possível abrir a câmara.'); }
}

function qrSvg(texto) {
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
}

function ecraSala() {
  const s = E.sala, manda = s.eu === s.anfitriao, n = s.jogadores.map((j) => j.nome);
  const sair = `<button class="icb" data-a="sairSala" aria-label="Sair">${icone('voltar')}</button>`;
  const cab = (t) => `<header class="topo">${sair}<h1>${t}</h1><span class="icb"></span></header>`;
  const forcar = (t) => (manda ? botao('forcar', t, 'fantasma') : '');

  if (s.fase === 'sala') {
    E.cfg = configurar(s.cfg, MAX_JOGADORES);
    const url = `${location.origin}${location.pathname}?sala=${s.codigo}`;
    const chips = n.map((x, i) => `<span class="chip ${s.jogadores[i].ligado ? '' : 'off'}"><img src="${avatar(i)}" alt="">${esc(x)}${i === s.anfitriao ? ' ★' : ''}</span>`).join('');
    const opcoes = manda ? `<div class="abas tres">${Object.entries(MODOS).map(([id, m]) => `<button class="${s.cfg.modo === id ? 'on' : ''}" data-a="modoSala" data-v="${id}">${m.nome}</button>`).join('')}</div>
      <div class="chips">${CATEGORIAS.map((c) => `<button class="chip ${s.cfg.cats.includes(c.id) ? 'on' : ''}" data-a="catSala" data-v="${c.id}">${c.nome}</button>`).join('')}</div><p class="centro">${s.cfg.cats.length ? '' : 'Sem escolha = todas as categorias'}</p>
      <div class="lista">${controlos(Math.max(MIN_JOGADORES, n.length))}</div>` : `<p class="centro grande">${MODOS[s.cfg.modo].titulo}</p>`;
    const y = window.scrollY;
    ecra(null, 'grelha', `${cab('Sala ' + s.codigo)}<div class="qr">${qrSvg(url)}<b>${s.codigo}</b>${botao('convidar', 'Partilhar convite', 'fantasma', `data-url="${esc(url)}"`)}</div>
      <div class="chips">${chips}</div>${opcoes}
      <footer>${manda ? botao('iniciarSala', 'Começar', 'claro', n.length < MIN_JOGADORES ? 'disabled' : '') : ''}<small>${manda ? `Mínimo ${MIN_JOGADORES} jogadores` : 'À espera que o anfitrião comece…'}</small></footer>`);
    window.scrollTo(0, y);
    return;
  }
  if (s.espera) { ecra(`espera${s.ronda}`, 'grelha', `${cab('Sala ' + s.codigo)}<p class="centro grande">A ronda já começou.<br>Entras na próxima!</p>`); return; }

  const eu = s.jogadores[s.eu];
  const prontos = s.jogadores.filter((j) => j.pronto).length;
  const total = s.jogadores.filter((j) => j.ligado).length;
  const conta = `<small><span id="conta">${prontos}/${total}</span> prontos</small>`;
  if (s.fase === 'papel') {
    const contar = () => { const el = $('#conta'); if (el) el.textContent = `${prontos}/${total}`; };
    if (eu.pronto) { ecra(`feito${s.ronda}`, 'grelha', `${cab('Sala ' + s.codigo)}<img class="boneco medio" src="${avatar(s.eu)}" alt=""><p class="centro grande">À espera dos outros…</p><footer>${conta}${forcar('Avançar sem esperar')}</footer>`); contar(); return; }
    if (E.ecraDesenho === s.ronda) {
      if (ecra(`dev${s.ronda}`, 'grelha', `${cab(esc(eu.nome))}${formEntrega(s.modo, s.papel.pergunta, 'enviarEntrega', 'Pronto')}`)) prepararTela();
      return;
    }
    const passo = s.modo === 'classico' ? botao('enviarPronto', 'Estou pronto', 'preto') : botao('irEntrega', s.modo === 'desenho' ? 'Desenhar' : 'Responder', 'preto');
    ecraSegredo(`seg${s.ronda}`, s.eu, eu.nome, s.papel, s.modo, `<p>Já viste o teu segredo</p>${passo}<span class="chev">${icone('cima')}</span>`);
    return;
  }
  if (s.fase === 'conversa') {
    if (ecra(`conv${s.ronda}`, 'grelha', `${cab(MODOS[s.modo].nome)}${corpoConversa(s.modo, n, s.comeca, s.pergunta, s.respostas ?? s.desenhos)}<footer>${forcar('Ir já para a votação')}${s.modo === 'perguntas' ? '' : botao('espreitar', 'Ver o meu segredo', 'fantasma')}</footer>`)) correr(Date.now() + s.falta);
    return;
  }
  if (s.fase === 'voto') {
    const votaram = s.votou.filter(Boolean).length;
    const rodape = `<footer>${s.votou[s.eu] ? '' : botao('enviarVoto', 'Votar', 'claro', E.escolhas.length === s.impostores ? '' : 'disabled')}<small>${votaram}/${total} votaram</small>${forcar('Fechar a votação')}</footer>`;
    ecra(null, 'grelha', `${cab('Votação')}${s.votou[s.eu] ? '<p class="centro grande">Voto entregue!</p>' : grelhaVoto(n, s.impostores, s.eu)}${mural(s.modo, n, s.pergunta, s.respostas ?? s.desenhos)}${rodape}`);
    return;
  }
  const r = s.resultado;
  ecra(`fim${s.ronda}-${s.anfitriao}`, `grelha ${r.apanhados ? 'ganhou' : 'perdeu'}`, `${cab('Sala ' + s.codigo)}${corpoFim(n, r.impostores, r.apanhados, r.palavra, r.perguntaImp, r.total)}
    <footer>${manda ? botao('iniciarSala', 'Jogar outra vez', 'claro') + botao('voltarSala', 'Voltar à sala', 'fantasma') : '<small>À espera do anfitrião…</small>'}</footer>`);
}

/* ---------- ações ---------- */
const trocarCat = (lista, id) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);
const atualizarCfg = () => { guardarCfg(); if (E.sala) enviar({ t: 'config', cfg: E.cfg }); else desenhar(); };

const ACOES = {
  intro: () => { if (E.passo < 2) return ir('intro', { passo: E.passo + 1 }); guardar('intro', true); ir('jogadores'); },
  aba: (d) => ir('jogadores', { separador: d.v }),
  juntar: () => { E.nomes.push(''); desenhar(); },
  tirar: (d) => { E.nomes.splice(Number(d.i), 1); guardar('nomes', E.nomes); desenhar(); },
  continuarNomes: () => { E.nomes = E.nomes.filter((n) => n.trim()); guardar('nomes', E.nomes); ir('inicio'); if (!ler('tutorial', false)) folha(0); },
  jogadores: () => ir('jogadores'),
  inicio: () => ir('inicio'),
  ajuda: () => folha(0),
  tutorial: (d) => folha(Number(d.n) < TUTORIAL.length ? Number(d.n) : null),
  fecharFolha: () => folha(null),
  modo: (d) => { E.cfg.modo = d.v; guardarCfg(); desenhar(); },
  cat: (d) => { E.cfg.cats = trocarCat(E.cfg.cats, d.v); guardarCfg(); desenhar(); },
  paraOpcoes: () => ir('opcoes'),
  nimp: (d) => { E.cfg.impostores += Number(d.d); atualizarCfg(); },
  dur: (d) => { E.cfg.duracao += 30 * Number(d.d); atualizarCfg(); },
  dicas: () => { E.cfg.dicas = !E.cfg.dicas; atualizarCfg(); },
  comecar: novaRonda,
  aposVer: () => (E.ronda.modo === 'classico' ? proximoJogador() : ir('entrega')),
  entregar: () => { const v = lerEntrega(E.ronda.modo); if (v == null) return; E.entregas[E.i] = v; proximoJogador(); },
  tinta: (d, el) => { tinta = d.v; el.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el)); },
  limparTela,
  votar: () => ir('voto', { escolhas: [] }),
  escolher: (d) => {
    const i = Number(d.i), k = Number(d.k);
    E.escolhas = E.escolhas.includes(i) ? E.escolhas.filter((x) => x !== i) : [...E.escolhas, i].slice(-k);
    const y = window.scrollY; chaveAtual = ''; desenhar(); window.scrollTo(0, y);
  },
  confirmarVoto: () => { E.resultado = apanhados(E.ronda, E.escolhas); vibrar(80); ir('fim'); },
  voltar: () => voltar(),

  criar: () => ir('criar'),
  irEntrar: () => ir('entrar'),
  lerQr,
  criarSala: () => entrarNaSala('criar'),
  entrarSala: () => entrarNaSala('entrar'),
  sairSala,
  convidar: async (d) => {
    try {
      if (navigator.share) await navigator.share({ title: 'Farsante', text: 'Entra no meu jogo!', url: d.url });
      else { await navigator.clipboard.writeText(d.url); aviso('Ligação copiada.'); }
    } catch { /* partilha cancelada */ }
  },
  modoSala: (d) => { E.cfg.modo = d.v; atualizarCfg(); },
  catSala: (d) => { E.cfg.cats = trocarCat(E.cfg.cats, d.v); atualizarCfg(); },
  iniciarSala: () => enviar({ t: 'comecar' }),
  enviarPronto: () => enviar({ t: 'pronto' }),
  irEntrega: () => { E.ecraDesenho = E.sala.ronda; desenhar(); },
  enviarEntrega: () => { const v = lerEntrega(E.sala.modo); if (v != null) enviar({ t: 'pronto', entrega: v }); },
  enviarVoto: () => enviar({ t: 'voto', escolhas: E.escolhas }),
  forcar: () => enviar({ t: 'avancar' }),
  voltarSala: () => enviar({ t: 'sala' }),
  espreitar: () => {
    const p = E.sala.papel;
    aviso(p.impostor ? `És o impostor${p.dica ? ` · dica: ${p.dica}` : ''}` : `A palavra é: ${p.palavra}`);
  },
};

function entrarNaSala(tipo) {
  const nome = $('#meuNome').value.trim();
  if (!nome) return aviso('Escreve o teu nome.');
  guardar('meuNome', nome);
  const codigo = $('#codigo')?.value.trim();
  if (tipo === 'entrar' && !/^\d{4}$/.test(codigo)) return aviso('O código tem 4 números.');
  parar();
  ligar({ t: tipo, codigo, nome, id: meuId, cfg: E.cfg });
}

/* ---------- navegação ---------- */
function voltar() {
  if ($('#folha').innerHTML) return folha(null);
  const e = E.ecra;
  if (e === 'sala') { if (E.sala.fase === 'sala' || confirm('Sair da sala?')) sairSala(); return; }
  if (e === 'passar' || e === 'entrega' || e === 'conversa' || e === 'voto') { if (confirm('Abandonar esta ronda?')) ir('opcoes'); return; }
  const destino = { jogadores: E.temHome ? 'inicio' : null, opcoes: 'inicio', fim: 'inicio', criar: 'jogadores', entrar: 'jogadores' }[e];
  if (destino) ir(destino);
}
// o botão "voltar" do Android anda para o ecrã anterior em vez de fechar a aplicação
history.pushState(null, '');
addEventListener('popstate', () => { history.pushState(null, ''); voltar(); });

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) ACOES[el.dataset.a]?.(el.dataset, el);
});
document.addEventListener('input', (e) => {
  const i = e.target.dataset.nome;
  if (i == null) return;
  E.nomes[Number(i)] = e.target.value;
  guardar('nomes', E.nomes);
  $('[data-a=continuarNomes]').disabled = E.nomes.filter((n) => n.trim()).length < MIN_JOGADORES;
});

const ECRAS = { intro: ecraIntro, jogadores: ecraJogadores, inicio: ecraInicio, opcoes: ecraOpcoes, passar: ecraPassar, entrega: ecraEntrega, conversa: ecraConversa, voto: ecraVoto, fim: ecraFim, criar: ecraCriar, entrar: ecraEntrar, sala: ecraSala };

const convite = new URLSearchParams(location.search).get('sala');
if (/^\d{4}$/.test(convite ?? '')) { history.replaceState(null, '', location.pathname); history.pushState(null, ''); ir('entrar', { codigoEntrar: convite, separador: 'multi' }); }
else ir(ler('intro', false) ? 'jogadores' : 'intro');

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js');
