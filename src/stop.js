// Stop (Adedonha): todos escrevem ao mesmo tempo uma palavra por categoria que comece pela letra sorteada.
// Ronda: fase "write" (60 s; quem preencher tudo pode carregar em STOP e os outros ficam com 6 s) e fase "review"
// (as respostas ficam visiveis; qualquer jogador pode contestar respostas dos outros; se a maioria dos outros humanos contestar, vale 0).
// Pontos por categoria: 10 se a resposta e valida e unica, 5 se outro jogador escreveu o mesmo, 0 se vazia, invalida ou contestada.
export const CATS = ['nome', 'animal', 'cidade', 'fruta', 'objeto', 'cor'];
export const LETTERS = [...'ABCDEFGHIJLMNOPRSTV'];
export const ROUNDS = 5;
const F = (globalThis.process?.env?.FAST ? 1 / 25 : 1) * (Number(globalThis.process?.env?.STOP_SCALE) || 1);   // STOP_SCALE so para testes
export const TIME = { WRITE: Math.max(2500, 60000 * F), GRACE: Math.max(900, 6000 * F), REVIEW: Math.max(1500, 15000 * F) };
export const MAXLEN = 24;

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
export const clean = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\s'-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, MAXLEN);
export const validWord = (s, letter) => { const n = norm(s); return n.length >= 2 && n[0] === letter.toLowerCase(); };

// pontos de uma ronda: answers[seat][cat]; dead = Set("seat:cat") das respostas anuladas por contestacao
export function scoreRound(answers, letter, dead = new Set()) {
  const n = answers.length, pts = answers.map(() => Array(CATS.length).fill(0)), ok = answers.map(() => Array(CATS.length).fill(false));
  for (let c = 0; c < CATS.length; c++) {
    const seen = new Map();
    for (let s = 0; s < n; s++) if (validWord(answers[s][c], letter) && !dead.has(`${s}:${c}`)) { ok[s][c] = true; const k = norm(answers[s][c]); seen.set(k, (seen.get(k) || 0) + 1); }
    for (let s = 0; s < n; s++) if (ok[s][c]) pts[s][c] = seen.get(norm(answers[s][c])) > 1 ? 5 : 10;
  }
  return { pts, ok };
}

/* ---------- dicionario dos bots (palavras comuns em portugues) ---------- */
const D = {
  nome: 'Ana André Afonso Bruno Beatriz Carlos Catarina Carla Daniel Diogo Duarte Eduardo Elisa Filipe Fátima Francisco Gonçalo Graça Hugo Helena Inês Isabel Joana João José Júlia Luís Laura Lucas Marta Miguel Mariana Nuno Nádia Olga Óscar Paulo Pedro Patrícia Rui Rita Rafael Sofia Sérgio Sara Tiago Teresa Tomás Vasco Vera Vítor',
  animal: 'Abelha Águia Aranha Baleia Boi Burro Cabra Cão Cavalo Camelo Dromedário Delfim Doninha Elefante Esquilo Égua Foca Falcão Formiga Gato Girafa Galinha Gaivota Hipopótamo Hiena Iguana Íbis Javali Jacaré Lobo Leão Lagarto Lebre Macaco Mosca Morcego Naja Narval Ovelha Onça Ouriço Pato Porco Papagaio Pombo Raposa Rato Rinoceronte Sapo Serpente Salmão Tigre Tartaruga Touro Tubarão Urso Vaca Veado Vespa',
  cidade: 'Açores Alemanha Angola Aveiro Argentina Braga Brasil Bragança Beja Coimbra Cascais Chaves Dinamarca Dubai Elvas Espanha Évora Estoril França Faro Funchal Fátima Guimarães Grécia Guarda Holanda Havai Itália Irlanda Índia Japão Jamaica Lisboa Lagos Leiria Madrid Madeira Moçambique Nazaré Noruega Nova-Iorque Odivelas Óbidos Porto Paris Portimão Peniche Roma Rússia Setúbal Sintra Suécia Santarém Tavira Tomar Tóquio Viseu Viana Valência Vila-Real',
  fruta: 'Abacate Ameixa Ananás Amora Banana Bolota Cereja Caju Clementina Coco Damasco Dióspiro Figo Framboesa Goiaba Groselha Jaca Kiwi Laranja Limão Lima Maçã Manga Melão Melancia Morango Nêspera Nectarina Pera Pêssego Papaia Romã Tâmara Tangerina Toranja Uva Vinagreira',
  objeto: 'Abajur Agenda Almofada Balde Bola Caneta Cadeira Candeeiro Chave Colher Copo Cesto Dado Despertador Elástico Espelho Envelope Faca Frigorífico Garfo Garrafa Guarda-chuva Heliporto Impressora Interruptor Jarra Janela Lápis Livro Lanterna Mesa Mochila Martelo Nó Notebook Óculos Pente Prato Panela Porta Relógio Régua Rádio Sofá Sapato Tesoura Telefone Tapete Vassoura Vela Vaso',
  cor: 'Azul Amarelo Alaranjado Bege Branco Bordô Castanho Cinzento Carmim Dourado Esmeralda Escarlate Fúcsia Grená Índigo Laranja Lilás Magenta Marfim Negro Ocre Preto Prata Púrpura Rosa Roxo Salmão Turquesa Verde Vermelho Violeta',
};
const DICT = Object.fromEntries(Object.entries(D).map(([cat, list]) => {
  const by = {}; for (const w of list.split(' ')) (by[norm(w)[0]] ||= []).push(w.replace(/-/g, '-'));
  return [cat, by];
}));

