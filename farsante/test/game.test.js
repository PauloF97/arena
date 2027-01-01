import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIAS } from '../public/words.js';
import { quantosVota, limparEscolhas as limpar, distribuir, papel, impostores, contar, apanhados, configurar, maxImpostores, acertou } from '../public/game.js';
import { PREMIUM } from '../premium.js';
import { IMG } from '../public/images.js';
import { existsSync } from 'node:fs';

test('palavras e perguntas completas e sem repetições', () => {
  for (const c of CATEGORIAS) {
    assert.ok(c.palavras.every((x) => x.p && x.d), c.id);
    assert.equal(new Set(c.palavras.map((x) => x.p)).size, c.palavras.length, c.id);
    assert.ok(c.perguntas.length >= 4 && c.perguntas.every((p) => p[0] && p[1] && p[0] !== p[1]), c.id);
  }
});

test('distribui o número certo de impostores e não lhes mostra a palavra', () => {
  for (let n = 3; n <= 20; n++) for (let k = 1; k <= maxImpostores(n); k++) {
    const r = distribuir(n, { impostores: k });
    assert.equal(impostores(r).length, k);
    for (let i = 0; i < n; i++) assert.equal(JSON.stringify(papel(r, i)).includes(`"${r.palavra}"`), !r.imp[i]);
  }
});

test('sem dicas o impostor não recebe nada; perguntas não denunciam o impostor', () => {
  const r = distribuir(3, { dicas: false });
  assert.deepEqual(papel(r, impostores(r)[0]), { impostor: true, dica: null, categoria: null });
  const q = distribuir(4, { modo: 'perguntas' });
  for (let i = 0; i < 4; i++) assert.deepEqual(Object.keys(papel(q, i)), ['pergunta']);
});

test('limites das opções e contagem de votos com empate', () => {
  assert.equal(configurar({ impostores: 9 }, 5).impostores, 3);
  assert.deepEqual([3, 4, 5, 6, 8].map(maxImpostores), [1, 2, 3, 4, 6]);
  assert.equal(configurar({ duracao: 5 }, 3).duracao, 30);
  const r = { n: 3, impostores: 1, imp: [false, true, false] };
  assert.ok(apanhados(r, contar(r, [[1], [0], [1]]).acusados));
  assert.deepEqual(contar(r, [[1], [2], [0]]).acusados, []);
});

test('reviravolta: os três tipos, e nunca quando está desligada', () => {
  assert.equal(maxImpostores(20), 6);
  const vistos = new Set();
  for (let i = 0; i < 500; i++) {
    const r = distribuir(5, { misterio: true });
    if (!r.reviravolta) continue;
    vistos.add(r.reviravolta);
    if (r.reviravolta === 'todos') assert.equal(impostores(r).length, 5);
    else assert.equal(impostores(r).length, 0);
    if (r.reviravolta === 'diferentes') assert.equal(new Set([0, 1, 2, 3, 4].map((j) => papel(r, j).palavra)).size, 5);
    assert.equal(distribuir(5, {}).reviravolta, undefined);
  }
  assert.equal(vistos.size, 3);
  assert.ok(acertou({ palavra: 'Pastel de nata' }, ' pastel de NATA '));
  assert.ok(!acertou({ palavra: 'Balão' }, 'bola'));
});

test('todas as imagens da lista existem', () => {
  const todas = [...IMG.avatares, ...IMG.intro, ...Object.values(IMG.modos), ...Object.values(IMG.categorias), ...Object.values(IMG.jogos), IMG.mao, IMG.icone];
  for (const f of todas) assert.ok(existsSync(new URL('../public/' + f, import.meta.url)), f);
});

test('dica difícil: todas as palavras têm uma, diferente da normal', () => {
  for (const cat of [...CATEGORIAS, ...PREMIUM]) assert.ok(cat.palavras.every((x) => x.dd && x.dd !== x.d), cat.id);
  const todas = [CATEGORIAS[2]];
  for (const dificil of [false, true]) {
    const r = distribuir(4, { dificil }, Math.random, new Set(), todas);
    const x = todas[0].palavras.find((y) => y.p === r.palavra);
    const imp = papel(r, r.imp.indexOf(true));
    assert.equal(imp.dica, dificil ? x.dd : x.d);
    assert.equal(imp.categoria, dificil ? null : todas[0].nome);
  }
});

test('o impostor vota em menos um (não conta ele próprio); nas reviravoltas vota como todos', () => {
  const r = { n: 6, impostores: 2, imp: [false, true, false, true, false, false] };
  assert.equal(quantosVota(r, 0), 2);
  assert.equal(quantosVota(r, 1), 1);
  assert.equal(quantosVota({ ...r, impostores: 1 }, 1), 0, 'o único impostor não vota em ninguém');
  assert.deepEqual(limpar([], 6, 0, 1), []);
  assert.equal(limpar([3], 6, 0, 1), null);
  assert.equal(quantosVota({ ...r, impostores: 3 }, 1), 2);
  assert.equal(quantosVota({ ...r, reviravolta: 'todos' }, 1), 2);
  assert.deepEqual(limpar([3], 6, quantosVota(r, 1), 1), [3]);
  assert.equal(limpar([1], 6, 1, 1), null, 'nunca em si próprio');
});
