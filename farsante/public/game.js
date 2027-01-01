// Regras do jogo, sem interface. Usadas pelo telemóvel (um dispositivo) e pelo servidor (multidispositivo).
import { CATEGORIAS } from './words.js';

export const MODOS = {
  classico: { nome: 'Clássico', titulo: 'Impostor clássico', lema: 'Faz bluff com palavras' },
  desenho: { nome: 'Desenho', titulo: 'Impostor desenhista', lema: 'Desenha as tuas pistas' },
  perguntas: { nome: 'Perguntas', titulo: 'Impostor das perguntas', lema: 'Descobre a resposta estranha' },
};
export const MIN_JOGADORES = 3;
export const MAX_JOGADORES = 20;
export const MAX_IMPOSTORES = 6;
export const SEGUNDOS_DESENHO = 20;
export const CORES_TRACO = ['#241b3a', '#e4573d', '#2f7fd6', '#35a36b', '#f2a11f', '#8b3fd1', '#d92f7e', '#0b8a96', '#8a5a2b', '#7a8290'];
// limite do placar; 0 = sem limite
export const LIMITES = [0, 3, 5, 7, 10, 15, 20, 30, 50, 100];
// ficam sempre pelo menos duas pessoas a saber a palavra
export const maxImpostores = (n) => Math.max(1, Math.min(MAX_IMPOSTORES, n - 2));
// reviravolta: com a opção ligada, 1 em cada 4 rondas (em média) é diferente
const PROB_REVIRAVOLTA = 0.25;
export const REVIRAVOLTAS = {
  todos: 'Eram todos impostores!',
  diferentes: 'Cada um tinha uma palavra diferente!',
  nenhum: 'Não havia nenhum impostor!',
};

const limitar = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// todas = categorias disponíveis para quem joga (as grátis mais as que comprou)
export function configurar(cfg = {}, n = MIN_JOGADORES, todas = CATEGORIAS) {
  const ids = todas.map((c) => c.id);
  return {
    modo: Object.hasOwn(MODOS, cfg.modo) ? cfg.modo : 'classico',
    cats: Array.isArray(cfg.cats) ? cfg.cats.filter((c) => ids.includes(c)) : [],
    impostores: limitar(Math.floor(Number(cfg.impostores)) || 1, 1, maxImpostores(n)),
    duracao: limitar(Math.round((Number(cfg.duracao) || 120) / 30) * 30, 30, 600),
    dicas: cfg.dicas !== false,
    dificil: cfg.dificil === true,
    misterio: cfg.misterio === true,
    pontos: LIMITES.includes(cfg.pontos) ? cfg.pontos : 10,
  };
}

const escolher = (lista, rng) => lista[Math.floor(rng() * lista.length)];
function baralhar(lista, rng) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// evita: palavras/perguntas já usadas nesta sessão
export function distribuir(n, cfg, rng = Math.random, evita = new Set(), todas = CATEGORIAS) {
  const c = configurar(cfg, n, todas);
  const cats = c.cats.length ? todas.filter((x) => c.cats.includes(x.id)) : todas;
  const cat = escolher(cats, rng);
  const escolhidos = new Set(baralhar([...Array(n).keys()], rng).slice(0, c.impostores));
  const ronda = { ...c, n, cat: cat.id, catNome: cat.nome, imp: [...Array(n).keys()].map((i) => escolhidos.has(i)), comeca: Math.floor(rng() * n) };
  if (c.modo === 'perguntas') {
    const livres = cat.perguntas.filter((p) => !evita.has(p[0]));
    const [grupo, impostor] = escolher(livres.length ? livres : cat.perguntas, rng);
    ronda.chave = grupo; ronda.pergunta = grupo; ronda.perguntaImp = impostor;
  } else {
    const livres = cat.palavras.filter((p) => !evita.has(p.p));
    const { p, d, dd } = escolher(livres.length ? livres : cat.palavras, rng);
    ronda.chave = p; ronda.palavra = p; ronda.dica = (c.dificil && dd) || d;
  }
  if (c.misterio && rng() < PROB_REVIRAVOLTA) virar(ronda, cat, rng);
  return ronda;
}

