import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimRefill, REFILL_MIN, REFILL_AMOUNT, ensure } from '../src/profile.js';

test('recarga gratis: so abaixo do minimo e 1x por dia', () => {
  const u = ensure({ id: 'u1', balance: 10000 });
  assert.equal(claimRefill(u).error, 'E_REFILL_RICH');
  u.balance = REFILL_MIN - 1;
  const day = Date.UTC(2026, 0, 5, 12);
  assert.equal(claimRefill(u, day).ok, true);
  assert.equal(u.balance, REFILL_MIN - 1 + REFILL_AMOUNT);
  u.balance = 0;
  assert.equal(claimRefill(u, day + 3600e3).error, 'E_REFILL_DONE');
  assert.equal(claimRefill(u, day + 24 * 3600e3).ok, true);
});
