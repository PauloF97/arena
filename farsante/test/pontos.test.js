import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pontosDaRonda, descobertos, temUltima, campeoes, configurar } from '../public/game.js';

const ronda = { n: 4, imp: [false, false, true, false], palavra: 'Praia' };

test('pontos: acertar vale 1, o impostor só marca se ninguém o descobrir', () => {
  assert.deepEqual(pontosDaRonda(ronda, [[2], [0], [0], [2]]), [1, 0, 0, 1]);
  assert.deepEqual(pontosDaRonda(ronda, [[1], [0], [0], [1]]), [0, 0, 1, 0]);
});

test('última hipótese, palpite antes da votação e reviravolta', () => {
  const votos = [[2], [0], [0], [0]];
  assert.equal(temUltima(ronda, votos), true);
  assert.deepEqual(pontosDaRonda(ronda, votos, { ultima: { certo: true } }), [1, 0, 1, 0]);
  assert.deepEqual(pontosDaRonda(ronda, [], { palpite: { certo: true } }), [0, 0, 1, 0]);
  assert.deepEqual(pontosDaRonda(ronda, [], { palpite: { certo: false } }), [1, 1, 0, 1]);
  assert.deepEqual(pontosDaRonda({ ...ronda, reviravolta: 'nenhum' }, votos), [0, 0, 0, 0]);
});

test('dois impostores: 1 ponto por cada um que se acerta; o voto de um impostor não descobre o outro', () => {
  const dois = { n: 4, imp: [true, false, true, false], palavra: 'x' };
  const votos = [[2, 1], [0, 2], [0, 1], [2, 1]];
  assert.deepEqual(descobertos(dois, votos), [0, 2]);
  assert.deepEqual(pontosDaRonda(dois, votos), [0, 2, 0, 1]);
  assert.deepEqual(descobertos(dois, [[2, 1], [2, 3], [0, 1], [2, 1]]), [2]);
});

test('limite do placar', () => {
  assert.deepEqual(campeoes([4, 10, 10], 10), [1, 2]);
  assert.deepEqual(campeoes([4, 9], 10), []);
  assert.deepEqual(campeoes([400], 0), []);
  assert.equal(configurar({}).pontos, 10);
  assert.equal(configurar({ pontos: 0 }).pontos, 0);
});
