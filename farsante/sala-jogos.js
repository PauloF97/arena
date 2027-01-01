import { STOP_CATS, STOP_DEFEITO, STOP_MIN, STOP_MAX, STOP_LETRAS_CAT, STOP_MIN_LETRAS, letrasQuePodem, ICONES_CAT, iconeCat, nomeCat, respostaServe } from './public/stop.js';
import { censurar } from './moderacao.js';
// Os jogos de sala em que cada um joga no seu telemóvel: Eu Nunca, Quem É Mais Provável,
// Na Testa e Adivinha o Número. Funções puras sobre o estado da sala, como em sala.js.
// A partida está em s.m; os jogadores da partida são identificados pelo id (s.m.ids).
export const JOGOS_SALA = { farsante: { nome: 'Farsante', min: 3 }, nunca: { nome: 'Eu Nunca', min: 2 }, provavel: { nome: 'Quem É Mais Provável', min: 3 }, testa: { nome: 'Na Testa', min: 2 }, numero: { nome: 'Adivinha o Número', min: 2 }, stop: { nome: 'Stop', min: 2 } };
export const SEGUNDOS_RESPOSTA = 45, MIN_PARA_PREMIO_MS = 90_000;
const MS_LETRA = 3500, MS_ACABAR = 5000, MS_GUARDAR = 2500, MS_VALIDAR = 60_000;
const EMOJIS = ['😂', '😮', '🔥', '👏', '🤔', '😈', '❤️', '💀'];

export const simples = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// 3, 2 e 1 pontos para o placar da noite; quem fez zero não pontua
export const pontuar = (brutos) => brutos.map((v) => (v > 0 ? Math.max(0, 3 - brutos.filter((o) => o > v).length) : 0));
const um = (v, lista, defeito) => (lista.includes(v) ? v : defeito);
const ids = (l, max = 20) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string' && x.length <= 40).slice(0, max) : []);

const catsStop = (l) => {
  const vistas = new Set(), c = [];
  for (const x of ids(l, STOP_MAX)) {
    let cat = Object.hasOwn(STOP_CATS, x) ? x : null;
    if (!cat && x[0] === '+') {
      const nome = censurar(linha(x.slice(1).split('|')[0], STOP_LETRAS_CAT)), icone = iconeCat(x);
      if (nome.length >= 2) cat = `+${nome}${ICONES_CAT.includes(icone) ? `|${icone}` : ''}`;
    }
    if (!cat || vistas.has(simples(nomeCat(cat)))) continue;
    vistas.add(simples(nomeCat(cat))); c.push(cat);
    if (c.length === STOP_MAX) break;
  }
  return c.length >= STOP_MIN ? c : [...STOP_DEFEITO];
};

export function opcoes(o = {}) {
  return {
    farsante: { longe: o.farsante?.longe === true },
    nunca: { vidas: um(o.nunca?.vidas, [3, 5, 10], 5), rondas: um(o.nunca?.rondas, [10, 20, 30], 20), decks: ids(o.nunca?.decks) },
    provavel: { rondas: um(o.provavel?.rondas, [5, 10, 15, 20], 10), decks: ids(o.provavel?.decks) },
    testa: { dur: um(o.testa?.dur, [30, 60, 90], 60), voltas: um(o.testa?.voltas, [1, 2, 3], 1), decks: ids(o.testa?.decks) },
    numero: { max: um(o.numero?.max, [50, 100, 1000], 100) },
    stop: { cats: catsStop(o.stop?.cats), fora: [...new Set(ids(o.stop?.fora, 30).filter((l) => /^[A-Z]$/.test(l)))], extra: [...new Set(ids(o.stop?.extra, 30).filter((l) => /^[A-Z]$/.test(l)))], rondas: um(o.stop?.rondas, [3, 5, 8], 5), tempo: um(o.stop?.tempo, [0, 60, 90, 120], 0) },
  };
}

const baralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const jogador = (s, id) => s.jogadores.find((j) => j.id === id);
const ligado = (s, id) => !!jogador(s, id)?.ligado;
// quem ainda está na partida e ligado
const ativos = (s) => s.m.ids.filter((id) => ligado(s, id));

