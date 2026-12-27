import { secureRng } from './rng.js';
import * as Sueca from './sueca.js';
import * as SD from './subedesce.js';
import * as Bingo from './bingo.js';
import * as Bisca from './bisca.js';
import * as Copas from './copas.js';
import * as Domino from './domino.js';
import * as Damas from './damas.js';
import { fxOf, leagueRecord, isClub, BY_ID, usable } from './shop.js';
import { roomPerks, noteGame, cleanChat, isMuted } from './club.js';
import { normPrize, awardPrize, normUserPrize, takePrizes, returnPrize } from './prizes.js';
import { ageOk } from './market.js';
import { suecaBot, sdBid, sdPlay, biscaBot, copasBot, dominoBot } from './bots.js';
import { damasBot } from './damas.js';
import * as Galo from './galo.js';
import * as Moinho from './moinho.js';
import * as Stop from './stop.js';
import * as Imp from './impostor.js';
import { note } from './ops.js';
import { randomSeed, sha256hex, stageSeed, seededRng } from './fair.js';
import { ensure, canSpend, noteSpend, recordGame, publicProfile } from './profile.js';

export const RAKE = 0.10;       // comissao da casa
export const LINE_SHARE = 0.20; // % do premio liquido do bingo que vai para a "linha"

const F = globalThis.process?.env?.FAST ? 1 / 25 : 1;
const t = (ms) => Math.max(15, Math.round(ms * F));
export const T = {
  COUNTDOWN: t(5000), TURN: t(20000), TICK: t(1000), BOT: t(700), ABSENT: t(1800),
  TRICK: t(1900), ROUND: t(3200), BINGO: t(2200), CLEANUP: t(180000),
};

export const GAMES = { sueca: {}, bisca: {}, copas: {}, domino: {}, damas: {}, galo: {}, moinho: {}, stop: {}, impostor: {}, subedesce: {}, bingo: {} };
const TWO = ['damas', 'galo', 'moinho'];
const SOLO = ['stop', 'impostor'];                     // so treino e mesa de amigos (gratis): precisam de validacao humana das palavras
const isSolo = (g) => g === 'copas' || g === 'stop' || g === 'impostor';   // jogos em que cada um joga por si (sem duplas)   // jogos de 2 jogadores, so em salas fixas e treino

// Torneios criados por jogadores
export const FEES = [50, 100, 200, 300, 500, 1000, 1500, 2000, 5000];          // cêntimos
export const RAKE_OPTIONS = [0, 5, 10, 15];                  // % da comissão
export const PAYOUTS = { winner: [1], top2: [0.7, 0.3], podium: [0.6, 0.3, 0.1] };
export const MAX_GAMES = 4;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// reparte o prémio pela classificação (empates dividem os lugares em conjunto)
export function rankPayouts(totals, net, shares) {
  const n = totals.length, order = [...Array(n).keys()].sort((a, b) => totals[b] - totals[a]);
  const payouts = Array(n).fill(0); let i = 0;
  while (i < n) {
    let j = i; while (j + 1 < n && totals[order[j + 1]] === totals[order[i]]) j++;
    const grp = order.slice(i, j + 1); let sh = 0;
    for (let k = i; k <= j; k++) sh += shares[k] ?? 0;
    const each = Math.floor((net * sh) / grp.length);
    grp.forEach((sd) => (payouts[sd] = each)); i = j + 1;
  }
  return payouts;
}

export const PRESETS = [
  // fee em cêntimos de euro
  { key: 'sueca-100', game: 'sueca', fee: 100, seats: 4 },
  { key: 'sueca-200', game: 'sueca', fee: 200, seats: 4 },
  { key: 'sueca-500', game: 'sueca', fee: 500, seats: 4 },
  { key: 'bisca-100', game: 'bisca', fee: 100, seats: 4 },
  { key: 'bisca-200', game: 'bisca', fee: 200, seats: 4 },
  { key: 'copas-100', game: 'copas', fee: 100, seats: 4 },
  { key: 'copas-200', game: 'copas', fee: 200, seats: 4 },
  { key: 'domino-100', game: 'domino', fee: 100, seats: 4 },
  { key: 'domino-200', game: 'domino', fee: 200, seats: 4 },
  { key: 'damas-100', game: 'damas', fee: 100, seats: 2 },
  { key: 'damas-200', game: 'damas', fee: 200, seats: 2 },
  { key: 'galo-50', game: 'galo', fee: 50, seats: 2 },
  { key: 'galo-100', game: 'galo', fee: 100, seats: 2 },
  { key: 'moinho-100', game: 'moinho', fee: 100, seats: 2 },
  { key: 'moinho-200', game: 'moinho', fee: 200, seats: 2 },
  { key: 'subedesce-100', game: 'subedesce', fee: 100, seats: 4 },
  { key: 'subedesce-500', game: 'subedesce', fee: 500, seats: 4 },
  { key: 'bingo-50', game: 'bingo', fee: 50, seats: 10 },
  { key: 'bingo-200', game: 'bingo', fee: 200, seats: 10 },
];

const BOT_NAMES = ['Rui', 'Inês', 'Tiago', 'Marta', 'Duarte', 'Sofia', 'Gonçalo', 'Beatriz', 'Miguel', 'Carla', 'Hugo', 'Rita'];
const noShuffle = (games) => games.every((g) => TWO.includes(g) || SOLO.includes(g));   // sem baralhagem nao ha prova a mostrar
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const LEVELS = ['easy', 'normal', 'hard'];
const split = (total, ids) => (ids.length ? Math.floor(total / ids.length) : 0);

