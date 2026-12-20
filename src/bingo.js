import { shuffle } from './rng.js';

// Bingo de 90 bolas (estilo portugues): cartao 3 linhas x 9 colunas, 15 numeros, 5 por linha.
export function genCard(rng) {
  for (;;) {
    const counts = Array(9).fill(1);
    let extra = 6;
    while (extra > 0) { const c = Math.floor(rng() * 9); if (counts[c] < 3) { counts[c]++; extra--; } }
    const rowsUsed = [0, 0, 0];
    const grid = [Array(9).fill(0), Array(9).fill(0), Array(9).fill(0)];
    let ok = true;
    for (let c = 0; c < 9 && ok; c++) {
      const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
      const pool = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), rng).slice(0, counts[c]).sort((a, b) => a - b);
      const rows = shuffle([0, 1, 2], rng).slice(0, counts[c]).sort((a, b) => a - b);
      rows.forEach((r, i) => { grid[r][c] = pool[i]; rowsUsed[r]++; });
      if (rowsUsed.some((x) => x > 5)) ok = false;
    }
    if (ok && rowsUsed.every((x) => x === 5)) return grid;
  }
}

export function newBingo(players, rng) {
  return {
    game: 'bingo', n: players,
    cards: Array.from({ length: players }, () => genCard(rng)),
    order: shuffle(Array.from({ length: 90 }, (_, i) => i + 1), rng),
    drawn: [], lineWinners: null, bingoWinners: null, done: false,
  };
}

const marked = (st) => new Set(st.drawn);

export function draw(st) {
  if (st.done) return null;
  const ball = st.order[st.drawn.length];
  st.drawn.push(ball);
  const m = marked(st);
  const rowDone = (card) => card.some((row) => row.filter((x) => x).every((x) => m.has(x)));
  if (!st.lineWinners) {
    const w = st.cards.map((c, i) => (rowDone(c) ? i : -1)).filter((i) => i >= 0);
    if (w.length) st.lineWinners = w;
  }
  const full = st.cards.map((c, i) => (c.flat().filter((x) => x).every((x) => m.has(x)) ? i : -1)).filter((i) => i >= 0);
  if (full.length) { st.bingoWinners = full; st.done = true; }
  return ball;
}