// cartas ainda não usadas nesta sala; quando acabam, recomeça
function tirar(s, ctx) {
  if (!s.m.fila?.length) {
    const disponiveis = ctx.baralhos(s, s.m.jogo), escolha = s.opc[s.m.jogo].decks;
    const usar = disponiveis.filter((b) => escolha.includes(b.id));
    const todas = [...new Set((usar.length ? usar : disponiveis.slice(0, 1)).flatMap((b) => b.palavras))];
    if (usar.some((b) => b.acesso === 'adultos') || (!usar.length && disponiveis[0]?.acesso === 'adultos')) s.adultas = true;
    const novas = todas.filter((c) => !s.usadas.includes(c));
    s.m.fila = baralhar(novas.length >= 10 ? novas : todas).slice(0, 60);
  }
  const carta = s.m.fila.shift();
  s.usadas = [...s.usadas.filter((c) => c !== carta), carta].slice(-300);
  return carta;
}

function proximaCarta(s, ctx) {
  const m = s.m;
  if (m.n >= m.total || (m.jogo === 'nunca' && m.ids.filter((id) => m.vidas[id] > 0).length <= 1)) return terminar(s, ctx);
  m.n++; m.fase = 'responder'; m.resp = {}; m.carta = tirar(s, ctx);
  s.fim = ctx.agora + SEGUNDOS_RESPOSTA * 1000;
}

function revelar(s) {
  const m = s.m;
  m.fase = 'revelar'; s.fim = null;
  if (m.jogo === 'nunca') { for (const id of m.ids) if (m.resp[id] === true && m.vidas[id] > 0) m.vidas[id]--; }
  else {
    const votos = m.ids.map((alvo) => Object.values(m.resp).filter((v) => v === alvo).length);
    votos.forEach((n, i) => (m.pontos[m.ids[i]] += n));
    m.votos = votos;
  }
}

/* ---------- Na Testa ---------- */
function vezTesta(s, turno, ctx) {
  const m = s.m;
  while (turno < m.ids.length * m.voltas && !ligado(s, m.ids[turno % m.ids.length])) turno++;
  if (turno >= m.ids.length * m.voltas) return terminar(s, ctx);
  m.turno = turno; m.quem = m.ids[turno % m.ids.length]; m.fase = 'pronto'; m.saidas = []; m.palavra = null; s.fim = null;
}
function palavraSeguinte(s, certo, ctx) {
  const m = s.m;
  if (m.palavra) m.saidas.push({ p: m.palavra, certo });
  if (certo) m.pontos[m.quem]++;
  m.palavra = tirar(s, ctx);
}
const fimDaVez = (s) => { s.m.fase = 'resumo'; s.m.palavra = null; s.fim = null; };

/* ---------- Stop ---------- */
function rondaStop(s, ctx) {
  const m = s.m, boas = letrasQuePodem(s.lingua, m);
  // se o anfitrião deixou poucas, ignora-se a escolha
  const podem = boas.length >= STOP_MIN_LETRAS ? boas : letrasQuePodem(s.lingua);
  let livres = podem.filter((l) => !m.letras.includes(l));
  // já saíram todas: repetem-se, mas nunca a mesma duas vezes seguidas
  if (!livres.length) livres = podem.filter((l) => l !== m.letra);
  m.letra = baralhar(livres)[0];
  m.letras.push(m.letra);
  m.n++; m.fase = 'letra'; m.resp = {}; m.parou = null; m.cat = 0; m.vetos = {}; m.vistos = [];
  m.ronda = Object.fromEntries(m.ids.map((id) => [id, 0]));
  s.fim = ctx.agora + MS_LETRA;
}
const respostas = (m, lista) => m.cats.map((_, i) => censurar(String(Array.isArray(lista) ? lista[i] ?? '' : '').replace(/\s+/g, ' ').trim().slice(0, 30)));

