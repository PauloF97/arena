import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BARALHOS } from '../public/testa-palavras.js';
import { TESTA_PREMIUM } from '../testa-premium.js';
import { fila, paraCima, ladoDeCima, inclinou, abrir } from '../public/testa.js';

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

test('responde só de volta da testa e com uma palavra no ecrã; um aparelho pousado não conta como sensor', () => {
  const r = { aberta: false, armado: false, temSensor: false };
  assert.equal(inclinou(r, 1), null);
  assert.equal(r.temSensor, false, 'pousado na mesa');
  assert.equal(inclinou(r, 0), null);
  assert.equal(r.temSensor, true);
  r.aberta = true;
  assert.equal(inclinou(r, 0.9), null, 'ainda não voltou à testa com a palavra no ecrã');
  inclinou(r, 0.1);
  assert.equal(inclinou(r, 0.5), null, 'pouco inclinado');
  assert.equal(inclinou(r, 0.9), true);
  assert.equal(inclinou(r, 0.9), null, 'uma só resposta por movimento');
  // inclinou enquanto aparecia «Certo!»: não se perde o movimento seguinte
  r.aberta = false; inclinou(r, 0); inclinou(r, -0.9); r.aberta = true;
  inclinou(r, 0);
  assert.equal(inclinou(r, -0.9), false);
});

test('lado de cima com o telemóvel de lado', () => {
  assert.ok(ladoDeCima(0, -90) > 0.9);
  assert.ok(ladoDeCima(0, 90) < -0.9);
  assert.ok(ladoDeCima(180, 90) > 0.9);
});

test('telemóvel quieto na testa quando aparece a palavra: o primeiro movimento conta', () => {
  const r = { aberta: false, armado: false, temSensor: false };
  inclinou(r, 0);
  abrir(r);
  assert.equal(inclinou(r, 0.9), true);
});
