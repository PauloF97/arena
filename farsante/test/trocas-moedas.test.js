import test from 'node:test';
import assert from 'node:assert/strict';
import * as eco from '../economia.js';

const conta = (moedas) => ({ moedas, cats: [] });

test('um baralho trocado por moedas fica à parte do que foi pago', () => {
  const d = conta(4100);
  assert.equal(eco.trocarBaralho(d, 'cat', 'musica'), null);
  assert.equal(d.moedas, 2100);
  assert.deepEqual(d.cats, []);
  assert.deepEqual(eco.catsDe(d), ['musica']);
  assert.match(eco.trocarBaralho(d, 'cat', 'musica'), /Já tens/);
  assert.equal(eco.trocarBaralho(d, 'baralho', 'p-dinheiro'), null);
  assert.deepEqual(eco.comMoedas(d).baralhos, ['p-dinheiro']);
  assert.match(eco.trocarBaralho(d, 'cat', 'natal'), /moedas suficientes/);
});

test('só uma ajuda por dia', () => {
  const d = conta(1000), hoje = Date.UTC(2027, 0, 1, 12);
  assert.equal(eco.trocarAjuda(d, 'heli', hoje), null);
  assert.equal(d.compradas.heli, 1);
  assert.equal(d.moedas, 850);
  assert.match(eco.trocarAjuda(d, 'remix', hoje), /Amanhã/);
  assert.equal(eco.trocarAjuda(d, 'remix', hoje + 86_400_000), null);
  assert.equal(d.moedas, 700);
});
