import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.js';
import { deck } from '../src/cards.js';
import * as sueca from '../src/sueca.js';
import * as sd from '../src/subedesce.js';
import * as bingo from '../src/bingo.js';
import { suecaBot, sdBid, sdPlay } from '../src/bots.js';

test('baralho tem 40 cartas unicas', () => {
  const d = deck();
  assert.equal(d.length, 40);
  assert.equal(new Set(d).size, 40);
});

test('sueca: 500 jogos completos, 120 pontos no total, regras respeitadas', () => {
  for (let g = 0; g < 500; g++) {
    const st = sueca.newSueca(mulberry32(g + 1));
    assert.equal(st.hands.flat().length, 40);
    assert.ok(st.hands[3].includes(st.trumpCard));
    let guard = 0;
    while (!st.done && guard++ < 100) {
      if (st.pending) { sueca.finishTrick(st); continue; }
      const seat = st.turn;
      const card = suecaBot(st, seat);
      assert.ok(sueca.legal(st, seat).includes(card), 'bot jogou carta ilegal');
      assert.ok(sueca.play(st, seat, card).ok);
    }
    assert.ok(st.done);
    assert.equal(st.points[0] + st.points[1], 120);
    assert.equal(st.tricksWon.reduce((a, b) => a + b, 0), 10);
  }
});

test('sueca: rejeita jogada fora de vez, carta que nao tem e renuncia', () => {
  const st = sueca.newSueca(mulberry32(7));
  assert.equal(sueca.play(st, 1, st.hands[1][0]).ok, false);          // fora de vez
  assert.equal(sueca.play(st, 0, st.hands[1][0]).ok, false);          // carta de outro
  const first = st.hands[0][0];
  assert.ok(sueca.play(st, 0, first).ok);
  const led = first[1];
  const hand = st.hands[1];
  const hasLed = hand.some((c) => c[1] === led);
  if (hasLed) {
    const off = hand.find((c) => c[1] !== led);
    if (off) assert.equal(sueca.play(st, 1, off).ok, false);          // renuncia
  }
});

test('sobe e desce: 300 jogos completos, apostas do dador nunca fecham as contas', () => {
  for (let g = 0; g < 300; g++) {
    const st = sd.newSD(4, mulberry32(g + 100));
    let guard = 0;
    while (!st.done && guard++ < 2000) {
      if (st.phase === 'roundEnd') { sd.nextRound(st); continue; }
      if (st.pending) { sd.finishTrick(st); continue; }
      const seat = st.turn;
      if (st.phase === 'bid') {
        const k = sdBid(st, seat);
        assert.ok(sd.bid(st, seat, k).ok);
        if (seat === st.dealer) assert.notEqual(st.bids.reduce((a, b) => a + b, 0), st.size);
      } else {
        const c = sdPlay(st, seat);
        assert.ok(sd.legal(st, seat).includes(c));
        assert.ok(sd.play(st, seat, c).ok);
      }
    }
    assert.ok(st.done);
    assert.equal(st.history.length, sd.ROUNDS.length);
    for (const h of st.history) assert.equal(h.won.reduce((a, b) => a + b, 0), h.size);
    assert.ok(sd.winners(st).length >= 1);
  }
});

test('sobe e desce: pontuacao', () => {
  assert.equal(sd.roundScore(2, 2), 14);
  assert.equal(sd.roundScore(0, 0), 10);
  assert.equal(sd.roundScore(3, 1), -4);
});

test('bingo: cartoes validos (15 numeros, 5 por linha, colunas corretas)', () => {
  const rng = mulberry32(42);
  for (let i = 0; i < 500; i++) {
    const card = bingo.genCard(rng);
    const nums = card.flat().filter((x) => x);
    assert.equal(nums.length, 15);
    assert.equal(new Set(nums).size, 15);
    for (const row of card) assert.equal(row.filter((x) => x).length, 5);
    for (let c = 0; c < 9; c++) {
      const col = card.map((r) => r[c]).filter((x) => x);
      assert.ok(col.length >= 1 && col.length <= 3);
      const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
      col.forEach((x) => assert.ok(x >= lo && x <= hi));
      assert.deepEqual(col, col.slice().sort((a, b) => a - b));
    }
  }
});

test('bingo: acaba sempre com vencedor e linha sai antes (ou ao mesmo tempo) do bingo', () => {
  for (let g = 0; g < 300; g++) {
    const st = bingo.newBingo(10, mulberry32(g + 5));
    let balls = 0;
    while (!st.done && balls < 90) { bingo.draw(st); balls++; }
    assert.ok(st.done && st.bingoWinners?.length >= 1);
    assert.ok(st.lineWinners?.length >= 1);
    assert.equal(new Set(st.drawn).size, st.drawn.length);
  }
});

import { replay, verifyProof } from '../src/verify.js';
import { randomSeed, sha256hex, stageSeed, seededRng } from '../src/fair.js';
import { newSueca } from '../src/sueca.js';
import { newSD } from '../src/subedesce.js';
import { newBingo } from '../src/bingo.js';
import assert2 from 'node:assert/strict';
import { test as t2 } from 'node:test';