// as formas de uma palavra: como foi escrita e no singular, sem letras dobradas.
// Duas respostas são a mesma quando têm uma forma em comum («Girafa», «Girafas», «Girrafa»).
const PLURAIS = [[/(oes|aes)$/, 'ao', 5], [/ais$/, 'al', 5], [/eis$/, 'el', 5], [/ois$/, 'ol', 5], [/uis$/, 'ul', 5], [/ns$/, 'm', 4], [/([rz])es$/, '$1', 5], [/s$/, '', 4]];
export function formas(texto) {
  const t = simples(texto);
  const todas = [t, ...PLURAIS.filter(([re, , min]) => t.length >= min && re.test(t)).map(([re, por]) => t.replace(re, por))];
  return new Set(todas.map((x) => x.replace(/([a-z])\1+/g, '$1')));
}
// quanto vale cada resposta da categoria que se está a ver
function avaliar(s) {
  const m = s.m, todas = m.ids.map((id) => {
    const texto = m.resp[id]?.[m.cat] ?? '', vetos = m.vetos[id] ?? [], outros = ativos(s).filter((x) => x !== id).length;
    const serve = respostaServe(texto, m.letra);
    const recusada = serve && outros > 0 && vetos.filter((x) => x !== id).length > outros / 2;
    return { id, texto, vetos, serve, motivo: !texto ? 'vazio' : !serve ? 'letra' : recusada ? 'recusada' : null };
  });
  const f = todas.map((x) => formas(x.texto));
  const igual = (a, b) => [...f[a]].some((x) => f[b].has(x));
  return todas.map((x, i) => ({ ...x, pts: x.motivo ? 0 : todas.some((o, k) => k !== i && !o.motivo && igual(i, k)) ? 5 : 10 }));
}
function fecharCategoria(s, ctx) {
  const m = s.m;
  for (const x of avaliar(s)) { m.pontos[x.id] += x.pts; m.ronda[x.id] += x.pts; }
  m.cat++; m.vetos = {}; m.vistos = [];
  if (m.cat >= m.cats.length) { m.fase = 'parcial'; m.prontos = []; s.fim = null; } else s.fim = ctx.agora + MS_VALIDAR;
}
function pararStop(s, quem, ms, ctx) { s.m.fase = 'parou'; s.m.parou = quem; s.fim = ctx.agora + ms; }

/* ---------- começo e fim ---------- */
export function comecar(s, ctx) {
  const jogo = s.jogo, o = s.opc[jogo];
  let quem = s.jogadores.filter((j) => j.ligado);
  if (jogo === 'numero') {
    // duelo de 2: os outros assistem e entram a seguir
    quem = [...quem].sort((a, b) => (a.duelos ?? 0) - (b.duelos ?? 0)).slice(0, 2);
    quem.forEach((j) => (j.duelos = (j.duelos ?? 0) + 1));
  }
  const lista = quem.map((j) => j.id), zeros = () => Object.fromEntries(lista.map((id) => [id, 0]));
  s.m = { jogo, ids: lista, nomes: Object.fromEntries(quem.map((j) => [j.id, j.nome])), inicio: ctx.agora, n: 0, pontos: zeros() };
  s.fase = 'jogo'; s.fim = null; s.resultado = null; s.adultas = false;
  ctx.efeitos.push({ tipo: 'contar', chave: `ronda_${jogo}` });
  if (jogo === 'nunca') { Object.assign(s.m, { total: o.rondas, vidas: Object.fromEntries(lista.map((id) => [id, o.vidas])) }); proximaCarta(s, ctx); }
  else if (jogo === 'provavel') { s.m.total = o.rondas; proximaCarta(s, ctx); }
  else if (jogo === 'testa') { s.m.voltas = o.voltas; s.m.dur = o.dur; vezTesta(s, 0, ctx); }
  else if (jogo === 'stop') { Object.assign(s.m, { total: o.rondas, tempo: o.tempo, cats: [...o.cats], fora: [...o.fora], extra: [...o.extra], letras: [] }); rondaStop(s, ctx); }
  else {
    const a = 1 + Math.floor(Math.random() * o.max), b = 1 + Math.floor(Math.random() * (o.max - 1));
    Object.assign(s.m, { max: o.max, numeros: [a, b >= a ? b + 1 : b], vez: Math.floor(Math.random() * 2), fase: 'perguntar', hist: [], falhados: [[], []], vencedor: null });
  }
}

