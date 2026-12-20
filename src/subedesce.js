import { deck, sortHand, suitOf, legalCards, trickWinnerPlay } from './cards.js';
import { shuffle } from './rng.js';

// Sobe e Desce: cada ronda cada jogador anuncia quantas vazas faz. Acertar da pontos, falhar tira.
export const ROUNDS = [1, 2, 3, 4, 3, 2, 1];

export function newSD(n, rng) {
  const st = {
    game: 'subedesce', n, rng, roundIdx: -1, phase: 'bid', dealer: 0, hands: [], trumpCard: null, trump: null,
    bids: [], tricksWon: [], turn: 0, trick: [], pending: null, scores: Array(n).fill(0), history: [], done: false,
    size: 0, lastTrick: null, deckLog: [],
  };
  nextRound(st);
  return st;
}

export function nextRound(st) {
  if (st.roundIdx + 1 >= ROUNDS.length) { st.done = true; st.phase = 'done'; return; }
  st.roundIdx++;
  const n = st.n, size = ROUNDS[st.roundIdx];
  const d = shuffle(deck(), st.rng);
  st.deckLog.push(d);
  st.size = size;
  st.hands = Array.from({ length: n }, (_, i) => sortHand(d.slice(i * size, (i + 1) * size)));
  st.trumpCard = d[n * size]; st.trump = suitOf(st.trumpCard);
  st.dealer = st.roundIdx % n;
  st.bids = Array(n).fill(null); st.tricksWon = Array(n).fill(0);
  st.trick = []; st.pending = null; st.lastTrick = null;
  st.phase = 'bid'; st.turn = (st.dealer + 1) % n;
}

export function validBids(st, seat) {
  const out = [];
  const sum = st.bids.reduce((s, b) => s + (b ?? 0), 0);
  for (let k = 0; k <= st.size; k++) {
    if (seat === st.dealer && sum + k === st.size) continue; // o dador nao pode "fechar" as contas
    out.push(k);
  }
  return out;
}

export function bid(st, seat, k) {
  if (st.phase !== 'bid' || st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (!Number.isInteger(k) || !validBids(st, seat).includes(k)) return { ok: false, error: 'E_BAD_BID' };
  st.bids[seat] = k;
  if (seat === st.dealer) { st.phase = 'play'; st.turn = (st.dealer + 1) % st.n; }
  else st.turn = (st.turn + 1) % st.n;
  return { ok: true };
}

export const legal = (st, seat) => legalCards(st.hands[seat], st.trick);

export function play(st, seat, card) {
  if (st.phase !== 'play' || st.pending) return { ok: false, error: 'E_CANT_PLAY' };
  if (st.turn !== seat) return { ok: false, error: 'E_NOT_TURN' };
  if (!st.hands[seat].includes(card)) return { ok: false, error: 'E_BAD_CARD' };
  if (!legal(st, seat).includes(card)) return { ok: false, error: 'E_FOLLOW_SUIT' };
  st.hands[seat] = st.hands[seat].filter((c) => c !== card);
  st.trick.push({ seat, card });
  if (st.trick.length === st.n) st.pending = { winner: trickWinnerPlay(st.trick, st.trump).seat };
  else st.turn = (st.turn + 1) % st.n;
  return { ok: true };
}

export const roundScore = (bid, won) => (bid === won ? 10 + 2 * won : -2 * Math.abs(bid - won));

export function finishTrick(st) {
  const w = st.pending.winner;
  st.tricksWon[w]++;
  st.lastTrick = { cards: st.trick, winner: w };
  st.trick = []; st.pending = null; st.turn = w;
  if (st.hands.every((h) => h.length === 0)) {
    const delta = st.bids.map((b, i) => roundScore(b, st.tricksWon[i]));
    delta.forEach((x, i) => (st.scores[i] += x));
    st.history.push({ size: st.size, trump: st.trump, bids: st.bids.slice(), won: st.tricksWon.slice(), delta });
    st.phase = 'roundEnd';
  }
}

export function winners(st) {
  const max = Math.max(...st.scores);
  return st.scores.map((s, i) => (s === max ? i : -1)).filter((i) => i >= 0);
}