/* ---------- adaptadores: ligam cada motor ao ciclo da sala ---------- */
function makeAdapter(game, n, rng, opts = {}) {
  if (game === 'sueca') {
    const st = Sueca.newSueca(rng); if (opts.renounce) st.renounce = true;
    return {
      game, tick: false, st,
      actor: () => (st.done || st.pending ? null : st.turn),
      bot: (seat) => ({ t: 'play', card: suecaBot(st, seat) }),
      weak: (seat) => ({ t: 'play', card: pick(Sueca.legal(st, seat)) }),
      act: (seat, a) => (a?.t === 'play' ? Sueca.play(st, seat, a.card) : a?.t === 'accuse' ? Sueca.accuse(st, seat, a.seat) : { ok: false, error: 'E_BAD_ACTION' }),
      resolveDelay: () => (st.pending ? { ms: T.TRICK, fn: () => Sueca.finishTrick(st) } : null),
      done: () => st.done,
      log: () => ({ decks: st.deckLog }),
      view: (seat) => ({
        game, you: seat, hand: st.hands[seat], legal: st.turn === seat && !st.pending && !st.done ? (st.renounce ? st.hands[seat].slice() : Sueca.legal(st, seat)) : [], renounce: !!st.renounce, forfeit: st.forfeit ?? null,
        trump: st.trump, trumpCard: st.trumpCard, dealer: st.dealer, turn: st.done || st.pending ? null : st.turn, trick: st.trick,
        pending: st.pending, counts: st.hands.map((h) => h.length), points: st.points, tricksWon: st.tricksWon,
        lastTrick: st.lastTrick, done: st.done,
      }),
      settle(pool, net, fee) {
        const r = Sueca.result(st);
        const payouts = Array(n).fill(0);
        if (r.winnerTeam === null) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.draw' } }; }
        const ws = [0, 1, 2, 3].filter((s) => Sueca.team(s) === r.winnerTeam);
        ws.forEach((s) => (payouts[s] = split(net, ws)));
        return { payouts, winners: ws, summary: r.forfeit ? { k: r.forfeit.ok ? 'sum.renounce' : 'sum.renounce.bad', seat: r.forfeit.ok ? r.forfeit.target : r.forfeit.accuser, ...(r.forfeit.proof ?? {}) } : { k: 'sum.sueca', a: r.points[r.winnerTeam], b: r.points[1 - r.winnerTeam] } };
      },
    };
  }
  if (game === 'bisca') {
    const st = Bisca.newBisca(rng); if (opts.renounce) st.renounce = true;
    return {
      game, tick: false, st,
      actor: () => (st.done || st.pending ? null : st.turn),
      bot: (seat) => ({ t: 'play', card: biscaBot(st, seat) }),
      weak: (seat) => ({ t: 'play', card: pick(Bisca.legal(st, seat)) }),
      act: (seat, a) => (a?.t === 'play' ? Bisca.play(st, seat, a.card) : a?.t === 'accuse' ? Bisca.accuse(st, seat, a.seat) : { ok: false, error: 'E_BAD_ACTION' }),
      resolveDelay: () => (st.pending ? { ms: T.TRICK, fn: () => Bisca.finishTrick(st) } : null),
      done: () => st.done,
      log: () => ({ decks: st.deckLog }),
      view: (seat) => ({
        game, you: seat, hand: st.hands[seat], legal: st.turn === seat && !st.pending && !st.done ? (st.renounce ? st.hands[seat].slice() : Bisca.legal(st, seat)) : [], renounce: !!st.renounce, forfeit: st.forfeit ?? null,
        trump: st.trump, trumpCard: st.trumpCard, stock: st.stock.length, dealer: st.dealer, turn: st.done || st.pending ? null : st.turn, trick: st.trick,
        pending: st.pending, counts: st.hands.map((h) => h.length), points: st.points, tricksWon: st.tricksWon,
        trickCount: st.trickCount, lastTrick: st.lastTrick, done: st.done,
      }),
      settle(pool, net, fee) {
        const r = Bisca.result(st);
        const payouts = Array(n).fill(0);
        if (r.winnerTeam === null) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.draw' } }; }
        const ws = [0, 1, 2, 3].filter((s) => Bisca.team(s) === r.winnerTeam);
        ws.forEach((s) => (payouts[s] = split(net, ws)));
        return { payouts, winners: ws, summary: r.forfeit ? { k: r.forfeit.ok ? 'sum.renounce' : 'sum.renounce.bad', seat: r.forfeit.ok ? r.forfeit.target : r.forfeit.accuser, ...(r.forfeit.proof ?? {}) } : { k: 'sum.sueca', a: r.points[r.winnerTeam], b: r.points[1 - r.winnerTeam] } };
      },
    };
  }
  if (game === 'copas') {
    const st = Copas.newCopas(rng);
    return {
      game, tick: false, st,
      actor: () => (st.done || st.pending ? null : st.turn),
      bot: (seat) => ({ t: 'play', card: copasBot(st, seat) }),
      weak: (seat) => ({ t: 'play', card: pick(Copas.legal(st, seat)) }),
      act: (seat, a) => (a?.t === 'play' ? Copas.play(st, seat, a.card) : { ok: false, error: 'E_BAD_ACTION' }),
      resolveDelay: () => (st.pending ? { ms: T.TRICK, fn: () => Copas.finishTrick(st) } : null),
      done: () => st.done,
      log: () => ({ decks: st.deckLog }),
      view: (seat) => ({
        game, you: seat, hand: st.hands[seat], legal: st.turn === seat && !st.pending && !st.done ? Copas.legal(st, seat) : [],
        dealer: st.dealer, turn: st.done || st.pending ? null : st.turn, trick: st.trick, pending: st.pending,
        counts: st.hands.map((h) => h.length), points: st.points, tricksWon: st.tricksWon, trickCount: st.trickCount,
        lastTrick: st.lastTrick, done: st.done,
      }),
      settle(pool, net) {
        const ws = Copas.winners(st);
        const payouts = Array(n).fill(0);
        ws.forEach((s) => (payouts[s] = split(net, ws)));
        return { payouts, winners: ws, summary: { k: 'sum.copas', scores: st.points.join(' / ') } };
      },
    };
  }
  if (game === 'domino') {
    const st = Domino.newDomino(rng);
    return {
      game, tick: false, st,
      actor: () => (st.done ? null : st.turn),
      bot: (seat) => dominoBot(st, seat),
      weak: (seat) => { const mv = Domino.moves(st, seat); return mv.length ? { t: 'play', ...pick(mv) } : { t: 'pass' }; },
      act: (seat, a) => Domino.play(st, seat, a || {}),
      resolveDelay: () => null,
      done: () => st.done,
      log: () => ({ decks: st.deckLog }),
      view: (seat) => ({
        game, you: seat, hand: st.hands[seat], moves: st.turn === seat && !st.done ? Domino.moves(st, seat) : [],
        board: st.board, ends: Domino.ends(st), start: st.start, dealer: st.dealer, turn: st.done ? null : st.turn,
        counts: st.hands.map((h) => h.length), passes: st.passes, done: st.done,
        hands: st.done ? st.hands : undefined,
      }),
      settle(pool, net, fee) {
        const r = Domino.result(st);
        const payouts = Array(n).fill(0);
        if (r.winnerTeam === null) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.dominodraw' } }; }
        const ws = [0, 1, 2, 3].filter((s) => Domino.team(s) === r.winnerTeam);
        ws.forEach((s) => (payouts[s] = split(net, ws)));
        return { payouts, winners: ws, summary: { k: r.blocked ? 'sum.dominoblock' : 'sum.domino', a: r.pips[r.winnerTeam], b: r.pips[1 - r.winnerTeam] } };
      },
    };
  }
  if (game === 'damas') {
    const st = Damas.newDamas();
    return {
      game, tick: false, st,
      actor: () => (st.done ? null : st.turn),
      bot: (seat, lv) => damasBot(st, seat, lv === 'easy' ? 1 : lv === 'hard' ? 3 : 2),
      act: (seat, a) => Damas.play(st, seat, a || {}),
      resolveDelay: () => null,
      done: () => st.done,
      log: () => ({}),
      view: (seat) => ({
        game, you: seat, board: st.board, turn: st.done ? null : st.turn, moves: st.turn === seat && !st.done ? Damas.moves(st, seat).map((m) => ({ from: m.from, to: m.path[m.path.length - 1], caps: m.caps.length })) : [],
        last: st.last, counts: [Damas.count(st.board, 0), Damas.count(st.board, 1)], quiet: st.quiet, done: st.done,
      }),
      settle(pool, net, fee) {
        const r = Damas.result(st), payouts = Array(n).fill(0);
        if (r.draw) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.damasdraw' } }; }
        payouts[r.winnerSeat] = net;
        return { payouts, winners: [r.winnerSeat], summary: { k: 'sum.damas', a: Damas.count(st.board, r.winnerSeat), b: Damas.count(st.board, 1 - r.winnerSeat) } };
      },
    };
  }
  if (game === 'stop') {
    const st = Stop.newStop(n, rng, { level: opts.level, isBot: opts.isBot });
    Stop.start(st);
    return {
      game, tick: true, simul: true, tickMs: T.TICK, st,
      draw: () => Stop.tick(st),
      act: (seat, a) => Stop.act(st, seat, a || {}),
      done: () => st.done,
      log: () => ({}),
      view: (seat) => Stop.view(st, seat),
      settle(pool, net) {
        const r = Stop.result(st), payouts = Array(n).fill(0);
        r.winners.forEach((w) => (payouts[w] = split(net, r.winners)));
        return { payouts, winners: r.winners, summary: { k: 'sum.stop', a: r.top, n: r.winners.length } };
      },
    };
  }
  if (game === 'impostor') {
    const st = Imp.newImpostor(n, rng, { impostors: opts.impostors, hints: opts.hints, talk: opts.talk, level: opts.level, isBot: opts.isBot });
    Imp.start(st);
    return {
      game, tick: true, simul: true, tickMs: T.TICK, st,
      draw: () => Imp.tick(st),
      act: (seat, a) => Imp.act(st, seat, a || {}),
      done: () => st.done,
      log: () => ({}),
      view: (seat) => Imp.view(st, seat),
      settle() {
        const r = Imp.result(st), payouts = Array(n).fill(0);
        return { payouts, winners: r.winners, summary: { k: 'sum.imp.' + r.reason, word: r.word, imps: r.imps } };
      },
    };
  }
  if (game === 'galo') {
    const st = Galo.newGalo();
    return {
      game, tick: false, st,
      actor: () => (st.done ? null : st.turn),
      bot: (seat, lv) => Galo.galoBot(st, seat, lv === 'easy' ? 1 : lv === 'hard' ? 3 : 2),
      act: (seat, a) => Galo.play(st, seat, a || {}),
      resolveDelay: () => null,
      done: () => st.done,
      log: () => ({}),
      view: (seat) => ({ game, you: seat, board: st.board, turn: st.done ? null : st.turn, moves: Galo.moves(st, seat), last: st.last, prev: st.prev, wins: st.wins, round: st.round, starter: st.starter, done: st.done }),
      settle(pool, net, fee) {
        const r = Galo.result(st), payouts = Array(n).fill(0);
        if (r.draw) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.galodraw' } }; }
        payouts[r.winnerSeat] = net;
        return { payouts, winners: [r.winnerSeat], summary: { k: 'sum.galo', a: st.wins[r.winnerSeat], b: st.wins[1 - r.winnerSeat] } };
      },
    };
  }
  if (game === 'moinho') {
    const st = Moinho.newMoinho();
    return {
      game, tick: false, st,
      actor: () => (st.done ? null : st.turn),
      bot: (seat, lv) => Moinho.moinhoBot(st, seat, lv === 'easy' ? 1 : lv === 'hard' ? 3 : 2),
      act: (seat, a) => Moinho.play(st, seat, a || {}),
      resolveDelay: () => null,
      done: () => st.done,
      log: () => ({}),
      view: (seat) => ({ game, you: seat, board: st.board, hand: st.hand, turn: st.done ? null : st.turn, rem: st.rem, moves: Moinho.moves(st, seat), last: st.last, counts: [Moinho.count(st, 0), Moinho.count(st, 1)], quiet: st.quiet, done: st.done }),
      settle(pool, net, fee) {
        const r = Moinho.result(st), payouts = Array(n).fill(0);
        if (r.draw) { payouts.fill(fee); return { payouts, winners: [], summary: { k: 'sum.moinhodraw' } }; }
        payouts[r.winnerSeat] = net;
        return { payouts, winners: [r.winnerSeat], summary: { k: 'sum.moinho', a: Moinho.count(st, r.winnerSeat), b: Moinho.count(st, 1 - r.winnerSeat) } };
      },
    };
  }
  if (game === 'subedesce') {
    const st = SD.newSD(n, rng);
    return {
      game, tick: false, st,
      actor: () => ((st.phase === 'bid' || st.phase === 'play') && !st.pending ? st.turn : null),
      bot: (seat) => (st.phase === 'bid' ? { t: 'bid', n: sdBid(st, seat) } : { t: 'play', card: sdPlay(st, seat) }),
      act: (seat, a) => {
        if (a?.t === 'bid') return SD.bid(st, seat, a.n);
        if (a?.t === 'play') return SD.play(st, seat, a.card);
        return { ok: false, error: 'E_BAD_ACTION' };
      },
      resolveDelay: () => {
        if (st.pending) return { ms: T.TRICK, fn: () => SD.finishTrick(st) };
        if (st.phase === 'roundEnd') return { ms: T.ROUND, fn: () => SD.nextRound(st) };
        return null;
      },
      done: () => st.done,
      log: () => ({ decks: st.deckLog }),
      view: (seat) => ({
        game, you: seat, hand: st.hands[seat] ?? [], phase: st.phase, size: st.size, roundIdx: st.roundIdx, rounds: SD.ROUNDS.length,
        legal: st.phase === 'play' && st.turn === seat && !st.pending ? SD.legal(st, seat) : [],
        validBids: st.phase === 'bid' && st.turn === seat ? SD.validBids(st, seat) : [],
        bids: st.bids, tricksWon: st.tricksWon, scores: st.scores, history: st.history, dealer: st.dealer,
        trump: st.trump, trumpCard: st.trumpCard, turn: st.pending || st.done ? null : st.turn, trick: st.trick,
        pending: st.pending, counts: st.hands.map((h) => h.length), lastTrick: st.lastTrick, done: st.done,
      }),
      settle(pool, net) {
        const ws = SD.winners(st);
        const payouts = Array(n).fill(0);
        ws.forEach((s) => (payouts[s] = split(net, ws)));
        return { payouts, winners: ws, summary: { k: 'sum.sd', scores: st.scores.join(' / ') } };
      },
    };
  }
  const st = Bingo.newBingo(n, rng);
  return {
    game, tick: true, st,
    draw: () => Bingo.draw(st),
    done: () => st.done,
    log: () => ({ cards: st.cards, order: st.order }),
    view: (seat) => ({
      game, you: seat, card: st.cards[seat], drawn: st.drawn, last: st.drawn.at(-1) ?? null,
      lineWinners: st.lineWinners, bingoWinners: st.bingoWinners, done: st.done,
    }),
    settle(pool, net) {
      const payouts = Array(n).fill(0);
      const linePrize = Math.floor(net * LINE_SHARE), bingoPrize = net - linePrize;
      (st.lineWinners || []).forEach((s) => (payouts[s] += split(linePrize, st.lineWinners)));
      (st.bingoWinners || []).forEach((s) => (payouts[s] += split(bingoPrize, st.bingoWinners)));
      return { payouts, winners: st.bingoWinners || [], lineWinners: st.lineWinners || [], summary: { k: 'sum.bingo', n: st.drawn.length } };
    },
  };
}