export function terminar(s, ctx) {
  const m = s.m, brutos = m.ids.map((id, i) => (m.jogo === 'nunca' ? m.vidas[id] : m.jogo === 'numero' ? (m.vencedor === i ? 1 : 0) : m.pontos[id]));
  const jogou = m.jogo === 'testa' ? brutos.some(Boolean) || m.turno > 0 : m.jogo === 'numero' ? m.vencedor !== null : m.jogo === 'stop' ? brutos.some(Boolean) : m.n >= 1;
  s.fase = 'fim'; s.fim = null;
  const noite = jogou ? (m.jogo === 'numero' ? brutos.map((v) => v * 3) : pontuar(brutos)) : brutos.map(() => 0);
  noite.forEach((p, i) => (s.noite[m.ids[i]] = (s.noite[m.ids[i]] ?? 0) + p));
  const valor = (v) => (m.jogo === 'nunca' ? (v ? `${v} ${v === 1 ? 'vida' : 'vidas'}` : 'sem vidas') : m.jogo === 'provavel' ? `${v} ${v === 1 ? 'voto' : 'votos'}` : m.jogo === 'testa' ? `${v} ${v === 1 ? 'palavra' : 'palavras'}` : m.jogo === 'stop' ? `${v} pontos` : v ? 'acertou!' : 'não acertou');
  s.resultado = { jogo: m.jogo, linhas: m.ids.map((id, i) => ({ id, nome: m.nomes[id], bruto: brutos[i], valor: valor(brutos[i]), noite: noite[i], ...(m.numeros && { numero: m.numeros[i] }) })).sort((a, b) => b.bruto - a.bruto) };
  if (!jogou) return;
  // moedas e caixas só com 3 contas diferentes e um jogo que durou o suficiente
  const contas = m.ids.map((id) => jogador(s, id)?.conta);
  const premio = new Set(contas.filter(Boolean)).size >= 3 && ctx.agora - m.inicio >= MIN_PARA_PREMIO_MS;
  const vistas = new Set();
  m.ids.forEach((id, i) => {
    const j = jogador(s, id);
    if (!j?.conta || vistas.has(j.conta)) return;
    vistas.add(j.conta);
    ctx.efeitos.push({ tipo: 'ronda', jogo: m.jogo === 'numero' ? 'numero' : m.jogo, conta: j.conta, vitoria: noite[i] === 3, impostor: false, premio, para: j.chave });
  });
}

// quando já toda a gente ligada fez a sua parte
export function avancar(s, ctx) {
  const m = s.m;
  if (!ativos(s).length) return;
  if (m.jogo === 'nunca' || m.jogo === 'provavel') {
    const faltam = ativos(s).filter((id) => !(id in m.resp) && (m.jogo !== 'nunca' || m.vidas[id] > 0));
    if (m.fase === 'responder' && !faltam.length) revelar(s);
  } else if (m.jogo === 'testa' && m.fase !== 'resumo' && !ligado(s, m.quem)) vezTesta(s, m.turno + 1, ctx);
  else if (m.jogo === 'stop' && m.fase === 'validar' && ativos(s).every((id) => m.vistos.includes(id))) fecharCategoria(s, ctx);
  else if (m.jogo === 'stop' && m.fase === 'parcial' && ativos(s).every((id) => m.prontos?.includes(id))) depoisDoPlacar(s, ctx);
}
function depoisDoPlacar(s, ctx) { if (s.m.n >= s.m.total) terminar(s, ctx); else rondaStop(s, ctx); }

export function tempo(s, ctx) {
  const m = s.m;
  if (m.jogo === 'testa') return fimDaVez(s);
  if (m.jogo !== 'stop') return revelar(s);
  if (m.fase === 'letra') { m.fase = 'escrever'; s.fim = m.tempo ? ctx.agora + m.tempo * 1000 : null; }
  else if (m.fase === 'escrever') pararStop(s, null, MS_GUARDAR, ctx);
  else if (m.fase === 'parou') { m.fase = 'validar'; s.fim = ctx.agora + MS_VALIDAR; }
  else if (m.fase === 'validar') fecharCategoria(s, ctx);
  else s.fim = null;
}

