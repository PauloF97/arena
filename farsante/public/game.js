// Regras do jogo, sem interface. Usadas pelo telemóvel (um dispositivo) e pelo servidor (multidispositivo).
import { CATEGORIAS } from './words.js';

export const MODOS = {
  classico: { nome: 'Clássico', titulo: 'Impostor clássico', lema: 'Faz bluff com palavras' },
  desenho: { nome: 'Desenho', titulo: 'Impostor desenhista', lema: 'Desenha as tuas pistas' },
  perguntas: { nome: 'Perguntas', titulo: 'Impostor das perguntas', lema: 'Descobre a resposta estranha' },
};
export const MIN_JOGADORES = 3;
export const MAX_JOGADORES = 10;
export const maxImpostores = (n) => Math.max(1, Math.floor((n - 1) / 2));

const limitar = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function configurar(cfg = {}, n = MIN_JOGADORES) {
  const ids = CATEGORIAS.map((c) => c.id);
  return {
    modo: Object.hasOwn(MODOS, cfg.modo) ? cfg.modo : 'classico',
    cats: Array.isArray(cfg.cats) ? cfg.cats.filter((c) => ids.includes(c)) : [],
    impostores: limitar(Math.floor(Number(cfg.impostores)) || 1, 1, maxImpostores(n)),
    duracao: limitar(Math.round((Number(cfg.duracao) || 120) / 30) * 30, 30, 600),
    dicas: cfg.dicas !== false,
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
export function distribuir(n, cfg, rng = Math.random, evita = new Set()) {
  const c = configurar(cfg, n);
  const cats = c.cats.length ? CATEGORIAS.filter((x) => c.cats.includes(x.id)) : CATEGORIAS;
  const cat = escolher(cats, rng);
  const escolhidos = new Set(baralhar([...Array(n).keys()], rng).slice(0, c.impostores));
  const ronda = { ...c, n, cat: cat.id, catNome: cat.nome, imp: [...Array(n).keys()].map((i) => escolhidos.has(i)), comeca: Math.floor(rng() * n) };
  if (c.modo === 'perguntas') {
    const livres = cat.perguntas.filter((p) => !evita.has(p[0]));
    const [grupo, impostor] = escolher(livres.length ? livres : cat.perguntas, rng);
    ronda.chave = grupo; ronda.pergunta = grupo; ronda.perguntaImp = impostor;
  } else {
    const livres = cat.palavras.filter((p) => !evita.has(p.p));
    const { p, d } = escolher(livres.length ? livres : cat.palavras, rng);
    ronda.chave = p; ronda.palavra = p; ronda.dica = d;
  }
  return ronda;
}

// O que o jogador i pode ver. No modo perguntas ninguém sabe se é o impostor.
export function papel(ronda, i) {
  if (ronda.modo === 'perguntas') return { pergunta: ronda.imp[i] ? ronda.perguntaImp : ronda.pergunta };
  if (!ronda.imp[i]) return { impostor: false, palavra: ronda.palavra };
  return { impostor: true, dica: ronda.dicas ? ronda.dica : null, categoria: ronda.dicas ? ronda.catNome : null };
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

export function limparEscolhas(escolhas, n, k, eu = -1) {
  if (!Array.isArray(escolhas)) return null;
  const l = [...new Set(escolhas)].filter((v) => Number.isInteger(v) && v >= 0 && v < n && v !== eu);
  return l.length === k ? l : null;
}
