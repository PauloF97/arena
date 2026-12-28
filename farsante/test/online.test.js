import { test } from 'node:test';
import assert from 'node:assert/strict';
import { novaSala, entrar, mensagem, tempo, vista } from '../sala.js';
import * as jogos from '../sala-jogos.js';

const BARALHOS = [{ id: 'n-leve', jogo: 'nunca', nome: 'Leve', emoji: 'x', palavras: Array.from({ length: 30 }, (_, i) => `frase ${i}`) }, { id: 'animais', jogo: 'testa', nome: 'Animais', emoji: 'x', palavras: Array.from({ length: 30 }, (_, i) => `Bicho${i}`) }];
let agora = 1_000_000;
const ctx = () => ({ agora, painel: { categorias: [], jogos: {} }, efeitos: [], baralhos: (s, j) => BARALHOS.filter((b) => b.jogo === j || (j === 'provavel' && b.jogo === 'nunca')) });

function montar(jogo, n, opc) {
  const s = novaSala('1234', 'id-0', {}, [], { categorias: [] }, jogo);
  for (let i = 0; i < n; i++) assert.equal(entrar(s, { id: `id-${i}`, nome: `P${i}`, conta: { id: `c${i}` }, chave: `k${i}` }, ctx()), null);
  if (opc) mensagem(s, 'k0', { t: 'opcoes', o: opc }, ctx());
  return s;
}
const diz = (s, i, t, extra = {}) => { agora += 1000; const c = ctx(); tempo(s, c); const r = mensagem(s, `k${i}`, { t, ...extra }, c); r.efeitos = c.efeitos; return r; };

test('eu nunca online: cada um responde no seu telemóvel e perde vidas', () => {
  const s = montar('nunca', 3, { nunca: { vidas: 3, rondas: 10 } });
  diz(s, 0, 'comecar');
  assert.equal(s.fase, 'jogo');
  diz(s, 0, 'responder', { v: true });
  assert.equal(vista(s, 1, agora).m.fez, undefined, 'não se vê antes de todos responderem');
  diz(s, 1, 'responder', { v: false });
  diz(s, 2, 'responder', { v: true });
  const v = vista(s, 1, agora).m;
  assert.equal(v.fase, 'revelar');
  assert.deepEqual(v.fez, [true, false, true]);
  assert.deepEqual(v.vidas, [2, 3, 2]);
});

test('mais provável online: o voto é secreto e há prémio só com 3 contas e tempo de jogo', () => {
  const s = montar('provavel', 3, { provavel: { rondas: 5 } });
  diz(s, 0, 'comecar');
  let fim;
  for (let r = 0; r < 5; r++) {
    for (let i = 0; i < 3; i++) diz(s, i, 'responder', { v: 1 });
    const v = vista(s, 0, agora).m;
    assert.deepEqual(v.votos, [0, 3, 0]);
    assert.ok(!JSON.stringify(v).includes('resp"'));
    agora += 20_000;
    for (let i = 0; i < 3; i++) diz(s, i, 'vivo');
    fim = diz(s, 0, 'avancar');
  }
  assert.equal(s.fase, 'fim');
  assert.equal(s.noite['id-1'], 3);
  assert.equal(fim.efeitos.filter((e) => e.tipo === 'ronda' && e.premio).length, 3);
});

test('na testa online: quem adivinha nunca recebe a palavra e acerta escrevendo', () => {
  const s = montar('testa', 2, { testa: { dur: 30 } });
  diz(s, 0, 'comecar');
  diz(s, 0, 'vez');
  const palavra = s.m.palavra;
  assert.ok(!JSON.stringify(vista(s, 0, agora)).includes(palavra));
  assert.equal(vista(s, 1, agora).m.palavra, palavra);
  diz(s, 1, 'chat', { texto: `é o ${palavra}` });
  assert.ok(!vista(s, 0, agora).chat.some((c) => c.texto.includes(palavra)), 'não se pode escrever a palavra');
  diz(s, 0, 'chat', { texto: palavra.toUpperCase() });
  assert.equal(s.m.pontos['id-0'], 1);
  assert.notEqual(s.m.palavra, palavra);
  agora += 31_000;
  diz(s, 0, 'vivo');
  assert.equal(s.m.fase, 'resumo');
});

test('adivinha o número online: cada um só vê o número do outro', () => {
  const s = montar('numero', 3, { numero: { max: 50 } });
  diz(s, 0, 'comecar');
  const [a, b] = s.m.ids.map((id) => Number(id.slice(3)));
  assert.equal(vista(s, a, agora).m.numeros[0], null);
  assert.equal(vista(s, a, agora).m.numeros[1], s.m.numeros[1]);
  const quem = s.m.vez === 0 ? a : b, outro = quem === a ? b : a;
  diz(s, quem, 'perguntar', { texto: 'É par?' });
  diz(s, outro, 'responder', { v: true });
  assert.equal(s.m.hist[0].sim, true);
  diz(s, outro, 'arriscar', { n: s.m.numeros[s.m.vez] });
  assert.equal(s.fase, 'fim');
});

test('farsante à distância: pistas escritas à vez, sem a palavra secreta', () => {
  const s = montar('farsante', 3, { farsante: { longe: true } });
  diz(s, 0, 'comecar');
  for (let i = 0; i < 3; i++) diz(s, i, 'pronto');
  assert.equal(s.fase, 'pistas');
  for (let k = 0; k < 3; k++) {
    const i = s.vez;
    if (!s.ronda.imp[i]) assert.ok(diz(s, i, 'pista', { texto: s.ronda.palavra }).erro);
    diz(s, i, 'pista', { texto: `pista ${k}` });
  }
  assert.equal(s.fase, 'conversa');
  assert.equal(vista(s, 0, agora).pistas.length, 3);
});

test('o anfitrião muda de jogo sem perder a sala nem o placar, e pode retirar alguém', () => {
  const s = montar('nunca', 3);
  s.noite['id-1'] = 5;
  diz(s, 0, 'jogo', { jogo: 'numero' });
  assert.equal(s.jogo, 'numero');
  assert.equal(vista(s, 1, agora).jogadores[1].noite, 5);
  diz(s, 0, 'expulsar', { quem: 2 });
  assert.equal(s.jogadores.length, 2);
  assert.ok(entrar(s, { id: 'id-2', nome: 'P2', chave: 'x' }, ctx()));
});

test('pontuação da noite', () => assert.deepEqual(jogos.pontuar([5, 5, 2, 0]), [3, 3, 1, 0]));

test('baralhos do anfitrião: só ele os leva, com limites, e deixam de contar se o anfitrião mudar', () => {
  const s = montar('nunca', 3);
  const meu = { id: 'meu-abc', nome: 'A malta', palavras: ['a', 'b', 'c', 'd', 'e'] };
  diz(s, 1, 'meus', { baralhos: [meu] });
  assert.equal(s.meus, undefined, 'quem não manda não leva baralhos');
  diz(s, 0, 'meus', { baralhos: [meu, { id: 'n-leve', nome: 'x', palavras: meu.palavras }, { id: 'meu-curto', nome: 'x', palavras: ['a'] }] });
  assert.deepEqual(jogos.meusDaSala(s, 'nunca').map((b) => b.id), ['meu-abc']);
  s.anfitriao = 'id-1';
  assert.deepEqual(jogos.meusDaSala(s, 'nunca'), []);
  const grandes = Array.from({ length: 4 }, (_, k) => ({ id: `meu-g${k}`, nome: 'g', palavras: Array.from({ length: 300 }, (_, i) => `frase ${i}`) }));
  assert.equal(jogos.limparMeus('nunca', grandes).length, 2);
});