// mensagem de um jogador durante a partida; devolve true se mudou alguma coisa
export function mensagem(s, j, msg, ctx) {
  const m = s.m, i = m.ids.indexOf(j.id), manda = j.id === s.anfitriao;
  if (msg.t === 'terminar' && manda) { terminar(s, ctx); return true; }
  if (m.jogo === 'nunca' || m.jogo === 'provavel') {
    if (msg.t === 'responder' && m.fase === 'responder' && i >= 0) {
      if (m.jogo === 'nunca') { if (m.vidas[j.id] <= 0 || typeof msg.v !== 'boolean') return false; m.resp[j.id] = msg.v; }
      else { const alvo = m.ids[msg.v]; if (!alvo || !Number.isInteger(msg.v)) return false; m.resp[j.id] = alvo; }
      return true;
    }
    if (msg.t === 'avancar' && manda) { if (m.fase === 'responder') revelar(s); else proximaCarta(s, ctx); return true; }
    if (msg.t === 'saltar' && manda && m.fase === 'responder') { m.resp = {}; m.carta = tirar(s, ctx); s.fim = ctx.agora + SEGUNDOS_RESPOSTA * 1000; return true; }
  } else if (m.jogo === 'testa') {
    const eu = m.quem === j.id;
    if (msg.t === 'vez' && m.fase === 'pronto' && eu) { m.fase = 'jogar'; m.saidas = []; m.palavra = null; palavraSeguinte(s, false, ctx); s.fim = ctx.agora + m.dur * 1000; return true; }
    if (msg.t === 'passar' && m.fase === 'jogar' && eu) { palavraSeguinte(s, false, ctx); return true; }
    // com chamada de voz, quem dá as pistas é que confirma
    if (msg.t === 'certo' && m.fase === 'jogar' && !eu && i >= 0) { if (msg.p !== m.palavra) return false; palavraSeguinte(s, true, ctx); return true; }
    if (msg.t === 'avancar' && (manda || eu)) { if (m.fase === 'jogar') fimDaVez(s); else vezTesta(s, m.turno + 1, ctx); return true; }
  } else if (m.jogo === 'stop') {
    const aEscrever = i >= 0 && (m.fase === 'escrever' || m.fase === 'parou');
    // o que se vai escrevendo guarda-se sem avisar os outros
    if (msg.t === 'respostas' && aEscrever) { m.resp[j.id] = respostas(m, msg.r); return false; }
    if (msg.t === 'stop' && aEscrever && m.fase === 'escrever') {
      m.resp[j.id] = respostas(m, msg.r);
      if (!m.resp[j.id].every((x) => respostaServe(x, m.letra))) return false;
      pararStop(s, j.id, MS_ACABAR, ctx); return true;
    }
    if (m.fase === 'validar' && i >= 0 && msg.cat === m.cat) {
      if (msg.t === 'veto') {
        const autor = m.ids[msg.de];
        if (!autor || autor === j.id) return false;
        const sem = (m.vetos[autor] ?? []).filter((x) => x !== j.id);
        m.vetos[autor] = msg.sim === true ? [...sem, j.id] : sem; return true;
      }
      if (msg.t === 'visto' && !m.vistos.includes(j.id)) { m.vistos.push(j.id); return true; }
    }
    if (msg.t === 'pronto' && m.fase === 'parcial' && i >= 0 && !m.prontos?.includes(j.id)) { (m.prontos ??= []).push(j.id); return true; }
    if (msg.t === 'avancar' && manda) {
      // sem tempo, se ninguém conseguir preencher tudo o anfitrião acaba a ronda
      if (m.fase === 'escrever' && !m.tempo) { pararStop(s, null, MS_ACABAR, ctx); return true; }
      if (m.fase === 'validar') { fecharCategoria(s, ctx); return true; }
      if (m.fase === 'parcial') { depoisDoPlacar(s, ctx); return true; }
    }
  } else {
    const minha = i === m.vez;
    if (msg.t === 'perguntar' && m.fase === 'perguntar' && minha) {
      const texto = censurar(String(msg.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 80));
      m.pergunta = { de: i, texto: texto || 'Perguntou em voz alta' }; m.fase = 'responder'; return true;
    }
    if (msg.t === 'responder' && m.fase === 'responder' && i >= 0 && !minha) {
      if (typeof msg.v !== 'boolean') return false;
      m.hist = [...m.hist, { ...m.pergunta, sim: msg.v }].slice(-40); m.vez = 1 - m.vez; m.fase = 'perguntar'; return true;
    }
    if (msg.t === 'arriscar' && m.fase === 'perguntar' && minha) {
      const n = msg.n;
      if (!Number.isInteger(n) || n < 1 || n > m.max) return false;
      if (n === m.numeros[i]) { m.vencedor = i; terminar(s, ctx); return true; }
      m.falhados[i].push(n); m.hist = [...m.hist, { de: i, texto: `Arriscou ${n}`, sim: false }].slice(-40); m.vez = 1 - m.vez; return true;
    }
  }
  return false;
}