function virar(ronda, cat, rng) {
  const tipos = ronda.modo === 'perguntas' ? ['diferentes', 'nenhum'] : ['todos', 'diferentes', 'nenhum'];
  ronda.reviravolta = escolher(tipos, rng);
  ronda.imp = ronda.imp.map(() => ronda.reviravolta === 'todos');
  if (ronda.reviravolta !== 'diferentes') return;
  if (ronda.modo === 'perguntas') {
    const todas = baralhar(cat.perguntas.flat(), rng);
    ronda.porJogador = ronda.imp.map((_, i) => todas[i % todas.length]);
    ronda.pergunta = ronda.porJogador[0];
  } else {
    const todas = baralhar(cat.palavras.map((x) => x.p), rng);
    ronda.porJogador = ronda.imp.map((_, i) => todas[i % todas.length]);
  }
}

const simples = (t) => String(t).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const acertou = (ronda, palpite) => !!ronda.palavra && simples(palpite) === simples(ronda.palavra);

// O que o jogador i pode ver. No modo perguntas ninguém sabe se é o impostor.
export function papel(ronda, i) {
  const propria = ronda.porJogador?.[i];
  if (ronda.modo === 'perguntas') return { pergunta: propria ?? (ronda.imp[i] ? ronda.perguntaImp : ronda.pergunta) };
  if (propria) return { impostor: false, palavra: propria };
  if (!ronda.imp[i]) return { impostor: false, palavra: ronda.palavra };
  return { impostor: true, dica: ronda.dicas ? ronda.dica : null, categoria: ronda.dicas && !ronda.dificil ? ronda.catNome : null };
}

export const impostores = (ronda) => ronda.imp.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);

// votos: lista de escolhas de cada jogador. Empate no corte = ninguém é acusado.
export function contar(ronda, votos) {
  const total = Array(ronda.n).fill(0);
  for (const escolhas of votos) for (const v of escolhas ?? []) total[v]++;
  const ordem = [...total.keys()].sort((a, b) => total[b] - total[a]);
  const k = ronda.impostores;
  const empate = total[ordem[k - 1]] === (total[ordem[k]] ?? 0);
  const acusados = empate ? [] : ordem.slice(0, k);
  return { total, acusados };
}

export const apanhados = (ronda, acusados) => acusados.length === ronda.impostores && acusados.every((i) => ronda.imp[i]);

// impostores em quem pelo menos um jogador (não impostor) votou
export const descobertos = (ronda, votos) => impostores(ronda).filter((k) => votos.some((v, i) => !ronda.imp[i] && v?.includes(k)));
// um impostor descoberto ainda pode tentar adivinhar a palavra
export const temUltima = (ronda, votos) => !ronda.reviravolta && !!ronda.palavra && descobertos(ronda, votos).length > 0;

// pontos ganhos na ronda por cada jogador. palpite = arriscou antes da votação; ultima = depois de descoberto
export function pontosDaRonda(ronda, votos = [], { palpite, ultima } = {}) {
  const p = Array(ronda.n).fill(0);
  if (ronda.reviravolta) return p;
  if (palpite) return p.map((_, i) => (ronda.imp[i] === palpite.certo ? 1 : 0));
  const vistos = descobertos(ronda, votos);
  return p.map((_, i) => {
    if (ronda.imp[i]) return !vistos.includes(i) || ultima?.certo ? 1 : 0;
    return (votos[i] ?? []).filter((v) => ronda.imp[v]).length;
  });
}
// quem ganhou o jogo: só quando alguém chega ao limite (empates ganham juntos)
export function campeoes(totais, limite) {
  const max = Math.max(0, ...totais);
  return limite && max >= limite ? totais.flatMap((t, i) => (t === max ? [i] : [])) : [];
}

// o voto do impostor já vem feito: só os outros impostores, nunca ele próprio; se for o único, não vota em ninguém (nas reviravoltas vota-se como sempre, para não as denunciar)
export const votoFixo = (ronda, i) => (ronda.imp[i] && !ronda.reviravolta ? impostores(ronda).filter((k) => k !== i) : null);

export function limparEscolhas(escolhas, n, k, eu = -1) {
  if (!Array.isArray(escolhas)) return null;
  const l = [...new Set(escolhas)].filter((v) => Number.isInteger(v) && v >= 0 && v < n && v !== eu);
  return l.length === k ? l : null;
}
