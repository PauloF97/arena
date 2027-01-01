import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comecar, mensagem, tempo, avancar, vista, opcoes , formas } from '../sala-jogos.js';
import { STOP_CATS, STOP_DEFEITO } from '../public/stop.js';

const sala = () => ({ jogo: 'stop', opc: opcoes({ stop: { cats: ['nome', 'animal', 'cor'], rondas: 3 } }), noite: {}, anfitriao: 'a', jogadores: ['a', 'b', 'c'].map((id) => ({ id, nome: id.toUpperCase(), ligado: true, conta: `c${id}`, chave: id })) });
const eu = (s, id) => s.jogadores.find((j) => j.id === id);

test('o Stop: escrever, parar, validar e pontuar', () => {
  assert.deepEqual(opcoes({ stop: { cats: ['nome', 'x'] } }).stop.cats, STOP_DEFEITO);
  const s = sala(), ctx = { agora: 1000, efeitos: [] };
  const diz = (id, msg) => { const r = mensagem(s, eu(s, id), msg, ctx); if (r) avancar(s, ctx); return r; };
  comecar(s, ctx);
  assert.equal(s.m.fase, 'letra');
  tempo(s, ctx);
  const l = s.m.letra;
  assert.equal(diz('a', { t: 'stop', r: [`${l}na`, '', ''] }), false, 'só para com tudo preenchido');
  diz('b', { t: 'respostas', r: [`${l}na`, `${l}rso`, 'zzz'] });
  assert.equal(vista(s, 'a').minhas[1], '', 'ninguém vê as respostas dos outros');
  assert.equal(diz('a', { t: 'stop', r: [`${l}ná`, `${l}sga`, `${l}zul`] }), true);
  assert.equal(s.m.fase, 'parou');
  diz('c', { t: 'respostas', r: [`${l}to`, '', ''] });
  tempo(s, ctx);
  assert.equal(s.m.fase, 'validar');
  const pts = () => vista(s, 'a').itens.map((x) => x.pts);
  assert.deepEqual(pts(), [5, 5, 10], 'repetida vale 5 (sem contar acentos)');
  diz('a', { t: 'veto', cat: 0, de: 2, sim: true });
  assert.deepEqual(pts(), [5, 5, 10], 'um só 👎 em dois não chega');
  diz('b', { t: 'veto', cat: 0, de: 2, sim: true });
  assert.deepEqual(pts(), [5, 5, 0]);
  assert.equal(diz('c', { t: 'veto', cat: 0, de: 2, sim: true }), false, 'não se vota na própria');
  for (const id of ['a', 'b', 'c']) diz(id, { t: 'visto', cat: 0 });
  assert.equal(s.m.cat, 1);
  diz('a', { t: 'avancar' }); diz('a', { t: 'avancar' });
  assert.equal(s.m.fase, 'parcial');
  assert.deepEqual([s.m.pontos.a, s.m.pontos.b, s.m.pontos.c], [25, 15, 0]);
  const primeira = s.m.letra;
  diz('a', { t: 'avancar' });
  assert.equal(s.m.n, 2);
  assert.notEqual(s.m.letra, primeira);
  diz('a', { t: 'terminar' });
  assert.equal(s.fase, 'fim');
  assert.equal(s.resultado.linhas[0].valor, '25 pontos');
  assert.equal(s.noite.a, 3);
});

test('o Stop aceita categorias criadas, limpas e sem repetições', () => {
  const cats = opcoes({ stop: { cats: ['+  Cidade ', '+cidade', 'animal', '+Animal', '+x', '+Clube de futebol'] } }).stop.cats;
  assert.deepEqual(cats, ['+Cidade', 'animal', '+Clube de futebol']);
  const s = sala(), ctx = { agora: 1, efeitos: [] };
  s.opc = opcoes({ stop: { cats } });
  comecar(s, ctx);
  assert.deepEqual(vista(s, 'a').cats, ['Cidade', 'Animal', 'Clube de futebol']);
});

test('o Stop não limita as categorias: vão todas, as de origem e as criadas', () => {
  const pedidas = [...Object.keys(STOP_CATS), ...Array.from({ length: 30 }, (_, i) => `+Minha ${i + 1}`)];
  assert.equal(opcoes({ stop: { cats: pedidas } }).stop.cats.length, pedidas.length);
});

