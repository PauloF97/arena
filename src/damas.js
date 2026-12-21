// Damas portuguesas: 8x8, casas escuras, 12 pecas cada.
// Captura obrigatoria (lei da maioria: tem de se tirar o maior numero de pecas), pecas comuns so capturam para a frente (so a dama captura para tras),
// a dama anda e captura a qualquer distancia. Uma peca so vira dama se a jogada terminar na ultima linha.
// seat 0 = brancas (em baixo, jogam primeiro, sobem); seat 1 = vermelhas.
export const NOCAP_DRAW = 40;     // 20 jogadas de cada lado so com damas e sem capturas -> empate
export const MAX_PLIES = 240;
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const isDark = (i) => (((i >> 3) + (i & 7)) & 1) === 1;
const own = (p, side) => p && (side === 0 ? p === 'w' || p === 'W' : p === 'r' || p === 'R');
const king = (p) => p === 'W' || p === 'R';

export function newDamas() {
  const b = Array(64).fill(null);
  for (let i = 0; i < 64; i++) if (isDark(i)) { const r = i >> 3; if (r < 3) b[i] = 'r'; else if (r > 4) b[i] = 'w'; }
  return { game: 'damas', n: 2, board: b, turn: 0, plies: 0, quiet: 0, done: false, winner: null, draw: false, last: null, deckLog: [] };
}

// sequencias de captura a partir de from. Cada resultado: { from, path:[casas], caps:[casas capturadas] }
function captures(board, from, side) {
  const p = board[from], out = [];
  const b = board.slice(); b[from] = null;               // a peca que se move deixa a casa de origem livre
  const dead = new Set();
  const go = (sq, path, caps) => {
    let any = false;
    const r0 = sq >> 3, c0 = sq & 7;
    for (const [dr, dc] of DIRS) {
      if (!king(p) && dr !== (side === 0 ? -1 : 1)) continue;   // peca comum nao captura para tras
      let r = r0 + dr, c = c0 + dc;
      if (king(p)) { while (inb(r, c) && !b[r * 8 + c]) { r += dr; c += dc; } }
      if (!inb(r, c)) continue;
      const vi = r * 8 + c, v = b[vi];
      if (!v || own(v, side) || dead.has(vi)) continue;
      let lr = r + dr, lc = c + dc;
      while (inb(lr, lc) && !b[lr * 8 + lc]) {
        any = true; dead.add(vi);
        go(lr * 8 + lc, [...path, lr * 8 + lc], [...caps, vi]);
        dead.delete(vi);
        if (!king(p)) break;
        lr += dr; lc += dc;
      }
    }
    if (!any && caps.length) out.push({ from, path, caps });
  };
  // as pecas capturadas ficam no tabuleiro ate ao fim da jogada (bloqueiam e nao se saltam duas vezes)
  go(from, [], []);
  return out;
}

function simple(board, from, side) {
  const p = board[from], out = [], r0 = from >> 3, c0 = from & 7;
  for (const [dr, dc] of DIRS) {
    if (!king(p) && dr !== (side === 0 ? -1 : 1)) continue;
    let r = r0 + dr, c = c0 + dc;
    while (inb(r, c) && !board[r * 8 + c]) {
      out.push({ from, path: [r * 8 + c], caps: [] });
      if (!king(p)) break;
      r += dr; c += dc;
    }
  }
  return out;
}

export function legalMoves(board, side) {
  let caps = [];
  for (let i = 0; i < 64; i++) if (own(board[i], side)) caps = caps.concat(captures(board, i, side));
  if (caps.length) { const m = Math.max(...caps.map((x) => x.caps.length)); return caps.filter((x) => x.caps.length === m); }
  let out = [];
  for (let i = 0; i < 64; i++) if (own(board[i], side)) out = out.concat(simple(board, i, side));
  return out;
}

export const moves = (st, seat) => (st.done || st.turn !== seat ? [] : legalMoves(st.board, seat));

export function applyMove(board, m, side) {
  const b = board.slice(), p = b[m.from], to = m.path[m.path.length - 1];
  b[m.from] = null; m.caps.forEach((i) => (b[i] = null));
  const lastRow = side === 0 ? 0 : 7;
  b[to] = !king(p) && (to >> 3) === lastRow ? (side === 0 ? 'W' : 'R') : p;
  return b;
}

export function play(st, seat, a) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (a?.t !== 'move' || !Number.isInteger(a.from) || !Number.isInteger(a.to)) return { ok: false, error: 'E_BAD_ACTION' };
  const ms = legalMoves(st.board, seat).filter((m) => m.from === a.from && m.path[m.path.length - 1] === a.to);
  if (!ms.length) return { ok: false, error: 'E_BAD_MOVE' };
  const m = ms[0], wasMan = !king(st.board[m.from]);
  st.board = applyMove(st.board, m, seat);
  st.last = { from: m.from, to: m.path[m.path.length - 1], caps: m.caps };
  st.plies++;
  st.quiet = m.caps.length || wasMan ? 0 : st.quiet + 1;
  st.turn = 1 - seat;
  const next = legalMoves(st.board, st.turn);
  if (!next.length) { st.done = true; st.winner = seat; }
  else if (st.quiet >= NOCAP_DRAW || st.plies >= MAX_PLIES) { st.done = true; st.draw = true; }
  return { ok: true };
}

export const count = (board, side) => board.filter((p) => own(p, side)).length;
export const result = (st) => ({ winnerSeat: st.draw ? null : st.winner, draw: st.draw });

/* ---------- bot: minimax com poda alfa-beta ---------- */
function evalBoard(board, side) {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i]; if (!p) continue;
    const mine = own(p, side), r = i >> 3;
    let v = king(p) ? 3 : 1;
    if (!king(p)) { const adv = p === 'w' ? 7 - r : r; v += adv * 0.05; if (adv === 0) v += 0.15; }
    s += mine ? v : -v;
  }
  return s;
}
function search(board, side, me, depth, alpha, beta) {
  const ms = legalMoves(board, side);
  if (!ms.length) return side === me ? -100 - depth : 100 + depth;
  if (depth === 0) return evalBoard(board, me);
  if (side === me) {
    let best = -Infinity;
    for (const m of ms) { best = Math.max(best, search(applyMove(board, m, side), 1 - side, me, depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (alpha >= beta) break; }
    return best;
  }
  let best = Infinity;
  for (const m of ms) { best = Math.min(best, search(applyMove(board, m, side), 1 - side, me, depth - 1, alpha, beta)); beta = Math.min(beta, best); if (alpha >= beta) break; }
  return best;
}
export function damasBot(st, seat, depth = 3) {
  const ms = legalMoves(st.board, seat);
  let best = null, bv = -Infinity;
  const shuffled = ms.map((m) => [Math.random(), m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const m of shuffled) {
    const v = search(applyMove(st.board, m, seat), 1 - seat, seat, depth - 1, -Infinity, Infinity);
    if (v > bv) { bv = v; best = m; }
  }
  return { t: 'move', from: best.from, to: best.path[best.path.length - 1] };
}
