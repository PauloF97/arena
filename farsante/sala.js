// Regras das salas com vários telemóveis. Funções puras sobre o estado (JSON) de uma sala:
// quem guarda o estado e quem avisa os telemóveis está em salas.js. Nada aqui usa relógios:
// os prazos ficam em s.fim e são aplicados por tempo(), sempre que alguém fala com a sala.
import { emManutencaoJogo } from './gestao.js';
import { catsDe, comMoedas } from './economia.js';
import { censurar } from './moderacao.js';
import { MIN_JOGADORES, MAX_JOGADORES, SEGUNDOS_DESENHO, CORES_TRACO, configurar, distribuir, papel, impostores, contar, apanhados, limparEscolhas, votoFixo, acertou, descobertos, temUltima, pontosDaRonda, campeoes } from './public/game.js';
import { CATEGORIAS } from './public/words.js';
import { PREMIUM } from './premium.js';
import { traduzido } from './public/traduzir.js';
import TRADUCOES from './traducoes-servidor.js';
import * as jogos from './sala-jogos.js';
const { JOGOS_SALA, simples, pontuar } = jogos;
export const SEGUNDOS_PISTA = 60;

const MAX_PONTOS = 8000;
export const SEGUNDOS_ULTIMA = 45;
export const SEM_SINAL_MS = 40_000;   // sem dar sinal durante isto, conta como desligado

const ligadas = (cfg, l) => l.filter((c) => !cfg.categorias.includes(c.id));
const ligados = (s) => s.jogadores.filter((j) => j.ligado);
// as palavras saem na língua de quem criou a sala
const todasDe = (cats, lingua) => [...CATEGORIAS, ...PREMIUM.filter((c) => cats?.includes(c.id))].map((c) => traduzido(c, TRADUCOES[lingua]?.farsante));

export function novaSala(codigo, anfitriao, cfg, contaCats, painel, jogo = 'farsante', lingua = 'pt') {
  return { codigo, lingua: Object.hasOwn(TRADUCOES, lingua) ? lingua : 'pt', jogadores: [], anfitriao, fase: 'sala', jogo: Object.hasOwn(JOGOS_SALA, jogo) ? jogo : 'farsante', opc: jogos.opcoes(), decks: [], cfg: configurar(cfg, MAX_JOGADORES, ligadas(painel, todasDe(contaCats, lingua))), ronda: null, numero: 0, usadas: [], placar: {}, noite: {}, chat: [], seq: 0, expulsos: [], riscos: [], pistas: [] };
}

// mensagens de quem este jogador bloqueou
const calado = (s, i, c) => !!c.conta && !!s.jogadores[i]?.bloqueios?.includes(c.conta);

export function vista(s, i, agora = Date.now()) {
  const r = s.ronda;
  const v = {
    codigo: s.codigo, eu: i, anfitriao: s.jogadores.findIndex((j) => j.id === s.anfitriao), fase: s.fase, cfg: s.cfg,
    jogadores: s.jogadores.map((j) => ({ pontos: s.placar[j.id] ?? 0, noite: s.noite?.[j.id] ?? 0, nome: j.nome, avatar: j.avatar, eq: j.eq, ligado: j.ligado, pronto: j.pronto })),
    jogo: s.jogo ?? 'farsante', opc: s.opc,
    chat: (s.chat ?? []).filter((c) => !calado(s, i, c)).map(({ conta, ...c }) => c),
  };
  if (s.fase === 'sala') v.decks = s.decks;
  if (v.jogo !== 'farsante') {
    if (s.fase === 'jogo') v.m = jogos.vista(s, s.jogadores[i]?.id, agora);
    if (s.fase === 'fim') v.resultado = s.resultado;
    return v;
  }
  if (!r || s.fase === 'sala') return v;
  v.ronda = s.numero;
  v.modo = r.modo;
  v.impostores = r.impostores;
  // quem entrou a meio não tem papel nesta ronda
  if (i >= r.n) return { ...v, espera: true };
  v.papel = papel(r, i);
  if (['pistas', 'conversa', 'voto', 'ultima', 'fim'].includes(s.fase)) {
    v.comeca = r.comeca;
    if (r.modo === 'perguntas') { v.pergunta = r.pergunta; v.respostas = s.jogadores.slice(0, r.n).map((j) => j.entrega ?? ''); }
  }
  if (r.modo === 'desenho' && s.fase !== 'papel') v.riscos = s.riscos;
  if (s.pistas?.length || s.fase === 'pistas') v.pistas = s.pistas;
  if (s.fase === 'pistas') { v.vez = s.vez; v.turno = s.turno; v.falta = Math.max(0, s.fim - agora); }
  if (s.fase === 'desenho') { v.vez = s.vez; v.turno = s.turno; v.falta = Math.max(0, s.fim - agora); }
  if (s.fase === 'conversa' || s.fase === 'ultima') v.falta = Math.max(0, s.fim - agora);
  if (s.fase === 'voto') { v.votou = s.jogadores.map((j) => !!j.voto); v.votoFixo = votoFixo(r, i); }
  if (s.fase === 'ultima') v.descobertos = descobertos(r, votosDe(s));
  if (s.fase === 'fim') v.resultado = { ...s.resultado, impostores: impostores(r), palavra: r.palavra ?? null, perguntaImp: r.perguntaImp ?? null, reviravolta: r.reviravolta ?? null, porJogador: r.porJogador ?? null };
  return v;
}

