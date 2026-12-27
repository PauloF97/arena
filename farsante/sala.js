// Regras das salas com vários telemóveis. Funções puras sobre o estado (JSON) de uma sala:
// quem guarda o estado e quem avisa os telemóveis está em salas.js. Nada aqui usa relógios:
// os prazos ficam em s.fim e são aplicados por tempo(), sempre que alguém fala com a sala.
import { MIN_JOGADORES, MAX_JOGADORES, SEGUNDOS_DESENHO, CORES_TRACO, configurar, distribuir, papel, impostores, contar, apanhados, limparEscolhas, acertou, descobertos, temUltima, pontosDaRonda, campeoes } from './public/game.js';
import { CATEGORIAS } from './public/words.js';
import { PREMIUM } from './premium.js';

const MAX_PONTOS = 8000;
export const SEGUNDOS_ULTIMA = 45;
export const SEM_SINAL_MS = 40_000;   // sem dar sinal durante isto, conta como desligado

const ligadas = (cfg, l) => l.filter((c) => !cfg.categorias.includes(c.id));
const ligados = (s) => s.jogadores.filter((j) => j.ligado);
const todasDe = (cats) => [...CATEGORIAS, ...PREMIUM.filter((c) => cats?.includes(c.id))];

export function novaSala(codigo, anfitriao, cfg, contaCats, painel) {
  return { codigo, jogadores: [], anfitriao, fase: 'sala', cfg: configurar(cfg, MAX_JOGADORES, ligadas(painel, todasDe(contaCats))), ronda: null, numero: 0, usadas: [], placar: {}, riscos: [] };
}

export function vista(s, i, agora = Date.now()) {
  const r = s.ronda;
  const v = {
    codigo: s.codigo, eu: i, anfitriao: s.jogadores.findIndex((j) => j.id === s.anfitriao), fase: s.fase, cfg: s.cfg,
    jogadores: s.jogadores.map((j) => ({ pontos: s.placar[j.id] ?? 0, nome: j.nome, avatar: j.avatar, eq: j.eq, ligado: j.ligado, pronto: j.pronto })),
  };
  if (!r || s.fase === 'sala') return v;
  v.ronda = s.numero;
  v.modo = r.modo;
  v.impostores = r.impostores;
  // quem entrou a meio não tem papel nesta ronda
  if (i >= r.n) return { ...v, espera: true };
  v.papel = papel(r, i);
  if (['conversa', 'voto', 'ultima', 'fim'].includes(s.fase)) {
    v.comeca = r.comeca;
    if (r.modo === 'perguntas') { v.pergunta = r.pergunta; v.respostas = s.jogadores.slice(0, r.n).map((j) => j.entrega ?? ''); }
  }
  if (r.modo === 'desenho' && s.fase !== 'papel') v.riscos = s.riscos;
  if (s.fase === 'desenho') { v.vez = s.vez; v.turno = s.turno; v.falta = Math.max(0, s.fim - agora); }
  if (s.fase === 'conversa' || s.fase === 'ultima') v.falta = Math.max(0, s.fim - agora);
  if (s.fase === 'voto') v.votou = s.jogadores.map((j) => !!j.voto);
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
  if (fase === 'fim') terminar(s, ctx);
}

