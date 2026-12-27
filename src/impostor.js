// Impostor (jogo de palavras): todos recebem a mesma palavra secreta, menos os impostores (1 a 3), que só sabem a categoria
// (ou nem isso, se as "dicas" estiverem desligadas). Fases: clues (uma pista de uma palavra por jogador, à vez) → talk (conversa no chat)
// → vote (cada um acusa um suspeito) → guess (se apanharem todos os impostores, estes ainda podem adivinhar a palavra) → reveal.
// Gratuito: sem fichas e sem prémios em dinheiro.
import { CATS, byId, pickWord, norm, cleanClue } from '../public/impostor-data.js';

const F = globalThis.process?.env?.FAST ? 1 / 25 : 1;
export const TIME = { CLUE: Math.max(2500, 25000 * F), VOTE: Math.max(3000, 35000 * F), GUESS: Math.max(2500, 20000 * F), REVEAL: Math.max(2500, 8000 * F) };
export const TALKS = [60, 90, 120, 180];
export const maxImpostors = (n) => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));
// opcoes validas de uma mesa: lugares (3 a 8), impostores, dicas, tempo de conversa
export function config(cfg = {}) {
  const seats = clamp(Math.floor(Number(cfg.seats)) || 5, 3, 8);
  return { seats, impostors: clamp(Math.floor(Number(cfg.impostors)) || 1, 1, maxImpostors(seats)), hints: cfg.hints !== false, talk: TALKS.includes(Number(cfg.talk)) ? Number(cfg.talk) : 90 };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clueMatch = (clue, list) => { const c = norm(clue); return !!c && list.some((x) => { const n = norm(x); return n === c || (n.length > 3 && c.length > 3 && (n.includes(c) || c.includes(n))); }); };

export function newImpostor(n, rng, opts = {}) {
  const k = clamp(Math.floor(Number(opts.impostors)) || 1, 1, maxImpostors(n));
  const { cat, entry } = pickWord(rng, opts.cats);
  const imp = Array(n).fill(false);
  shuffle([...Array(n).keys()], rng).slice(0, k).forEach((s) => (imp[s] = true));
  const talk = TALKS.includes(Number(opts.talk)) ? Number(opts.talk) : 90;
  return {
    game: 'impostor', n, k, hints: opts.hints !== false, talkMs: Math.max(2500, talk * 1000 * F), cat, word: entry.w, wordClues: entry.clues, imp,
    order: shuffle([...Array(n).keys()], rng), idx: 0, clues: [], phase: 'clues', start: 0, end: 0, botAt: 0, ready: new Set(),
    votes: Array(n).fill(null), botVoteAt: Array(n).fill(0), guesses: {}, botGuessAt: {}, accused: [], tally: Array(n).fill(0), tie: false, allCaught: false,
    winner: null, reason: null, done: false, level: opts.level || 'normal', isBot: opts.isBot || (() => false), rngf: rng,
  };
}

const delay = (st, lo, hi) => (lo + st.rngf() * (hi - lo)) * F;
function beginTurn(st, now) { st.start = now; st.end = now + TIME.CLUE; const s = st.order[st.idx]; st.botAt = st.isBot(s) ? now + delay(st, 1300, 4200) : 0; }
export function start(st, now = Date.now()) { st.phase = 'clues'; st.idx = 0; beginTurn(st, now); return st; }

const pool = (st) => (st.hints ? byId(st.cat).words : CATS.flatMap((c) => c.words));
const used = (st) => new Set(st.clues.map((c) => norm(c.w)));
function botClue(st, seat) {
  const u = used(st), r = st.rngf, lv = st.level;
  const free = (list) => shuffle(list.filter((x) => !u.has(norm(x))), r);
  if (!st.imp[seat]) {
    const own = free(st.wordClues);
    if (own.length) return own[0];
    const alt = free(byId(st.cat).generic); return alt[0] ?? 'hmm';
  }
  const given = st.clues.filter((c) => c.w), cands = pool(st);
  let best = null, bs = -1;
  for (const c of cands) { const sc = given.filter((g) => clueMatch(g.w, c.clues)).length + r() * 0.5; if (sc > bs) { bs = sc; best = c; } }
  const smart = lv === 'hard' ? 0.7 : lv === 'easy' ? 0.05 : 0.35;
  const src = best && given.length && r() < smart ? best.clues : st.hints && r() < 0.5 ? byId(st.cat).generic : cands[Math.floor(r() * cands.length)].clues;
  return free(src)[0] ?? free(cands.flatMap((c) => c.clues))[0] ?? 'hmm';
}
function botVote(st, seat) {
  const r = st.rngf, others = [...Array(st.n).keys()].filter((s) => s !== seat);
  if (st.imp[seat] || st.level === 'easy' && r() < 0.5) return others[Math.floor(r() * others.length)];
  const noise = st.level === 'hard' ? 0.2 : 0.5;
  const gen = byId(st.cat).generic;
  const score = (s) => { const c = st.clues.find((x) => x.s === s); return (!c || !c.w ? 2 : clueMatch(c.w, st.wordClues) ? 0 : clueMatch(c.w, gen) ? 0.5 : 1) + r() * noise; };
  const rank = others.map((s) => [score(s), s]).sort((a, b) => b[0] - a[0]);
  return rank[Math.min(rank.length - 1, seat % st.k)][1];
}
function botGuess(st) {
  const given = st.clues.filter((c) => c.w), r = st.rngf, lv = st.level;
  const cands = pool(st).map((c) => [given.filter((g) => clueMatch(g.w, c.clues)).length + r() * 0.5, c]).sort((a, b) => b[0] - a[0]);
  const sure = lv === 'hard' ? 0.55 : lv === 'easy' ? 0.08 : 0.28;
  return cands[r() < sure ? 0 : Math.floor(r() * Math.min(6, cands.length))][1].w;
}

function toTalk(st, now) { st.phase = 'talk'; st.start = now; st.end = now + st.talkMs; st.ready = new Set(); }
function toVote(st, now) { st.phase = 'vote'; st.start = now; st.end = now + TIME.VOTE; st.votes = Array(st.n).fill(null); st.botVoteAt = Array.from({ length: st.n }, () => now + delay(st, 2500, 9000)); }
function toGuess(st, now) {
  st.phase = 'guess'; st.start = now; st.end = now + TIME.GUESS; st.guesses = {};
  st.botGuessAt = Object.fromEntries(st.accused.filter((s) => st.isBot(s)).map((s) => [s, now + delay(st, 1500, 6000)]));
}
function tally(st) {
  st.tally = Array(st.n).fill(0);
  for (const v of st.votes) if (v != null && v >= 0) st.tally[v]++;
  const sorted = [...Array(st.n).keys()].sort((a, b) => st.tally[b] - st.tally[a] || a - b);
  const kth = st.tally[sorted[st.k - 1]], next = st.tally[sorted[st.k]] ?? 0;
  st.tie = kth === next;
  st.accused = st.tie || kth === 0 ? [] : sorted.slice(0, st.k);
  st.allCaught = st.accused.length === st.k && st.accused.every((s) => st.imp[s]);
}
function toReveal(st, now, winner, reason) { st.phase = 'reveal'; st.start = now; st.end = now + TIME.REVEAL; st.winner = winner; st.reason = reason; }
function afterVote(st, now) {
  tally(st);
  if (st.allCaught) toGuess(st, now);
  else toReveal(st, now, 'imp', 'escaped');
}
function afterGuess(st, now) {
  const hit = Object.values(st.guesses).some((g) => g.ok);
  toReveal(st, now, hit ? 'imp' : 'crew', hit ? 'guess' : 'caught');
}
const humans = (st) => [...Array(st.n).keys()].filter((s) => !st.isBot(s));

// avanca o relogio (chamado de segundo a segundo pela sala)
export function tick(st, now = Date.now()) {
  if (st.done) return;
  if (!st.start) start(st, now);
  if (st.phase === 'clues') {
    const s = st.order[st.idx];
    if ((st.isBot(s) && now >= st.botAt) || now >= st.end) {
      st.clues.push({ s, w: st.isBot(s) ? botClue(st, s) : '' });
      st.idx++;
      if (st.idx >= st.n) toTalk(st, now); else beginTurn(st, now);
    }
  } else if (st.phase === 'talk') {
    const hs = humans(st);
    if (now >= st.end || (hs.length && hs.every((s) => st.ready.has(s))) || !hs.length) toVote(st, now);
  } else if (st.phase === 'vote') {
    for (let s = 0; s < st.n; s++) if (st.isBot(s) && st.votes[s] == null && now >= st.botVoteAt[s]) st.votes[s] = botVote(st, s);
    if (now >= st.end || st.votes.every((v) => v != null)) afterVote(st, now);
  } else if (st.phase === 'guess') {
    for (const s of st.accused) if (st.isBot(s) && !st.guesses[s] && now >= st.botGuessAt[s]) { const w = botGuess(st); st.guesses[s] = { w, ok: norm(w) === norm(st.word) }; }
    const hit = Object.values(st.guesses).some((g) => g.ok);
    if (now >= st.end || hit || st.accused.every((s) => st.guesses[s])) afterGuess(st, now);
  } else if (st.phase === 'reveal' && now >= st.end) { st.phase = 'end'; st.done = true; }
}

export function act(st, seat, a, now = Date.now()) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (!st.start) start(st, now);
  if (a?.t === 'clue') {
    if (st.phase !== 'clues' || st.order[st.idx] !== seat || now >= st.end) return { ok: false, error: 'E_NOT_TURN' };
    const w = cleanClue(a.w), nw = norm(w), nword = norm(st.word);
    if (nw.length < 2 || (nword.length >= 3 && (nw === nword || nw.includes(nword))) || used(st).has(nw)) return { ok: false, error: 'E_BAD_MOVE' };
    st.clues.push({ s: seat, w }); st.idx++;
    if (st.idx >= st.n) toTalk(st, now); else beginTurn(st, now);
    return { ok: true };
  }
  if (a?.t === 'ready') {
    if (st.phase !== 'talk') return { ok: false, error: 'E_CANT_PLAY' };
    st.ready.has(seat) ? st.ready.delete(seat) : st.ready.add(seat);
    return { ok: true };
  }
  if (a?.t === 'vote') {
    if (st.phase !== 'vote' || now >= st.end) return { ok: false, error: 'E_CANT_PLAY' };
    const v = Math.floor(Number(a.seat));
    if (!Number.isInteger(v) || v < -1 || v >= st.n || v === seat) return { ok: false, error: 'E_BAD_ACTION' };
    st.votes[seat] = v;
    return { ok: true };
  }
  if (a?.t === 'guess') {
    if (st.phase !== 'guess' || !st.accused.includes(seat) || st.guesses[seat] || now >= st.end) return { ok: false, error: 'E_CANT_PLAY' };
    const w = cleanClue(String(a.w ?? '').slice(0, 40));
    if (norm(w).length < 2) return { ok: false, error: 'E_BAD_MOVE' };
    st.guesses[seat] = { w, ok: norm(w) === norm(st.word) };
    return { ok: true };
  }
  return { ok: false, error: 'E_BAD_ACTION' };
}