/* ---------- sala ---------- */
export class Room {
  constructor(id, preset, mgr) {
    this.id = id; this.preset = preset; this.mgr = mgr;
    this.status = 'open'; this.seats = Array(preset.seats).fill(null);
    this.ad = null; this.timer = null; this.interval = null; this.countdownEnd = null; this.deadline = null; this.result = null;
    this.games = preset.games ?? [preset.game];
    this.rake = preset.rake ?? mgr.rakePct() / 100;
    this.series = preset.series ?? null; this.score = this.series ? Array(preset.seats).fill(0) : null;
    this.stage = 0; this.totals = Array(preset.seats).fill(0); this.inter = null;
    this.seed = null; this.commit = null; this.stageLogs = []; this.moves = [];
    this.pool = preset.fee * preset.seats;
    this.net = this.pool - Math.floor(this.pool * this.rake);
  }
  get multi() { return this.games.length > 1 && !this.series; }
  get curGame() { return this.series ? this.series.games[this.stage % this.series.games.length] : this.games[Math.min(this.stage, this.games.length - 1)]; }
  teamOf(seat) { return isSolo(this.preset.game) ? seat : seat % 2; }
  get filled() { return this.seats.filter(Boolean).length; }
  seatOf(userId) { return this.seats.findIndex((s) => s && !s.bot && s.userId === userId); }

