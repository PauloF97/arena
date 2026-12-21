// Moinho (Nine Men's Morris): 24 pontos em 3 quadrados concentricos, 9 pecas cada.
// Fase 1: colocam-se as pecas, uma por jogada. Fase 2: movem-se para um ponto vizinho livre. Com 3 pecas, "voam" para qualquer ponto livre.
// Quem fecha um moinho (3 em linha) retira uma peca do adversario que nao esteja num moinho (a menos que todas estejam).
// Perde quem ficar com menos de 3 pecas ou sem jogadas. 60 jogadas sem capturas na fase 2 (ou 300 no total) = empate.
// Ponto p = anel*8 + k, anel 0 = exterior; k: 0 canto sup-esq, 1 meio sup, 2 canto sup-dir, 3 meio dir, 4 canto inf-dir, 5 meio inf, 6 canto inf-esq, 7 meio esq.
// seat 0 = brancas (comecam), seat 1 = pretas.
export const NOCAP_DRAW = 60;
export const MAX_PLIES = 300;
export const MILLS = [];
for (let r = 0; r < 3; r++) for (const k of [0, 2, 4, 6]) MILLS.push([r * 8 + k, r * 8 + ((k + 1) % 8), r * 8 + ((k + 2) % 8)]);
for (const k of [1, 3, 5, 7]) MILLS.push([k, 8 + k, 16 + k]);
export const ADJ = Array.from({ length: 24 }, (_, p) => {
  const r = p >> 3, k = p & 7, out = [r * 8 + ((k + 1) % 8), r * 8 + ((k + 7) % 8)];
  if (k % 2 === 1) { if (r > 0) out.push((r - 1) * 8 + k); if (r < 2) out.push((r + 1) * 8 + k); }
  return out;
});

export function newMoinho() {
  return { game: 'moinho', n: 2, board: Array(24).fill(null), hand: [9, 9], turn: 0, rem: false, plies: 0, quiet: 0, done: false, winner: null, draw: false, last: null, deckLog: [] };
}
export const onBoard = (b, s) => b.filter((v) => v === s).length;
export const inMill = (b, p) => MILLS.some((m) => m.includes(p) && m.every((i) => b[i] === b[p]));
const total = (st, s) => st.hand[s] + onBoard(st.board, s);

export function actions(st) {
  const s = st.turn, b = st.board, out = [];
  if (st.rem) {
    const opp = b.map((v, i) => (v === 1 - s ? i : -1)).filter((i) => i >= 0);
    const free = opp.filter((i) => !inMill(b, i)), pool = free.length ? free : opp;
    return pool.map((at) => ({ t: 'remove', at }));
  }
  const empties = b.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (st.hand[s] > 0) return empties.map((to) => ({ t: 'place', to }));
  const mine = b.map((v, i) => (v === s ? i : -1)).filter((i) => i >= 0), fly = mine.length === 3;
  for (const from of mine) for (const to of fly ? empties : ADJ[from].filter((x) => b[x] === null)) out.push({ t: 'move', from, to });
  return out;
}
export const moves = (st, seat) => (st.done || st.turn !== seat ? [] : actions(st));

const clone = (st) => ({ ...st, board: st.board.slice(), hand: st.hand.slice() });
function endTurn(st) {
  const prev = st.turn; st.turn = 1 - prev; st.plies++;
  if (total(st, st.turn) < 3) { st.done = true; st.winner = prev; return; }
  if (!actions(st).length) { st.done = true; st.winner = prev; return; }      // sem jogadas: perde
  if (st.plies >= MAX_PLIES || st.quiet >= NOCAP_DRAW) { st.done = true; st.draw = true; }
}
export function apply(st, a) {                 // sem validar: usado pelo bot e por play() depois de validar
  const s = st.turn;
  if (a.t === 'remove') { st.board[a.at] = null; st.quiet = 0; st.last = { ...(st.last || {}), removed: a.at, by: s }; st.rem = false; endTurn(st); return; }
  let to;
  if (a.t === 'place') { to = a.to; st.hand[s]--; st.board[to] = s; st.last = { to, by: s }; if (st.hand[0] + st.hand[1] > 0) st.quiet = 0; else st.quiet++; }
  else { to = a.to; st.board[a.from] = null; st.board[to] = s; st.last = { from: a.from, to, by: s }; st.quiet++; }
  if (inMill(st.board, to)) {
    const opp = st.board.some((v, i) => v === 1 - s && i >= 0);
    if (opp) { st.rem = true; return; }
  }
  endTurn(st);
}

export function play(st, seat, a) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (!a || !['place', 'move', 'remove'].includes(a.t)) return { ok: false, error: 'E_BAD_ACTION' };
  const ints = a.t === 'move' ? [a.from, a.to] : a.t === 'place' ? [a.to] : [a.at];
  if (!ints.every((x) => Number.isInteger(x) && x >= 0 && x < 24)) return { ok: false, error: 'E_BAD_ACTION' };
  const ok = actions(st).find((x) => x.t === a.t && x.from === (a.t === 'move' ? a.from : undefined) && x.to === (a.t === 'remove' ? undefined : a.to) && x.at === (a.t === 'remove' ? a.at : undefined));
  if (!ok) return { ok: false, error: 'E_BAD_MOVE' };
  apply(st, ok);
  return { ok: true };
}
export const count = (st, s) => total(st, s);
export const result = (st) => ({ winnerSeat: st.draw ? null : st.winner, draw: st.draw });

/* ---------- bot: minimax com poda alfa-beta ---------- */
function mobility(st, s) { const c = { ...st, turn: s, rem: false }; return actions(c).length; }
function evalSt(st, me) {
  if (st.done) return st.draw ? 0 : st.winner === me ? 1000 : -1000;
  const o = 1 - me, b = st.board;
  const mills = (s) => MILLS.filter((m) => m.every((i) => b[i] === s)).length;
  const two = (s) => MILLS.filter((m) => m.filter((i) => b[i] === s).length === 2 && m.some((i) => b[i] === null)).length;
  return (total(st, me) - total(st, o)) * 12 + (mills(me) - mills(o)) * 4 + (two(me) - two(o)) * 2 + (st.hand[0] + st.hand[1] > 0 ? 0 : (mobility(st, me) - mobility(st, o)) * 0.5);
}
function search(st, me, depth, alpha, beta) {
  if (st.done || depth === 0) return evalSt(st, me) + (st.done ? depth * (st.winner === me ? 1 : -1) : 0);
  const acts = actions(st);
  if (st.turn === me) {
    let best = -Infinity;
    for (const a of acts) { const c = clone(st); apply(c, a); best = Math.max(best, search(c, me, depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (alpha >= beta) break; }
    return best;
  }
  let best = Infinity;
  for (const a of acts) { const c = clone(st); apply(c, a); best = Math.min(best, search(c, me, depth - 1, alpha, beta)); beta = Math.min(beta, best); if (alpha >= beta) break; }
  return best;
}
export function moinhoBot(st, seat, depth = 2) {
  const acts = actions(st).map((a) => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  let best = acts[0], bv = -Infinity;
  for (const a of acts) { const c = clone(st); apply(c, a); const v = search(c, seat, depth - 1, -Infinity, Infinity); if (v > bv) { bv = v; best = a; } }
  return best;
}
