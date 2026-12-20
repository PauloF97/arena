// Refaz, a partir do seed revelado, as baralhagens de um jogo. Usado pelo servidor (prova) e pelo cliente (verificacao).
import { deck } from './cards.js';
import { shuffle } from './rng.js';
import { ROUNDS } from './subedesce.js';
import { newBingo } from './bingo.js';
import { tiles } from './domino.js';
import { seededRng, sha256hex, stageSeed } from './fair.js';

export function replay(game, n, seed) {
  const rng = seededRng(seed);
  if (game === 'sueca' || game === 'bisca' || game === 'copas') return { decks: [shuffle(deck(), rng)] };
  if (game === 'domino') return { decks: [shuffle(tiles(), rng)] };
  if (game === 'subedesce') return { decks: ROUNDS.map(() => shuffle(deck(), rng)) };
  const b = newBingo(n, rng);
  return { cards: b.cards, order: b.order };
}

// proof = { seed, commit, n, stages: [{ game, log }] } ; seenCommit = o que o jogador viu antes de o jogo comecar
export function verifyProof(proof, seenCommit) {
  const checks = [];
  checks.push({ id: 'hash', ok: sha256hex(proof.seed) === proof.commit });
  checks.push({ id: 'seen', ok: !seenCommit || seenCommit === proof.commit });
  proof.stages.forEach((st, k) => {
    const re = replay(st.game, proof.n, stageSeed(proof.seed, k));
    checks.push({ id: 'deal', stage: k, game: st.game, ok: JSON.stringify(re) === JSON.stringify(st.log) });
  });
  return { ok: checks.every((c) => c.ok), checks };
}