  meta(forUserId) {
    const { fee, seats } = this.preset;
    const mine = this.seatOf(forUserId) >= 0;
    return {
      id: this.id, game: this.curGame, fee, seats,
      practice: !!this.preset.practice, level: this.preset.practice ? (this.preset.level ?? 'normal') : null, custom: !!this.preset.custom, name: this.preset.name ?? null, host: this.preset.host ?? null, games: this.games, payout: this.preset.payout ?? null,
      theme: this.preset.theme ?? null, chat: this.preset.chat ?? 'on',
      official: !!this.preset.official, prizes: this.preset.prizes ?? null, friends: !!this.preset.friends, renounce: !!this.preset.renounce, mode: this.preset.mode ?? null, imp: this.preset.game === 'impostor' ? { k: this.preset.impostors, hints: this.preset.hints, talk: this.preset.talk } : null, hostMine: this.preset.hostId === forUserId,
      commit: noShuffle(this.games) ? null : this.commit, rakePct: Math.round(this.rake * 100), isPrivate: !!this.preset.private, code: mine && this.preset.private ? this.preset.code : null,
      series: this.series ? { target: this.series.target, games: this.series.games, round: this.stage, score: this.score, teams: !isSolo(this.preset.game), inter: this.inter } : null,
      tour: this.multi ? { stage: this.stage, total: this.games.length, totals: this.totals, inter: this.inter } : null, filled: this.filled, status: this.status, pool: this.pool, prize: this.net, rake: this.pool - this.net,
      players: this.seats.map((s) => (s ? { uid: s.bot ? null : s.userId, name: s.name, bot: !!s.bot, av: s.av ?? null, fx: s.fx ?? null } : null)),
      mine, countdownEnd: this.countdownEnd, deadline: this.deadline,
    };
  }
  chatSay(user, text, emote) {
    const mode = this.preset.chat ?? 'on';
    if (mode === 'off') return { ok: false, error: 'E_CHAT_OFF' };
    if (isMuted(user)) return { ok: false, error: 'E_MUTED' };
    const now = Date.now(); this.chatAt ??= new Map();
    if (now - (this.chatAt.get(user.id) ?? 0) < 1200) return { ok: false, error: 'E_CHAT_FAST' };
    let txt, emo = 0;
    if (emote) {                                       // emote de um pack que o jogador tem
      const [pid, ix] = String(emote).split(':'), it = BY_ID[pid], e = it?.type === 'emote' && usable(user, pid) ? it.emojis[Number(ix)] : null;
      if (!e) return { ok: false, error: 'E_NOT_OWNED' };
      txt = e; emo = 1;
    } else { txt = cleanChat(text, mode); if (!txt) return { ok: false, error: 'E_BAD_CONFIG' }; }
    this.chatAt.set(user.id, now);
    const m = { uid: user.id, n: user.name, c: isClub(user) ? 1 : 0, txt, ts: now, ...(emo ? { emo: 1 } : {}) };
    for (const s of this.seats) if (s && !s.bot) this.mgr.ctx.sendUser(s.userId, { t: 'chat', rid: this.id, m });
    return { ok: true };
  }
  snapshotFor(userId) {
    const seat = this.seatOf(userId);
    return { t: 'room', room: this.meta(userId), seat, game: this.ad ? this.ad.view(seat) : null, result: this.result };
  }
  pushAll() {
    for (const s of this.seats) if (s && !s.bot) this.mgr.ctx.sendUser(s.userId, this.snapshotFor(s.userId));
    this.mgr.ctx.lobbyChanged();
  }

  addHuman(user, seat = null) {
    const i = seat != null && this.seats[seat] === null ? seat : this.seats.indexOf(null);
    this.seats[i] = { userId: user.id, name: user.name, av: user.av ?? null, fx: fxOf(user) };
    this.mgr.store.adjust(user, -this.preset.fee);
    noteSpend(user, this.preset.fee);
  }
  removeHuman(user) {
    const i = this.seatOf(user.id);
    this.seats[i] = null;
    this.mgr.store.adjust(user, this.preset.fee);
    noteSpend(user, -this.preset.fee);
  }
  fillBots() {
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    this.seats.forEach((s, i) => {
      if (s) return;
      this.seats[i] = { bot: true, name: names.pop() + ' 🤖' };
    });
  }

  maybeCountdown() {
    if (this.status !== 'open' || this.filled < this.seats.length) return;
    this.status = 'countdown';
    this.countdownEnd = Date.now() + T.COUNTDOWN;
    this.timer = setTimeout(() => this.start(), T.COUNTDOWN);
    this.pushAll();
    this.mgr.ensureOpen();
  }
  cancelCountdown() {
    clearTimeout(this.timer); this.timer = null;
    this.status = 'open'; this.countdownEnd = null;
  }

  start() {
    this.status = 'playing'; this.countdownEnd = null;
    this.stage = 0; this.totals = Array(this.preset.seats).fill(0); this.inter = null;
    if (this.series) this.score = Array(this.preset.seats).fill(0);
    this.seed = randomSeed(); this.commit = sha256hex(this.seed); this.stageLogs = [];
    this.startStage();
  }
  startStage() {
    this.inter = null;
    this.ad = makeAdapter(this.curGame, this.preset.seats, seededRng(stageSeed(this.seed, this.stage)), { renounce: !!this.preset.renounce, level: this.preset.level, impostors: this.preset.impostors, hints: this.preset.hints, talk: this.preset.talk, isBot: (x) => !!this.seats[x]?.bot });
    if (this.ad.tick) {
      this.interval = setInterval(() => {
        this.ad.draw();
        this.pushAll();
        if (this.ad.done()) this.finish();
      }, this.ad.tickMs ?? T.BINGO);
    }
    this.pushAll();
    this.step();
  }