const votosDe = (s) => s.jogadores.slice(0, s.ronda.n).map((j) => j.voto);

function mudar(s, fase, ctx) {
  s.fase = fase;
  s.fim = null;
  s.jogadores.forEach((j) => (j.pronto = false));
  if (fase === 'conversa') s.fim = ctx.agora + s.ronda.duracao * 1000;
  if (fase === 'voto') s.jogadores.forEach((j) => (j.voto = null));
  if (fase === 'ultima') s.fim = ctx.agora + SEGUNDOS_ULTIMA * 1000;
  if (fase === 'pistas') s.fim = ctx.agora + SEGUNDOS_PISTA * 1000;
  if (fase === 'fim') terminar(s, ctx);
}

function terminar(s, ctx) {
  const r = s.ronda, { palpite, ultima } = s;
  // quem arriscou antes da votação acaba a ronda sem votos
  const votos = palpite ? [] : votosDe(s), ganhos = pontosDaRonda(r, votos, { palpite, ultima }), vistos = descobertos(r, votos);
  ganhos.forEach((g, i) => { const id = s.jogadores[i]?.id; if (id) s.placar[id] = (s.placar[id] ?? 0) + g; });
  s.noite ??= {};
  pontuar(ganhos).forEach((g, i) => { const id = s.jogadores[i]?.id; if (id) s.noite[id] = (s.noite[id] ?? 0) + g; });
  s.resultado = { votos, ganhos, descobertos: vistos, palpite, ultima, total: palpite ? null : contar(r, votos).total,
    apanhados: palpite ? !palpite.certo : vistos.length === impostores(r).length && !ultima?.certo };
  // estatísticas de quem tem conta (cada conta conta uma vez por ronda);
  // só há moedas e caixas com pelo menos 3 contas diferentes na sala
  const vistas = new Set();
  const haPremio = new Set(s.jogadores.slice(0, r.n).map((j) => j.conta).filter(Boolean)).size >= MIN_JOGADORES;
  s.jogadores.slice(0, r.n).forEach((j, i) => {
    if (!j.conta || vistas.has(j.conta)) return;
    vistas.add(j.conta);
    ctx.efeitos.push({ tipo: 'ronda', conta: j.conta, vitoria: ganhos[i] > 0, impostor: r.imp[i], premio: haPremio, para: j.chave });
  });
}

// antes de revelar, o impostor descoberto (e ligado) tem uma última hipótese
function fecharVotacao(s, ctx) {
  const votos = votosDe(s);
  mudar(s, temUltima(s.ronda, votos) && descobertos(s.ronda, votos).some((k) => s.jogadores[k]?.ligado) ? 'ultima' : 'fim', ctx);
}

