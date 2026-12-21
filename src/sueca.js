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
  const ok = legal(st, seat).includes(card);
  if (!ok && !st.renounce) return { ok: false, error: 'E_FOLLOW_SUIT' };
  if (!ok) (st.viol ??= []).push({ seat, trick: st.trickCount, card, had: legal(st, seat).filter((c) => c !== card) });   // renuncia (so mesas de amigos)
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

// acusacao de renuncia: se o alvo renunciou perde a equipa dele, senao perde quem acusou
export function accuse(st, accuser, target) {
  if (!st.renounce || st.done) return { ok: false, error: 'E_BAD_ACTION' };
  if (!Number.isInteger(target) || target < 0 || target > 3) return { ok: false, error: 'E_BAD_ACTION' };
  const v = (st.viol ?? []).find((x) => x.seat === target);
  const loser = team(v ? target : accuser);
  st.forfeit = { loser, accuser, target, ok: !!v, proof: v ? { card: v.card, trick: v.trick + 1, had: v.had } : null };
  st.done = true; st.pending = null;
  return { ok: true };
}

export function result(st) {
  if (st.forfeit) return { points: st.points, winnerTeam: 1 - st.forfeit.loser, forfeit: st.forfeit };
  const [a, b] = st.points;
  return { points: st.points, winnerTeam: a > 60 ? 0 : b > 60 ? 1 : null };
}