export function newStop(n, rng, opts = {}) {
  const pool = LETTERS.slice(), letters = [];
  while (letters.length < ROUNDS) letters.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  const st = { game: 'stop', n, rounds: ROUNDS, round: 0, letters, phase: 'write', start: 0, end: 0, stopper: null, ans: [], review: null, totals: Array(n).fill(0), history: [], done: false, plans: [], level: opts.level || 'normal', isBot: opts.isBot || (() => false), contests: new Map(), rngf: rng, deckLog: [] };
  return st;
}

function beginRound(st, now) {
  st.phase = 'write'; st.start = now; st.end = now + TIME.WRITE; st.stopper = null; st.review = null; st.contests = new Map();
  st.ans = Array.from({ length: st.n }, () => Array(CATS.length).fill(''));
  const lv = st.level, p = lv === 'easy' ? 0.5 : lv === 'hard' ? 0.95 : 0.75, [lo, hi] = lv === 'easy' ? [30, 52] : lv === 'hard' ? [10, 26] : [18, 40];
  const letter = st.letters[st.round].toLowerCase(), r = st.rngf;
  st.plans = Array.from({ length: st.n }, (_, s) => {
    if (!st.isBot(s)) return null;
    const words = CATS.map((c) => { const l = DICT[c][letter] || []; return l.length && r() < p ? l[Math.floor(r() * l.length)] : ''; });
    const times = words.map((w) => now + (lo + r() * (hi - lo)) * 1000 * (TIME.WRITE / 60000));
    return { words, times, stops: r() < 0.55 };
  });
}
export function start(st, now = Date.now()) { beginRound(st, now); return st; }

function toReview(st, now) {
  const letter = st.letters[st.round];
  const sc = scoreRound(st.ans, letter);
  st.phase = 'review'; st.start = now; st.end = now + TIME.REVIEW;
  st.review = { letter, answers: st.ans.map((a) => a.slice()), pts: sc.pts, ok: sc.ok };
}
function voters(st, seat) { return Array.from({ length: st.n }, (_, s) => s).filter((s) => s !== seat && !st.isBot(s)); }
export const needVotes = (st, seat) => { const v = voters(st, seat).length; return v ? Math.floor(v / 2) + 1 : Infinity; };
function deadSet(st) { const d = new Set(); for (const [k, set] of st.contests) { const [s] = k.split(':').map(Number); if (set.size >= needVotes(st, s)) d.add(k); } return d; }
function endReview(st, now) {
  const dead = deadSet(st), sc = scoreRound(st.ans, st.letters[st.round], dead);
  const round = sc.pts.map((p) => p.reduce((a, b) => a + b, 0));
  round.forEach((v, s) => (st.totals[s] += v));
  st.history.push({ letter: st.letters[st.round], answers: st.ans.map((a) => a.slice()), pts: sc.pts, round, dead: [...dead] });
  st.round++;
  if (st.round >= st.rounds) { st.done = true; st.phase = 'end'; return; }
  beginRound(st, now);
}

