import { suitOf, rankOf, strength, pointsOf, beats, trickWinnerPlay } from './cards.js';
import { legal as suecaLegal } from './sueca.js';
import { legal as sdLegal, validBids } from './subedesce.js';
import { legal as biscaLegal } from './bisca.js';
import { moves as dominoMoves, pair as dpair, pips as dpips } from './domino.js';
import { legal as copasLegal, penalty } from './copas.js';

const lowest = (cs) => cs.slice().sort((a, b) => pointsOf(a) - pointsOf(b) || strength(a) - strength(b))[0];
const highestPts = (cs) => cs.slice().sort((a, b) => pointsOf(b) - pointsOf(a) || strength(b) - strength(a))[0];
const highest = (cs) => cs.slice().sort((a, b) => strength(b) - strength(a))[0];

export function suecaBot(st, seat, legalFn = suecaLegal) {
  const legal = legalFn(st, seat);
  if (legal.length === 1) return legal[0];
  const trump = st.trump;
  if (!st.trick.length) {
    const nonTrump = legal.filter((c) => suitOf(c) !== trump);
    const aces = nonTrump.filter((c) => rankOf(c) === 'A');
    if (aces.length) return aces[0];
    return lowest(nonTrump.length ? nonTrump : legal);
  }
  const led = suitOf(st.trick[0].card);
  const cur = trickWinnerPlay(st.trick, trump);
  const mate = cur.seat % 2 === seat % 2;
  if (mate) return st.trick.length === 3 ? highestPts(legal) : lowest(legal);
  const winning = legal.filter((c) => beats(c, cur.card, led, trump));
  if (winning.length) return winning.slice().sort((a, b) => strength(a) - strength(b))[0];
  return lowest(legal);
}

export function sdBid(st, seat) {
  let est = 0;
  for (const c of st.hands[seat]) {
    const r = rankOf(c);
    if (suitOf(c) === st.trump) est += { A: 1, 7: 0.85, K: 0.65, J: 0.5, Q: 0.4 }[r] ?? 0.25;
    else est += { A: 0.7, 7: 0.3, K: 0.15 }[r] ?? 0;
  }
  const target = Math.max(0, Math.min(st.size, Math.round(est)));
  const valid = validBids(st, seat);
  return valid.slice().sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
}

export function sdPlay(st, seat) {
  const legal = sdLegal(st, seat);
  if (legal.length === 1) return legal[0];
  const need = st.bids[seat] - st.tricksWon[seat];
  const trump = st.trump;
  if (!st.trick.length) {
    return need > 0 ? highest(legal.filter((c) => suitOf(c) !== trump).length ? legal.filter((c) => suitOf(c) !== trump) : legal)
      : lowest(legal.filter((c) => suitOf(c) !== trump).length ? legal.filter((c) => suitOf(c) !== trump) : legal);
  }
  const led = suitOf(st.trick[0].card);
  const cur = trickWinnerPlay(st.trick, trump);
  const winning = legal.filter((c) => beats(c, cur.card, led, trump));
  if (need > 0) {
    if (winning.length) return winning.slice().sort((a, b) => strength(a) - strength(b))[0];
    return lowest(legal);
  }
  const losing = legal.filter((c) => !winning.includes(c));
  if (losing.length) return highest(losing);
  return lowest(legal);
}

export const biscaBot = (st, seat) => suecaBot(st, seat, biscaLegal);

// Copas: fugir aos pontos. Seguir com a carta mais alta que ainda perde; sem naipe, despejar a Dama de espadas e as copas.
export function copasBot(st, seat) {
  const legal = copasLegal(st, seat);
  if (legal.length === 1) return legal[0];
  const lowestS = (cs) => cs.slice().sort((a, b) => strength(a) - strength(b))[0];
  const highestS = (cs) => cs.slice().sort((a, b) => strength(b) - strength(a))[0];
  if (!st.trick.length) {
    const safe = legal.filter((c) => penalty(c) === 0 && c !== 'AS' && c !== 'KS');
    return lowestS(safe.length ? safe : legal);
  }
  const led = suitOf(st.trick[0].card);
  const following = legal.filter((c) => suitOf(c) === led);
  const top = Math.max(...st.trick.filter((p) => suitOf(p.card) === led).map((p) => strength(p.card)));
  if (following.length) {
    const ducks = following.filter((c) => strength(c) < top);
    if (ducks.length) return highestS(ducks);
    const pts = st.trick.reduce((s, p) => s + penalty(p.card), 0);
    if (st.trick.length === 3 && pts === 0) return highestS(following.filter((c) => c !== 'QS').length ? following.filter((c) => c !== 'QS') : following);
    return lowestS(following);
  }
  if (legal.includes('QS')) return 'QS';
  const hearts = legal.filter((c) => suitOf(c) === 'H');
  if (hearts.length) return highestS(hearts);
  return highestS(legal);
}

// Domino: joga a peca mais pesada que mantem variedade de pontas; passa quando nao pode jogar.
export function dominoBot(st, seat) {
  const mv = dominoMoves(st, seat);
  if (!mv.length) return { t: 'pass' };
  const hand = st.hands[seat];
  const score = (m) => {
    const [a, b] = dpair(m.tile);
    const [l, r] = st.board.length ? [st.board[0].l, st.board[st.board.length - 1].r] : [a, b];
    const open = m.end === 'L' ? (a === l ? b : a) : (a === r ? b : a);
    const keep = hand.filter((x) => x !== m.tile && dpair(x).includes(open)).length;     // fica uma ponta que eu sei jogar
    return dpips(m.tile) + keep * 3 + (a === b ? 4 : 0);
  };
  const best = mv.slice().sort((x, y) => score(y) - score(x))[0];
  return { t: 'play', tile: best.tile, end: best.end };
}