// desenho: um de cada vez, na mesma tela
function vezDe(s, turno, ctx) {
  const n = s.ronda.n;
  while (turno < n && !s.jogadores[(s.ronda.comeca + turno) % n].ligado) turno++;
  if (turno >= n) return mudar(s, 'conversa', ctx);
  mudar(s, 'desenho', ctx);
  s.turno = turno;
  s.vez = (s.ronda.comeca + turno) % n;
  s.fim = ctx.agora + SEGUNDOS_DESENHO * 1000;
}
// longe uns dos outros, no modo clássico, cada um escreve a sua pista à vez
function pistaDe(s, turno, ctx) {
  const n = s.ronda.n;
  while (turno < n && !s.jogadores[(s.ronda.comeca + turno) % n].ligado) turno++;
  if (turno >= n) return mudar(s, 'conversa', ctx);
  mudar(s, 'pistas', ctx);
  s.turno = turno;
  s.vez = (s.ronda.comeca + turno) % n;
}
const comecarRonda = (s, ctx) => (s.ronda.modo === 'desenho' ? vezDe(s, 0, ctx) : s.ronda.modo === 'classico' && s.opc?.farsante.longe ? pistaDe(s, 0, ctx) : mudar(s, 'conversa', ctx));

// avança quando todos os que estão ligados já fizeram a sua parte
function avancar(s, ctx) {
  if (s.fase === 'jogo') return jogos.avancar(s, ctx);
  if (!s.ronda || (s.jogo ?? 'farsante') !== 'farsante') return;
  const ativos = s.jogadores.slice(0, s.ronda.n).filter((j) => j.ligado);
  if (!ativos.length) return;
  if (s.fase === 'papel' && ativos.every((j) => j.pronto)) comecarRonda(s, ctx);
  else if (s.fase === 'desenho' && !s.jogadores[s.vez]?.ligado) vezDe(s, s.turno + 1, ctx);
  else if (s.fase === 'pistas' && !s.jogadores[s.vez]?.ligado) pistaDe(s, s.turno + 1, ctx);
  else if (s.fase === 'voto' && ativos.every((j) => j.voto)) fecharVotacao(s, ctx);
  else if (s.fase === 'ultima' && !descobertos(s.ronda, votosDe(s)).some((k) => s.jogadores[k]?.ligado)) mudar(s, 'fim', ctx);
}

const passarAnfitriao = (s) => { if (!ligados(s).some((x) => x.id === s.anfitriao) && ligados(s).length) s.anfitriao = ligados(s)[0].id; };

// aplica o que o tempo já decidiu (prazos e telemóveis calados); devolve true se algo mudou
export function tempo(s, ctx) {
  // salas criadas antes de haver vários jogos
  s.jogo ??= 'farsante'; s.opc ??= jogos.opcoes(); s.chat ??= []; s.noite ??= {};
  let mudou = false;
  for (const j of s.jogadores) if (j.ligado && ctx.agora - j.visto > SEM_SINAL_MS) { j.ligado = false; mudou = true; }
  if (mudou) { passarAnfitriao(s); avancar(s, ctx); }
  if (s.fim && ctx.agora >= s.fim) {
    if (s.fase === 'jogo') jogos.tempo(s, ctx);
    else if (s.fase === 'pistas') pistaDe(s, s.turno + 1, ctx);
    else if (s.fase === 'conversa') s.fim = null; // o tempo acabou: o anfitrião abre a votação, e o impostor ainda pode arriscar
    else if (s.fase === 'desenho') vezDe(s, s.turno + 1, ctx);
    else if (s.fase === 'ultima') mudar(s, 'fim', ctx);
    mudou = true;
  }
  return mudou;
}

// os baralhos que esta sala pode usar (só os nomes vão para os telemóveis)
export function atualizarBaralhos(s, ctx) {
  s.decks = ['farsante', 'numero', 'stop'].includes(s.jogo) || !ctx.baralhos ? [] : ctx.baralhos(s, s.jogo).map(({ id, nome, emoji }) => ({ id, nome, emoji }));
}

