import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortear, LIMITES_NUMERO } from '../public/numero.js';

test('Adivinha o Número: dois números diferentes dentro do limite, mesmo nos extremos', () => {
  for (const max of LIMITES_NUMERO) {
    for (const r of [0, 0.5, 0.999999]) {
      const [a, b] = sortear(max, () => r);
      assert.notEqual(a, b);
      for (const n of [a, b]) assert.ok(Number.isInteger(n) && n >= 1 && n <= max, `${n} fora de 1..${max}`);
    }
  }
});