  step() {
    clearTimeout(this.timer); this.timer = null; this.deadline = null;
    if (this.status !== 'playing' || this.ad.tick) return;
    if (this.ad.done()) return this.finish();
    const rd = this.ad.resolveDelay();
    if (rd) { this.timer = setTimeout(() => { rd.fn(); this.afterChange(); }, rd.ms); return; }
    const seat = this.ad.actor();
    const s = this.seats[seat];
    const present = !s.bot && this.mgr.ctx.isOnline(s.userId);
    const ms = present ? T.TURN : s.bot ? T.BOT : T.ABSENT;
    if (present) this.deadline = Date.now() + ms;
    this.timer = setTimeout(() => {
      const lv = this.preset.level ?? 'normal';
      let a = null;
      if (s.bot && this.ad.weak && lv !== 'hard' && Math.random() < (lv === 'easy' ? 0.5 : 0.15)) a = this.ad.weak(seat);
      const res = this.doAct(seat, a ?? this.ad.bot(seat, lv));
      if (!res.ok) console.error('bot move rejected', this.id, seat, res.error);
      this.afterChange();
    }, ms);
    this.pushAll();
  }
  afterChange() { this.pushAll(); this.step(); }

  action(user, a) {
    if (this.status !== 'playing' || (this.ad.tick && !this.ad.simul)) return { ok: false, error: 'E_NO_GAME' };
    const seat = this.seatOf(user.id);
    if (this.ad.simul) { if (seat < 0) return { ok: false, error: 'E_NOT_TURN' }; const rs = this.ad.act(seat, a || {}); if (rs.ok && a?.t !== 'fillall') this.pushAll(); return rs; }
    if (seat >= 0 && a?.t === 'accuse' && this.ad.st?.renounce) { const r0 = this.doAct(seat, a); if (r0.ok) this.afterChange(); return r0; }
    if (seat < 0 || this.ad.actor() !== seat) return { ok: false, error: 'E_NOT_TURN' };
    const res = this.doAct(seat, a);
    if (res.ok) this.afterChange();
    return res;
  }
  // regista cada jogada aceite (para a repeticao no historico)
  doAct(seat, a) {
    const res = this.ad.act(seat, a);
    if (res.ok && a && a.t !== 'fillall' && this.moves.length < 320) {
      const m = { s: seat, g: this.curGame };
      for (const k of ['t', 'card', 'tile', 'end', 'from', 'to', 'bid', 'n', 'i', 'at']) if (a[k] !== undefined && a[k] !== null) m[k] = typeof a[k] === 'string' ? a[k].slice(0, 12) : a[k];
      if (a.t === 'accuse') m.target = a.seat;
      this.moves.push(m);
    }
    return res;
  }

  // fim de um jogo: num torneio de varios jogos acumula pontos e passa ao seguinte
  finish() {
    clearTimeout(this.timer); clearInterval(this.interval); this.timer = this.interval = null;
    this.stageLogs.push({ game: this.curGame, log: this.ad.log() });
    if (this.series) return this.finishSeries();
    if (!this.multi) return this.finalize(this.ad.settle(this.pool, this.net, this.preset.fee));
    const o = this.ad.settle(1000, 1000, 250);           // 1000 = 100 pontos de torneio repartidos
    const points = o.payouts.map((x) => Math.floor(x / 10));
    points.forEach((pt, i) => (this.totals[i] += pt));
    if (this.stage + 1 < this.games.length) {
      this.inter = { stage: this.stage, game: this.curGame, points };
      this.pushAll();
      this.timer = setTimeout(() => { this.stage++; this.startStage(); }, T.ROUND * 2);
      return;
    }
    this.inter = { stage: this.stage, game: this.curGame, points, last: true };
    const payouts = rankPayouts(this.totals, this.net, PAYOUTS[this.preset.payout] ?? PAYOUTS.winner);
    const top = Math.max(...this.totals);
    this.finalize({ payouts, winners: this.totals.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0), summary: { k: 'sum.tour', scores: this.totals.join(' / ') } });
  }

  // mesa de amigos em serie: cada jogo ganho da um risco; ganha quem chegar primeiro ao alvo
  finishSeries() {
    const o = this.ad.settle(1000, 1000, 250), win = new Set();
    for (const s of o.winners) win.add(this.teamOf(s));
    const teams = isSolo(this.preset.game) ? 4 : 2;
    const gain = win.size && win.size < teams ? [...win] : [];       // empate: ninguem pontua
    for (const k of gain) this.score[k]++;
    const top = Math.max(...this.score);
    if (top >= this.series.target) {
      const wk = this.score.map((v, k) => (v === top ? k : -1)).filter((k) => k >= 0);
      const winners = this.seats.map((_, i) => i).filter((i) => wk.includes(this.teamOf(i)));
      this.inter = { round: this.stage, game: this.curGame, gain, last: true };
      return this.finalize({ payouts: Array(this.preset.seats).fill(0), winners, summary: { k: 'sum.series', scores: isSolo(this.preset.game) ? this.score.join(' – ') : this.score.slice(0, 2).join(' – '), n: this.stage + 1 } });
    }
    this.inter = { round: this.stage, game: this.curGame, gain };
    this.pushAll();
    this.timer = setTimeout(() => { this.stage++; this.startStage(); }, T.ROUND * 2);
  }

  finalize(out) {
    const fee = this.preset.fee;
    const paid = out.payouts.reduce((a, b) => a + b, 0);
    const houseTake = this.pool - paid;
    const store = this.mgr.store, house = store.house, humans = [];
    if (this.preset.practice) return this.finalizePractice(out);
    out.payouts.forEach((amount, i) => {
      const s = this.seats[i];
      if (s.bot) house.botWon += amount;
      else {
        const u = ensure(store.users.get(s.userId));
        if (amount > 0) store.adjust(u, amount);
        u.played++; if (out.winners.includes(i) && amount > 0) u.won++;
        humans.push([u, i, amount]);
      }
    });
    house.rake += houseTake; house.roomsPlayed++; note(house, 'games'); note(house, 'rake', houseTake);
    const gk = this.multi ? 'tour' : this.preset.game;
    house.byGame[gk] = (house.byGame[gk] || 0) + houseTake;
    this.status = 'finished'; this.deadline = null;
    this.result = {
      payouts: out.payouts, winners: out.winners, lineWinners: out.lineWinners || [], summary: out.summary,
      houseTake, names: this.seats.map((s) => s.name), totals: this.multi ? this.totals : null,
      proof: noShuffle(this.games) ? null : { seed: this.seed, commit: this.commit, n: this.preset.seats, stages: this.stageLogs },
    };
    for (const s of this.seats) if (s && !s.bot) { this.mgr.userRoom.delete(s.userId); this.mgr.lastRoom.set(s.userId, this.preset); }
    if (this.preset.prizes?.length) {
      const place = (i) => (this.multi ? 1 + this.totals.filter((v) => v > this.totals[i]).length : out.winners.includes(i) ? 1 : 99);
      this.result.prizes = {};
      const sp = this.preset.sponsor, nt = (this.preset.name ?? '') + (sp ? ` · ${sp.name}` : '');
      for (const [u, i] of humans) { const k = place(i) - 1, pz = this.preset.prizes[k]; if (pz && awardPrize(this.mgr.store, this.mgr.ctx, u, pz, 'tour', nt)) { this.result.prizes[i] = pz; if (this.preset.held) this.preset.held[k] = null; } }
      if (this.preset.held) { const left = this.preset.held; this.preset.held = left; this.releaseHeld(); }
    }
    for (const [u, , amount] of humans) {
      const ids = recordGame(u, { game: this.preset.game, name: this.preset.name, fee, payout: amount, players: this.preset.seats, proof: this.result.proof, multi: this.multi, log: this.moves, names: this.seats.map((x) => x?.name ?? ''), seat: this.seats.findIndex((x) => x && x.userId === u.id) });
      leagueRecord(store.house, u, this.games, amount > fee); noteGame(u, fee > 0);
      if (ids.length) this.mgr.ctx.sendUser(u.id, { t: 'ach', ids });
      if (ids.boxes?.length) this.mgr.ctx.sendUser(u.id, { t: 'boxnew', tiers: ids.boxes });
      this.mgr.ctx.sendUser(u.id, { t: 'profile', profile: publicProfile(u) });
    }
    this.pushAll();
    store.save();
    setTimeout(() => this.mgr.rooms.delete(this.id), T.CLEANUP).unref?.();
  }
}

