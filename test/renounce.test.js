import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Sueca from '../src/sueca.js';
import * as Bisca from '../src/bisca.js';
import { seededRng } from '../src/fair.js';

const setup = (renounce) => {
  const st = Sueca.newSueca(seededRng('r1')); if (renounce) st.renounce = true;
  st.hands = [['AH', '7H', 'KS'], ['2H', 'QS', '3C'], ['4H', 'JS', '5C'], ['6H', 'AC', '7S']];
  return st;
};
test('sem a opcao, renunciar continua proibido', () => {
  const st = setup(false);
  assert.equal(Sueca.play(st, 0, 'AH').ok, true);
  assert.equal(Sueca.play(st, 1, 'QS').error, 'E_FOLLOW_SUIT');
});
test('com a opcao, renunciar e permitido e a acusacao certa faz perder a equipa do infrator', () => {
  const st = setup(true);
  Sueca.play(st, 0, 'AH'); assert.equal(Sueca.play(st, 1, 'QS').ok, true);   // seat 1 tinha 2H
  const r = Sueca.accuse(st, 0, 1);
  assert.equal(r.ok, true); assert.equal(st.done, true);
  const res = Sueca.result(st);
  assert.equal(res.winnerTeam, 0); assert.equal(res.forfeit.ok, true); assert.deepEqual(res.forfeit.proof.had, ['2H']);
});
test('acusacao falsa faz perder quem acusou; sem opcao nao ha acusacao', () => {
  const st = setup(true);
  Sueca.play(st, 0, 'AH'); Sueca.play(st, 1, '2H');
  Sueca.accuse(st, 0, 1);
  assert.equal(Sueca.result(st).winnerTeam, 1);
  assert.equal(Sueca.accuse(setup(false), 0, 1).ok, false);
});
test('bisca: com monte nao ha renuncia possivel', () => {
  const st = Bisca.newBisca(seededRng('r2')); st.renounce = true;
  const seat = st.turn, hand = st.hands[seat];
  Bisca.play(st, seat, hand[0]);
  const n = (st.viol ?? []).length;
  assert.equal(n, 0);
});
