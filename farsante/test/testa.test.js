import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BARALHOS } from '../public/testa-palavras.js';
import { TESTA_PREMIUM } from '../testa-premium.js';
import { fila, paraCima } from '../public/testa.js';

test('baralhos sem ids nem palavras repetidas, e com palavras que cheguem', () => {
  const todos = [...BARALHOS, ...TESTA_PREMIUM];
  assert.equal(new Set(todos.map((b) => b.id)).size, todos.length);
  for (const b of todos) {
    assert.ok(b.palavras.length >= 45, b.id);
    assert.deepEqual(b.palavras.filter((p, i) => !p || b.palavras.indexOf(p) !== i), [], b.id);
  }
});

test('as palavras novas saem primeiro', () => {
  assert.deepEqual(fila(['a', 'b', 'c'], ['a'], (l) => l), ['b', 'c', 'a']);
});

test('inclinação: teto, chão e na testa', () => {
  assert.equal(paraCima(0, 0), 1);
  assert.equal(paraCima(180, 0), -1);
  assert.ok(Math.abs(paraCima(90, 0)) < 0.01, 'telemóvel de pé');
  assert.ok(Math.abs(paraCima(0, -90)) < 0.01, 'telemóvel deitado, na testa');
});
