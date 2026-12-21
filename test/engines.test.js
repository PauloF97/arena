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

import * as damas from '../src/damas.js';
const sq = (r, c) => r * 8 + c;
const boardOf = (pcs) => { const b = Array(64).fill(null); for (const [r, c, p] of pcs) b[sq(r, c)] = p; return b; };

test('damas: posicao inicial, captura obrigatoria, so para a frente e lei da maioria', () => {
  const st = damas.newDamas();
  assert.equal(damas.legalMoves(st.board, 0).length, 7);
  // captura obrigatoria: so existe a captura, mesmo havendo outras jogadas
  let b = boardOf([[5, 2, 'w'], [4, 3, 'r'], [7, 0, 'w'], [0, 1, 'r']]);
  let ms = damas.legalMoves(b, 0);
  assert.ok(ms.length && ms.every((m) => m.caps.length === 1));
  // peca comum NAO captura para tras (so a dama)
  b = boardOf([[4, 3, 'w'], [5, 4, 'r'], [0, 1, 'r']]);
  ms = damas.legalMoves(b, 0);
  assert.ok(ms.every((m) => m.caps.length === 0));
  b = boardOf([[4, 3, 'W'], [5, 4, 'r'], [0, 1, 'r']]);
  assert.ok(damas.legalMoves(b, 0).some((m) => m.caps[0] === sq(5, 4)));
  // peca comum captura para a frente
  b = boardOf([[4, 3, 'w'], [3, 4, 'r'], [0, 1, 'r']]);
  assert.deepEqual(damas.legalMoves(b, 0).map((m) => [m.from, m.path[0], m.caps[0]]), [[sq(4, 3), sq(2, 5), sq(3, 4)]]);
  // maioria: sequencia de 2 capturas prevalece sobre captura simples
  b = boardOf([[7, 0, 'w'], [6, 1, 'r'], [4, 3, 'r'], [7, 6, 'w'], [6, 5, 'r']]);
  ms = damas.legalMoves(b, 0);
  assert.ok(ms.every((m) => m.caps.length === 2), JSON.stringify(ms));
});

test('damas: dama voadora captura de longe e promocao so no fim da jogada', () => {
  let b = boardOf([[7, 0, 'W'], [4, 3, 'r'], [0, 7, 'r']]);
  let ms = damas.legalMoves(b, 0);
  assert.ok(ms.some((m) => m.caps[0] === sq(4, 3) && m.path[0] === sq(3, 4)));
  b = boardOf([[1, 2, 'w'], [7, 6, 'r']]);
  const m = damas.legalMoves(b, 0).find((x) => x.path[0] === sq(0, 1));
  assert.equal(damas.applyMove(b, m, 0)[sq(0, 1)], 'W');
});

test('damas: 200 jogos bot contra bot terminam com resultado valido', () => {
  for (let g = 0; g < 200; g++) {
    const s = damas.newDamas();
    let k = 0;
    while (!s.done && k++ < 500) assert.ok(damas.play(s, s.turn, damas.damasBot(s, s.turn, 1)).ok);
    assert.ok(s.done);
    const r = damas.result(s);
    assert.ok(r.draw || r.winnerSeat === 0 || r.winnerSeat === 1);
  }
  const s = damas.newDamas();
  assert.equal(damas.play(s, 1, { t: 'move', from: 0, to: 9 }).ok, false);
  assert.equal(damas.play(s, 0, { t: 'move', from: sq(5, 0), to: sq(2, 3) }).ok, false);
});

import * as shop from '../src/shop.js';
const mkUser = (o = {}) => ({ id: 'u1', name: 'Ana', ...o });

test('loja: predefinidos sao meus; comprar em pre-visualizacao; sem pre-visualizacao nao ha pagamento', () => {
  const u = mkUser(), on = { on: true, preview: true, rotate: false }, off = { on: true, preview: false, rotate: false };
  assert.deepEqual(shop.equipped(u), { deck: 'dk-blue', table: 'tb-green', pieces: 'pc-classic' });
  assert.equal(shop.buy(u, 'fr-gold', off).error, 'E_PAY_OFF');
  assert.equal(shop.buy(u, 'dk-blue', on).ok, false);         // predefinido nao se compra
  assert.equal(shop.buy(u, 'fr-royal', on).error, 'E_CLUB_ONLY');
  assert.equal(shop.buy(u, 'nao-existe', on).ok, false);
  assert.equal(shop.buy(u, 'fr-gold', { on: false, preview: true, rotate: false }).error, 'E_SHOP_OFF');
  assert.ok(shop.buy(u, 'fr-gold', on).ok);
  assert.equal(shop.buy(u, 'fr-gold', on).error, 'E_OWNED');
});

test('loja: equipar exige ser dono, slot certo; itens do Clube so com Clube ativo e caem ao acabar', () => {
  const u = mkUser(), on = { on: true, preview: true, rotate: false }, t0 = 1e12;
  assert.equal(shop.equip(u, 'frame', 'fr-gold', t0).error, 'E_NOT_OWNED');
  shop.buy(u, 'fr-gold', on); shop.buy(u, 'dk-gold', on);
  assert.ok(shop.equip(u, 'frame', 'fr-gold', t0).ok);
  assert.equal(shop.equip(u, 'deck', 'fr-gold', t0).error, 'E_NOT_OWNED');      // slot errado
  assert.ok(shop.equip(u, 'deck', 'dk-gold', t0).ok);
  assert.equal(shop.equipped(u, t0).deck, 'dk-gold');
  assert.equal(shop.equip(u, 'table', 'tb-night', t0).error, 'E_NOT_OWNED');    // Clube
  assert.ok(shop.joinClub(u, 'month', on, t0).ok);
  assert.ok(shop.isClub(u, t0 + 1000) && shop.equip(u, 'table', 'tb-night', t0 + 1000).ok);
  assert.equal(shop.equipped(u, t0 + 1000).table, 'tb-night');
  assert.equal(shop.equipped(u, t0 + 31 * 86400000).table, 'tb-green', 'sem Clube volta ao predefinido');
  assert.equal(shop.joinClub(u, 'week', on).ok, false);
  assert.equal(shop.joinClub(mkUser(), 'year', { on: true, preview: false }).error, 'E_PAY_OFF');
  assert.ok(shop.avatarAllowed(u, '🦊') && !shop.avatarAllowed(mkUser(), '🐉') && shop.avatarAllowed(u, '🐉', t0 + 1000));
  assert.deepEqual(shop.fxOf(u, t0 + 1000).c, 1);
});