function terminar(s, ctx) {
  const r = s.ronda, { palpite, ultima } = s;
  // quem arriscou antes da votação acaba a ronda sem votos
  const votos = palpite ? [] : votosDe(s), ganhos = pontosDaRonda(r, votos, { palpite, ultima }), vistos = descobertos(r, votos);
  ganhos.forEach((g, i) => { const id = s.jogadores[i]?.id; if (id) s.placar[id] = (s.placar[id] ?? 0) + g; });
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
const comecarRonda = (s, ctx) => (s.ronda.modo === 'desenho' ? vezDe(s, 0, ctx) : mudar(s, 'conversa', ctx));

// avança quando todos os que estão ligados já fizeram a sua parte
function avancar(s, ctx) {
  if (!s.ronda) return;
  const ativos = s.jogadores.slice(0, s.ronda.n).filter((j) => j.ligado);
  if (!ativos.length) return;
  if (s.fase === 'papel' && ativos.every((j) => j.pronto)) comecarRonda(s, ctx);
  else if (s.fase === 'desenho' && !s.jogadores[s.vez]?.ligado) vezDe(s, s.turno + 1, ctx);
  else if (s.fase === 'voto' && ativos.every((j) => j.voto)) fecharVotacao(s, ctx);
  else if (s.fase === 'ultima' && !descobertos(s.ronda, votosDe(s)).some((k) => s.jogadores[k]?.ligado)) mudar(s, 'fim', ctx);
}

const passarAnfitriao = (s) => { if (!ligados(s).some((x) => x.id === s.anfitriao) && ligados(s).length) s.anfitriao = ligados(s)[0].id; };

// aplica o que o tempo já decidiu (prazos e telemóveis calados); devolve true se algo mudou
export function tempo(s, ctx) {
  let mudou = false;
  for (const j of s.jogadores) if (j.ligado && ctx.agora - j.visto > SEM_SINAL_MS) { j.ligado = false; mudou = true; }
  if (mudou) { passarAnfitriao(s); avancar(s, ctx); }
  if (s.fim && ctx.agora >= s.fim) {
    if (s.fase === 'conversa') mudar(s, 'voto', ctx);
    else if (s.fase === 'desenho') vezDe(s, s.turno + 1, ctx);
    else if (s.fase === 'ultima') mudar(s, 'fim', ctx);
    mudou = true;
  }
  return mudou;
}

export function entrar(s, { id, nome, conta, chave }, ctx) {
  let j = s.jogadores.find((x) => x.id === id);
  if (!j) {
    if (s.jogadores.length >= MAX_JOGADORES) return 'A sala está cheia.';
    if (s.jogadores.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) return 'Já há alguém com esse nome.';
    j = { id, nome, pronto: false, avatar: conta?.avatar ?? null, eq: conta?.dados?.eq ?? {}, cats: conta?.dados?.cats ?? [], conta: conta?.id ?? null };
    s.jogadores.push(j);
  }
  Object.assign(j, { chave, ligado: true, visto: ctx.agora });
  passarAnfitriao(s);
  return null;
}

// as categorias compradas pelo anfitrião valem para toda a sala
const categoriasDe = (s, painel) => ligadas(painel, todasDe(s.jogadores.find((j) => j.id === s.anfitriao)?.cats));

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

  if (m.t === 'vivo') return nada;
  if (m.t === 'ausente') j.ligado = false;
  else if (m.t === 'sair') {
    j.ligado = false; j.chave = null;
    if (s.fase === 'sala') s.jogadores.splice(i, 1);
  } else if (m.t === 'config' && manda && s.fase === 'sala') s.cfg = configurar(m.cfg, MAX_JOGADORES, categoriasDe(s, ctx.painel));
  else if (m.t === 'comecar' && manda && (s.fase === 'sala' || s.fase === 'fim')) {
    if (ligados(s).length < MIN_JOGADORES) return { erro: `São precisos pelo menos ${MIN_JOGADORES} jogadores.` };
    iniciar(s, ctx);
  } else if (m.t === 'pronto' && s.fase === 'papel' && naRonda) {
    if (s.ronda.modo === 'perguntas') {
      const texto = String(m.entrega ?? '').trim().slice(0, 60);
      if (!texto) return nada;
      j.entrega = texto;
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
    const e = limparEscolhas(m.escolhas, s.ronda.n, s.ronda.impostores, i);
    if (!e) return nada;
    j.voto = e;
  } else if (m.t === 'avancar' && manda) {
    // o anfitrião desbloqueia a ronda se alguém ficar parado
    if (s.fase === 'papel') comecarRonda(s, ctx);
    else if (s.fase === 'desenho') vezDe(s, s.turno + 1, ctx);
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
