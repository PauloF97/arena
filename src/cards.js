// Baralho portugues de 40 cartas. Carta = rank + naipe, ex.: 'AS' (Ás de espadas), '7H'.
export const SUITS = ['S', 'H', 'D', 'C']; // S=espadas H=copas D=ouros C=paus
export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_ORDER = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2']; // do mais alto ao mais baixo
export const RANK_POINTS = { A: 11, 7: 10, K: 4, J: 3, Q: 2, 6: 0, 5: 0, 4: 0, 3: 0, 2: 0 };

export const rankOf = (c) => c[0];
export const suitOf = (c) => c[1];
export const strength = (c) => 10 - RANK_ORDER.indexOf(rankOf(c)); // A=10 ... 2=1
export const pointsOf = (c) => RANK_POINTS[rankOf(c)];

export function deck() {
  const d = [];
  for (const s of SUITS) for (const r of RANK_ORDER) d.push(r + s);
  return d;
}

export function sortHand(hand) {
  return hand.slice().sort((a, b) => {
    const sa = SUITS.indexOf(suitOf(a)), sb = SUITS.indexOf(suitOf(b));
    return sa - sb || strength(b) - strength(a);
  });
}

// `a` ganha a `b` (b = melhor carta atual da vaza)?
export function beats(a, b, led, trump) {
  const sa = suitOf(a), sb = suitOf(b);
  if (sa === sb) return strength(a) > strength(b);
  if (sa === trump) return true;
  return false;
}

// plays: [{seat, card}] na ordem jogada. Devolve a jogada vencedora.
export function trickWinnerPlay(plays, trump) {
  const led = suitOf(plays[0].card);
  let best = plays[0];
  for (const p of plays.slice(1)) if (beats(p.card, best.card, led, trump)) best = p;
  return best;
}

export function legalCards(hand, trick) {
  if (!trick.length) return hand.slice();
  const led = suitOf(trick[0].card);
  const follow = hand.filter((c) => suitOf(c) === led);
  return follow.length ? follow : hand.slice();
}