t2('baralhagem verificavel: replay igual ao jogo real', () => {
  const seed = randomSeed();
  const su = newSueca(seededRng(stageSeed(seed, 0)));
  assert2.deepEqual(replay('sueca', 4, stageSeed(seed, 0)).decks, su.deckLog);
  const sd = newSD(4, seededRng(stageSeed(seed, 1)));
  assert2.deepEqual(replay('subedesce', 4, stageSeed(seed, 1)).decks.slice(0, sd.deckLog.length), sd.deckLog);
  const b = newBingo(3, seededRng(stageSeed(seed, 2)));
  const rb = replay('bingo', 3, stageSeed(seed, 2));
  assert2.deepEqual(rb.order, b.order); assert2.deepEqual(rb.cards, b.cards);
});
t2('verifyProof: aceita prova valida e rejeita adulterada', () => {
  const seed = randomSeed(), commit = sha256hex(seed);
  const su = newSueca(seededRng(stageSeed(seed, 0)));
  const proof = { seed, commit, n: 4, stages: [{ game: 'sueca', log: { decks: su.deckLog } }] };
  assert2.equal(verifyProof(proof, commit).ok, true);
  assert2.equal(verifyProof(proof, 'x'.repeat(64)).ok, false);
  const bad = structuredClone(proof); bad.stages[0].log.decks[0].reverse();
  assert2.equal(verifyProof(bad, commit).ok, false);
});

import * as bisca from '../src/bisca.js';
import * as copas from '../src/copas.js';
import { biscaBot, copasBot } from '../src/bots.js';

test('bisca: 300 jogos completos, 120 pontos, monte esgotado, regras respeitadas', () => {
  for (let g = 0; g < 300; g++) {
    const st = bisca.newBisca(mulberry32(g + 1));
    assert.equal(st.stock.length, 28);
    assert.equal(st.hands.every((h) => h.length === 3), true);
    let guard = 0;
    while (!st.done && guard++ < 200) {
      if (st.pending) { bisca.finishTrick(st); continue; }
      const seat = st.turn, card = biscaBot(st, seat);
      assert.ok(bisca.legal(st, seat).includes(card), 'bot jogou carta ilegal');
      assert.ok(bisca.play(st, seat, card).ok);
    }
    assert.ok(st.done);
    assert.equal(st.stock.length, 0);
    assert.equal(st.points[0] + st.points[1], 120);
    assert.equal(st.tricksWon.reduce((a, b) => a + b, 0), 10);
  }
});

test('copas: 300 jogos completos, 15 pontos de penalizacao no total', () => {
  for (let g = 0; g < 300; g++) {
    const st = copas.newCopas(mulberry32(g + 1));
    assert.equal(st.hands.every((h) => h.length === 10), true);
    let guard = 0;
    while (!st.done && guard++ < 200) {
      if (st.pending) { copas.finishTrick(st); continue; }
      const seat = st.turn, card = copasBot(st, seat);
      assert.ok(copas.legal(st, seat).includes(card), 'bot jogou carta ilegal');
      assert.ok(copas.play(st, seat, card).ok);
    }
    assert.ok(st.done);
    assert.equal(st.points.reduce((a, b) => a + b, 0), 15);
    assert.ok(copas.winners(st).length >= 1);
  }
});

import * as domino from '../src/domino.js';
import { dominoBot } from '../src/bots.js';

test('domino: 300 jogos completos, jogadas legais, 28 pecas conservadas', () => {
  let blocked = 0, out = 0;
  for (let g = 0; g < 300; g++) {
    const st = domino.newDomino(mulberry32(g + 1));
    assert.equal(st.hands.flat().length, 28);
    assert.ok(st.hands[st.turn].includes(st.start));
    let guard = 0;
    while (!st.done && guard++ < 200) {
      const a = dominoBot(st, st.turn);
      assert.ok(domino.play(st, st.turn, a).ok, JSON.stringify(a));
      if (st.board.length >= 2) for (let i = 1; i < st.board.length; i++) assert.equal(st.board[i - 1].r, st.board[i].l);
    }
    assert.ok(st.done);
    assert.equal(st.hands.flat().length + st.board.length, 28);
    const r = domino.result(st);
    r.blocked ? blocked++ : out++;
    if (!r.blocked) assert.ok(r.winnerTeam === st.winnerSeat % 2);
  }
  assert.ok(out > 0);
});

test('domino: rejeita passar com jogada, peca alheia e ponta errada', () => {
  const st = domino.newDomino(mulberry32(3));
  const s = st.turn;
  assert.equal(domino.play(st, (s + 1) % 4, { t: 'pass' }).ok, false);
  assert.equal(domino.play(st, s, { t: 'pass' }).ok, false);
  assert.equal(domino.play(st, s, { t: 'play', tile: st.hands[(s + 1) % 4][0], end: 'R' }).ok, false);
  assert.equal(domino.play(st, s, { t: 'play', tile: st.hands[s].find((x) => x !== st.start), end: 'R' }).ok, false);
  assert.ok(domino.play(st, s, { t: 'play', tile: st.start, end: 'R' }).ok);
});
