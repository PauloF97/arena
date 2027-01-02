import './compativel.js';
import './abertura.js';
import { tocar } from './sons.js';
import { dizerEcra } from './erros.js';
import { criarLigacao, salaGuardada } from './ligacao.js';
import { CATEGORIAS } from './words.js';
import { entrar, iniciarToque, marcarSentido, esbater } from './movimento.js';
import { criarNumero } from './numero.js';
import { criarNoite, classificacao } from './noite.js';
import { partilharResultado } from './partilhar.js';
import { criarGrupo } from './grupo.js';
import { criarOnline } from './online.js';
import { NA_LOJA } from './lojas.js';
import { criarInstalar } from './instalar.js';
import { IMG } from './images.js';
import { criarHub } from './hub.js';
import { criarTesta } from './testa.js';
import { figura, nomeTitulo } from './loja.js';
import { ITEM, CATS_PREMIUM } from './catalogo.js';
import { MODOS, MIN_JOGADORES, MAX_JOGADORES, SEGUNDOS_DESENHO, CORES_TRACO, REVIRAVOLTAS, LIMITES, descobertos, temUltima, pontosDaRonda, campeoes, maxImpostores, quantosVota, configurar, distribuir, papel, impostores, acertou } from './game.js';
import { corpoRegras, botaoAjuda, botaoRegras } from './regras.js';
import { iniciar as iniciarLingua, lingua, enumerar, t } from './i18n.js';

// antes de desenhar: escolhe a língua do telemóvel
await iniciarLingua();

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('farsante.' + k)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem('farsante.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };
// quem tem conta mostra o boneco, a moldura, a cortina e o título que escolheu
function cosmeticos(i) {
  if (E.ecra === 'sala') { const j = E.sala?.jogadores[i]; return j ? { avatar: j.avatar, eq: j.eq ?? {} } : { eq: {} }; }
  const c = hub?.conta();
  return c && E.nomes[i]?.trim().toLowerCase() === c.nome.toLowerCase() ? { avatar: c.avatar, eq: c.eq } : { eq: {} };
}
function avatar(i) {
  const { avatar: a, eq } = cosmeticos(i);
  return figura(a ?? i % IMG.avatares.length, eq);
}
const moldura = (i) => cosmeticos(i).eq.moldura ?? '';
const titulo = (i) => nomeTitulo(cosmeticos(i).eq);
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
  ecra: 'hub', passo: 0, noJogo: false,
  nomes: ler('nomes', ['', '', '']),
  cfg: { ...configurar(ler('cfg', {}), MAX_JOGADORES), cats: ler('cfg', {}).cats ?? [] },
  separador: 'um',
  ronda: null, i: 0, entregas: [], escolhas: [], resultado: null, fim: 0, usadas: new Set(),
  sala: null, codigoEntrar: '', ultimaRonda: 0,
};
const nomes = () => E.nomes.map((n, i) => n.trim() || `Jogador ${i + 1}`);
const guardarCfg = () => guardar('cfg', E.cfg);

let timer = null, camara = null, chaveAtual = '', testa = null, grupo = null, noite = null, online = null;
function parar() {
  testa?.parar();
  clearInterval(timer); timer = null;
  camara?.getTracks().forEach((t) => t.stop()); camara = null;
}

function aviso(msg) {
  const a = $('#aviso');
  a.textContent = msg; a.classList.add('on');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), 2600);
}

let responder = null;
function confirmar(texto) {
  responder?.(false);
  $('#dialogo').innerHTML = `<div class="veu"></div><div class="caixa" role="alertdialog"><p>${esc(texto)}</p><div><button class="btn fantasma" data-a="nao">Não</button><button class="btn claro" data-a="sim">Sim</button></div></div>`;
  return new Promise((r) => (responder = r));
}
function fecharDialogo(v) { esbater($('#dialogo')); const r = responder; responder = null; r?.(v); }

/* ---------- abrir e fechar um jogo ---------- */
// em ecrã inteiro o telemóvel deixava o jogo rodar: fica preso na vertical (o Na Testa deita-o só na ronda)
const prenderVertical = () => screen.orientation?.lock?.('portrait')?.catch(() => {});
const ecraInteiro = () => {
  if (document.fullscreenElement) prenderVertical();
  else if (matchMedia('(pointer: fine)').matches) return; // no computador não salta para ecrã inteiro
  // a aplicação instalada já abre em ecrã inteiro e na vertical (manifest): pedi-lo outra vez fazia o ecrã virar
  else if (!matchMedia('(display-mode: fullscreen)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(prenderVertical).catch(() => {});
};
let pedirEcra = false;
function entrarNoJogo() {
  E.noJogo = true;
  document.body.classList.add('a-jogar');
  $('#fechar').hidden = false;
  document.body.classList.toggle('desceu', scrollY > 20);
}
function abrirJogo(id) {
  if (hub.travado(id)) return;
  // tem página própria, para só se descarregar quando alguém a abre
  if (id === 'carrinha') return location.assign('carrinha/');
  if (!['farsante', 'testa', 'nunca', 'provavel', 'numero', 'stop', 'noite'].includes(id)) return;
  entrarNoJogo();
  ecraInteiro();
  E.jogo = id;
  hub.abriu(id);
  noite.parar();
  if (id === 'noite') { if (!E.nomes[0]?.trim()) E.nomes[0] = hub.conta().nome; return ir('noite'); }
  if (id === 'testa') return ir('testa');
  // o Stop só se joga com um telemóvel cada um
  if (id === 'stop') return abrirOnline('hub');
  if (id === 'numero') {
    if (!E.nomes[0]?.trim()) E.nomes[0] = hub.conta().nome;
    return ir('numero');
  }
  if (id !== 'farsante') return ir('grupo');
  E.temHome = false;
  if (!E.nomes[0]?.trim()) E.nomes[0] = hub.conta().nome;
  ir(ler('intro', false) ? 'jogadores' : 'intro', { passo: 0 });
}
// a meio de uma ronda (não se sai sem perguntar, nem se mostram convites por cima)
const aMeioDeUmaRonda = () => (E.ecra === 'sala' && E.sala && !['sala', 'fim'].includes(E.sala.fase)) || ['passar', 'entrega', 'desenhar', 'adivinhar', 'conversa', 'voto', 'ultima', 'testaJogo'].includes(E.ecra) || grupo.aMeio() || numero.aMeio() || !!noite.aCorrer();
async function fecharJogo() {
  if (aMeioDeUmaRonda() && !(await confirmar('Sair do jogo? A ronda perde-se.'))) return;
  if (E.sala) { ligacao.sair(); E.sala = null; }
  folha(null, false);
  noite.parar();
  E.noJogo = false;
  document.body.classList.remove('a-jogar');
  $('#fechar').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  ir('hub');
  hub.atualizar();
}

// monta um ecrã; chave igual = não mexe (para não apagar o que a pessoa está a escrever/desenhar)
let ultimoHtml = '';
function ecra(chave, classe, html) {
  if (chave && chave === chaveAtual) return false;
  // um redesenho em segundo plano que não muda nada não mexe no ecrã
  if (E.suave && E.ecra + classe === app.dataset.ecra && html === ultimoHtml) return false;
  parar();
  // nas salas o ecrã tem sempre o mesmo nome: a chave diz quando se passou a outra coisa
  const mudou = E.ecra + classe !== app.dataset.ecra || (E.ecra === 'sala' && !!chave && !!chaveAtual);
  chaveAtual = chave ?? '';
  ultimoHtml = html;
  app.dataset.ecra = E.ecra + classe;
  app.className = classe;
  app.innerHTML = html;
  // redesenhar a meio de uma entrada fazia-a recomeçar
  if (mudou) entrar(app); else app.classList.remove('entra');
  window.scrollTo(0, 0);
  return true;
}
function ir(nome, extra = {}) { Object.assign(E, extra, { ecra: nome }); chaveAtual = ''; desenhar(); }
function desenhar() { ECRAS[E.ecra](); online?.conversa(); }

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
      <footer>${botaoRegras('farsante')}${botao('continuarNomes', 'Continuar', 'claro', preenchidos < MIN_JOGADORES ? 'disabled' : '')}<small>Mínimo ${MIN_JOGADORES} jogadores para começar</small></footer>`
    : `<button class="cartao" data-a="criar"><img src="${avatar(2)}" alt=""><span><b>Criar uma sala</b><small>Sê o anfitrião e convida amigos</small></span><i>${icone('seta')}</i></button>
      <button class="cartao" data-a="irEntrar"><span class="qrmini">▦<em>7248</em></span><span><b>Entrar na sala</b><small>Escreve um código ou lê o QR</small></span><i>${icone('seta')}</i></button>`}`);
}