/* ---------- gestor ---------- */
// Treino contra bots: sem dinheiro, sem premio, sem comissao, sem estatisticas.
Room.prototype.finalizePractice = function (out) {
  this.status = 'finished'; this.deadline = null;
  this.result = {
    payouts: out.payouts.map(() => 0), winners: out.winners, lineWinners: out.lineWinners || [], summary: out.summary,
    houseTake: 0, names: this.seats.map((s) => s.name), totals: null, practice: true,
    proof: this.series || noShuffle(this.games) ? null : { seed: this.seed, commit: this.commit, n: this.preset.seats, stages: this.stageLogs },
  };
  for (const s of this.seats) if (s && !s.bot) {
    this.mgr.userRoom.delete(s.userId); this.mgr.lastRoom.set(s.userId, this.preset);
    const u = this.mgr.store.users.get(s.userId);
    if (u && this.moves.length) { (u.replays ??= []).unshift({ at: Date.now(), game: this.preset.game, names: this.seats.map((x) => x?.name ?? ''), seat: this.seats.indexOf(s), log: this.moves }); u.replays.length = Math.min(u.replays.length, 5); }
  }
  this.pushAll(); this.mgr.store.save();
  setTimeout(() => this.mgr.rooms.delete(this.id), T.CLEANUP).unref?.();
};
Room.prototype.releaseHeld = function () {            // devolve a quem patrocinou os premios que ficaram por entregar
  const sp = this.preset.sponsor, held = this.preset.held; if (!sp || !held) return;
  const u = this.mgr.store.users.get(sp.id);
  if (u) { for (const p of held) returnPrize(u, p); this.mgr.ctx.sendUser(u.id, { t: 'profile', profile: publicProfile(u) }); }
  this.preset.held = null; this.mgr.store.save();
};
Room.prototype.destroy = function () {
  if (this.status !== 'finished') this.releaseHeld();
  clearTimeout(this.timer); clearInterval(this.interval); this.timer = this.interval = null;
  this.status = 'finished';
  for (const s of this.seats) if (s && !s.bot) this.mgr.userRoom.delete(s.userId);
  this.mgr.rooms.delete(this.id);
};

const FRIEND_GAMES = ['sueca', 'bisca', 'copas', 'domino', 'stop', 'impostor'];
export class Manager {
  constructor(store, ctx) {
    this.store = store; this.ctx = ctx;
    this.rooms = new Map(); this.userRoom = new Map(); this.lastRoom = new Map(); this.seq = 0;
    this.ensureOpen();
  }
  rakePct() { return this.store.house.settings.rakePct; }
  gameOn(g) { return g in GAMES && !this.store.house.settings.off.includes(g); }
  // Nova comissao: aplica-se a salas ainda vazias; quem ja entrou numa sala mantem a comissao que viu.
  applyRake() {
    for (const r of this.rooms.values()) {
      if (r.status !== 'open' || r.filled > 0 || r.preset.rake != null) continue;
      r.rake = this.rakePct() / 100; r.net = r.pool - Math.floor(r.pool * r.rake);
    }
    this.ctx.lobbyChanged();
  }
  // Fecha uma sala por terminar e devolve as entradas.
  closeRoom(id) {
    const r = this.rooms.get(id);
    if (!r || r.status === 'finished') return false;
    for (const s of r.seats) if (s && !s.bot) {
      const u = this.store.users.get(s.userId);
      if (u && !r.preset.practice) { this.store.adjust(u, r.preset.fee); noteSpend(u, -r.preset.fee); }
      this.userRoom.delete(s.userId); this.ctx.sendUser(s.userId, { t: 'left' });
    }
    r.destroy(); this.ensureOpen(); return true;
  }
  ensureOpen() {
    for (const [id, r] of this.rooms) if (r.status === 'open' && !r.preset.custom && !r.preset.practice && !this.gameOn(r.preset.game) && r.filled === 0) this.rooms.delete(id);
    for (const p of PRESETS) {
      if (!this.gameOn(p.game)) continue;
      const has = [...this.rooms.values()].some((r) => r.preset.key === p.key && r.status === 'open');
      if (!has) { const id = `r${++this.seq}`; this.rooms.set(id, new Room(id, p, this)); }
    }
    this.ctx.lobbyChanged();
  }
  lobby(userId) {
    return [...this.rooms.values()].filter((r) => r.status !== 'finished' && (!r.preset.private || r.seatOf(userId) >= 0)).map((r) => r.meta(userId));
  }
  // Paragem do servidor (deploy/reinicio): devolve a entrada a quem esta em salas por terminar.
  refundAll() {
    for (const r of this.rooms.values()) {
      if (r.status === 'finished') continue;
      r.releaseHeld();
      for (const s of r.seats) if (s && !s.bot) { const u = this.store.users.get(s.userId); if (u) { this.store.adjust(u, r.preset.fee); noteSpend(u, -r.preset.fee); } }
    }
  }
  earlyBlock(user, games) {
    const e = this.store.house.settings.early ?? [];
    return games.some((g) => e.includes(g)) && !isClub(user) ? { ok: false, error: 'E_EARLY' } : null;
  }
  chat(user, text, emote) {
    const r = this.currentRoom(user.id);
    if (!r) return { ok: false, error: 'E_NOT_IN_ROOM' };
    return r.chatSay(user, text, emote);
  }
  currentRoom(userId) { return this.rooms.get(this.userRoom.get(userId)); }

