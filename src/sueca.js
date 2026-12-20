import { deck, sortHand, suitOf, pointsOf, legalCards, trickWinnerPlay } from './cards.js';
import { shuffle } from './rng.js';

// Sueca: 4 jogadores, duplas 0+2 contra 1+3. Uma mao de 10 vazas; 61+ pontos de 120 ganham.
export const team = (seat) => seat % 2;

export function newSueca(rng) {
  const d = shuffle(deck(), rng);
  const hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 10, i * 10 + 10)));
  const trumpCard = d[39]; // ultima carta, do dador (lugar 3), fica virada
  return {
    game: 'sueca', n: 4, hands, dealer: 3, trumpCard, trump: suitOf(trumpCard),
    turn: 0, trick: [], pending: null, tricksWon: [0, 0, 0, 0], points: [0, 0],
    trickCount: 0, done: false, lastTrick: null, deckLog: [d],
  };
}

export const legal = (st, seat) => legalCards(st.hands[seat], st.trick);

export function play(st, seat, card) {
  if (st.done || st.pending) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (!st.hands[seat].includes(card)) return { ok: false, error: 'E_BAD_CARD' };
  if (!legal(st, seat).includes(card)) return { ok: false, error: 'E_FOLLOW_SUIT' };
  st.hands[seat] = st.hands[seat].filter((c) => c !== card);
  st.trick.push({ seat, card });
  if (st.trick.length === 4) {
    const w = trickWinnerPlay(st.trick, st.trump);
    st.pending = { winner: w.seat, points: st.trick.reduce((s, p) => s + pointsOf(p.card), 0) };
  } else st.turn = (st.turn + 1) % 4;
  return { ok: true };
}

export function finishTrick(st) {
  const { winner, points } = st.pending;
  st.points[team(winner)] += points;
  st.tricksWon[winner]++;
  st.lastTrick = { cards: st.trick, winner, points };
  st.trick = []; st.pending = null; st.trickCount++;
  st.turn = winner;
  if (st.trickCount === 10) st.done = true;
}

export function result(st) {
  const [a, b] = st.points;
  return { points: st.points, winnerTeam: a > 60 ? 0 : b > 60 ? 1 : null };
}