/* ---------- início ---------- */
const EMOJI_CAT = { musica: '🎸', viagens: '✈️', anos90: '📼', tecnologia: '🤖', fantasia: '🐉', portugal: '🇵🇹' };
const imagemCat = (id) => (IMG.categorias[id] ? `<img src="${IMG.categorias[id]}" alt="">` : `<span class="emoji">${EMOJI_CAT[id]}</span>`);
function ecraInicio() {
  E.temHome = true;
  const sel = E.cfg.cats;
  const modos = Object.entries(MODOS).map(([id, m]) => `<button class="modo ${id} ${E.cfg.modo === id ? 'on' : ''}" data-a="modo" data-v="${id}">${id === 'perguntas' ? '<em>Novo</em>' : ''}<img src="${IMG.modos[id]}" alt=""><b>${m.nome}</b><small>${m.lema}</small></button>`).join('');
  const minhas = hub.categorias();
  const cats = minhas.map((c) => `<button class="cat ${sel.includes(c.id) ? 'on' : ''}" data-a="cat" data-v="${c.id}" aria-pressed="${sel.includes(c.id)}">${imagemCat(c.id)}<b>${c.nome}</b></button>`).join('')
    + (NA_LOJA ? [] : CATS_PREMIUM).filter((p) => !minhas.some((c) => c.id === p.id)).map((c) => `<button class="cat fechada" data-a="verLoja">${imagemCat(c.id)}<b>${c.nome}</b><u>🔒</u></button>`).join('');
  const rolagem = $('.modos')?.scrollLeft ?? 0, y = window.scrollY;
  ecra(null, 'grelha inicio', `<header class="topo"><button class="icb" data-a="jogadores" aria-label="Jogadores">${icone('grupo')}</button><h1 class="logo">Farsante</h1><button class="icb" data-a="ajuda" aria-label="Como se joga">${icone('info')}</button></header>
    ${botaoRegras('farsante')}
    <div class="modos">${modos}</div>
    <div class="titcat"><h2>Categorias</h2><span><b>${sel.length}</b> Selecionado${sel.length === 1 ? '' : 's'}</span></div>
    <div class="cats">${cats}</div>
    ${sel.length ? `<footer class="fixo">${botao('paraOpcoes', 'Continuar', 'claro')}</footer>` : ''}`);
  $('.modos').scrollLeft = rolagem; window.scrollTo(0, y);
}

const TUTORIAL = [
  ['Revela o teu <mark>papel</mark>', 'Desliza para cima.<br>Palavra secreta ou impostor?', () => `<div class="tut-cartas"><span class="c1"><img src="${avatar(2)}" alt="">${icone('cima')}</span><span class="c2"><img src="${avatar(1)}" alt="">${icone('cima')}</span></div>`],
  ['Dá uma <mark>pista</mark>', 'No Clássico, diz a tua pista.<br>No Desenho, desenha-a.', () => `<div class="tut-palavra">Palavra secreta: <b>Banana</b></div><div class="tut-cartas peq"><span class="c3"><img src="${IMG.modos.classico}" alt="">CLÁSSICO</span><span class="c2"><img src="${IMG.modos.desenho}" alt="">DESENHO</span></div>`],
  ['Encontra o <mark>impostor</mark>', 'Quem está a fingir?<br>Vota para venceres!', () => `<div class="tut-palavra">Palavra secreta: <b>Banana</b></div><div class="tut-imp"><span><img src="${avatar(1)}" alt=""><i>Beto<b>IMPOSTOR</b></i></span><p>Os jogadores<br><b>vencem!</b></p></div>`],
];
function folha(n, visto = true) {
  const f = $('#folha');
  if (n == null) { esbater(f); document.body.classList.remove('preso'); if (visto) guardar('tutorial', true); return; }
  const [t, txt, arte] = TUTORIAL[n];
  document.body.classList.add('preso');
  f.innerHTML = `<div class="veu" data-a="fecharFolha"></div><div class="folha"><div class="arte-tut">${arte()}</div><h2>${t}</h2><p>${txt}</p><div class="pontos">${TUTORIAL.map((_, i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>${botao('tutorial', n === TUTORIAL.length - 1 ? 'Percebi!' : 'Seguinte', 'claro', `data-n="${n + 1}"`)}</div>`;
}

// a folha fica por cima do jogo, sem o interromper nem perder nada
function abrirRegras(id) {
  document.body.classList.add('preso');
  $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha regras">${corpoRegras(id)}${botao('fecharRegras', 'Percebi!', 'claro')}</div>`;
}

/* ---------- os «?»: uma explicação curta no sítio onde surge a dúvida ---------- */
const frase = (t) => `<p>${t}</p>`, forte = (t) => `<p><b>${t}</b></p>`;
const DUVIDAS = {
  nimp: () => ['Impostores', frase('Quantas pessoas não sabem a palavra. Ficam sempre pelo menos duas a saber.')],
  dur: () => ['Duração', frase('O tempo que têm para dar pistas e discutir. Podem votar antes de acabar.')],
  limite: () => ['Jogar até', frase('O jogo acaba quando alguém chegar a estes pontos. Sem limite, jogam até quererem parar.')],
  dicas: () => ['Dicas para Impostores', frase('O impostor recebe uma pequena pista sobre a palavra, para conseguir disfarçar.') + frase('Sem dicas, só se pode guiar pelo que ouve.')],
  dificil: () => ['Dica', forte('Normal') + frase('O impostor vê a categoria e uma dica.') + forte('Difícil') + frase('Não vê a categoria e a dica ajuda menos.')],
  misterio: (modo) => ['Reviravolta surpresa', frase('De vez em quando (1 em cada 4 rondas) há uma partida escondida:')
    + (modo === 'perguntas' ? '' : forte('Todos são impostores')) + forte('Não há nenhum impostor') + forte(modo === 'perguntas' ? 'Cada um tem uma pergunta diferente' : 'Cada um tem uma palavra diferente')
    + frase('Só descobrem no fim. Nessa ronda ninguém ganha pontos.')],
  fim: (modo) => ['Como acaba a ronda', modo === 'perguntas'
    ? forte('Votar') + frase('Cada um vota em segredo em quem acha que teve outra pergunta. Não é preciso terem a certeza.')
    : forte('1. Votar') + frase('Cada um vota em segredo em quem acha que é. Não é preciso terem a certeza.')
      + forte('2. Palavra') + frase('Se o impostor for apanhado, ainda pode tentar adivinhar a palavra.')
      + forte('Antes de votar') + frase('Se o impostor já souber a palavra, pode arriscar. Se falhar, ganham os outros.')],
};
const interrogacao = (v) => `<i class="duvida" role="button" tabindex="0" aria-label="O que é isto?" data-a="duvida" data-v="${v}">?</i>`;
function abrirDuvida(v, modo) {
  const [titulo, corpo] = DUVIDAS[v](modo);
  document.body.classList.add('preso');
  $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha duvidas"><h2>${titulo}</h2>${corpo}${botao('fecharRegras', 'Percebi!', 'claro')}</div>`;
}

/* ---------- opções ---------- */
function controlos(n) {
  const c = E.cfg = configurar(E.cfg, n, hub.categorias());
  const passo = (rot, a, valor, menos, mais) => `<div class="pilula opc"><span>${rot}${interrogacao(a)}</span><button data-a="${a}" data-d="-1" ${menos ? '' : 'disabled'} aria-label="Menos">−</button><b>${valor}</b><button data-a="${a}" data-d="1" ${mais ? '' : 'disabled'} aria-label="Mais">＋</button></div>`;
  return passo('Impostores', 'nimp', c.impostores, c.impostores > 1, c.impostores < maxImpostores(n))
    + passo('Duração', 'dur', relogio(c.duracao), c.duracao > 30, c.duracao < 600)
    + passo('Jogar até', 'limite', c.pontos ? `${c.pontos} pontos` : 'Sem limite', c.pontos !== LIMITES[0], c.pontos !== LIMITES.at(-1))
    + (c.modo === 'perguntas' ? '' : `<button class="pilula opc" data-a="dicas" role="switch" aria-checked="${c.dicas}"><span>Dicas para Impostores${interrogacao('dicas')}</span><i class="interruptor ${c.dicas ? 'on' : ''}"></i></button>${c.dicas ? `<div class="pilula opc"><span>Dica${interrogacao('dificil')}</span><div class="abas">${[['', 'Normal'], ['1', 'Difícil']].map(([v, n]) => `<button class="${c.dificil === !!v ? 'on' : ''}" data-a="dificil" data-v="${v}">${n}</button>`).join('')}</div></div>` : ''}`)
    + `<button class="pilula opc" data-a="misterio" role="switch" aria-checked="${c.misterio}"><span>Reviravolta surpresa${interrogacao('misterio')}</span><i class="interruptor ${c.misterio ? 'on' : ''}"></i></button>`;
}
const cabecalhoModo = () => `<div class="cab-modo"><img src="${IMG.modos[E.cfg.modo]}" alt="" class="${E.cfg.modo}"><h2>${MODOS[E.cfg.modo].titulo.replace(' ', '<br>')}</h2></div>`;
function ecraOpcoes() {
  ecra(null, 'grelha', `${topo('', `<button class="icb" data-a="ajuda" aria-label="Como se joga">${icone('info')}</button>`)}${cabecalhoModo()}<div class="lista">${controlos(E.nomes.length)}</div><footer>${botao('comecar', 'Continuar', 'claro')}</footer>`);
}