test('ligas: so pontua quem entrou, dentro das datas e do jogo certo; classificacao ordenada', () => {
  const house = { leagues: [] }, t0 = 1e12;
  const c = shop.cleanLeague({ name: 'Liga de Sueca', game: 'sueca', start: t0, end: t0 + 10 * 86400000, prizes: ['Vale 50', 'Vale 25'], sponsor: 'Marca', url: 'http://x.pt' }, null, t0);
  assert.equal(c.sponsor.url, '', 'so https');
  assert.equal(shop.cleanLeague({ name: 'ab' }), null);
  assert.equal(shop.cleanLeague({ name: 'Liga ok', start: t0, end: t0 - 1 }, null, t0), null);
  house.leagues.push({ id: 'L1', scores: {}, ...c });
  const a = mkUser({ id: 'a', name: 'Ana' }), b = mkUser({ id: 'b', name: 'Bruno' }), z = mkUser({ id: 'z', name: 'Zé' });
  shop.leagueRecord(house, a, ['sueca'], true, t0 + 1);                       // ainda nao entrou: nao conta
  assert.ok(shop.leagueJoin(house, a, 'L1', t0 + 1).ok); assert.ok(shop.leagueJoin(house, b, 'L1', t0 + 1).ok);
  shop.leagueRecord(house, a, ['sueca'], true, t0 + 2);                       // 30
  shop.leagueRecord(house, b, ['sueca'], false, t0 + 2);                      // 5
  shop.leagueRecord(house, b, ['bingo'], true, t0 + 2);                       // jogo errado
  shop.leagueRecord(house, b, ['sueca'], true, t0 + 11 * 86400000);           // fora das datas
  const v = shop.leaguesView(house, a, t0 + 3)[0];
  assert.deepEqual(v.top.map((r) => [r.name, r.p]), [['Ana', 30], ['Bruno', 5]]);
  assert.equal(v.me.pos, 1); assert.equal(v.players, 2);
  assert.equal(shop.leagueJoin(house, z, 'L1', t0 + 11 * 86400000).error, 'E_LEAGUE_ENDED');
  assert.equal(shop.leagueJoin(house, z, 'nope').ok, false);
});

test('loja rotativa: determinista, 6 + destaque; conquistas e bloqueios', () => {
  const t0 = Date.UTC(2026, 0, 10, 12), a = shop.todaySet(t0), b = shop.todaySet(t0 + 3600000);
  assert.deepEqual(a, b); assert.equal(a.ids.length, 6); assert.ok(a.featured);
  assert.notDeepEqual(shop.todaySet(t0 + 86400000).ids, a.ids);
  const u = mkUser(), S = { on: true, preview: true };
  const notToday = shop.shopView(mkUser(), S, t0).items.find((i) => i.sale === false && !i.ach && !i.club && !i.def && i.price);
  assert.equal(shop.buy(u, notToday.id, S, t0).error, 'E_NOT_TODAY');
  assert.equal(shop.buy(u, 'fr-laurel', { ...S, rotate: false }, t0).error, 'E_LOCKED');
  assert.equal(shop.usable(u, 'fr-laurel', t0), false);
  u.won = 10; assert.equal(shop.usable(u, 'fr-laurel', t0), true);
  assert.deepEqual(shop.ownedEmotes(mkUser(), t0), []);
  const v = mkUser({ inv: ['em-fun'] }); assert.equal(shop.ownedEmotes(v, t0)[0].emojis.length, 6);
});

import * as pass from '../src/pass.js';
test('passe de epoca: xp, niveis, faixa gratis/clube, colecoes e montra', () => {
  const t0 = Date.UTC(2026, 5, 10), u = mkUser({ balance: 0, coins: 0 });
  for (const r of pass.REWARDS) for (const l of ['free', 'club']) if (r[l].k === 'item') { assert.ok(shop.BY_ID[r[l].id], r[l].id); assert.ok(!shop.BY_ID[r[l].id].club, 'item de clube no passe'); }
  assert.equal(pass.claimPass(u, 'free', 1, t0).error, 'E_PASS_LEVEL');
  pass.passXp(u, 80, t0);
  const r = pass.claimPass(u, 'free', 1, t0); assert.ok(r.ok); assert.equal(u.balance, 100);
  assert.equal(pass.claimPass(u, 'free', 1, t0).error, 'E_PASS_DONE');
  assert.equal(pass.claimPass(u, 'club', 1, t0).error, 'E_CLUB_ONLY');
  u.club = { until: t0 + 1e9 }; assert.ok(pass.claimPass(u, 'club', 1, t0).ok); assert.equal(u.coins, 20);
  pass.passXp(u, 80, t0); assert.ok(pass.claimPass(u, 'free', 2, t0).ok); assert.ok(shop.usable(u, 'ti-night', t0));
  assert.equal(pass.passView(u, t0).lvl, 2);
  assert.equal(pass.passView(u, Date.UTC(2026, 6, 1)).lvl, 0);              // nova epoca: xp volta a 0, itens ficam
  assert.ok(shop.usable(u, 'ti-night', Date.UTC(2026, 6, 1)));
  const v = mkUser({ inv: ['fr-neon', 'pc-neon', 'wn-neon'] });
  assert.equal(pass.claimCollection(v, 'neon', t0).error, 'E_COL_INCOMPLETE');
  v.inv.push('fx-neon'); assert.ok(pass.claimCollection(v, 'neon', t0).ok); assert.ok(shop.usable(v, 'ti-col-neon', t0));
  assert.equal(pass.claimCollection(v, 'neon', t0).error, 'E_PASS_DONE');
  assert.ok(pass.setShowcase(v, ['fr-neon', 'pc-neon'], t0).ok); assert.deepEqual(pass.showcaseOf(v, t0), ['fr-neon', 'pc-neon']);
  assert.equal(pass.setShowcase(v, ['fr-gold'], t0).error, 'E_NOT_OWNED');
  assert.equal(pass.setShowcase(v, ['a', 'b', 'c', 'd'], t0).error, 'E_BAD_CONFIG');
  assert.equal(shop.buy(v, 'fr-season', { on: true, preview: true, rotate: false }, t0).error, 'E_LOCKED');
});