test('o Stop não sorteia as letras que o anfitrião tirou', () => {
  const fora = [...'ABCDEFGHIJLMNOPR'];
  for (let i = 0; i < 40; i++) {
    const s = sala(), ctx = { agora: 1, efeitos: [] };
    s.opc = opcoes({ stop: { cats: ['nome', 'animal', 'cor'], rondas: 3, fora } });
    comecar(s, ctx);
    assert.ok('STUV'.includes(s.m.letra), s.m.letra);
  }
});

test('o Stop vem sem tempo e o anfitrião pode acabar a ronda', () => {
  assert.equal(opcoes().stop.tempo, 0);
  const s = sala(), ctx = { agora: 1, efeitos: [] };
  comecar(s, ctx);
  tempo(s, ctx);
  assert.equal(s.m.fase, 'escrever');
  assert.equal(s.fim, null);
  assert.equal(mensagem(s, eu(s, 'a'), { t: 'avancar' }, ctx), true);
  assert.equal(s.m.fase, 'parou');
});

test('no placar do Stop passa-se à ronda seguinte quando todos estão prontos', () => {
  const s = sala(), ctx = { agora: 1000, efeitos: [] };
  const diz = (id, msg) => { const r = mensagem(s, eu(s, id), msg, ctx); if (r) avancar(s, ctx); return r; };
  comecar(s, ctx);
  tempo(s, ctx); tempo(s, ctx);
  s.m.fase = 'parou'; tempo(s, ctx);
  while (s.m.fase === 'validar') tempo(s, ctx);
  assert.equal(s.m.fase, 'parcial');
  assert.equal(diz('a', { t: 'pronto' }), true);
  assert.equal(diz('a', { t: 'pronto' }), false);
  diz('b', { t: 'pronto' });
  assert.equal(vista(s, 'a').prontos, 2);
  assert.equal(s.m.fase, 'parcial');
  diz('c', { t: 'pronto' });
  assert.equal(s.m.fase, 'letra');
  assert.equal(s.m.n, 2);
});

test('o Stop guarda o ícone escolhido para uma categoria criada', () => {
  const s = sala(), ctx = { agora: 1, efeitos: [] };
  s.opc = opcoes({ stop: { cats: ['+Cidade|lugares', '+Clube|nada', 'nome'], rondas: 3 } });
  assert.deepEqual(s.opc.stop.cats, ['+Cidade|lugares', '+Clube', 'nome']);
  comecar(s, ctx);
  const v = vista(s, 'a');
  assert.deepEqual(v.cats, ['Cidade', 'Clube', 'Nome']);
  assert.deepEqual(v.icones, ['lugares', null, null]);
});

test('o Stop deixa acrescentar letras raras e repete quando já saíram todas', () => {
  const s = sala(), ctx = { agora: 1, efeitos: [] };
  s.opc = opcoes({ stop: { cats: ['nome', 'animal', 'cor'], rondas: 8, fora: [...'ABCDEFGHIJLMNOPRSTUV'], extra: ['K', 'W', 'Y'] } });
  comecar(s, ctx);
  let antes = null;
  for (let r = 0; r < 7; r++) {
    assert.ok('KWY'.includes(s.m.letra) && s.m.letra !== antes, s.m.letra);
    antes = s.m.letra;
    s.m.fase = 'parcial';
    mensagem(s, eu(s, 'a'), { t: 'avancar' }, ctx);
  }
});

test('o Stop junta plurais e letras dobradas, mas não palavras diferentes', () => {
  const igual = (a, b) => [...formas(a)].some((x) => formas(b).has(x));
  for (const [a, b] of [['Girafa', 'Girrafa'], ['Girafa', 'girafas'], ['Flor', 'Flores'], ['Leão', 'Leões'], ['Animal', 'Animais'], ['Homem', 'Homens'], ['Cão', 'cao'], ['Tomate', 'Tomates']]) assert.ok(igual(a, b), `${a} = ${b}`);
  for (const [a, b] of [['Gato', 'Galo'], ['Porto', 'Porco'], ['Carla', 'Carlo'], ['Mar', 'Mas'], ['Cais', 'Cal'], ['Rato', 'Rata']]) assert.ok(!igual(a, b), `${a} ≠ ${b}`);
});
