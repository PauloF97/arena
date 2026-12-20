import { shuffle } from './rng.js';

// Domino duplo-6 (28 pecas), 4 jogadores em duplas (0+2 contra 1+3), uma ronda.
// Abre quem tiver a maior dobra. Ganha a dupla de quem ficar sem pecas; se o jogo fechar,
// ganha a dupla com menos pontos nas pecas que sobram (igual = empate, entradas devolvidas).
export const team = (seat) => seat % 2;
export const tiles = () => { const t = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push(`${a}-${b}`); return t; };
export const pair = (id) => id.split('-').map(Number);
export const pips = (id) => { const [a, b] = pair(id); return a + b; };
const sortHand = (h) => h.slice().sort((x, y) => pips(y) - pips(x) || x.localeCompare(y));

export function newDomino(rng) {
  const d = shuffle(tiles(), rng);
  const hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 7, i * 7 + 7)));
  let start = '0-0', turn = 0;
  for (let v = 6; v >= 0; v--) { const id = `${v}-${v}`; const s = hands.findIndex((h) => h.includes(id)); if (s >= 0) { start = id; turn = s; break; } }
  return { game: 'domino', n: 4, hands, board: [], turn, start, passes: 0, done: false, winnerSeat: null, blocked: false, deckLog: [d], dealer: (turn + 3) % 4 };
}

export const ends = (st) => (st.board.length ? [st.board[0].l, st.board[st.board.length - 1].r] : null);

// jogadas legais: [{tile, end:'L'|'R'}]
export function moves(st, seat) {
  const hand = st.hands[seat], out = [];
  if (!st.board.length) return hand.includes(st.start) ? [{ tile: st.start, end: 'R' }] : [];
  const [l, r] = ends(st);
  for (const id of hand) {
    const [a, b] = pair(id);
    if (a === l || b === l) out.push({ tile: id, end: 'L' });
    if (a === r || b === r) out.push({ tile: id, end: 'R' });
  }
  return out;
}

function finish(st) {
  st.done = true;
}

export function play(st, seat, act) {
  if (st.done) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  const legal = moves(st, seat);
  if (act.t === 'pass') {
    if (legal.length) return { ok: false, error: 'E_MUST_PLAY' };
    st.passes++;
    if (st.passes >= 4) { st.blocked = true; finish(st); } else st.turn = (st.turn + 1) % 4;
    return { ok: true };
  }
  if (act.t !== 'play' || typeof act.tile !== 'string') return { ok: false, error: 'E_BAD_ACTION' };
  if (!st.hands[seat].includes(act.tile)) return { ok: false, error: 'E_BAD_CARD' };
  const end = act.end === 'L' ? 'L' : 'R';
  if (!legal.some((m) => m.tile === act.tile && m.end === end)) return { ok: false, error: 'E_BAD_MOVE' };
  const [a, b] = pair(act.tile);
  if (!st.board.length) st.board.push({ id: act.tile, l: a, r: b });
  else if (end === 'L') { const l = st.board[0].l; st.board.unshift(b === l ? { id: act.tile, l: a, r: b } : { id: act.tile, l: b, r: a }); }
  else { const r = st.board[st.board.length - 1].r; st.board.push(a === r ? { id: act.tile, l: a, r: b } : { id: act.tile, l: b, r: a }); }
  st.hands[seat] = st.hands[seat].filter((x) => x !== act.tile);
  st.passes = 0;
  if (!st.hands[seat].length) { st.winnerSeat = seat; finish(st); } else st.turn = (st.turn + 1) % 4;
  return { ok: true };
}

export function result(st) {
  const sum = [0, 1].map((tm) => [0, 1, 2, 3].filter((s) => team(s) === tm).reduce((n, s) => n + st.hands[s].reduce((m, id) => m + pips(id), 0), 0));
  if (st.winnerSeat != null) return { winnerTeam: team(st.winnerSeat), pips: sum, blocked: false };
  if (sum[0] === sum[1]) return { winnerTeam: null, pips: sum, blocked: true };
  return { winnerTeam: sum[0] < sum[1] ? 0 : 1, pips: sum, blocked: true };
}