  create(user, cfg) {
    if (this.userRoom.has(user.id)) return { ok: false, error: 'E_ALREADY_IN_ROOM' };
    cfg = cfg || {};
    const games = Array.isArray(cfg.games) ? cfg.games.filter((g) => this.gameOn(g)).slice(0, MAX_GAMES) : [];
    if (!games.length) return { ok: false, error: 'E_BAD_CONFIG' };
    if (games.some((g) => SOLO.includes(g))) return { ok: false, error: 'E_BAD_CONFIG' };
    const duel = games.some((g) => TWO.includes(g));
    if (duel && (games.length !== 1 || !TWO.includes(games[0]))) return { ok: false, error: 'E_BAD_CONFIG' };   // jogos de 2: uma sala = um jogo
    const cards = games.some((g) => g !== 'bingo');
    const seats = duel ? 2 : cards ? 4 : Math.min(10, Math.max(2, Math.floor(Number(cfg.seats) || 4)));
    const fee = Number(cfg.fee), rakePct = this.rakePct();
    if (!FEES.includes(fee)) return { ok: false, error: 'E_BAD_CONFIG' };
    const payout = games.length > 1 ? (cfg.payout in PAYOUTS ? cfg.payout : 'winner') : 'winner';
    if (PAYOUTS[payout].length > seats) return { ok: false, error: 'E_BAD_CONFIG' };
    if (user.balance < fee) return { ok: false, error: 'E_INSUFFICIENT' };
    const lim = canSpend(user, fee); if (!lim.ok) return lim;
    const early = this.earlyBlock(user, games); if (early) return early;
    const perks = roomPerks(user, cfg, this.store.house.settings.club?.freeRooms ?? 10); if (!perks.ok) return perks;
    let sprizes = null;
    if (Array.isArray(cfg.prizes) && cfg.prizes.some(Boolean)) {                   // o criador oferece caixas ou skins dele (so membros do Clube)
      if (!isClub(user)) return { ok: false, error: 'E_CLUB_ONLY' };
      if (!ageOk(user, Date.now())) return { ok: false, error: 'E_MKT_NEW' };
      const places = games.length > 1 ? PAYOUTS[payout].length : 1;
      sprizes = cfg.prizes.slice(0, places).map(normUserPrize);
      while (sprizes.length && !sprizes[sprizes.length - 1]) sprizes.pop();
      if (!sprizes.length) return { ok: false, error: 'E_BAD_CONFIG' };
      if (!takePrizes(user, sprizes)) return { ok: false, error: 'E_NOT_OWNED' };
    }
    const id = `r${++this.seq}`;
    let code = null;
    if (cfg.private) {
      do { code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); }
      while ([...this.rooms.values()].some((r) => r.preset.code === code));
    }
    const name = String(cfg.name || '').replace(/[<>]/g, '').trim().slice(0, 28) || null;
    const preset = { key: `custom:${id}`, custom: true, game: games[0], games, fee, seats, rake: rakePct / 100, payout, name, private: !!cfg.private, code, host: user.name, theme: perks.theme, chat: perks.chat, ...(sprizes ? { prizes: sprizes, held: [...sprizes], sponsor: { id: user.id, name: user.name } } : {}) };
    user.crDay.n++;
    const r = new Room(id, preset, this);
    this.rooms.set(id, r);
    r.addHuman(user);
    this.userRoom.set(user.id, id);
    r.pushAll();
    if (sprizes) this.ctx.sendUser(user.id, { t: 'profile', profile: publicProfile(user) });
    return { ok: true };
  }
  // torneio oficial patrocinado: criado por um administrador, entrada livre ou em fichas, com premios extra (caixas, itens, Clube)
  createOfficial(cfg) {
    cfg = cfg || {};
    const games = Array.isArray(cfg.games) ? cfg.games.filter((g) => this.gameOn(g)).slice(0, MAX_GAMES) : [];
    if (!games.length || games.some((g) => SOLO.includes(g))) return { ok: false, error: 'E_BAD_CONFIG' };
    const duel = games.some((g) => TWO.includes(g));
    if (duel && (games.length !== 1 || !TWO.includes(games[0]))) return { ok: false, error: 'E_BAD_CONFIG' };
    const cards = games.some((g) => g !== 'bingo');
    const seats = duel ? 2 : cards ? 4 : Math.min(10, Math.max(2, Math.floor(Number(cfg.seats) || 4)));
    const fee = Number(cfg.fee) || 0; if (fee !== 0 && !FEES.includes(fee)) return { ok: false, error: 'E_BAD_CONFIG' };
    const payout = games.length > 1 ? (cfg.payout in PAYOUTS ? cfg.payout : 'winner') : 'winner';
    if (PAYOUTS[payout].length > seats) return { ok: false, error: 'E_BAD_CONFIG' };
    const prizes = (Array.isArray(cfg.prizes) ? cfg.prizes : []).slice(0, 3).map(normPrize);
    while (prizes.length && !prizes[prizes.length - 1]) prizes.pop();
    if (!prizes.some(Boolean)) return { ok: false, error: 'E_BAD_CONFIG' };
    const id = `r${++this.seq}`;
    const name = String(cfg.name || '').replace(/[<>]/g, '').trim().slice(0, 28) || null;
    const preset = { key: `official:${id}`, official: true, repeat: !!cfg.repeat, cfg: { name, games, seats, fee, payout, prizes, repeat: !!cfg.repeat }, game: games[0], games, fee, seats, rake: this.rakePct() / 100, payout, name, private: false, host: 'Arena Play', prizes, chat: 'on' };
    const r = new Room(id, preset, this);
    this.rooms.set(id, r);
    this.ctx.lobbyChanged();
    return { ok: true, id };
  }
  again(user) {
    const p = this.lastRoom.get(user.id);
    if (!p) return { ok: false, error: 'E_NO_GAME' };
    if (p.friends) return this.friends(user, { games: p.series?.games ?? [p.game], target: p.series?.target ?? 1, mode: p.mode, level: p.level, seats: p.seats, impostors: p.impostors, hints: p.hints, talk: p.talk });
    if (p.practice) return this.practice(user, p.game, p.level);
    if (p.custom) return this.create(user, { prizes: null, name: p.name, games: p.games, seats: p.seats, fee: p.fee, rake: Math.round(p.rake * 100), payout: p.payout, private: p.private, theme: p.theme, chat: p.chat });
    const r = [...this.rooms.values()].find((x) => x.preset.key === p.key && x.status === 'open');
    return r ? this.join(user, r.id) : { ok: false, error: 'E_ROOM_UNAVAILABLE' };
  }
  board() {
    return [...this.store.users.values()].filter((u) => (u.xp ?? 0) > 0).sort((a, b) => b.xp - a.xp).slice(0, 10)
      .map((u) => ({ uid: u.id, name: u.name, xp: u.xp, won: u.won, played: u.played }));
  }
  joinCode(user, code) {
    const c = String(code || '').trim().toUpperCase();
    const r = [...this.rooms.values()].find((x) => x.preset.code && x.preset.code === c && x.status !== 'finished');
    if (!r) return { ok: false, error: 'E_BAD_CODE' };
    return this.join(user, r.id, true);
  }
  join(user, roomId, viaCode = false) {
    if (this.userRoom.has(user.id)) return { ok: false, error: 'E_ALREADY_IN_ROOM' };
    const r = this.rooms.get(roomId);
    if (!r || r.status !== 'open' || (r.preset.private && !viaCode)) return { ok: false, error: 'E_ROOM_UNAVAILABLE' };
    if (!r.games.every((g) => this.gameOn(g))) return { ok: false, error: 'E_GAME_OFF' };
    const early = this.earlyBlock(user, r.games); if (early) return early;
    if (r.preset.friends) {                          // mesa de amigos: gratis, sem saldo; o modo sugere o lugar do parceiro
      const pref = r.preset.mode === 'duo' ? 2 : r.preset.mode === 'duel' ? 1 : null;
      r.addHuman(user, pref); this.userRoom.set(user.id, r.id);
      r.pushAll(); if (r.filled === r.seats.length) r.maybeCountdown();
      this.ctx.lobbyChanged();
      return { ok: true };
    }
    if (user.balance < r.preset.fee) return { ok: false, error: 'E_INSUFFICIENT' };
    const lim = canSpend(user, r.preset.fee); if (!lim.ok) return lim;
    r.addHuman(user);
    this.userRoom.set(user.id, r.id);
    r.pushAll();
    r.maybeCountdown();
    if (r.preset.official && r.preset.repeat && r.status !== 'open' && !r.preset.spawned) { r.preset.spawned = true; this.createOfficial(r.preset.cfg); }   // sempre ha um torneio igual aberto
    this.ensureOpen();
    return { ok: true };
  }
  leave(user) {
    const r = this.currentRoom(user.id);
    if (!r) return { ok: false, error: 'E_NOT_IN_ROOM' };
    if (r.preset.friends) return this.leaveFriends(user, r);
    if (r.preset.practice) { const uid = user.id; r.destroy(); this.ctx.sendUser(uid, { t: 'left' }); this.ctx.lobbyChanged(); return { ok: true }; }
    if (r.status === 'playing') return { ok: false, error: 'E_ALREADY_STARTED' };
    if (r.status === 'countdown') r.cancelCountdown();
    r.removeHuman(user);
    this.userRoom.delete(user.id);
    this.ctx.sendUser(user.id, { t: 'left' });
    if (r.preset.custom && r.filled === 0) { r.releaseHeld(); this.rooms.delete(r.id); }
    else r.pushAll();
    this.ensureOpen();
    return { ok: true };
  }
  practice(user, game, level) {
    if (this.userRoom.has(user.id)) return { ok: false, error: 'E_ALREADY_IN_ROOM' };
    if (!this.gameOn(game)) return { ok: false, error: 'E_GAME_OFF' };
    const early = this.earlyBlock(user, [game]); if (early) return early;
    const id = `r${++this.seq}`;
    const seats = game === 'bingo' || game === 'impostor' ? 5 : TWO.includes(game) ? 2 : 4;
    const preset = { key: `practice:${id}`, practice: true, game, games: [game], fee: 0, seats, ...(game === 'impostor' ? Imp.config({}) : {}), rake: 0, payout: 'winner', private: true, name: null, level: LEVELS.includes(level) ? level : 'normal' };
    const r = new Room(id, preset, this);
    this.rooms.set(id, r);
    r.addHuman(user);
    r.fillBots();
    this.userRoom.set(user.id, id);
    r.pushAll();
    r.maybeCountdown();
    return { ok: true };
  }
  /* ---------- mesa de amigos: gratis, privada, com bots nos lugares livres ---------- */
  friends(user, cfg) {
    if (this.userRoom.has(user.id)) return { ok: false, error: 'E_ALREADY_IN_ROOM' };
    const list = (Array.isArray(cfg?.games) && cfg.games.length ? cfg.games : [cfg?.game]).map(String);
    const game = list[0];
    if (list.length > 8 || list.some((g) => !FRIEND_GAMES.includes(g) || !this.gameOn(g))) return { ok: false, error: 'E_BAD_CONFIG' };
    for (const sg of ['copas', 'stop', 'impostor']) if (list.includes(sg) && list.some((g) => g !== sg)) return { ok: false, error: 'E_BAD_CONFIG' };
    const imp = game === 'impostor', target = imp ? 1 : Math.max(1, Math.min(20, Math.floor(Number(cfg?.target)) || 1));
    const early = this.earlyBlock(user, [...new Set(list)]); if (early) return early;
    const series = list.length > 1 || target > 1 ? { games: list, target } : null;
    const mode = !isSolo(game) && ['duo', 'duel'].includes(cfg?.mode) ? cfg.mode : 'full';
    const id = `r${++this.seq}`;
    let code;
    do { code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); }
    while ([...this.rooms.values()].some((x) => x.preset.code === code));
    const preset = { key: `friends:${id}`, practice: true, friends: true, game, games: series ? list : [game], series, fee: 0, seats: imp ? Imp.config(cfg).seats : 4, rake: 0, payout: 'winner', private: true, name: null, code, host: user.name, hostId: user.id, mode, level: LEVELS.includes(cfg?.level) ? cfg.level : 'normal', ...(imp ? Imp.config(cfg) : {}), chat: 'on', renounce: !!cfg?.renounce && list.some((g) => g === 'sueca' || g === 'bisca') };
    const r = new Room(id, preset, this);
    this.rooms.set(id, r);
    r.addHuman(user, 0);
    this.userRoom.set(user.id, id);
    r.pushAll();
    return { ok: true };
  }
  sit(user, seat) {
    const r = this.currentRoom(user.id);
    if (!r || !r.preset.friends) return { ok: false, error: 'E_NOT_IN_ROOM' };
    if (r.status !== 'open') return { ok: false, error: 'E_ALREADY_STARTED' };
    const from = r.seatOf(user.id);
    if (!Number.isInteger(seat) || seat < 0 || seat >= r.seats.length || r.seats[seat]) return { ok: false, error: 'E_SEAT_TAKEN' };
    r.seats[seat] = r.seats[from]; r.seats[from] = null;
    r.pushAll();
    return { ok: true };
  }
  fstart(user) {
    const r = this.currentRoom(user.id);
    if (!r || !r.preset.friends) return { ok: false, error: 'E_NOT_IN_ROOM' };
    if (r.preset.hostId !== user.id) return { ok: false, error: 'E_NOT_HOST' };
    if (r.status !== 'open') return { ok: false, error: 'E_ALREADY_STARTED' };
    r.fillBots(); r.maybeCountdown();
    return { ok: true };
  }
  leaveFriends(user, r) {
    const uid = user.id, i = r.seatOf(uid);
    if (r.status === 'countdown') { r.cancelCountdown(); r.seats = r.seats.map((s) => (s?.bot ? null : s)); }
    if (r.status === 'playing') {                    // quem sai dá o lugar a um bot e o jogo continua
      r.seats[i] = { bot: true, name: user.name + ' 🤖' };
    } else r.seats[i] = null;
    this.userRoom.delete(uid); this.ctx.sendUser(uid, { t: 'left' });
    const humans = r.seats.filter((s) => s && !s.bot);
    if (!humans.length) r.destroy();
    else {
      if (r.preset.hostId === uid) { r.preset.hostId = humans[0].userId; r.preset.host = humans[0].name; }
      r.pushAll();
    }
    this.ctx.lobbyChanged();
    return { ok: true };
  }
  action(user, a) {
    const r = this.currentRoom(user.id);
    if (!r) return { ok: false, error: 'E_NOT_IN_ROOM' };
    return r.action(user, a);
  }
}