// avanca o relogio (chamado de segundo a segundo pela sala)
export function tick(st, now = Date.now()) {
  if (st.done) return;
  if (!st.start) beginRound(st, now);
  if (st.phase === 'write') {
    st.plans.forEach((pl, s) => { if (!pl) return; pl.words.forEach((w, c) => { if (w && !st.ans[s][c] && now >= pl.times[c]) st.ans[s][c] = w; }); });
    if (!st.stopper && st.stopper !== 0) {
      const letter = st.letters[st.round];
      for (let s = 0; s < st.n; s++) { const pl = st.plans[s]; if (pl && pl.stops && st.ans[s].every((a) => validWord(a, letter)) && now >= Math.max(...pl.times)) { st.stopper = s; st.end = Math.min(st.end, now + TIME.GRACE); break; } }
    }
    if (now >= st.end) toReview(st, now);
  } else if (st.phase === 'review' && now >= st.end) endReview(st, now);
}

export function act(st, seat, a, now = Date.now()) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (!st.start) beginRound(st, now);
  if (a?.t === 'fillall') {
    if (st.phase !== 'write' || now >= st.end) return { ok: false, error: 'E_CANT_PLAY' };
    if (!Array.isArray(a.a) || a.a.length !== CATS.length) return { ok: false, error: 'E_BAD_ACTION' };
    st.ans[seat] = a.a.map((x) => clean(x));
    return { ok: true };
  }
  if (a?.t === 'stop') {
    if (st.phase !== 'write' || now >= st.end) return { ok: false, error: 'E_CANT_PLAY' };
    if (st.stopper != null) return { ok: false, error: 'E_CANT_PLAY' };
    if (Array.isArray(a.a) && a.a.length === CATS.length) st.ans[seat] = a.a.map((x) => clean(x));
    const letter = st.letters[st.round];
    if (!st.ans[seat].every((x) => validWord(x, letter))) return { ok: false, error: 'E_BAD_MOVE' };
    st.stopper = seat; st.end = Math.min(st.end, now + TIME.GRACE);
    return { ok: true };
  }
  if (a?.t === 'contest') {
    if (st.phase !== 'review' || now >= st.end) return { ok: false, error: 'E_CANT_PLAY' };
    const s = a.seat, c = a.cat;
    if (!Number.isInteger(s) || !Number.isInteger(c) || s < 0 || s >= st.n || c < 0 || c >= CATS.length || s === seat) return { ok: false, error: 'E_BAD_ACTION' };
    if (!st.review.answers[s][c]) return { ok: false, error: 'E_BAD_MOVE' };
    const k = `${s}:${c}`, set = st.contests.get(k) || new Set();
    set.has(seat) ? set.delete(seat) : set.add(seat); st.contests.set(k, set);
    return { ok: true };
  }
  return { ok: false, error: 'E_BAD_ACTION' };
}

export function view(st, seat) {
  const base = { game: 'stop', you: seat, phase: st.phase, round: Math.min(st.round + 1, st.rounds), rounds: st.rounds, letter: st.letters[Math.min(st.round, st.rounds - 1)], cats: CATS, totals: st.totals, start: st.start, end: st.end, stopper: st.stopper, done: st.done };
  if (st.phase === 'write') return { ...base, mine: st.ans[seat] || Array(CATS.length).fill(''), filled: st.ans.map((a) => a.filter((x) => validWord(x, st.letters[st.round])).length) };
  if (st.phase === 'review') {
    const dead = deadSet(st), live = scoreRound(st.ans, st.letters[st.round], dead);
    const votes = st.review.answers.map((row, s) => row.map((_, c) => { const set = st.contests.get(`${s}:${c}`); return { n: set ? set.size : 0, me: !!set?.has(seat), need: Number.isFinite(needVotes(st, s)) ? needVotes(st, s) : 0 }; }));
    return { ...base, answers: st.review.answers, pts: live.pts, votes, roundPts: live.pts.map((p) => p.reduce((a, b) => a + b, 0)) };
  }
  return { ...base, history: st.history.map((h) => ({ letter: h.letter, round: h.round })) };
}
export const result = (st) => { const top = Math.max(...st.totals); return { winners: st.totals.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0), top }; };