import * as ops from '../src/ops.js';
import { pubProfile } from '../src/profile.js';
test('operacao: estatisticas diarias, erros agrupados e copia sem segredos; perfil publico sem dados privados', () => {
  const now = Date.UTC(2026, 5, 10, 12), store = { house: {}, users: new Map(), save() {} };
  const u = { id: 'u1', name: 'Ana', email: 'a@b.pt', token: 'SEGREDO', pw: 's1$x$y', balance: 123, created: now - 86400000, xp: 0, played: 3, won: 1 };
  store.users.set(u.id, u);
  ops.touch(store, u, now); ops.touch(store, u, now + 1000); assert.equal(store.house.daily['2026-06-10'].dau, 1);
  ops.note(store.house, 'games', 2, now); ops.note(store.house, 'club', 299, now);
  const s = ops.series(store, 3, now); assert.equal(s.length, 3); assert.equal(s[2].games, 2); assert.equal(s[2].club, 299); assert.equal(s[1].signups, 1);
  ops.logError(store, 'client', 'boom', 'a\nb\nc\nd\ne'); ops.logError(store, 'client', 'boom'); assert.equal(store.house.errors.length, 1); assert.equal(store.house.errors[0].n, 2);
  const ex = JSON.stringify(ops.exportData(store, now)); assert.ok(!ex.includes('SEGREDO') && !ex.includes('s1$x$y')); assert.ok(ex.includes('Ana'));
  const pp = JSON.stringify(pubProfile(u, now)); assert.ok(!pp.includes('a@b.pt') && !pp.includes('123') && !pp.includes('SEGREDO'));
  for (let i = 0; i < 100; i++) ops.logError(store, 'server', 'e' + i); assert.equal(store.house.errors.length, 100);
});