export function view(st, seat) {
  const imp = !!st.imp[seat], base = {
    game: 'impostor', you: seat, phase: st.phase, n: st.n, k: st.k, hints: st.hints, start: st.start, end: st.end, order: st.order,
    turn: st.phase === 'clues' ? st.order[st.idx] : null, clues: st.clues, role: imp ? 'imp' : 'crew',
    word: imp ? null : st.word, cat: imp && !st.hints ? null : st.cat, ready: [...st.ready], done: st.done,
  };
  if (st.phase === 'vote') return { ...base, voted: st.votes.map((v) => v != null), mine: st.votes[seat] };
  if (st.phase === 'guess') return { ...base, accused: st.accused, canGuess: st.accused.includes(seat) && !st.guesses[seat], guessed: Object.keys(st.guesses).map(Number) };
  if (st.phase === 'reveal' || st.phase === 'end') {
    return { ...base, word: st.word, cat: st.cat, reveal: { imp: st.imp.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), votes: st.votes, tally: st.tally, accused: st.accused, tie: st.tie, guesses: st.guesses, winner: st.winner, reason: st.reason } };
  }
  return base;
}
export function result(st) {
  const imps = st.imp.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  const winners = [...Array(st.n).keys()].filter((s) => (st.winner === 'imp') === !!st.imp[s]);
  return { winners, winner: st.winner, reason: st.reason, imps, word: st.word };
}