export function entrar(s, { id, nome, conta, chave, adulto, admin }, ctx) {
  // quem se bloqueou não se volta a encontrar
  const meus = conta?.dados?.bloqueios ?? [];
  if (s.jogadores.some((x) => x.id !== id && x.conta && (meus.includes(x.conta) || (conta && x.bloqueios?.includes(conta.id))))) return 'Não podes entrar nesta sala.';
  if (s.expulsos?.includes(id) || (conta && s.expulsos?.includes(conta.id))) return 'Foste retirado desta sala.';
  let j = s.jogadores.find((x) => x.id === id);
  if (s.adultas && s.fase === 'jogo' && !adulto) return 'Esta partida é só para maiores de 18.';
  if (!j) {
    if (s.jogadores.length >= MAX_JOGADORES) return 'A sala está cheia.';
    if (s.jogadores.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) return 'Já há alguém com esse nome.';
    j = { id, nome, pronto: false, avatar: conta?.avatar ?? null, eq: conta?.dados?.eq ?? {}, cats: catsDe(conta?.dados), pack: !!conta?.dados?.cats?.length, soltos: comMoedas(conta?.dados).baralhos, conta: conta?.id ?? null };
    s.jogadores.push(j);
  }
  Object.assign(j, { chave, ligado: true, visto: ctx.agora, admin: !!admin, adulto: !!adulto, bloqueios: meus });
  passarAnfitriao(s);
  if (s.fase === 'sala') atualizarBaralhos(s, ctx);
  return null;
}

// as categorias compradas pelo anfitrião valem para toda a sala
const categoriasDe = (s, painel) => ligadas(painel, todasDe(s.jogadores.find((j) => j.id === s.anfitriao)?.cats, s.lingua));

function iniciar(s, ctx) {
  s.jogadores = s.jogadores.filter((j) => j.ligado);
  // jogo ganho: a ronda seguinte começa um placar novo
  if (campeoes(Object.values(s.placar), s.cfg.pontos).length) s.placar = {};
  s.palpite = s.ultima = null;
  const todas = categoriasDe(s, ctx.painel), usadas = new Set(s.usadas);
  s.cfg = configurar(s.cfg, s.jogadores.length, todas);
  s.ronda = distribuir(s.jogadores.length, s.cfg, Math.random, usadas, todas);
  usadas.add(s.ronda.chave);
  s.usadas = [...usadas];
  s.numero++;
  ctx.efeitos.push({ tipo: 'contar', chave: 'ronda_farsante' });
  s.riscos = [];
  s.pistas = [];
  s.jogadores.forEach((j) => { j.entrega = null; j.voto = null; });
  mudar(s, 'papel', ctx);
}