/* ---------- revelar o papel ---------- */
function segredo(p) {
  if (p.pergunta) return `<div class="ic-seg roxo">❓</div><h3 class="perg">${esc(p.pergunta)}</h3>`;
  if (p.impostor) return `<div class="ic-seg vermelho">🎭</div><h3>És o impostor</h3>${p.dica ? `<p>${p.categoria ? `Categoria: ${esc(p.categoria)}<br>` : ''}Dica: <b>${esc(p.dica)}</b></p>` : '<p>Sem dicas. Ouve bem e disfarça!</p>'}`;
  return `<div class="ic-seg verde">${icone('grupo')}</div><h3>${esc(p.palavra)}</h3>`;
}
const COMO_REVELAR = { classico: 'para revelar a palavra secreta', desenho: 'para revelar a palavra secreta', perguntas: 'para veres a tua pergunta' };

// ecrã "desliza para cima": a cortina colorida sobe e mostra o segredo; ao largar, volta a tapar
function ecraSegredo(chave, i, nome, p, modo, depois) {
  if (!ecra(chave, 'revelar', `<div class="fundo-seg">${segredo(p)}</div>
    <div class="cortina cor${i % 8} ${cosmeticos(i).eq.cortina ?? ''}">
      <button class="icb voltar" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button>
      <img class="boneco" src="${avatar(i)}" alt="">
      <div class="placa">${esc(nome)}${titulo(i) ? `<small>${titulo(i)}</small>` : ''}</div>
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
    // depois de visto, a zona de baixo também puxa: só os botões ficam de fora
    if (e.target.closest('button, input, textarea, canvas')) return;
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
E.placar = ler('placar', {});
const zerarPlacar = () => { E.placar = {}; guardar('placar', E.placar); };
const comecarVotacao = () => ir('voto', { vez: 0, votos: [], escolhas: [], aVotar: false });
// fecha a ronda: soma os pontos uma única vez e mostra o resultado
function fechar({ palpite = null, ultima = null } = {}) {
  const r = E.ronda, votos = palpite ? [] : E.votos;
  const ganhos = pontosDaRonda(r, votos, { palpite, ultima }), vistos = descobertos(r, votos);
  if (!noite.aCorrer()) {
    nomes().slice(0, r.n).forEach((n, i) => (E.placar[n] = (E.placar[n] ?? 0) + ganhos[i]));
    guardar('placar', E.placar);
  }
  E.res = { impostores: impostores(r), palavra: r.palavra, perguntaImp: r.perguntaImp, reviravolta: r.reviravolta, porJogador: r.porJogador,
    votos, ganhos, descobertos: vistos, palpite, ultima, apanhados: palpite ? !palpite.certo : vistos.length === impostores(r).length && !ultima?.certo };
  vibrar(80); ir('fim');
}
function novaRonda() {
  E.ronda = distribuir(E.nomes.length, E.cfg, Math.random, E.usadas, hub.categorias());
  E.usadas.add(E.ronda.chave);
  E.entregas = []; E.res = null; E.escolhas = []; E.riscos = [];
  // jogo ganho: começa um placar novo
  if (!noite.aCorrer() && campeoes(Object.values(E.placar), E.cfg.pontos).length) zerarPlacar();
  ir('passar', { i: 0 });
}
function ecraPassar() {
  const n = nomes(), ultimo = E.i === n.length - 1, m = E.ronda.modo;
  const seguinte = m === 'perguntas' ? 'Responder' : ultimo ? 'Começar' : 'Continuar';
  const frase = m === 'perguntas' ? 'Agora responde em segredo' : ultimo ? 'Todos prontos!' : `Passa o telefone para ${esc(n[E.i + 1])}`;
  ecraSegredo(`passar${E.i}`, E.i, n[E.i], papel(E.ronda, E.i), m, `<p>${frase}</p>${botao('aposVer', seguinte, 'preto')}<span class="chev">${icone('cima')}</span>`);
}
function conversar() { ir('conversa', { fim: Date.now() + E.ronda.duracao * 1000 }); }
function proximoJogador() {
  if (E.i < E.ronda.n - 1) return ir('passar', { i: E.i + 1 });
  if (E.ronda.modo === 'desenho') return ir('desenhar', { turno: 0, fimVez: Date.now() + SEGUNDOS_DESENHO * 1000 });
  conversar();
}

const formPergunta = (pergunta, acao, texto) => `<p class="pergunta">${esc(pergunta)}</p><input class="campo" id="resposta" maxlength="60" autocomplete="off" placeholder="A tua resposta"><footer>${botao(acao, texto, 'claro')}</footer>`;
function lerResposta() {
  const v = $('#resposta').value.trim();
  if (!v) aviso('Escreve uma resposta.');
  return v || null;
}
function ecraEntrega() {
  const n = nomes();
  const texto = E.i === E.ronda.n - 1 ? 'Pronto' : `Pronto, passa a ${esc(n[E.i + 1])}`;
  ecra(`entrega${E.i}`, 'grelha', `${topo(esc(n[E.i]))}${formPergunta(papel(E.ronda, E.i).pergunta, 'entregar', texto)}`);
}

/* ---------- tela partilhada ---------- */
function traco(x, c, pts) {
  x.strokeStyle = c; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.length > 1 ? pts : [[pts[0][0] + 0.1, pts[0][1]]]) x.lineTo(p[0], p[1]);
  x.stroke();
}
function pintarTela(riscos) {
  const c = $('#tela');
  if (!c) return;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  for (const r of riscos) traco(x, r.c, r.p);
}
const tela = '<canvas id="tela" width="480" height="480" aria-label="Tela partilhada"></canvas>';
const corDe = (i) => CORES_TRACO[i % CORES_TRACO.length];

// enviar(novo, pontos) recebe os pontos aos bocados, para os outros verem em direto
function prepararTela(i, riscos, partilhar) {
  const c = $('#tela'), x = c.getContext('2d');
  let atual = null, porEnviar = [], novo = false, ultimoEnvio = 0;
  const pos = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height].map((v) => Math.max(0, Math.min(480, Math.round(v)))); };
  const despejar = () => { if (porEnviar.length && partilhar) { partilhar(novo, porEnviar); novo = false; porEnviar = []; } ultimoEnvio = Date.now(); };
  const largar = () => { if (atual) despejar(); atual = null; };
  c.addEventListener('pointerdown', (e) => {
    c.setPointerCapture(e.pointerId);
    const p = pos(e);
    atual = { j: i, c: corDe(i), p: [p] }; riscos.push(atual); porEnviar = [p]; novo = true; traco(x, atual.c, [p]);
  });
  c.addEventListener('pointermove', (e) => {
    if (!atual) return;
    const p = pos(e);
    traco(x, atual.c, [atual.p.at(-1), p]); atual.p.push(p); porEnviar.push(p);
    if (porEnviar.length >= 40 || Date.now() - ultimoEnvio > 100) despejar();
  });
  c.addEventListener('pointerup', largar);
  c.addEventListener('pointercancel', largar);
}
function contarVez(fim, aoAcabar) {
  let antes = null;
  const pintar = () => {
    const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    const el = $('#vez');
    if (el) el.textContent = `${s} s`;
    if (s !== antes) { if (antes !== null && s <= 5) tocar(s ? 'tique' : 'tempo'); antes = s; }
    if (!s) { clearInterval(timer); aoAcabar?.(); }
  };
  timer = setInterval(pintar, 250); pintar();
}
const vezDesenho = (k) => (E.ronda.comeca + k) % E.ronda.n;
function ecraDesenhar() {
  const n = nomes(), i = vezDesenho(E.turno), ultimo = E.turno === E.ronda.n - 1;
  if (!ecra(`desenhar${E.turno}`, 'grelha', `${topo(esc(n[i]), '<b class="vez" id="vez"></b>')}<p class="centro"><span class="ponto" style="--c:${corDe(i)}"></span>Acrescenta a tua pista ao desenho</p>${tela}
    <div class="tintas"><button class="apagar" data-a="apagar">Apagar o meu</button></div>
    <footer>${botao('feito', ultimo ? 'Feito' : `Feito, passa a ${esc(n[vezDesenho(E.turno + 1)])}`, 'claro')}${botao('irAdivinhar', 'Sou o impostor e sei a palavra', 'fantasma')}</footer>`)) return;
  pintarTela(E.riscos);
  prepararTela(i, E.riscos);
  contarVez(E.fimVez, () => { vibrar(150); fimDaVez(); });
}
function fimDaVez() {
  if (E.turno < E.ronda.n - 1) return ir('desenhar', { turno: E.turno + 1, fimVez: Date.now() + SEGUNDOS_DESENHO * 1000 });
  conversar();
}

const formPalpite = (acao) => `<p class="centro grande">Qual é a palavra secreta?</p><p class="centro">Só há uma tentativa: se falhares, os jogadores vencem.</p><input class="campo" id="palpite" maxlength="40" autocomplete="off" placeholder="Escreve a palavra"><footer>${botao(acao, 'Arriscar', 'claro')}</footer>`;
function ecraAdivinhar() {
  ecra('adivinhar', 'grelha', `${topo('Impostor')}${formPalpite('arriscar')}`);
}

/* ---------- conversa, votação e resultado (comuns) ---------- */
function mural(modo, nomesL, pergunta, entregas) {
  if (modo === 'perguntas') return `<p class="pergunta">${esc(pergunta)}</p><ul class="respostas">${entregas.map((r, i) => `<li><b>${esc(nomesL[i])}</b><span>${esc(r || '—')}</span></li>`).join('')}</ul>`;
  if (modo === 'desenho') return `${tela}<div class="chips">${nomesL.map((n, i) => `<span class="chip"><span class="ponto" style="--c:${corDe(i)}"></span>${esc(n)}</span>`).join('')}</div>`;
  return '';
}
const COMO_CONVERSAR = { classico: 'Cada um diz uma pista, à vez. Depois discutam quem está a fingir.', desenho: 'Vejam o desenho. Que traço é de quem não sabe a palavra?', perguntas: 'Esta era a pergunta do grupo. Quem respondeu a outra coisa?' };
const botaoFim = (modo) => `<button class="btn fantasma como-acaba" data-a="duvida" data-v="fim" data-m="${modo}">Como acaba a ronda? <i class="duvida">?</i></button>`;
function corpoConversa(modo, nomesL, comeca, pergunta, entregas) {
  return `${modo === 'classico' ? `<img class="boneco medio" src="${avatar(comeca)}" alt=""><div class="placa">Começa ${esc(nomesL[comeca])}</div>` : mural(modo, nomesL, pergunta, entregas)}
    <div class="cronometro" id="crono"></div>${botaoFim(modo)}<p class="centro">${COMO_CONVERSAR[modo]}</p>`;
}
function correr(fim, aoAcabar) {
  let antes = null;
  const pintar = () => {
    const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    if (s !== antes) { if (antes !== null && s <= 5) tocar(s ? 'tique' : 'tempo'); antes = s; }
    const el = $('#crono');
    if (el) { el.textContent = relogio(s); el.classList.toggle('fim', s <= 10); }
    if (!s) { clearInterval(timer); vibrar([200, 100, 200]); aoAcabar?.(); }
  };
  timer = setInterval(pintar, 250); pintar();
}
// acabado o tempo não se salta sozinho para a votação: vota-se, ou o impostor ainda arrisca a palavra
function tempoAcabou(modo) {
  const texto = $('#app .cronometro ~ p.centro'), botaoVotar = $('#app footer [data-a=votar], #app footer [data-a=forcar]');
  if (botaoVotar) botaoVotar.textContent = 'Votar';
  if (texto) texto.textContent = !botaoVotar ? 'O tempo acabou! À espera que o anfitrião abra a votação.' : modo === 'perguntas' ? 'O tempo acabou! Está na hora de votar.' : 'O tempo acabou! Votem, ou o impostor diz a palavra.';
}
function ecraConversa() {
  const r = E.ronda, palpite = r.modo === 'perguntas' ? '' : botao('irAdivinhar', 'Sou o impostor e sei a palavra', 'fantasma');
  if (ecra('conversa', 'grelha', `${topo(MODOS[r.modo].nome, botaoAjuda('farsante'))}${corpoConversa(r.modo, nomes(), r.comeca, r.pergunta, E.entregas)}<footer>${botao('votar', 'Votar agora', 'claro')}${palpite}</footer>`)) {
    pintarTela(E.riscos);
    correr(E.fim, () => tempoAcabou(r.modo));
  }
}

function grelhaVoto(nomesL, k, eu = -1, max = k) {
  // igual para toda a gente, impostor incluído: quem espreitar não percebe quem é
  const titulo = k > 1 ? `Escolhe os ${k} impostores` : 'Quem é o impostor?';
  return `<p class="centro grande">${titulo}</p><div class="votos">${nomesL.map((n, i) => (i === eu ? '' : `<button class="voto ${moldura(i)} ${E.escolhas.includes(i) ? 'on' : ''}" data-a="escolher" data-i="${i}" data-k="${max}"><img src="${avatar(i)}" alt=""><b>${esc(n)}</b></button>`)).join('')}</div>`;
}
// cada um vota em segredo, um de cada vez (o impostor também, para disfarçar)
function ecraVoto() {
  const r = E.ronda, n = nomes(), quem = n[E.vez], passo = `<small>Voto ${E.vez + 1} de ${r.n}</small>`;
  if (!E.aVotar) {
    ecra(null, 'grelha', `${topo('Votação', botaoAjuda('farsante'))}<img class="boneco medio" src="${avatar(E.vez)}" alt="">
      <p class="centro grande"><b>${esc(quem)}</b>, é a tua vez de votar</p><p class="centro">Os outros não espreitam.</p>
      <footer>${botao('souEu', `Sou ${esc(quem)}, votar`, 'claro')}${passo}</footer>`);
    return;
  }
  ecra(null, 'grelha', `${topo(esc(quem), botaoAjuda('farsante'))}${grelhaVoto(n, r.impostores, E.vez, quantosVota(r, E.vez))}${mural(r.modo, n, r.pergunta, E.entregas)}
    <footer class="fixo">${botao('confirmarVoto', 'Confirmar voto', 'claro')}${passo}</footer>`);
  pintarTela(E.riscos);
}

const formUltima = (nomesL, quem, acao, desistir) => `<div class="revelados">${quem.map((i) => `<figure class="${moldura(i)}"><img src="${avatar(i)}" alt=""><figcaption>${esc(nomesL[i])}<b>DESCOBERTO</b></figcaption></figure>`).join('')}</div>
  <p class="centro grande">Última hipótese: qual é a palavra secreta?</p><p class="centro">Se acertares, ainda ganhas 1 ponto.</p>
  <input class="campo" id="palpite" maxlength="40" autocomplete="off" placeholder="Escreve a palavra"><footer>${botao(acao, 'Arriscar', 'claro')}${botao(desistir, 'Não sei', 'fantasma')}</footer>`;
function ecraUltima() {
  ecra('ultima', 'grelha', `${topo('Apanhado!')}${formUltima(nomes(), descobertos(E.ronda, E.votos), 'ultimaArriscar', 'ultimaDesistir')}`);
}

// res: { impostores, descobertos, apanhados, votos, ganhos, palpite, ultima, palavra, perguntaImp, reviravolta, porJogador }
const CONFETIS = `<div class="confetis" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${((i * 13) % 20) / 10}s;--c:${['#ffc21c', '#ff6fae', '#35e0a0', '#4aa8ff', '#fff'][i % 5]}"></i>`).join('')}</div>`;
// totais: pontos acumulados de cada um, pela ordem de nomesL
function corpoPlacar(nomesL, totais, ganhos, limite) {
  const ganhou = campeoes(totais, limite);
  const ordem = totais.map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t);
  return `${ganhou.length ? `<p class="centro trofeu">🏆</p><p class="centro grande">${enumerar(ganhou.map((i) => esc(nomesL[i])))} ${ganhou.length > 1 ? 'ganharam' : 'ganhou'} o jogo!</p>` : ''}
    <h2 class="centro">Placar</h2><p class="centro nota">${limite ? `Até ${limite} pontos` : 'Sem limite'}</p>
    <ul class="respostas">${ordem.map(({ t, i }) => `<li class="${t && t === ordem[0].t ? 'lider' : ''}"><b>${esc(nomesL[i])}</b><span>${ganhos[i] ? `<small>+${ganhos[i]}</small> ` : ''}${t} ${t === 1 ? 'ponto' : 'pontos'}</span></li>`).join('')}</ul>`;
}
function corpoFim(nomesL, res, totais, limite) {
  const { impostores: imps, votos, ganhos, palpite, ultima, reviravolta, porJogador } = res, vistos = res.descobertos;
  const plural = imps.length > 1;
  const titulo = reviravolta ? 'Reviravolta!'
    : palpite ? (palpite.certo ? 'O impostor<br>adivinhou!' : 'Os jogadores<br>vencem!')
    : !vistos.length ? (plural ? 'Ninguém os<br>descobriu!' : 'Ninguém o<br>descobriu!')
    : ultima?.certo ? 'Apanhado, mas<br>marcou!' : plural && vistos.length < imps.length ? 'Falta um<br>impostor!' : plural ? 'Impostores<br>descobertos!' : 'Impostor<br>descoberto!';
  const certos = votos.filter((v, i) => !imps.includes(i) && v?.some((x) => imps.includes(x))).length;
  const hipotese = palpite ?? ultima;
  return `${CONFETIS}<h2 class="veredicto">${titulo}</h2>
    ${!reviravolta && !palpite && vistos.length ? `<p class="centro">${certos} de ${nomesL.slice(0, votos.length).length - imps.length} acertaram</p>` : ''}
    ${reviravolta ? `<p class="centro grande">${REVIRAVOLTAS[reviravolta]}</p>` : ''}
    ${hipotese ? `<p class="centro">Palpite do impostor: <b>${esc(hipotese.texto)}</b> ${hipotese.certo ? '✓ certo' : '✗ errado'}</p>` : ''}
    ${reviravolta ? '' : `<div class="revelados">${imps.map((i) => `<figure class="${moldura(i)}"><img src="${avatar(i)}" alt=""><figcaption>${esc(nomesL[i])}<b>IMPOSTOR</b></figcaption></figure>`).join('')}</div>`}
    ${porJogador ? `<ul class="respostas">${porJogador.map((p, i) => `<li><b>${esc(nomesL[i])}</b><span>${esc(p)}</span></li>`).join('')}</ul>`
    : res.palavra ? `<div class="tut-palavra">Palavra secreta: <b>${esc(res.palavra)}</b></div>`
    : `<p class="centro">A pergunta do impostor era:<br><b>${esc(res.perguntaImp)}</b></p>`}
    ${votos.length ? `<h2 class="centro">Quem votou em quem</h2><ul class="respostas">${votos.map((v, i) => `<li class="${!imps.includes(i) && v?.some((x) => imps.includes(x)) ? 'certo' : ''}"><b>${esc(nomesL[i])}${imps.includes(i) ? ' 🎭' : ''}</b><span>${v?.length ? '→ ' + v.map((x) => esc(nomesL[x])).join(', ') : 'não votou'}</span></li>`).join('')}</ul>` : ''}
    ${totais ? corpoPlacar(nomesL, totais, ganhos, limite) : ''}`;
}
// num só telemóvel: a conta conta como vencedora se o seu nome está no lado que ganhou
function premioLocal() {
  const r = E.ronda, c = hub.conta();
  if (!c || r.premiada) return;
  r.premiada = true;
  const i = nomes().findIndex((n) => n.toLowerCase() === c.nome.toLowerCase());
  hub.ronda(E.res.ganhos[i] > 0, 'farsante', !!r.imp[i]);
}
function festejar() {
  tocar('vitoria');
  const f = ITEM[hub.conta()?.eq.festa];
  if (f) app.querySelectorAll('.confetis i').forEach((i) => {
    i.classList.add('emo');
    if (!f.imagem) { i.textContent = f.emoji; return; }
    i.append(Object.assign(document.createElement('img'), { src: f.imagem, alt: '', className: 'festa-img' }));
  });
}
function ecraFim() {
  const r = E.ronda, res = E.res, n = nomes(), daNoite = !!noite.aCorrer(), totais = daNoite ? null : n.map((x) => E.placar[x] ?? 0);
  const ganhou = totais && campeoes(totais, E.cfg.pontos).length;
  const rodape = daNoite ? botao('noiteContinuar', 'Ver o placar da noite', 'claro')
    : `${botao('comecar', ganhou ? 'Novo jogo' : 'Próxima ronda', 'claro')}${botao('partilharPlacar', '📸 Partilhar o placar', 'ouro')}${botao('inicio', 'Início', 'fantasma')}${botao('zerar', 'Zerar placar', 'fantasma')}`;
  ecra(null, `grelha ${r.reviravolta ? '' : res.apanhados ? 'ganhou' : 'perdeu'}`, `${topo('', botaoAjuda('farsante'))}${corpoFim(n, res, totais, E.cfg.pontos)}<footer>${rodape}</footer>`);
  festejar(); premioLocal();
}
const partilhar = (dados) => partilharResultado(dados, aviso);
function partilharFarsante(n, totais) {
  partilhar({ titulo: 'Farsante', subtitulo: 'O placar', lista: classificacao(n, totais).map((p) => ({ nome: p.nome, valor: `${p.pontos} ${p.pontos === 1 ? 'ponto' : 'pontos'}`, img: avatar(p.i) })) });
}

/* ---------- multidispositivo ---------- */
const meuId = ler('id', null) ?? (() => { const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`; guardar('id', id); return id; })();
const meuNome = () => hub.conta()?.nome || ler('meuNome', '') || E.nomes[0] || '';

let vistaAntes = '';
function receber(m) {
  if (m.t === 'risco') {
    const s = E.sala;
    if (s?.fase !== 'desenho') return;
    const ultimo = s.riscos.at(-1), x = $('#tela')?.getContext('2d');
    if (m.novo || ultimo?.j !== m.j) { s.riscos.push({ j: m.j, c: corDe(m.j), p: m.pts }); if (x) traco(x, corDe(m.j), m.pts); }
    else { if (x) traco(x, ultimo.c, [ultimo.p.at(-1), ...m.pts]); ultimo.p.push(...m.pts); }
    return;
  }
  if (m.t === 'premio') { hub.anunciar(m); hub.atualizar(); return; }
  // sem novidades (só o tempo a passar) não se redesenha
  const agora = JSON.stringify(m.sala, (k, v) => (k === 'falta' || k === 'chat' ? undefined : v));
  if (agora === vistaAntes && E.ecra === 'sala') { E.sala.chat = m.sala.chat; online.conversa(); return; }
  vistaAntes = agora;
  const antes = E.sala;
  // quem está a desenhar tem a tela mais atual do que o servidor
  if (antes?.fase === 'desenho' && m.sala.fase === 'desenho' && antes.ronda === m.sala.ronda && antes.turno === m.sala.turno && m.sala.vez === m.sala.eu) m.sala.riscos = antes.riscos;
  E.sala = m.sala;
  E.jogo = m.sala.jogo;
  // a que horas acaba o prazo, visto deste telemóvel
  if (m.sala.m?.falta != null) m.sala.m.ate = Date.now() + m.sala.m.falta;
  if (m.sala.falta != null) m.sala.ate = Date.now() + m.sala.falta;
  if (antes?.ronda !== m.sala.ronda || antes?.fase !== m.sala.fase) { E.escolhas = []; E.aArriscar = null; }
  E.ecra = 'sala';
  desenhar();
}
const ligacao = criarLigacao({ receber, falhou: (msg) => aviso(msg), semSala: (msg) => { E.sala = null; aviso(msg ?? 'Saíste da sala.'); depoisDaSala(); } });
const enviar = (m) => ligacao.enviar(m);
function ligar(primeira) {
  vistaAntes = '';
  ligacao.entrar({ ...primeira, sessao: hub.sessao(), loja: NA_LOJA });
}
function sairSala() {
  ligacao.sair();
  E.sala = null;
  depoisDaSala();
}
const depoisDaSala = () => ir(E.salaDe ?? 'jogadores');
// «cada um no seu telemóvel», a partir de qualquer jogo
function ecraOnline() {
  const s = E.jogo === 'stop';
  ecra(null, 'grelha', `${s ? topo('Stop', botaoAjuda('stop')) : topo('À distância')}<p class="centro grande">Cada um no seu telemóvel,<br>${s ? 'juntos ou em casas diferentes.' : 'mesmo em casas diferentes.'}</p>
    <button class="cartao" data-a="criar"><img src="${avatar(2)}" alt=""><span><b>Criar uma sala</b><small>Sê o anfitrião e convida amigos</small></span><i>${icone('seta')}</i></button>
    <button class="cartao" data-a="irEntrar"><span class="qrmini">▦<em>7248</em></span><span><b>Entrar na sala</b><small>Escreve um código ou lê o QR</small></span><i>${icone('seta')}</i></button>
    <p class="centro nota">Dentro da sala há conversa e reações, e o anfitrião muda de jogo sem ninguém sair.</p>`);
}
function abrirOnline(origem) {
  E.origem = { ecra: origem, jogo: E.jogo };
  E.jogo = ['nunca', 'provavel', 'testa', 'numero', 'stop'].includes(E.jogo) ? E.jogo : 'farsante';
  ir('online');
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

// opções do Farsante na sala de espera
function opcoesFarsante() {
  const s = E.sala, manda = s.eu === s.anfitriao, longe = s.opc.farsante.longe;
  E.cfg = configurar(s.cfg, MAX_JOGADORES, manda ? hub.categorias() : [...CATEGORIAS, ...CATS_PREMIUM]);
  if (!manda) return `<p class="centro grande">${MODOS[s.cfg.modo].titulo}</p>${longe && s.cfg.modo === 'classico' ? '<p class="centro">Pistas escritas, à vez.</p>' : ''}`;
  return `<div class="abas tres">${Object.entries(MODOS).map(([id, m]) => `<button class="${s.cfg.modo === id ? 'on' : ''}" data-a="modoSala" data-v="${id}">${m.nome}</button>`).join('')}</div>
    ${s.cfg.modo === 'classico' ? `<div class="abas"><button class="${longe ? '' : 'on'}" data-a="longe" data-v="">🗣️ Juntos, à voz</button><button class="${longe ? 'on' : ''}" data-a="longe" data-v="1">🏠 Pistas escritas</button></div>` : ''}
    <div class="chips">${hub.categorias().map((c) => `<button class="chip ${s.cfg.cats.includes(c.id) ? 'on' : ''}" data-a="catSala" data-v="${c.id}">${c.nome}</button>`).join('')}</div><p class="centro">${s.cfg.cats.length ? '' : 'Sem escolha = todas as categorias'}</p>
    <div class="lista">${controlos(Math.max(MIN_JOGADORES, s.jogadores.length))}</div>`;
}
const listaPistas = (n, pistas) => (pistas?.length ? `<ul class="respostas">${pistas.map((p) => `<li><b>${esc(n[p.j])}</b><span>${esc(p.texto)}</span></li>`).join('')}</ul>` : '');
function ecraSala() {
  const s = E.sala, manda = s.eu === s.anfitriao, n = s.jogadores.map((j) => j.nome);
  if (s.fase === 'sala' || s.jogo !== 'farsante') return online.desenhar();
  const sair = `<button class="icb" data-a="voltar" aria-label="Sair">${icone('voltar')}</button>`;
  const cab = (t) => `<header class="topo">${sair}<h1>${t}</h1>${botaoAjuda('farsante')}</header>`;
  const forcar = (t) => (manda ? botao('forcar', t, 'fantasma') : '');

  if (s.espera) { ecra(`espera${s.ronda}`, 'grelha', `${cab('Sala ' + s.codigo)}<p class="centro grande">A ronda já começou.<br>Entras na próxima!</p>`); return; }

  const eu = s.jogadores[s.eu];
  const prontos = s.jogadores.filter((j) => j.pronto).length;
  const total = s.jogadores.filter((j) => j.ligado).length;
  const conta = `<small><span id="conta">${prontos}/${total}</span> prontos</small>`;
  if (s.fase === 'papel') {
    const contar = () => { const el = $('#conta'); if (el) el.textContent = `${prontos}/${total}`; };
    if (eu.pronto) { ecra(`feito${s.ronda}`, 'grelha', `${cab('Sala ' + s.codigo)}<img class="boneco medio" src="${avatar(s.eu)}" alt=""><p class="centro grande">À espera dos outros…</p><footer>${conta}${forcar('Avançar sem esperar')}</footer>`); contar(); return; }
    if (E.aResponder === s.ronda) {
      ecra(`resp${s.ronda}`, 'grelha', `${cab(esc(eu.nome))}${formPergunta(s.papel.pergunta, 'enviarResposta', 'Pronto')}`);
      return;
    }
    const passo = s.modo === 'perguntas' ? botao('irResposta', 'Responder', 'preto') : botao('enviarPronto', 'Estou pronto', 'preto');
    ecraSegredo(`seg${s.ronda}`, s.eu, eu.nome, s.papel, s.modo, `<p>Já viste o teu segredo</p>${passo}<span class="chev">${icone('cima')}</span>`);
    return;
  }
  const podeAdivinhar = s.papel.impostor ? botao('salaAdivinhar', 'Adivinhar a palavra', 'fantasma') : '';
  if (['conversa', 'desenho', 'pistas'].includes(s.fase) && E.aAdivinhar === s.ronda && s.papel.impostor) {
    ecra(`palpite${s.ronda}`, 'grelha', `${cab('Impostor')}${formPalpite('salaArriscar')}`);
    return;
  }
  if (s.fase === 'desenho') {
    const minha = s.vez === s.eu;
    if (ecra(`des${s.ronda}-${s.turno}`, 'grelha', `<header class="topo">${sair}<h1>${minha ? 'É a tua vez!' : esc(n[s.vez])}</h1><b class="vez" id="vez"></b></header>
      <p class="centro"><span class="ponto" style="--c:${corDe(s.vez)}"></span>${minha ? 'Acrescenta a tua pista ao desenho' : 'está a desenhar'}</p>${tela}
      ${minha ? '<div class="tintas"><button class="apagar" data-a="salaApagar">Apagar o meu</button></div>' : ''}
      <footer>${minha ? botao('salaFeito', 'Feito', 'claro') : forcar('Saltar a vez')}${botao('espreitar', 'Ver o meu segredo', 'fantasma')}${podeAdivinhar}</footer>`)) {
      pintarTela(s.riscos);
      if (minha) { vibrar(150); prepararTela(s.eu, s.riscos, (novo, pts) => enviar({ t: 'risco', novo, pts })); }
      contarVez(Date.now() + s.falta);
    } else if (!minha) pintarTela(s.riscos);
    return;
  }
  if (s.fase === 'pistas') {
    const minha = s.vez === s.eu;
    if (ecra(`pis${s.ronda}-${s.turno}-${minha}`, 'grelha', `${cab(minha ? 'É a tua vez!' : `Vez de ${esc(n[s.vez])}`)}<div class="cronometro pequeno" id="crono"></div>
      ${listaPistas(n, s.pistas) || '<p class="centro">Ainda não há pistas.</p>'}
      ${minha ? `<p class="centro grande">Escreve uma pista curta</p><input class="campo" id="pista" maxlength="40" autocomplete="off" placeholder="A tua pista">` : `<p class="centro">${esc(n[s.vez])} está a escrever…</p>`}
      <footer>${minha ? botao('salaPista', 'Enviar pista', 'claro') : forcar('Saltar a vez')}${botao('espreitar', 'Ver o meu segredo', 'fantasma')}${podeAdivinhar}</footer>`)) { if (minha) vibrar(150); correr(s.ate); }
    return;
  }
  if (s.fase === 'conversa') {
    const corpo = s.pistas ? `${listaPistas(n, s.pistas)}<div class="cronometro" id="crono"></div>${botaoFim(s.modo)}<p class="centro">Discutam na conversa 💬 (ou por chamada). Quem está a fingir?</p>` : corpoConversa(s.modo, n, s.comeca, s.pergunta, s.respostas);
    if (ecra(`conv${s.ronda}`, 'grelha', `${cab(MODOS[s.modo].nome)}${corpo}<footer>${forcar('Ir já para a votação')}${s.modo === 'perguntas' ? '' : botao('espreitar', 'Ver o meu segredo', 'fantasma') + podeAdivinhar}</footer>`)) { pintarTela(s.riscos ?? []); correr(Date.now() + s.falta, () => tempoAcabou(s.modo)); }
    return;
  }
  if (s.fase === 'voto') {
    const votaram = s.votou.filter(Boolean).length;
    const rodape = `<footer>${s.votou[s.eu] ? '' : botao('enviarVoto', 'Votar', 'claro')}<small>${votaram}/${total} votaram</small>${forcar('Fechar a votação')}</footer>`;
    ecra(null, 'grelha', `${cab('Votação')}${s.votou[s.eu] ? '<p class="centro grande">Voto entregue!</p>' : grelhaVoto(n, s.impostores, s.eu, s.quantos ?? s.impostores)}${listaPistas(n, s.pistas)}${mural(s.modo, n, s.pergunta, s.respostas)}${rodape}`);
    pintarTela(s.riscos ?? []);
    return;
  }
  if (s.fase === 'ultima') {
    const meu = s.descobertos.includes(s.eu);
    ecra(`ult${s.ronda}-${s.anfitriao}`, 'grelha', meu ? `${cab('Apanhado!')}${formUltima(n, s.descobertos, 'salaUltima', 'salaDesistir')}`
      : `${cab('Apanhado!')}<p class="centro grande">${enumerar(s.descobertos.map((i) => esc(n[i])))} ${s.descobertos.length > 1 ? 'foram descobertos' : 'foi descoberto'}!</p><p class="centro">Última hipótese de adivinhar a palavra…</p><footer>${forcar('Mostrar o resultado')}</footer>`);
    return;
  }
  const r = s.resultado, totais = s.jogadores.map((j) => j.pontos), ganhou = campeoes(totais, s.cfg.pontos).length;
  if (ecra(`fim${s.ronda}-${s.anfitriao}-${totais.join('.')}`, `grelha ${r.reviravolta ? '' : r.apanhados ? 'ganhou' : 'perdeu'}`, `${cab('Sala ' + s.codigo)}${corpoFim(n, r, totais, s.cfg.pontos)}
    <footer>${botao('partilharSala', '📸 Partilhar o placar', 'ouro')}${manda ? botao('iniciarSala', ganhou ? 'Novo jogo' : 'Próxima ronda', 'claro') + botao('voltarSala', 'Voltar à sala', 'fantasma') + botao('salaZerar', 'Zerar placar', 'fantasma') : '<small>À espera do anfitrião…</small>'}</footer>`)) festejar();
}

/* ---------- ações ---------- */
const trocarCat = (lista, id) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);
const atualizarCfg = () => { guardarCfg(); if (E.sala) enviar({ t: 'config', cfg: E.cfg }); else desenhar(); };

const ACOES = {
  verLoja: async () => { if (await confirmar('Essa categoria é do Pack Palavras. Ver na loja?')) { await fecharJogo(); if (!E.noJogo) ir('loja'); } },
  intro: () => { if (E.passo < 2) return ir('intro', { passo: E.passo + 1 }); guardar('intro', true); ir('jogadores'); },
  aba: (d) => ir('jogadores', { separador: d.v }),
  juntar: () => { E.nomes.push(''); desenhar(); },
  tirar: (d) => { E.nomes.splice(Number(d.i), 1); guardar('nomes', E.nomes); desenhar(); },
  continuarNomes: () => { E.nomes = E.nomes.filter((n) => n.trim());
    if (new Set(E.nomes.map((n) => n.trim().toLowerCase())).size < E.nomes.length) return aviso('Há nomes repetidos.');
    guardar('nomes', E.nomes); ir('inicio'); if (!ler('tutorial', false)) folha(0); },
  jogadores: () => ir('jogadores'),
  inicio: () => ir('inicio'),
  ajuda: () => abrirRegras('farsante'),
  regras: (d) => abrirRegras(d.v),
  fecharRegras: () => folha(null, false),
  duvida: (d) => abrirDuvida(d.v, d.m ?? (E.ecra === 'sala' ? E.sala?.cfg.modo : E.cfg.modo)),
  limite: (d) => { E.cfg.pontos = LIMITES[LIMITES.indexOf(E.cfg.pontos) + Number(d.d)] ?? E.cfg.pontos; atualizarCfg(); },
  souEu: () => { E.aVotar = true; E.escolhas = []; desenhar(); window.scrollTo(0, 0); },
  zerar: async () => { if (await confirmar('Zerar o placar?')) { zerarPlacar(); E.res.ganhos = E.res.ganhos.map(() => 0); desenhar(); } },
  salaZerar: async () => { if (await confirmar('Zerar o placar?')) enviar({ t: 'zerar' }); },
  ultimaArriscar: () => {
    const texto = $('#palpite').value.trim();
    if (!texto) return aviso('Escreve a palavra.');
    fechar({ ultima: { texto, certo: acertou(E.ronda, texto) } });
  },
  ultimaDesistir: () => fechar(),
  salaUltima: () => { const texto = $('#palpite').value.trim(); if (texto) enviar({ t: 'adivinhar', texto }); else aviso('Escreve a palavra.'); },
  salaDesistir: () => enviar({ t: 'desistir' }),
  tutorial: (d) => folha(Number(d.n) < TUTORIAL.length ? Number(d.n) : null),
  fecharFolha: () => folha(null),
  modo: (d) => { E.cfg.modo = d.v; guardarCfg(); desenhar(); },
  cat: (d) => { E.cfg.cats = trocarCat(E.cfg.cats, d.v); guardarCfg(); desenhar(); },
  paraOpcoes: () => ir('opcoes'),
  nimp: (d) => { E.cfg.impostores += Number(d.d); atualizarCfg(); },
  dur: (d) => { E.cfg.duracao += 30 * Number(d.d); atualizarCfg(); },
  dicas: () => { E.cfg.dicas = !E.cfg.dicas; atualizarCfg(); },
  dificil: (d) => { E.cfg.dificil = !!d.v; atualizarCfg(); },
  misterio: () => { E.cfg.misterio = !E.cfg.misterio; atualizarCfg(); },
  comecar: novaRonda,
  aposVer: () => (E.ronda.modo === 'perguntas' ? ir('entrega') : proximoJogador()),
  entregar: () => { const v = lerResposta(); if (v == null) return; E.entregas[E.i] = v; proximoJogador(); },
  apagar: () => { const i = vezDesenho(E.turno); E.riscos.splice(0, E.riscos.length, ...E.riscos.filter((r) => r.j !== i)); pintarTela(E.riscos); },
  feito: fimDaVez,
  irAdivinhar: () => ir('adivinhar'),
  arriscar: () => {
    const texto = $('#palpite').value.trim();
    if (!texto) return aviso('Escreve a palavra.');
    const certo = acertou(E.ronda, texto);
    fechar({ palpite: { texto, certo } });
  },
  votar: comecarVotacao,
  escolher: (d) => {
    const i = Number(d.i), k = Number(d.k);
    if (!k) return; // o único impostor não marca ninguém
    E.escolhas = E.escolhas.includes(i) ? E.escolhas.filter((x) => x !== i) : [...E.escolhas, i].slice(-k);
    const y = window.scrollY; chaveAtual = ''; desenhar(); window.scrollTo(0, y);
  },
  confirmarVoto: () => {
    if (E.escolhas.length !== quantosVota(E.ronda, E.vez)) return aviso('Escolhe primeiro em quem votas.');
    E.votos[E.vez] = [...E.escolhas]; E.escolhas = []; E.aVotar = false; vibrar(30);
    if (E.vez < E.ronda.n - 1) { E.vez++; return desenhar(); }
    if (temUltima(E.ronda, E.votos)) return ir('ultima');
    fechar();
  },
  voltar: () => voltar(),
  fechar: () => fecharJogo(),
  sim: () => fecharDialogo(true),
  nao: () => fecharDialogo(false),

  criar: () => { E.salaDe = E.ecra; ir('criar'); },
  irEntrar: () => { E.salaDe = E.ecra; ir('entrar'); },
  online: () => abrirOnline(E.ecra),
  longe: (d) => enviar({ t: 'opcoes', o: { ...E.sala.opc, farsante: { longe: !!d.v } } }),
  salaPista: () => { const texto = $('#pista').value.trim(); if (texto) enviar({ t: 'pista', texto }); else aviso('Escreve uma pista.'); },
  lerQr,
  criarSala: () => entrarNaSala('criar'),
  entrarSala: () => entrarNaSala('entrar'),
  sairSala,
  convidar: async (d) => {
    try {
      if (navigator.share) await navigator.share({ title: 'Jogatana', text: t('Entra no meu jogo!'), url: d.url });
      else { await navigator.clipboard.writeText(d.url); aviso('Ligação copiada.'); }
    } catch { /* partilha cancelada */ }
  },
  modoSala: (d) => { E.cfg.modo = d.v; atualizarCfg(); },
  catSala: (d) => { E.cfg.cats = trocarCat(E.cfg.cats, d.v); atualizarCfg(); },
  iniciarSala: () => enviar({ t: 'comecar' }),
  convidarAmigo: () => hub.amigos.convidarPara(E.sala.codigo),
  partilharPlacar: () => { const n = nomes(); partilharFarsante(n, n.map((x) => E.placar[x] ?? 0)); },
  partilharSala: () => partilharFarsante(E.sala.jogadores.map((j) => j.nome), E.sala.jogadores.map((j) => j.pontos)),
  noiteContinuar: () => noite.receber(E.res.ganhos),
  enviarPronto: () => enviar({ t: 'pronto' }),
  irResposta: () => { E.aResponder = E.sala.ronda; desenhar(); },
  enviarResposta: () => { const v = lerResposta(); if (v != null) enviar({ t: 'pronto', entrega: v }); },
  salaApagar: () => { const s = E.sala; s.riscos.splice(0, s.riscos.length, ...s.riscos.filter((r) => r.j !== s.eu)); pintarTela(s.riscos); enviar({ t: 'apagar' }); },
  salaFeito: () => enviar({ t: 'feito' }),
  salaAdivinhar: () => { E.aAdivinhar = E.sala.ronda; desenhar(); },
  salaArriscar: () => { const texto = $('#palpite').value.trim(); if (texto) enviar({ t: 'adivinhar', texto }); else aviso('Escreve a palavra.'); },
  enviarVoto: () => (E.escolhas.length === (E.sala.quantos ?? E.sala.impostores) ? enviar({ t: 'voto', escolhas: E.escolhas }) : aviso('Escolhe primeiro em quem votas.')),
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
  ligar({ t: tipo, codigo, nome, id: meuId, cfg: E.cfg, jogo: E.jogo, lingua });
}

/* ---------- navegação ---------- */
async function voltar() {
  if ($('#dialogo').innerHTML) return fecharDialogo(false);
  if ($('#folha').innerHTML) return folha(null, !$('.folha.regras, .folha.instalar'));
  if (!E.noJogo) return hub.voltar();
  if (online.fechar()) return;
  const e = E.ecra;
  if (noite.aCorrer() && e !== 'adivinhar') {
    if (await confirmar('Parar este desafio e voltar ao placar da noite?')) { noite.parar(); ir('noite'); }
    return;
  }
  if (e === 'noite') return fecharJogo();
  if (e === 'online') { if (E.origem.ecra === 'hub') return fecharJogo(); E.jogo = E.origem.jogo; return ir(E.origem.ecra); }
  if (e === 'criar' || e === 'entrar') return ir(E.salaDe ?? 'jogadores');
  if (e.startsWith('testa')) { if (!(await testa.voltar())) fecharJogo(); return; }
  if (e.startsWith('grupo')) { if (!(await grupo.voltar())) fecharJogo(); return; }
  if (e.startsWith('numero')) { if (!(await numero.voltar())) fecharJogo(); return; }
  if (e === 'sala') {
    if (E.aAdivinhar === E.sala.ronda && E.sala.fase !== 'fim') { E.aAdivinhar = null; return desenhar(); }
    if (E.sala.fase === 'sala' || (await confirmar('Sair da sala?'))) sairSala();
    return;
  }
  if (e === 'adivinhar') return ir('conversa');
  if (e === 'passar' || e === 'desenhar' || e === 'entrega' || e === 'conversa' || e === 'voto' || e === 'ultima') { if (await confirmar('Abandonar esta ronda?')) ir('opcoes'); return; }
  const destino = { jogadores: E.temHome ? 'inicio' : null, opcoes: 'inicio', fim: 'inicio' }[e];
  if (destino) ir(destino);
  else fecharJogo();
}
// o botão "voltar" do Android anda para o ecrã anterior em vez de fechar a aplicação
history.pushState(null, '');
iniciarToque();
// depois de descer, o que passa por baixo do ✕ desfoca (ver style.css)
addEventListener('scroll', () => document.body.classList.toggle('desceu', scrollY > 20), { passive: true });
addEventListener('popstate', () => {
  // na página principal o "voltar" sai da aplicação, como é normal
  if (E.ecra === 'hub' && !$('#dialogo').innerHTML) return history.back();
  history.pushState(null, ''); marcarSentido('tras'); voltar();
});
// quem chega por um convite entra em ecrã inteiro no primeiro toque
document.addEventListener('pointerup', () => { if (pedirEcra && E.noJogo) { pedirEcra = false; ecraInteiro(); } });

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, abas = ['hub', 'caixas', 'loja', 'perfil'];
  // voltar, fechar e os separadores à esquerda deslizam ao contrário
  if (a === 'voltar' || a === 'fechar' || (a === 'nav' && abas.indexOf(el.dataset.v) < abas.indexOf(E.ecra))) marcarSentido('tras');
  ACOES[a]?.(el.dataset, el);
});
document.addEventListener('input', (e) => {
  const i = e.target.dataset.nome;
  if (i == null) return;
  E.nomes[Number(i)] = e.target.value;
  guardar('nomes', E.nomes);
  $('[data-a=continuarNomes]').disabled = E.nomes.filter((n) => n.trim()).length < MIN_JOGADORES;
});

// depois de criar conta, continua para onde a pessoa ia
function retomar(para) {
  if (para.sala) { history.pushState(null, ''); entrarNoJogo(); ecraInteiro(); E.jogo = 'farsante'; ir('entrar', { codigoEntrar: para.sala, separador: 'multi', salaDe: 'jogadores' }); }
  else abrirJogo(para);
}
// convite de um amigo: abre a sala e entra logo
function entrarPorConvite(codigo) {
  history.pushState(null, ''); entrarNoJogo(); ecraInteiro(); E.jogo = 'farsante';
  ir('entrar', { codigoEntrar: codigo, separador: 'multi', salaDe: 'jogadores' });
  entrarNaSala('entrar');
}
// aceitou um convite: sai do que estiver a fazer e entra na sala
function aceitarConvite(codigo) {
  if (E.sala) { ligacao.sair(); E.sala = null; }
  noite.parar();
  folha(null, false);
  document.getElementById('st-folha')?.remove();
  E.noJogo = false;
  entrarPorConvite(codigo);
}
// o jogo em que estou, para os amigos verem
const jogoAtual = () => (E.sala ? E.sala.jogo : E.noJogo && !['entrar', 'online'].includes(E.ecra) ? E.jogo : null);
function redesenharSala() {
  if (E.ecra !== 'sala') return;
  E.suave = true; desenhar(); E.suave = false;
}
// tocou numa notificação: abre o sítio certo
async function abrirAviso(para, sala) {
  if (!hub.conta()) return;
  const paraSala = para === 'sala' && /^\d{4}$/.test(sala ?? '');
  if (E.noJogo) {
    if (paraSala && E.sala?.codigo === sala) return;
    if (!(await confirmar(paraSala ? `Sair deste jogo e entrar na sala ${sala}?` : 'Sair do jogo para ver a notificação?'))) return;
    if (E.sala) { ligacao.sair(); E.sala = null; }
    noite.parar();
    E.noJogo = false;
    document.body.classList.remove('a-jogar');
    $('#fechar').hidden = true;
  }
  folha(null, false);
  if (paraSala) return entrarPorConvite(sala);
  if (para === 'amigos') return ACOES.amigos();
  if (para === 'mensagens') return ir('mensagens');
  if (para === 'trocas' || para === 'mercado') return ACOES.irLoja({ v: para });
  ir('hub');
}
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.abrir) abrirAviso(e.data.abrir, e.data.sala); });
const hub = criarHub({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, abrirJogo, retomar, entrarPorConvite, aceitarConvite, jogoAtual, ocupado: () => aMeioDeUmaRonda(), capaDe: (j) => hub.capaJogo(j) ?? IMG.jogos[j], redesenharSala, juntar: (a) => Object.assign(ACOES, a) });
Object.assign(ACOES, hub.ACOES);
testa = criarTesta({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, gratis: () => hub.gratis(), premiados: () => hub.baralhos('testa'), trancados: () => hub.trancados('testa'), ganhar: (v) => hub.ronda(v, 'testa'), partilhar, fimNoite: (b) => noite.receber(b) });
Object.assign(ACOES, testa.ACOES);
grupo = criarGrupo({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, gratis: (j) => hub.gratis(j), premiados: (j) => hub.baralhos(j), trancados: (j) => hub.trancados(j), guardarNomes: () => guardar('nomes', E.nomes), ganhar: () => hub.ronda(false, E.jogo), partilhar, fimNoite: (b) => noite.receber(b) });
Object.assign(ACOES, grupo.ACOES);
const numero = criarNumero({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, guardarNomes: () => guardar('nomes', E.nomes), partilhar });
Object.assign(ACOES, numero.ACOES);
noite = criarNoite({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, partilhar, ganhar: () => hub.ronda(false, 'stop'), guardarNomes: () => guardar('nomes', E.nomes), ligado: (j) => hub.ligado(j),
  iniciar: (jogo, lista) => {
    E.jogo = jogo;
    if (jogo === 'testa') return testa.noite(lista);
    if (jogo !== 'farsante') return grupo.noite(lista);
    E.cfg = { ...E.cfg, ...configurar(E.cfg, lista.length, hub.categorias()) };
    novaRonda();
  } });
Object.assign(ACOES, noite.ACOES, criarInstalar({ E, $, aviso, esbater }).ACOES);
online = criarOnline({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, enviar, perguntar: (m) => ligacao.perguntar(m), ligado: (j) => hub.ligado(j), qr: qrSvg, correr, partilhar, farsante: opcoesFarsante, amigoNaSala: (i, n) => hub.amigos.amigoNaSala(i, n), capaJogo: (j) => hub.capaJogo(j) });
Object.assign(ACOES, online.ACOES);
const ECRAS = { online: ecraOnline, ...hub.ECRAS, ...testa.ECRAS, ...grupo.ECRAS, ...numero.ECRAS, ...noite.ECRAS, intro: ecraIntro, jogadores: ecraJogadores, inicio: ecraInicio, opcoes: ecraOpcoes, passar: ecraPassar, entrega: ecraEntrega, desenhar: ecraDesenhar, adivinhar: ecraAdivinhar, conversa: ecraConversa, voto: ecraVoto, ultima: ecraUltima, fim: ecraFim, criar: ecraCriar, entrar: ecraEntrar, sala: ecraSala };

dizerEcra(() => E.ecra);
// a aplicação fechou a meio de uma sala: pergunta se quer voltar
async function oferecerSala() {
  const s = salaGuardada();
  if (!s || !hub.conta()) return;
  const sim = await confirmar(`Estavas na sala ${s.codigo}. Queres voltar?`);
  if (!sim) return ligacao.largar(s);
  history.pushState(null, '');
  entrarNoJogo();
  pedirEcra = true;
  E.salaDe = 'jogadores';
  vistaAntes = '';
  if (!(await ligacao.voltar(s))) await fecharJogo();
}

const busca = new URLSearchParams(location.search);
const convite = busca.get('sala'), compra = busca.get('compra'), pedido = busca.get('jogo'), amigo = busca.get('amigo'), abrir = busca.get('abrir');
if (location.search) history.replaceState(null, '', location.pathname);
if (/^\d{4}$/.test(convite ?? '')) {
  if (!hub.conta()) hub.pedirConta({ sala: convite });
  else { history.pushState(null, ''); entrarNoJogo(); pedirEcra = true; E.jogo = 'farsante'; ir('entrar', { codigoEntrar: convite, separador: 'multi', salaDe: 'jogadores' }); }
} else {
  ir('hub');
  if (!compra && !abrir && !pedido && !amigo) oferecerSala();
  if (compra) hub.retornoDaCompra(compra);
  if (abrir) abrirAviso(abrir, busca.get('codigo'));
  if (/^[0-9a-f]{8}$/i.test(amigo ?? '')) hub.ligacaoDeAmigo(amigo.toUpperCase());
  if (['farsante', 'testa', 'nunca', 'provavel', 'numero', 'stop', 'carrinha'].includes(pedido)) {
    hub.configLida().then(() => {
      if (!hub.conta()) { if (!hub.travado(pedido)) hub.pedirConta(pedido); }
      else if (!hub.travado(pedido)) { history.pushState(null, ''); pedirEcra = true; abrirJogo(pedido); }
    });
  }
}
// depois de o menu estar no ecrã (e com o telemóvel parado), vêm as imagens dos outros ecrãs:
// descodifica-as para abrirem sem atraso e pede ao sw.js que as guarde
const depoisDeAbrir = (f) => {
  const ja = () => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(f), 2500);
  if (document.readyState === 'complete') ja(); else addEventListener('load', ja, { once: true });
};
depoisDeAbrir(() => [...IMG.avatares, ...IMG.intro, ...Object.values(IMG.modos), ...Object.values(IMG.categorias)].forEach((src) => { const i = new Image(); i.src = src; i.decode?.().catch(() => {}); }));

if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  // quando chega uma versão nova, recarrega se a pessoa estiver na página principal
  const havia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (havia && E.ecra === 'hub') location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  depoisDeAbrir(() => navigator.serviceWorker.ready.then((r) => r.active?.postMessage('guardar-imagens')));
}