import * as packs from '../src/packs.js';
import { applyEvent } from '../src/stripe.js';
test('pacotes, presentes e pedidos de empresas', () => {
  const now = Date.UTC(2026, 5, 10), u = { id: 'u1', name: 'Ana', email: 'a@b.pt' }, store = { house: { settings: {} }, users: new Map([['u1', u]]), save() {} };
  assert.equal(packs.canBuyPack(u, 'nao-existe', store.house).error, 'E_BAD_CONFIG');
  assert.ok(packs.canBuyPack(u, 'neon', store.house).ok);
  const ev = (id, meta, amt = 199, st = 'paid') => ({ type: 'checkout.session.completed', data: { object: { id, mode: 'payment', payment_status: st, client_reference_id: 'u1', amount_total: amt, metadata: { userId: 'u1', ...meta } } } });
  assert.equal(applyEvent(ev('cs_1', { kind: 'pack', pack: 'neon' }, 199, 'unpaid'), store), false);   // nao pago: nada
  assert.ok(!shop.usable(u, 'fr-neon'));
  assert.ok(applyEvent(ev('cs_2', { kind: 'pack', pack: 'neon' }), store));
  for (const i of ['fr-neon', 'pc-neon', 'wn-neon', 'fx-neon']) assert.ok(shop.usable(u, i), i);
  assert.equal(applyEvent(ev('cs_2', { kind: 'pack', pack: 'neon' }), store), false, 'webhook repetido nao duplica');
  assert.equal(u.inv.length, 4); assert.equal(packs.canBuyPack(u, 'neon', store.house).error, 'E_OWNED');
  assert.equal(store.house.daily[new Date().toISOString().slice(0, 10)].shop, 199);
  packs.PACKS.forEach((p) => assert.ok(p.price >= 50));
  store.house.settings.packs = { on: false }; assert.equal(packs.canBuyPack(u, 'gold', store.house).error, 'E_PACKS_OFF'); store.house.settings.packs = { on: true };
  assert.ok(applyEvent(ev('cs_3', { kind: 'gift', gift: 'm3' }, 799), store));
  const g = store.house.gifts[0]; assert.match(g.code, /^ARENA-[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.equal(g.days, 90);
  const v = { id: 'u2', club: { until: now + 86400000 } };
  assert.equal(packs.redeemGift(v, store, 'ARENA-XXXX-XXXX', now).error, 'E_BAD_CODE');
  const r = packs.redeemGift(v, store, g.code.toLowerCase(), now); assert.ok(r.ok); assert.equal(v.club.until, now + 86400000 + 90 * 86400000);
  assert.equal(packs.redeemGift({ id: 'u3' }, store, g.code, now).error, 'E_CODE_USED');
  const w = { id: 'u4' }; for (let i = 0; i < 5; i++) packs.redeemGift(w, store, 'AAAAAAAA', now); assert.equal(packs.redeemGift(w, store, g.code, now).error, 'E_TRY_LATER');
  const base = { name: 'Rui', email: 'rui@empresa.pt', msg: 'Queremos um torneio para 40 pessoas', kind: 'company', people: 40 };
  assert.ok(packs.addLead(store, u, base, now).ok); assert.equal(store.house.leads.length, 1);
  assert.equal(packs.addLead(store, u, { ...base, email: 'invalido' }, now).error, 'E_BAD_CONFIG');
  assert.ok(packs.addLead(store, { id: 'bot' }, { ...base, website: 'x' }, now).ok); assert.equal(store.house.leads.length, 1, 'isco de robots nao guarda');
  packs.addLead(store, u, base, now); packs.addLead(store, u, base, now); assert.equal(packs.addLead(store, u, base, now).error, 'E_TRY_LATER');
});

import * as galo from '../src/galo.js';
import * as moinho from '../src/moinho.js';
test('galo: regras, rondas ao melhor de 3 e bot nunca perde no nivel dificil', () => {
  const st = galo.newGalo();
  assert.equal(galo.play(st, 1, { t: 'place', i: 0 }).ok, false, 'fora de vez');
  assert.ok(galo.play(st, 0, { t: 'place', i: 0 }).ok);
  assert.equal(galo.play(st, 1, { t: 'place', i: 0 }).ok, false, 'casa ocupada');
  assert.equal(galo.play(st, 1, { t: 'place', i: 9 }).ok, false);
  const s2 = galo.newGalo();
  const seq = [[0, 0], [1, 3], [0, 1], [1, 4], [0, 2]];            // X ganha a 1.ª ronda
  for (const [seat, i] of seq) assert.ok(galo.play(s2, seat, { t: 'place', i }).ok);
  assert.equal(s2.wins[0], 1); assert.equal(s2.round, 2); assert.equal(s2.turn, 1, 'comeca quem nao comecou');
  for (let g = 0; g < 100; g++) {
    const s = galo.newGalo(); let k = 0;
    while (!s.done && k++ < 100) { const seat = s.turn; assert.ok(galo.play(s, seat, seat === 0 ? galo.galoBot(s, 0, 3) : galo.galoBot(s, 1, 1)).ok); }
    assert.ok(s.done); if (s.winner === 1) assert.fail('o bot dificil (X) nao devia perder contra o facil');
  }
});
test('moinho: moinhos, remocao, voo e 100 jogos bot contra bot validos', () => {
  assert.equal(moinho.MILLS.length, 16);
  assert.ok(moinho.ADJ.every((a, p) => a.length >= 2 && a.every((q) => moinho.ADJ[q].includes(p))), 'adjacencias simetricas');
  const st = moinho.newMoinho();
  assert.equal(moinho.actions(st).length, 24);
  // brancas fazem moinho em cima (0,1,2); pretas jogam longe
  for (const [seat, to] of [[0, 0], [1, 8], [0, 1], [1, 10], [0, 2]]) assert.ok(moinho.play(st, seat, { t: 'place', to }).ok);
  assert.equal(st.rem, true); assert.equal(st.turn, 0);
  assert.equal(moinho.play(st, 0, { t: 'place', to: 5 }).ok, false, 'tem de remover primeiro');
  assert.equal(moinho.play(st, 0, { t: 'remove', at: 0 }).ok, false, 'nao pode remover peca propria');
  assert.ok(moinho.play(st, 0, { t: 'remove', at: 8 }).ok);
  assert.equal(st.board[8], null); assert.equal(st.turn, 1);
  assert.equal(moinho.count(st, 1), 8);
  // peca num moinho so se retira se todas estiverem em moinho
  const t = moinho.newMoinho(); t.hand = [0, 0]; t.board[0] = t.board[1] = t.board[2] = 1; t.board[5] = 0; t.board[13] = 0; t.board[21] = 0; t.board[16] = 1;
  t.turn = 0; t.rem = true;
  assert.deepEqual(moinho.actions(t).map((a) => a.at), [16], 'protege pecas em moinho');
  // voo com 3 pecas
  const f = moinho.newMoinho(); f.hand = [0, 0]; f.board[0] = f.board[10] = f.board[20] = 0; f.board[4] = f.board[6] = f.board[12] = f.board[14] = 1; f.turn = 0;
  assert.ok(moinho.actions(f).some((a) => a.from === 0 && a.to === 23), 'com 3 pecas voa');
  assert.equal(moinho.play(f, 0, { t: 'move', from: 0, to: 99 }).ok, false);
  for (let g = 0; g < 100; g++) {
    const s = moinho.newMoinho(); let k = 0;
    while (!s.done && k++ < 800) assert.ok(moinho.play(s, s.turn, moinho.moinhoBot(s, s.turn, 1)).ok);
    assert.ok(s.done);
    const r = moinho.result(s); assert.ok(r.draw || r.winnerSeat === 0 || r.winnerSeat === 1);
  }
});

import * as stop from '../src/stop.js';
import { mulberry32 as mb } from '../src/rng.js';
test('stop: pontuacao 10/5/0, letra obrigatoria e contestacao por maioria', () => {
  const ans = [['Ana', 'Aranha', 'Aveiro', 'Ameixa', 'Abajur', 'Azul'], ['Ana', 'Águia', 'Braga', '', 'Abajur', 'azul'], ['Alberto', 'Abelha', 'Angola', 'Amora', 'Anel', 'Amarelo']];
  const { pts } = stop.scoreRound(ans, 'A');
  assert.deepEqual(pts[0], [5, 10, 10, 10, 5, 5]);
  assert.deepEqual(pts[1], [5, 10, 0, 0, 5, 5], 'Braga nao comeca por A; vazio vale 0; acentos e maiusculas ignorados');
  assert.deepEqual(pts[2], [10, 10, 10, 10, 10, 10]);
  assert.equal(stop.scoreRound(ans, 'A', new Set(['0:1'])).pts[0][1], 0, 'resposta anulada');
  const st = stop.newStop(3, mb(3), { isBot: () => false }); stop.start(st, 0); const L = st.letters[0];
  assert.equal(stop.act(st, 0, { t: 'stop' }, 1).ok, false, 'nao pode dar stop sem tudo preenchido');
  stop.act(st, 0, { t: 'fillall', a: Array(6).fill(L + 'xyz') }, 2);
  assert.equal(stop.act(st, 0, { t: 'stop' }, 3).ok, true);
  assert.equal(stop.act(st, 1, { t: 'stop' }, 4).ok, false, 'so um STOP por ronda');
  stop.tick(st, 1e9); assert.equal(st.phase, 'review');
  assert.equal(stop.act(st, 0, { t: 'contest', seat: 0, cat: 0 }, 1e9 + 1).ok, false, 'nao contesta as proprias');
  stop.act(st, 1, { t: 'contest', seat: 0, cat: 0 }, 1e9 + 1);
  assert.equal(stop.view(st, 2).pts[0][0], 10, '1 voto nao chega');
  stop.act(st, 2, { t: 'contest', seat: 0, cat: 0 }, 1e9 + 2);
  assert.equal(stop.view(st, 2).pts[0][0], 0, 'maioria anula');
  assert.equal(stop.view(st, 2).answers.length, 3);
});
test('stop: jogo completo com bots termina e a vista nao revela respostas durante a escrita', () => {
  const st = stop.newStop(4, mb(11), { isBot: (s) => s > 0, level: 'hard' }); let now = 0; stop.start(st, now);
  const v = stop.view(st, 0); assert.ok(!('answers' in v) && Array.isArray(v.filled));
  for (let i = 0; i < 2000 && !st.done; i++) { now += 1000; stop.tick(st, now); }
  assert.ok(st.done); assert.equal(st.history.length, stop.ROUNDS);
  assert.ok(stop.result(st).winners.length >= 1);
});

import * as boxes from '../src/boxes.js';
import { BOX_ITEMS } from '../src/boxitems.js';
import { CATALOG, buy, usable } from '../src/shop.js';
test('caixas: itens exclusivos nao se compram e raridades existem', () => {
  assert.ok(BOX_ITEMS.length >= 30);
  for (const r of ['com', 'rar', 'epi', 'len', 'myt']) assert.ok(BOX_ITEMS.some((i) => i.r === r), 'falta ' + r);
  assert.equal(new Set(CATALOG.map((i) => i.id)).size, CATALOG.length, 'ids repetidos');
  for (const k of Object.keys(boxes.ODDS)) assert.ok(Math.abs(Object.values(boxes.ODDS[k]).reduce((a, b) => a + b, 0) - 100) < 1e-9, 'odds de ' + k);
  const u = { balance: 1e6, inv: [] };
  for (const it of BOX_ITEMS) { assert.equal(buy(u, it.id, { on: true, balance: true, rotate: false }, Date.now(), { adjust() {}, house: {} }).ok, false, it.id); assert.equal(usable(u, it.id), false); }
});
test('caixas: ganham-se so com entrada, com limite diario; abrem uma vez; repetidos vao para o stash', () => {
  const u = { xp: 0 }, now = Date.UTC(2026, 0, 5, 12);
  assert.deepEqual(boxes.earn(u, { win: true, fee: 0, xpBefore: 0, xpAfter: 30, streak: 1 }, now), [], 'treino/gratis nao da caixas');
  let got = [];
  for (let i = 0; i < 3; i++) got = got.concat(boxes.earn(u, { win: true, fee: 100, xpBefore: 0, xpAfter: 0, streak: 1 }, now));
  assert.deepEqual(got, ['bronze'], '3 vitorias = 6 pontos = 1 bronze');
  assert.deepEqual(boxes.earn(u, { win: true, fee: 100, xpBefore: 0, xpAfter: 0, streak: 5 }, now), ['gold'], '5 seguidas = ouro');
  assert.ok(boxes.earn(u, { win: false, fee: 100, xpBefore: 50, xpAfter: 300, streak: 0 }, now).includes('silver'), 'subir de nivel = prata');
  for (let i = 0; i < 60; i++) boxes.earn(u, { win: true, fee: 100, xpBefore: 0, xpAfter: 0, streak: 1 }, now);
  assert.ok(u.box.day.n <= boxes.DAILY_CAP, 'limite diario');
  const r = boxes.open(u, 'bronze', now, mulberry32(1)); assert.equal(r.ok, true); assert.ok(u.inv.includes(r.id));
  u.box.n.gold = 40; const seen = new Set();
  for (let i = 0; i < 40; i++) { const x = boxes.open(u, 'gold', now, mulberry32(i + 7)); assert.equal(x.ok, true); seen.add(x.r); assert.ok(x.r !== 'com', 'ouro nunca da comum'); }
  assert.ok(seen.has('rar') && seen.has('epi'), 'ouro da raras e epicas'); assert.ok(!('pity' in boxes.state(u)), 'sem garantias');
  assert.ok(Object.values(u.stash ?? {}).some((n) => n > 0) || u.inv.length === new Set(u.inv).size, 'sem duplicados em inv');
  assert.equal(new Set(u.inv).size, u.inv.length);
  assert.equal(boxes.open(u, 'silver', now).ok, boxes.view(u, now).n.silver > 0, 'sem caixa nao abre');
  assert.equal(boxes.open({}, 'x').ok, false);
});
test('caixas: distribuicao de raridades segue as probabilidades publicadas', () => {
  const rng = mulberry32(99), c = { com: 0, rar: 0, epi: 0, len: 0 }, N = 4000;
  for (let i = 0; i < N; i++) { const u = { box: { n: { bronze: 1 }, pity: { bronze: 0 } } }; c[boxes.open(u, 'bronze', Date.now(), rng).r]++; }
  assert.ok(Math.abs(c.com / N - 0.70) < 0.04 && Math.abs(c.rar / N - 0.25) < 0.04 && c.len / N < 0.03, JSON.stringify(c));
});

import * as mk from '../src/market.js';
const fakeStore = () => { const users = new Map(); return { users, house: {}, adjust(u, d) { u.balance += d; }, save() {} }; };
const mkP = (id, o = {}) => ({ id, name: id, balance: 5000, created: 0, inv: [], club: { until: 9e15 }, ...o });
test('mercado: vender, comprar, comissao, limites e anti-abuso', () => {
  const st = fakeStore(), now = 10 * 86400000, a = mkP('a', { inv: ['fr-plasma', 'dk-holo'], stash: { 'fr-plasma': 1 }, eq: { frame: 'fr-plasma', deck: 'dk-holo' } }), b = mkP('b');
  st.users.set('a', a); st.users.set('b', b);
  assert.equal(mk.list(a, st, 'fr-gold', 500, now).error, 'E_BAD_CONFIG', 'so itens das caixas');
  assert.equal(mk.list(mkP('nc', { club: null, inv: ['fr-plasma'] }), st, 'fr-plasma', 500, now).error, 'E_CLUB_ONLY', 'so membros vendem');
  assert.equal(mk.list(a, st, 'fr-plasma', 5, now).error, 'E_MKT_PRICE'); assert.equal(mk.list(a, st, 'fr-plasma', 999999, now).error, 'E_MKT_PRICE');
  assert.equal(mk.list(mkP('n', { created: now - 1000, inv: ['fr-plasma'] }), st, 'fr-plasma', 500, now).error, 'E_MKT_NEW', 'conta nova espera');
  assert.equal(mk.list(a, st, 'fr-galaxy', 5000, now).error, 'E_NOT_OWNED');
  assert.equal(mk.list(a, st, 'fr-plasma', 500, now).ok, true);
  assert.equal(a.stash?.['fr-plasma'] ?? 0, 0, 'saiu a copia repetida'); assert.ok(a.inv.includes('fr-plasma') && a.eq.frame === 'fr-plasma', 'ainda tem uma copia equipada');
  assert.equal(mk.list(a, st, 'dk-holo', 600, now).ok, true); assert.ok(!a.inv.includes('dk-holo') && !a.eq.deck, 'ultima copia sai e desequipa');
  const lid = st.house.market.listings[0].id;
  assert.equal(mk.buy(a, st, lid, now).error, 'E_MKT_OWN'); assert.equal(mk.buy(mkP('nc2', { club: null }), st, lid, now).error, 'E_CLUB_ONLY', 'so membros compram');
  b.balance = 100; assert.equal(mk.buy(b, st, lid, now).error, 'E_INSUFFICIENT'); b.balance = 5000;
  assert.equal(mk.buy(b, st, 'zzz', now).error, 'E_MKT_GONE');
  const r = mk.buy(b, st, lid, now); assert.equal(r.ok, true);
  assert.equal(b.balance, 4500); assert.equal(a.balance, 5000 + 475, 'vendedor recebe 95%'); assert.equal(st.house.marketFee, 25);
  assert.ok(b.inv.includes('fr-plasma')); assert.equal(mk.buy(b, st, lid, now).error, 'E_MKT_GONE', 'nao se compra duas vezes');
  const c = mk.cancel(a, st, st.house.market.listings[0].id); assert.equal(c.ok, true); assert.ok(a.inv.includes('dk-holo'), 'cancelar devolve');
  assert.equal(mk.cancel(b, st, 'm1').error, 'E_MKT_GONE');
  for (let i = 0; i < 12; i++) { b.stash = { 'fr-pulse': 1 }; b.inv.push('fr-pulse'); const x = mk.list(b, st, 'fr-pulse', 50, now); if (i >= mk.MAX_LISTINGS) assert.equal(x.error, 'E_MKT_FULL'); }
  const v = mk.view(b, st, now); assert.equal(v.mine.length, mk.MAX_LISTINGS); assert.equal(v.ref['fr-plasma'], 500);
});
test('mercado: destacar anuncio gasta moedas e passa para o topo; nao converte em euros', () => {
  const st = fakeStore(), now = 10 * 86400000, a = mkP('a', { inv: ['fr-pulse'], stash: { 'fr-pulse': 2 }, coins: 30 }); st.users.set('a', a);
  assert.equal(mk.list(a, st, 'fr-pulse', 100, now, true).ok, true); assert.equal(a.coins, 5, 'gastou 25 moedas');
  assert.equal(mk.list(a, st, 'fr-pulse', 50, now, true).error, 'E_NO_COINS'); assert.equal(a.balance, 5000, 'saldo intacto');
  assert.equal(mk.list(a, st, 'fr-pulse', 50, now).ok, true);
  const v = mk.view(a, st, now); assert.equal(v.listings[0].price, 100, 'destacado primeiro, mesmo mais caro'); assert.equal(v.listings[0].boost, true);
  assert.equal(mk.view(a, st, now + 25 * 3600000).listings[0].price, 50, 'destaque expira em 24 h');
});
test('mercado: contrato de 5 repetidos sobe uma raridade, nunca da mitico', () => {
  const u = mkP('c', { inv: ['fr-pulse', 'dk-carbon'], stash: { 'fr-pulse': 3, 'dk-carbon': 2 } });
  assert.equal(mk.contract(mkP('d', { stash: { 'fr-pulse': 4 } }), 'com').error, 'E_CONTRACT', 'faltam repetidos');
  const r = mk.contract(u, 'com', Date.now(), mulberry32(3)); assert.equal(r.ok, true); assert.equal(r.r, 'rar');
  assert.equal(Object.values(u.stash).reduce((a, b) => a + b, 0), 0, 'gastou 5 repetidos');
  assert.equal(mk.contract(mkP('e', { stash: { 'fr-galaxy': 9 } }), 'len').ok, false, 'lendario nao sobe para mitico');
  for (let i = 0; i < 200; i++) { const x = mkP('f', { stash: { 'fr-plasma': 5 } }); assert.notEqual(mk.contract(x, 'epi', Date.now(), mulberry32(i)).r, 'myt'); }
});

test('admin:reset repoe a conta ao estado inicial mantendo login', async () => {
  const { adminHandle } = await import('../src/admin.js');
  const u = { id: 'u_x', name: 'A', email: 'a@x.pt', pw: 'h', admin: true, created: 1, balance: 99999, inv: ['a'], stash: { a: 2 }, coins: 50, club: { until: 9e15 }, played: 9, won: 4 };
  const store = { users: new Map([['u_x', u]]), house: { settings: {}, audit: [] }, audit() {}, save() {} };
  const env = { mgr: { userRoom: new Map() }, store, lobbyChanged() {} };
  adminHandle(env, u, { t: 'admin:reset', id: 'u_x' }, () => {}, { sendUser() {} });
  assert.equal(u.email, 'a@x.pt'); assert.equal(u.pw, 'h'); assert.equal(u.admin, true);
  assert.equal(u.balance, 1000); assert.equal(u.inv, undefined); assert.equal(u.coins, undefined); assert.equal(u.club, undefined); assert.equal(u.played, 0);
});

test('duelo: motor deterministico, zonas de largada e fim por rei', async () => {
  const E = await import('../public/duelo-engine.js');
  const a = E.simulate({ seed: 5, level: 'normal', deck: E.DEFAULT_DECK, plays: [{ t: 40, s: 0, x: 4, y: 22 }] });
  const b = E.simulate({ seed: 5, level: 'normal', deck: E.DEFAULT_DECK, plays: [{ t: 40, s: 0, x: 4, y: 22 }] });
  assert.deepEqual(a, b);
  const g = E.makeDuel(9, 'none', E.DEFAULT_DECK);
  assert.equal(g.canPlace(0, 9, 10, false), false);      // lado do inimigo
  assert.equal(g.canPlace(0, 9, 24, false), true);
  assert.equal(g.canPlace(0, 9, 10, true), true);        // feiticos em qualquer lado
  const king = g.towers[2]; g.hurt(king, 99999, 1);
  assert.equal(g.over, true); assert.equal(g.result, 1);
  assert.equal(E.validDeck(E.DEFAULT_DECK), true); assert.equal(E.validDeck(['galo']), false);
});
test('duelo: o servidor repete a partida e so ele decide os trofeus', async () => {
  const D = await import('../src/duelo.js'), E = await import('../public/duelo-engine.js');
  const u = { id: 'u_d', name: 'A' };
  const t0 = 1_000_000_000_000;
  const seed = D.start(u, t0);
  assert.equal(D.submit(u, { seed: seed + 1, level: 'normal', deck: E.DEFAULT_DECK, plays: [] }, t0 + 4e5).ok, false);      // semente errada
  D.start(u, t0); u.duelo.pending.seed = seed;
  const r = D.submit(u, { seed, level: 'normal', deck: E.DEFAULT_DECK, plays: [] }, t0 + 4e5);
  assert.equal(r.ok, true); assert.equal(r.result, 1); assert.equal(u.duelo.tr, 0);                 // derrota sem trofeus: nao desce abaixo de 0
  assert.equal(D.submit(u, { seed, level: 'normal', deck: E.DEFAULT_DECK, plays: [] }, t0 + 4e5).ok, false);                 // semente de uso unico
  D.start(u, t0); const s2 = u.duelo.pending.seed;
  assert.equal(D.submit(u, { seed: s2, level: 'normal', deck: E.DEFAULT_DECK, plays: [] }, t0 + 1000).ok, false);            // acabou depressa demais
  D.start(u, t0); const s3 = u.duelo.pending.seed;
  assert.equal(D.submit(u, { seed: s3, level: 'normal', deck: ['galo'], plays: [] }, t0 + 4e5).ok, false);                    // baralho invalido
});

test('duelo: energia x2 no ultimo minuto e prorrogacao x3 com morte subita', async () => {
  const D = await import('../public/duelo-engine.js');
  const g = D.makeDuel(3, 'easy', D.DEFAULT_DECK);
  assert.equal(g.mult, 1);
  g.tick = (D.MATCH_SECS - 61) / D.TICK; g.step(); assert.equal(g.mult, 1);
  g.tick = (D.MATCH_SECS - 59) / D.TICK; g.step(); assert.equal(g.mult, 2);
  g.tick = D.MATCH_SECS / D.TICK - 1; g.crowns = [0, 0]; g.step(); g.step();
  assert.equal(g.ot, true); assert.equal(g.mult, 3); assert.equal(g.over, false);
  g.crowns[0] = 1; g.step(); assert.equal(g.over, true); assert.equal(g.result, 0);
});

test('duelo: cartas desbloqueiam por troféus e o servidor recusa baralhos com cartas bloqueadas', async () => {
  const D = await import('../src/duelo.js'), E = await import('../public/duelo-engine.js');
  assert.equal(E.unlockAt('lanceiros'), 0); assert.ok(E.unlockAt('golem') > E.unlockAt('canhao'));
  const u = { id: 'u_p', name: 'P' }, t0 = 1_000_000_000_000;
  const deck = ['lanceiros', 'espadachim', 'arqueiros', 'cavaleiro', 'mago', 'ariete', 'bolafogo', 'golem'];
  const seed = D.start(u, t0);
  assert.equal(D.submit(u, { seed, level: 'normal', deck, plays: [] }, t0 + 4e5).ok, false);     // golem ainda bloqueado
  D.state(u).best = 1200;
  const s2 = D.start(u, t0);
  assert.equal(D.submit(u, { seed: s2, level: 'normal', deck, plays: [] }, t0 + 4e5).ok, true);
  const v = { id: 'u_q', name: 'Q' }; D.state(v).best = 40; D.state(v).tr = 40;
  const s3 = D.start(v, t0), r = D.submit(v, { seed: s3, level: 'easy', deck: E.DEFAULT_DECK, plays: [] }, t0 + 4e5);
  assert.ok(Array.isArray(r.unl));
});

test('duelo online: o servidor emparelha, corre a partida e os clientes chegam ao mesmo resultado', async () => {
  const { Pvp } = await import('../src/dpvp.js'), E = await import('../public/duelo-engine.js');
  const msgs = new Map(); const sendUser = (id, o) => { (msgs.get(id) ?? msgs.set(id, []).get(id)).push(o); };
  const pvp = new Pvp({ save() {} }, { sendUser, isOnline: () => true });
  const A = { id: 'pa', name: 'A', duelo: { tr: 0, w: 0, l: 0, d: 0, best: 0 } }, B = { id: 'pb', name: 'B', duelo: { tr: 10, w: 0, l: 0, d: 0, best: 10 } };
  assert.equal(pvp.enqueue(A, E.DEFAULT_DECK).ok, true); assert.equal(pvp.enqueue(A, E.DEFAULT_DECK).ok, false);   // ja na fila
  assert.equal(pvp.enqueue(B, ['golem', ...E.DEFAULT_DECK.slice(1)]).ok, false);                                // carta bloqueada
  assert.equal(pvp.enqueue(B, E.DEFAULT_DECK).ok, true);
  const ma = msgs.get('pa').find((m) => m.t === 'dmatch'), mb = msgs.get('pb').find((m) => m.t === 'dmatch');
  assert.ok(ma && mb); assert.equal(ma.seed, mb.seed); assert.notEqual(ma.me, mb.me);
  const m = [...pvp.matches.values()][0]; m.startAt = Date.now() - 1000;
  const us = { pa: A, pb: B };
  // cada jogador joga a 1a carta a meio do tempo
  for (let i = 0; i < 6000 && !m.over; i++) {
    m.startAt -= 50;                                           // acelera o relogio da partida
    if (i % 40 === 5) for (const u of [A, B]) { const me = ma.me === 0 ? (u === A ? 0 : 1) : (u === A ? 1 : 0); pvp.play(u, { s: i % 4, x: 9, y: me === 0 ? 22 : 10 }); m.lastPlay = [0, 0]; }
    pvp.loop();
  }
  assert.equal(m.over, true);
  const end = msgs.get('pa').find((x) => x.t === 'dend'); assert.ok(end);
  // cliente: repete a partida com as jogadas recebidas
  const g = new E.Duel({ seed: ma.seed, level: 'none', decks: ma.decks }), plays = msgs.get('pa').filter((x) => x.t === 'dtick').flatMap((x) => x.plays);
  let i = 0; while (!g.over && g.tick < 5000) { while (i < plays.length && plays[i].t <= g.tick) { const p = plays[i++]; g.play(p.team, p.s, p.x, p.y); } g.step(); g.events.length = 0; }
  assert.equal(g.result, end.result); assert.deepEqual(g.crowns, end.crowns);
  pvp.timer && clearInterval(pvp.timer);
});

test('duelo online: sala com codigo, codigo invalido e abandono', async () => {
  const { Pvp } = await import('../src/dpvp.js'), E = await import('../public/duelo-engine.js');
  const msgs = new Map(); const pvp = new Pvp({ save() {} }, { sendUser: (id, o) => { (msgs.get(id) ?? msgs.set(id, []).get(id)).push(o); }, isOnline: () => true });
  const A = { id: 'ca', name: 'A' }, B = { id: 'cb', name: 'B' };
  assert.equal(pvp.makeRoom(A, E.DEFAULT_DECK).ok, true);
  const code = msgs.get('ca').find((x) => x.t === 'dwait').code; assert.match(code, /^[A-Z2-9]{5}$/);
  assert.equal(pvp.joinRoom(B, 'XXXXX', E.DEFAULT_DECK).ok, false);
  assert.equal(pvp.joinRoom(A, code, E.DEFAULT_DECK).ok, false);          // nao entra na propria sala
  assert.equal(pvp.joinRoom(B, code.toLowerCase(), E.DEFAULT_DECK).ok, true);
  const m = [...pvp.matches.values()][0]; assert.equal(m.ranked, false);
  pvp.leave(B); const end = msgs.get('ca').find((x) => x.t === 'dend'); assert.ok(end); assert.equal(end.delta, 0);   // sala de amigos: sem troféus
  clearInterval(pvp.timer);
});