// mensagem de um jogador que já está na sala. ctx = { agora, painel, efeitos }
// devolve { erro } | { igual: true } (nada mudou) | {}
export function mensagem(s, chave, m, ctx) {
  const i = s.jogadores.findIndex((j) => j.chave === chave);
  const j = s.jogadores[i];
  if (!j) return { erro: 'Saíste desta sala.' };
  const voltou = !j.ligado;
  j.ligado = true; j.visto = ctx.agora;
  if (voltou) passarAnfitriao(s);
  const manda = j.id === s.anfitriao;
  const naRonda = s.ronda && i < s.ronda.n;
  const nada = { igual: !voltou };
  const parado = (jogo) => !j.admin && emManutencaoJogo(ctx.painel, jogo ?? 'farsante');

  if (m.t === 'vivo') return nada;
  if (m.t === 'chat' || m.t === 'reagir') return conversar(s, i, m, ctx) ? {} : nada;
  if (m.t === 'expulsar' && manda && s.fase === 'sala') {
    const alvo = s.jogadores[m.quem];
    if (!alvo || alvo.id === j.id) return nada;
    s.expulsos = [...(s.expulsos ?? []), alvo.id, ...(alvo.conta ? [alvo.conta] : [])];
    s.jogadores.splice(m.quem, 1);
    atualizarBaralhos(s, ctx);
    return {};
  }
  if (m.t === 'jogo' && manda && (s.fase === 'sala' || s.fase === 'fim')) {
    if (!Object.hasOwn(JOGOS_SALA, m.jogo) || ctx.painel.jogos?.[m.jogo] === false || parado(m.jogo)) return { erro: 'Esse jogo não está disponível.' };
    s.jogo = m.jogo; mudar(s, 'sala', ctx); s.jogadores = s.jogadores.filter((x) => x.ligado);
    atualizarBaralhos(s, ctx);
    return {};
  }
  if (m.t === 'opcoes' && manda && s.fase === 'sala') { s.opc = jogos.opcoes(m.o); return {}; }
  if (m.t === 'meus' && manda && s.fase === 'sala') {
    if (!['nunca', 'provavel', 'testa'].includes(s.jogo)) return nada;
    if (s.meus?.dono !== j.id) s.meus = { dono: j.id };
    s.meus[s.jogo] = jogos.limparMeus(s.jogo, m.baralhos);
    atualizarBaralhos(s, ctx);
    return {};
  }
  if (s.fase === 'jogo') {
    if (m.t === 'sala' && manda) { mudar(s, 'sala', ctx); atualizarBaralhos(s, ctx); return {}; }
    if (m.t !== 'sair' && m.t !== 'ausente') {
      const mudou = jogos.mensagem(s, j, m, ctx);
      if (mudou) avancar(s, ctx);
      return mudou ? {} : nada;
    }
  }
  if (m.t === 'ausente') j.ligado = false;
  else if (m.t === 'sair') {
    j.ligado = false; j.chave = null;
    if (s.fase === 'sala') { s.jogadores.splice(i, 1); atualizarBaralhos(s, ctx); }
  } else if (m.t === 'pista' && s.fase === 'pistas' && i === s.vez) {
    const texto = String(m.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!texto) return nada;
    if (dizAPalavra(s, i, texto)) return { erro: 'Não podes escrever a palavra secreta.' };
    s.pistas.push({ j: i, texto: censurar(texto) });
    pistaDe(s, s.turno + 1, ctx);
  } else if (m.t === 'config' && manda && s.fase === 'sala') s.cfg = configurar(m.cfg, MAX_JOGADORES, categoriasDe(s, ctx.painel));
  else if (m.t === 'comecar' && manda && parado(s.jogo)) return { erro: 'Esse jogo está em manutenção.' };
  else if (m.t === 'comecar' && manda && (s.fase === 'sala' || s.fase === 'fim')) {
    const min = JOGOS_SALA[s.jogo ?? 'farsante'].min;
    if (ligados(s).length < min) return { erro: `São precisos pelo menos ${min} jogadores.` };
    if ((s.jogo ?? 'farsante') === 'farsante') iniciar(s, ctx);
    else { s.jogadores = ligados(s); jogos.comecar(s, ctx); }
  } else if (m.t === 'pronto' && s.fase === 'papel' && naRonda) {
    if (s.ronda.modo === 'perguntas') {
      const texto = String(m.entrega ?? '').trim().slice(0, 60);
      if (!texto) return nada;
      j.entrega = censurar(texto);
    }
    j.pronto = true;
  } else if (m.t === 'risco' && s.fase === 'desenho' && i === s.vez) {
    const pts = Array.isArray(m.pts) ? m.pts.slice(0, 100) : [];
    if (!pts.length || !pts.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 480))) return nada;
    if (s.riscos.reduce((t, x) => t + x.p.length, 0) + pts.length > MAX_PONTOS) return nada;
    const ultimo = s.riscos.at(-1);
    const novo = !!m.novo || ultimo?.j !== i;
    if (novo) s.riscos.push({ j: i, c: CORES_TRACO[i % CORES_TRACO.length], p: [...pts] });
    else ultimo.p.push(...pts);
    ctx.efeitos.push({ tipo: 'risco', de: chave, j: i, novo, pts });
    return { risco: !voltou };
  } else if (m.t === 'apagar' && s.fase === 'desenho' && i === s.vez) s.riscos = s.riscos.filter((x) => x.j !== i);
  else if (m.t === 'feito' && s.fase === 'desenho' && i === s.vez) vezDe(s, s.turno + 1, ctx);
  else if (m.t === 'adivinhar' && (s.fase === 'conversa' || s.fase === 'desenho') && naRonda && s.ronda.imp[i] && s.ronda.palavra) {
    const texto = String(m.texto ?? '').trim().slice(0, 40);
    if (!texto) return nada;
    s.palpite = { texto, quem: i, certo: acertou(s.ronda, texto) };
    mudar(s, 'fim', ctx);
  } else if ((m.t === 'adivinhar' || m.t === 'desistir') && s.fase === 'ultima' && naRonda && descobertos(s.ronda, votosDe(s)).includes(i)) {
    const texto = m.t === 'adivinhar' ? String(m.texto ?? '').trim().slice(0, 40) : '';
    if (m.t === 'adivinhar' && !texto) return nada;
    s.ultima = texto ? { texto, quem: i, certo: acertou(s.ronda, texto) } : null;
    mudar(s, 'fim', ctx);
  } else if (m.t === 'zerar' && manda && (s.fase === 'fim' || s.fase === 'sala')) {
    s.placar = {};
  } else if (m.t === 'voto' && s.fase === 'voto' && naRonda) {
    const e = votoFixo(s.ronda, i) ?? limparEscolhas(m.escolhas, s.ronda.n, s.ronda.impostores, i);
    if (!e) return nada;
    j.voto = e;
  } else if (m.t === 'avancar' && manda) {
    // o anfitrião desbloqueia a ronda se alguém ficar parado
    if (s.fase === 'papel') comecarRonda(s, ctx);
    else if (s.fase === 'desenho') vezDe(s, s.turno + 1, ctx);
    else if (s.fase === 'pistas') pistaDe(s, s.turno + 1, ctx);
    else if (s.fase === 'conversa') mudar(s, 'voto', ctx);
    else if (s.fase === 'voto') fecharVotacao(s, ctx);
    else if (s.fase === 'ultima') mudar(s, 'fim', ctx);
  } else if (m.t === 'sala' && manda && s.fase === 'fim') {
    mudar(s, 'sala', ctx);
    s.jogadores = s.jogadores.filter((x) => x.ligado);
  } else return nada;
  passarAnfitriao(s);
  avancar(s, ctx);
  return {};
}

