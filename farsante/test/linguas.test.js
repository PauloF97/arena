import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escolher, criarTradutor } from '../public/i18n.js';
import { novaSala } from '../sala.js';
import { CATEGORIAS } from '../public/words.js';
import { traducoes } from '../i18n/juntar.mjs';

test('a língua segue o telemóvel, e a escolha guardada manda', () => {
  assert.equal(escolher(['pt-BR'], null), 'pt');
  assert.equal(escolher(['es-MX', 'en'], null), 'es');
  assert.equal(escolher(['fr-FR'], null), 'en');
  assert.equal(escolher(['fr-FR'], 'pt'), 'pt');
});

test('o tradutor trata de textos com valores pelo meio', () => {
  const t = criarTradutor({ 'Ronda {0} de {1}': 'Round {0} of {1}' });
  assert.equal(t(' Ronda 2 de 5 '), ' Round 2 of 5 ');
});

test('o conteúdo traduzido tem o mesmo tamanho do original', () => {
  for (const l of ['en', 'es']) {
    const c = traducoes(l); // falha se alguma lista estiver incompleta
    assert.equal(Object.keys(c.farsante).length >= CATEGORIAS.length, true);
  }
});

test('a sala guarda a língua de quem a criou', () => {
  assert.equal(novaSala('1234', 'a', {}, [], { categorias: [] }, 'farsante', 'en').lingua, 'en');
  assert.equal(novaSala('1234', 'a', {}, [], { categorias: [] }, 'farsante', 'fr').lingua, 'pt');
});
