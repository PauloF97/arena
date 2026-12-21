// Jogo do Galo ao melhor de 3: 3x3, ganha quem fizer 2 rondas. Quem comeca alterna de ronda para ronda.
// Rondas empatadas repetem-se; ao fim de 5 rondas sem vencedor o jogo termina empatado.
// seat 0 = X (comeca a ronda 1), seat 1 = O.
export const MAX_ROUNDS = 5;
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function newGalo() {
  return { game: 'galo', n: 2, board: Array(9).fill(null), turn: 0, starter: 0, round: 1, wins: [0, 0], done: false, winner: null, draw: false, last: null, prev: null, deckLog: [] };
}
export const lineOf = (b) => LINES.find(([x, y, z]) => b[x] !== null && b[x] === b[y] && b[y] === b[z]) ?? null;
export const empty = (b) => b.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
export const moves = (st, seat) => (st.done || st.turn !== seat ? [] : empty(st.board));

export function play(st, seat, a) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (a?.t !== 'place' || !Number.isInteger(a.i) || a.i < 0 || a.i > 8) return { ok: false, error: 'E_BAD_ACTION' };
  if (st.board[a.i] !== null) return { ok: false, error: 'E_BAD_MOVE' };
  st.board[a.i] = seat; st.last = { i: a.i, seat };
  const line = lineOf(st.board);
  if (!line && empty(st.board).length) { st.turn = 1 - seat; return { ok: true }; }
  // fim da ronda
  st.prev = { board: st.board.slice(), line, winner: line ? seat : null, round: st.round };
  if (line) st.wins[seat]++;
  if (st.wins[seat] >= 2) { st.done = true; st.winner = seat; return { ok: true }; }
  if (st.round >= MAX_ROUNDS) { st.done = true; if (st.wins[0] !== st.wins[1]) st.winner = st.wins[0] > st.wins[1] ? 0 : 1; else st.draw = true; return { ok: true }; }
  st.round++; st.starter = 1 - st.starter; st.turn = st.starter; st.board = Array(9).fill(null); st.last = null;
  return { ok: true };
}
export const result = (st) => ({ winnerSeat: st.draw ? null : st.winner, draw: st.draw });

/* ---------- bot ---------- */
const memo = new Map();
function best(board, side, me) {
  const key = board.map((x) => (x === null ? '-' : x)).join('') + side + me, hit = memo.get(key); if (hit) return hit;
  const r = best0(board, side, me); memo.set(key, r); return r;
}
function best0(board, side, me) {            // minimax exaustivo (3x3): +1 ganha, -1 perde, 0 empata; devolve valor e jogada
  const l = lineOf(board);
  if (l) return { v: board[l[0]] === me ? 1 : -1 };
  const free = empty(board); if (!free.length) return { v: 0 };
  let bv = side === me ? -2 : 2, bm = free[0];
  for (const i of free) {
    board[i] = side; const { v } = best(board, 1 - side, me); board[i] = null;
    if (side === me ? v > bv : v < bv) { bv = v; bm = i; }
  }
  return { v: bv, m: bm };
}
export function galoBot(st, seat, level = 2) {
  const free = empty(st.board);
  const rnd = () => free[Math.floor(Math.random() * free.length)];
  const err = level <= 1 ? 0.6 : level === 2 ? 0.2 : 0;
  if (Math.random() < err) return { t: 'place', i: rnd() };
  const b = st.board.slice();
  const opts = free.map((i) => { b[i] = seat; const v = best(b, 1 - seat, seat).v; b[i] = null; return [i, v]; });
  const top = Math.max(...opts.map((x) => x[1]));
  const ties = opts.filter((x) => x[1] === top).map((x) => x[0]);
  return { t: 'place', i: ties[Math.floor(Math.random() * ties.length)] };
}