// quem sabe a palavra não a pode escrever
const dizAPalavra = (s, i, texto) => !!s.ronda?.palavra && i < s.ronda.n && !s.ronda.imp[i] && s.fase !== 'fim' && simples(texto).includes(simples(s.ronda.palavra));

// conversa e reações da sala; no Na Testa é por aqui que se dão pistas e se adivinha
function conversar(s, i, m, ctx) {
  const j = s.jogadores[i];
  s.chat ??= [];
  if (ctx.agora - (j.falou ?? 0) < 700) return false;
  const base = { n: (s.seq = (s.seq ?? 0) + 1), de: i, nome: j.nome, ...(j.conta && { conta: j.conta }) };
  if (m.t === 'reagir') {
    const e = jogos.reacao(m.e);
    if (!e) return false;
    s.chat.push({ ...base, e });
  } else {
    const texto = String(m.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!texto) return false;
    const p = s.fase === 'jogo' && s.m.jogo === 'testa' && s.m.fase === 'jogar' ? s.m : null;
    if (p && p.quem === j.id) {
      const certo = simples(texto) === simples(p.palavra);
      s.chat.push({ ...base, texto, ...(certo && { certo: true }) });
      if (certo) jogos.mensagem(s, s.jogadores.find((x) => x.id !== j.id && p.ids.includes(x.id)) ?? j, { t: 'certo', p: p.palavra }, ctx);
    } else if (p && simples(p.palavra).length > 1 && simples(texto).includes(simples(p.palavra))) s.chat.push({ ...base, texto: '🙊 (tentou escrever a palavra)' });
    else if ((s.jogo ?? 'farsante') === 'farsante' && s.fase !== 'sala' && dizAPalavra(s, i, texto)) s.chat.push({ ...base, texto: '🙊 (tentou escrever a palavra)' });
    else s.chat.push({ ...base, texto: censurar(texto) });
  }
  j.falou = ctx.agora;
  s.chat = s.chat.slice(-30);
  return true;
}
