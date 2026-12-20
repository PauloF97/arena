import { deck, sortHand, suitOf, legalCards, trickWinnerPlay } from './cards.js';
import { shuffle } from './rng.js';

// Copas: 4 jogadores, 10 vazas, sem trunfo. Cada copa (♥) vale 1 ponto e a Dama de espadas 5: ganha quem fizer menos pontos.
export const penalty = (c) => (suitOf(c) === 'H' ? 1 : c === 'QS' ? 5 : 0);

export function newCopas(rng) {
  const d = shuffle(deck(), rng);
  const hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 10, i * 10 + 10)));
  return {
    game: 'copas', n: 4, hands, dealer: 3, turn: 0, trick: [], pending: null, tricksWon: [0, 0, 0, 0], points: [0, 0, 0, 0],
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
    const w = trickWinnerPlay(st.trick, null);
    st.pending = { winner: w.seat, points: st.trick.reduce((s, p) => s + penalty(p.card), 0) };
  } else st.turn = (st.turn + 1) % 4;
  return { ok: true };
}

export function finishTrick(st) {
  const { winner, points } = st.pending;
  st.points[winner] += points;
  st.tricksWon[winner]++;
  st.lastTrick = { cards: st.trick, winner, points };
  st.trick = []; st.pending = null; st.trickCount++;
  st.turn = winner;
  if (st.trickCount === 10) st.done = true;
}

export function winners(st) {
  const m = Math.min(...st.points);
  return st.points.map((p, i) => (p === m ? i : -1)).filter((i) => i >= 0);
}