// o que o jogador pode ver da partida
export function vista(s, id, agora) {
  const m = s.m, eu = m.ids.indexOf(id);
  const v = { jogo: m.jogo, eu, fase: m.fase, n: m.n, total: m.total, jogadores: m.ids.map((x) => { const j = jogador(s, x); return { nome: m.nomes[x], avatar: j?.avatar ?? null, eq: j?.eq ?? {}, ligado: !!j?.ligado }; }) };
  if (s.fim) v.falta = Math.max(0, s.fim - agora);
  if (m.jogo === 'nunca' || m.jogo === 'provavel') {
    v.carta = m.carta; v.respondeu = m.ids.map((x) => x in m.resp);
    if (m.jogo === 'nunca') { v.vidas = m.ids.map((x) => m.vidas[x]); v.meu = m.resp[id]; }
    else v.meu = id in m.resp ? m.ids.indexOf(m.resp[id]) : undefined;
    // só depois de revelar é que se sabe quem fez; no voto nunca se sabe quem votou em quem
    if (m.fase === 'revelar') { if (m.jogo === 'nunca') v.fez = m.ids.map((x) => m.resp[x] === true); else { v.votos = m.votos; v.pontos = m.ids.map((x) => m.pontos[x]); } }
  } else if (m.jogo === 'testa') {
    v.quem = m.ids.indexOf(m.quem); v.turno = m.turno + 1; v.turnos = m.ids.length * m.voltas; v.pontos = m.ids.map((x) => m.pontos[x]);
    // quem adivinha nunca recebe a palavra
    const eleAdivinha = m.quem === id;
    if (m.fase === 'jogar' && !eleAdivinha) v.palavra = m.palavra;
    if (m.fase === 'resumo' || (m.fase === 'jogar' && !eleAdivinha)) v.saidas = m.saidas;
    v.certas = m.saidas.filter((x) => x.certo).length;
  } else if (m.jogo === 'stop') {
    v.letra = m.letra; v.semTempo = !m.tempo; v.tempo = m.tempo; v.msValidar = MS_VALIDAR; v.cats = m.cats.map(nomeCat); v.icones = m.cats.map(iconeCat); v.pontos = m.ids.map((x) => m.pontos[x]); v.ronda = m.ids.map((x) => m.ronda[x]);
    // enquanto se escreve, cada um só recebe o que é seu
    if (m.fase === 'escrever' || m.fase === 'parou') { v.minhas = m.resp[id] ?? []; v.parou = m.parou ? m.ids.indexOf(m.parou) : null; }
    if (m.fase === 'parcial') { v.quantos = ativos(s).length; v.prontos = ativos(s).filter((x) => m.prontos?.includes(x)).length; v.euPronto = !!m.prontos?.includes(id); }
    if (m.fase === 'validar') {
      v.cat = m.cat; v.quantos = ativos(s).length; v.vistos = ativos(s).filter((x) => m.vistos.includes(x)).length; v.euVi = m.vistos.includes(id);
      v.itens = avaliar(s).map((x, k) => ({ j: k, texto: x.texto, pts: x.pts, motivo: x.motivo, podeVetar: x.serve, vetei: x.vetos.includes(id) }));
    }
  } else {
    v.max = m.max; v.vez = m.vez; v.pergunta = m.fase === 'responder' ? m.pergunta : null; v.hist = m.hist; v.falhados = m.falhados;
    // cada um vê o número do outro, nunca o seu; quem assiste vê os dois
    v.numeros = m.numeros.map((n, k) => (k === eu ? null : n));
  }
  return v;
}

export const reacao = (e) => (EMOJIS.includes(e) ? e : null);
export { EMOJIS };

/* ---------- os baralhos que o anfitrião criou no seu telemóvel ---------- */
export const MAX_MEUS = 10, MAX_MEUS_CARTAS = 600, MAX_MEUS_LETRAS = 20_000;
const linha = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// limpa o que o telemóvel mandou e respeita os limites; os que não cabem ficam de fora
export function limparMeus(jogo, lista) {
  let cartas = 0, letras = 0;
  const bons = [];
  for (const b of Array.isArray(lista) ? lista.slice(0, MAX_MEUS) : []) {
    const nome = censurar(linha(b?.nome, 24));
    const palavras = [...new Set((Array.isArray(b?.palavras) ? b.palavras : []).slice(0, 500).map((p) => (typeof p === 'string' ? censurar(linha(p, jogo === 'testa' ? 40 : 140)) : '')).filter(Boolean))];
    if (!nome || palavras.length < 5 || typeof b.id !== 'string' || !/^meu-[a-z0-9]{1,20}$/.test(b.id) || bons.some((x) => x.id === b.id)) continue;
    const tamanho = palavras.reduce((t, p) => t + p.length, 0);
    if (cartas + palavras.length > MAX_MEUS_CARTAS || letras + tamanho > MAX_MEUS_LETRAS) continue;
    cartas += palavras.length; letras += tamanho;
    bons.push({ id: b.id, jogo, nome, emoji: '✏️', palavras });
  }
  return bons;
}

// só contam os de quem é anfitrião agora
export const meusDaSala = (s, jogo) => (s.meus?.dono === s.anfitriao ? s.meus[jogo] ?? [] : []);
