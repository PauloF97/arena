import { suitOf, rankOf, strength, pointsOf, beats, trickWinnerPlay } from './cards.js';
import { legal as suecaLegal } from './sueca.js';
import { legal as sdLegal, validBids } from './subedesce.js';

const lowest = (cs) => cs.slice().sort((a, b) => pointsOf(a) - pointsOf(b) || strength(a) - strength(b))[0];
const highestPts = (cs) => cs.slice().sort((a, b) => pointsOf(b) - pointsOf(a) || strength(b) - strength(a))[0];
const highest = (cs) => cs.slice().sort((a, b) => strength(b) - strength(a))[0];

export function suecaBot(st, seat) {
  const legal = suecaLegal(st, seat);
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
