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

test('emails e notificações seguem a língua da conta', async () => {
  const { ativacao, compra } = await import('../emails.js');
  const en = ativacao({ nome: 'Ann', codigo: '123456', lingua: 'en' });
  assert.match(en.assunto, /^123456 is your code/);
  assert.match(en.texto, /Hi Ann,[\s\S]*Code: 123456/);
  assert.match(ativacao({ nome: 'Ana', codigo: '1', lingua: 'es' }).assunto, /tu código/);
  assert.match(ativacao({ nome: 'Ana', codigo: '1' }).assunto, /o teu código/);
  const c = compra({ nome: 'Ann', pack: 'Pack Tudo', valor: 299, quando: 'x', referencia: 'y', lingua: 'en' });
  for (const linha of c.texto.split('\n')) assert.doesNotMatch(linha, /(Obrigado|pagamento|Referência|ção)/);
  const { tradutorServidor } = await import('../lingua-servidor.js');
  assert.equal(tradutorServidor('en')('Rui quer trocar contigo.'), 'Rui wants to trade with you.');
});

test('os textos legais existem nas três línguas com os mesmos parágrafos', async () => {
  const { privacidade, termos } = await import('../public/legal.js');
  const n = (h) => h.split('<p').length;
  for (const l of ['en', 'es']) {
    assert.equal(n(privacidade('x', true, l)), n(privacidade('x', true)));
    assert.equal(n(termos('x', false, true, l)), n(termos('x', false, true)));
  }
});
