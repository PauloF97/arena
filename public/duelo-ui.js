// Duelo: ecras (inicio, baralho), jogo em ecra cheio, cartas arrastaveis e ligacao ao servidor.
import { Duel, makeDuel, CARDS, CARD_IDS, DEFAULT_DECK, validDeck, TICK, MAX_ELIXIR, W, H, RIVER_Y, MATCH_SECS } from './duelo-engine.js';
import { thumb, SPELL_ART } from './duelo-art.js';
import { sfx } from './sfx.js';
import { storage, getLang } from './i18n.js';

const TX = {
  pt: { title: 'Duelo', play: '⚔️ JOGAR DUELO', train: 'Treino', easy: 'Fácil', normal: 'Normal', hard: 'Difícil', deck: 'O meu baralho', deckHint: 'Escolhe 8 cartas · energia média', coll: 'Cartas',
    league: 'Liga', trophies: 'troféus', next: 'para a próxima liga', rules: 'Duelo de 3 minutos: derruba mais torres que o adversário. A energia ⚡ enche sozinha. Arrasta uma carta para o teu lado da arena.',
    win: 'VITÓRIA!', lose: 'DERROTA', draw: 'EMPATE', again: 'Revanche', leave: 'Sair', quit: 'Desistir do duelo?', go: 'DUELO!', guest: 'Cria conta para guardar troféus e ganhar caixas.',
    box: 'Caixa ganha!', noserver: 'Sem ligação: este duelo não conta para os troféus.', bot: 'Adversário 🤖', yourTurn: 'Arrasta uma carta para a arena', stats: 'Vitórias', cap: 'Limite diário de duelos com prémio atingido.', saved: 'Troféus', sudden: 'x2 ENERGIA' },
  en: { title: 'Duel', play: '⚔️ PLAY DUEL', train: 'Practice', easy: 'Easy', normal: 'Normal', hard: 'Hard', deck: 'My deck', deckHint: 'Pick 8 cards · average cost', coll: 'Cards',
    league: 'League', trophies: 'trophies', next: 'to next league', rules: '3-minute duel: destroy more towers than your opponent. Energy ⚡ refills on its own. Drag a card to your side of the arena.',
    win: 'VICTORY!', lose: 'DEFEAT', draw: 'DRAW', again: 'Rematch', leave: 'Leave', quit: 'Forfeit the duel?', go: 'DUEL!', guest: 'Create an account to keep trophies and earn boxes.',
    box: 'Box earned!', noserver: 'No connection: this duel does not count for trophies.', bot: 'Opponent 🤖', yourTurn: 'Drag a card onto the arena', stats: 'Wins', cap: 'Daily limit of rewarded duels reached.', saved: 'Trophies', sudden: 'x2 ENERGY' },
  es: { title: 'Duelo', play: '⚔️ JUGAR DUELO', train: 'Práctica', easy: 'Fácil', normal: 'Normal', hard: 'Difícil', deck: 'Mi mazo', deckHint: 'Elige 8 cartas · coste medio', coll: 'Cartas',
    league: 'Liga', trophies: 'trofeos', next: 'para la siguiente liga', rules: 'Duelo de 3 minutos: destruye más torres que tu rival. La energía ⚡ se recarga sola. Arrastra una carta a tu lado de la arena.',
    win: '¡VICTORIA!', lose: 'DERROTA', draw: 'EMPATE', again: 'Revancha', leave: 'Salir', quit: '¿Abandonar el duelo?', go: '¡DUELO!', guest: 'Crea una cuenta para guardar trofeos y ganar cajas.',
    box: '¡Caja ganada!', noserver: 'Sin conexión: este duelo no cuenta para los trofeos.', bot: 'Rival 🤖', yourTurn: 'Arrastra una carta a la arena', stats: 'Victorias', cap: 'Límite diario de duelos con premio alcanzado.', saved: 'Trofeos', sudden: 'x2 ENERGÍA' },
};
const NAMES = {
  pt: { lanceiros: 'Lanceiros', espadachim: 'Espadachim', arqueiros: 'Arqueiros', cavaleiro: 'Cavaleiro', mago: 'Mago', ariete: 'Aríete', balao: 'Balão', catapulta: 'Catapulta', dragao: 'Dragão', golem: 'Golem', bolafogo: 'Bola de Fogo', raio: 'Raio' },
  en: { lanceiros: 'Spearmen', espadachim: 'Swordsman', arqueiros: 'Archers', cavaleiro: 'Knight', mago: 'Wizard', ariete: 'Battering Ram', balao: 'Balloon', catapulta: 'Catapult', dragao: 'Dragon', golem: 'Golem', bolafogo: 'Fireball', raio: 'Lightning' },
  es: { lanceiros: 'Lanceros', espadachim: 'Espadachín', arqueiros: 'Arqueros', cavaleiro: 'Caballero', mago: 'Mago', ariete: 'Ariete', balao: 'Globo', catapulta: 'Catapulta', dragao: 'Dragón', golem: 'Gólem', bolafogo: 'Bola de fuego', raio: 'Rayo' },
};
const L = () => TX[getLang()] || TX.pt;
const icon = (id) => { const t = thumb(id); return t ? `<img class="dim3" src="${t}" alt="" draggable="false">` : SPELL_ART[id]; };
const nm = (id) => (NAMES[getLang()] || NAMES.pt)[id];
export const LEAGUES = [[0, 'Bronze', '🥉'], [400, 'Prata', '🥈'], [1000, 'Ouro', '🥇'], [2000, 'Platina', '💠'], [3500, 'Diamante', '💎']];
const leagueOf = (tr) => { let i = 0; LEAGUES.forEach((l, k) => { if (tr >= l[0]) i = k; }); return i; };

export const getDeck = () => { try { const d = JSON.parse(storage.get('arena_duel_deck') || 'null'); if (validDeck(d)) return d; } catch {} return DEFAULT_DECK.slice(); };
const setDeck = (d) => storage.set('arena_duel_deck', JSON.stringify(d));
const getLevel = () => ['easy', 'normal', 'hard'].includes(storage.get('arena_duel_level')) ? storage.get('arena_duel_level') : 'normal';

const cardHtml = (id, extra = '') => { const c = CARDS[id]; return `<div class="dc ${c.rar} ${extra}" data-card="${id}"><b class="dce">${c.cost}</b><span class="dem">${icon(id)}</span><small>${nm(id)}</small></div>`; };

// ---------- ecra inicial (dentro da loja de ecras da app) ----------
export function dueloView(S) {
  const tx = L(), d = S.duelo || { tr: 0, w: 0, l: 0, d: 0 }, li = leagueOf(d.tr), lg = LEAGUES[li], nx = LEAGUES[li + 1];
  const pct = nx ? Math.round(((d.tr - lg[0]) / (nx[0] - lg[0])) * 100) : 100, deck = getDeck(), lvl = getLevel();
  const avg = (deck.reduce((a, c) => a + CARDS[c].cost, 0) / 8).toFixed(1);
  return `<section class="duelhome">
    <div class="dh-hero"><div class="dh-league"><span class="dh-shield">${lg[2]}</span><div><small>${tx.league}</small><b>${lg[1]}</b></div><div class="dh-tr">🏆 ${d.tr} <small>${tx.trophies}</small></div></div>
      <div class="dh-bar"><i style="width:${pct}%"></i></div><small class="dim">${nx ? `${nx[0] - d.tr} ${tx.trophies} ${tx.next}` : '👑'}</small></div>
    <div class="dh-lv">${['easy', 'normal', 'hard'].map((k) => `<button class="${lvl === k ? 'on' : ''}" data-act="dl-level" data-l="${k}">${tx[k]}</button>`).join('')}</div>
    <button class="dh-play" data-act="dl-play">${tx.play}</button>
    <p class="dim dh-rules">${tx.rules}</p>
    <div class="dh-sec"><h3>${tx.deck}</h3><small>${tx.deckHint}: <b>${avg}</b> ⚡</small></div>
    <div class="dh-deck">${deck.map((c) => cardHtml(c, 'sel')).join('')}</div>
    <div class="dh-sec"><h3>${tx.coll}</h3></div>
    <div class="dh-deck">${CARD_IDS.filter((c) => !deck.includes(c)).map((c) => `<button class="dcb" data-act="dl-swap" data-c="${c}">${cardHtml(c)}</button>`).join('')}</div>
    <p class="dim dh-stat">${tx.stats}: <b>${d.w}</b> · ${d.l} · ${d.d}</p>
    ${S.profile?.email ? '' : `<p class="tag">${tx.guest}</p>`}
  </section>`;
}
// trocar uma carta do baralho: remove a mais barata/ultima escolhida pelo jogador (toque na colecao -> escolhe qual sai)
export function swapPrompt(S, newId, render) {
  const deck = getDeck(), tx = L();
  S.dlSwap = newId; render();
}
export function swapModal(S) {
  if (!S.dlSwap) return '';
  const deck = getDeck(), tx = L();
  return `<div class="overlay" data-act="dl-swapx"><div class="crbox swapbox"><h3>${cardHtml(S.dlSwap, 'sel')}</h3><p class="tag">${getLang() === 'en' ? 'Replace which card?' : getLang() === 'es' ? '¿Qué carta sustituir?' : 'Trocar por qual carta?'}</p>
    <div class="dh-deck">${deck.map((c) => `<button class="dcb" data-act="dl-swapdo" data-c="${c}">${cardHtml(c)}</button>`).join('')}</div></div></div>`;
}
export function doSwap(newId, out) { const d = getDeck(), i = d.indexOf(out); if (i < 0 || d.includes(newId)) return; d[i] = newId; setDeck(d); }
export function setLevel(l) { storage.set('arena_duel_level', l); }

// ---------- jogo ----------
let G = null;   // estado do jogo em curso

export function startDuel({ send, seed, rewarded, onExit, S }) {
  if (G) return;
  const tx = L(), deck = getDeck(), level = getLevel();
  const root = document.createElement('div'); root.id = 'dl'; root.className = 'dl';
  root.innerHTML = `<div class="dl-top"><button class="dl-x" data-d="quit" aria-label="x">✕</button><div class="dl-time"><b id="dlT">3:00</b><em id="dlX" hidden>${tx.sudden}</em></div><div class="dl-score"><span class="sc e" id="dlE">👑 0</span><span class="sc m" id="dlM">👑 0</span></div></div>
    <div class="dl-arena" id="dlA"><canvas id="dlC"></canvas><div class="dl-ov" id="dlO"></div><div class="dl-flash"></div><div class="dl-count" id="dlK"></div><div class="dl-hint" id="dlH">${tx.yourTurn}</div></div>
    <div class="dl-bot"><div class="dl-el"><div class="dl-elf"><i id="dlEf"></i></div><div class="dl-ten">${'<s></s>'.repeat(10)}</div><b id="dlEn">5</b></div>
      <div class="dl-hand" id="dlHand"></div></div><div class="dl-end" id="dlEnd" hidden></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('#dlC'), R = null;
  const game = makeDuel(seed, level, deck);
  G = { root, R, game, send, seed, rewarded, onExit, level, deck, plays: [], acc: 0, last: performance.now(), count: 3.2, started: false, sel: -1, over: false, raf: 0, handSig: '', S, shown: [0, 0], dead: false, endAt: 0 };
  const resize = () => { G?.R?.resize(); };
  G.resize = resize; window.addEventListener('resize', resize);
  bindInput();
  const g0 = G;
  import('./duelo-3d.js').then((m) => {
    if (G !== g0 || g0.dead) return;
    try { const R3 = new m.Renderer(cv, root.querySelector('#dlO')); R3.sfx = sfx; g0.R = R3; R3.resize(); setTimeout(resize, 60); g0.last = performance.now(); }
    catch (err) { console.error(err); g0.dead = true; alert(getLang() === 'en' ? 'Your device cannot show the 3D arena.' : getLang() === 'es' ? 'Tu dispositivo no puede mostrar la arena 3D.' : 'O teu dispositivo não consegue mostrar a arena 3D.'); endGame(true); }
  }).catch((err) => { console.error(err); endGame(true); });
  buildHand();
  G.vis = () => { G.last = performance.now(); }; document.addEventListener('visibilitychange', G.vis);
  G.raf = requestAnimationFrame(loop);
  document.body.classList.add('in-duel'); window.__duelo = G;
}

function buildHand() {
  const { game, root } = G, h = game.hand[0], box = root.querySelector('#dlHand');
  box.innerHTML = `<div class="dl-next"><small>${getLang() === 'en' ? 'NEXT' : getLang() === 'es' ? 'SIG.' : 'SEG.'}</small><div class="dc mini ${CARDS[h.queue[0]].rar}"><b class="dce">${CARDS[h.queue[0]].cost}</b><span class="dem">${icon(h.queue[0])}</span></div></div>` +
    h.hand.map((id, i) => `<div class="dc ${CARDS[id].rar}" data-slot="${i}" data-card="${id}"><b class="dce">${CARDS[id].cost}</b><span class="dem">${icon(id)}</span><small>${nm(id)}</small><i class="dcfill"></i></div>`).join('');
  G.handSig = h.hand.join() + h.queue[0];
}

function bindInput() {
  const { root } = G, arena = root.querySelector('#dlA');
  const world = (e) => { const r = arena.getBoundingClientRect(), p = G.R.toWorld(e.clientX - r.left, e.clientY - r.top); return p; };
  const place = (slot, x, y) => {
    const game = G.game; if (game.over || G.count > 0 || slot < 0) return false;
    const id = game.hand[0].hand[slot], c = CARDS[id];
    if (c.k === 'troop') { if (!game.canPlace(0, x, y, false)) { y = Math.max(y, RIVER_Y + 1.8); if (!game.canPlace(0, x, y, false)) return false; } }
    x = Math.max(0.8, Math.min(W - 0.8, x)); y = Math.max(0.8, Math.min(H - 0.8, y));
    const t = game.tick;
    if (game.play(0, slot, x, y)) { G.plays.push({ t, s: slot, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); G.sel = -1; refreshHand(); return true; }
    shakeCard(slot); return false;
  };
  G.place = place;
  const shakeCard = (slot) => { const el = root.querySelector(`[data-slot="${slot}"]`); if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); } };
  let drag = null;
  root.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('[data-slot]');
    if (card && !G.game.over && G.count <= 0) {
      const slot = Number(card.dataset.slot); drag = { slot, id: card.dataset.card, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId, touch: e.pointerType !== 'mouse' };
      root.setPointerCapture?.(e.pointerId); G.sel = slot; refreshHand(); sfx.tick(); e.preventDefault(); return;
    }
    const b = e.target.closest('[data-d]'); if (b?.dataset.d === 'quit') { if (G.game.over || confirm(L().quit)) endGame(true); return; }
    if (G.sel >= 0 && e.target.closest('#dlA')) { const w = world(e); place(G.sel, w.x, w.y); }
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 8) drag.moved = true;
    if (!drag.moved) return;
    const w = world(e), off = drag.touch ? 2.2 : 0, y = w.y - off, c = CARDS[drag.id];
    const ok = c.k === 'spell' ? w.x > -1 && w.x < W + 1 : G.game.canPlace(0, w.x, Math.max(y, RIVER_Y + 1.8), false) && G.game.elixir[0] >= c.cost;
    G.R.drag = { card: drag.id, x: w.x, y: c.k === 'spell' ? y : Math.max(y, RIVER_Y + 1.8), ok: ok && G.game.elixir[0] >= c.cost };
    G.dragHint = true;
  });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null; const had = G.R.drag; G.R.drag = null;
    if (d.moved && had) { const r = arena.getBoundingClientRect(); const inside = e.clientY < r.bottom + 6; if (inside && had.ok) place(d.slot, had.x, had.y); else { if (inside) shakeCard(d.slot); G.sel = -1; refreshHand(); } }
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', (e) => { drag = null; G.R.drag = null; G.sel = -1; refreshHand(); });
}

function refreshHand() {
  const { root, game } = G; if (!root) return;
  const h = game.hand[0], sig = h.hand.join() + h.queue[0];
  if (sig !== G.handSig) { const old = G.handSig; buildHand(); root.querySelectorAll('[data-slot]').forEach((el) => { el.classList.add('deal'); setTimeout(() => el.classList.remove('deal'), 420); }); }
  root.querySelectorAll('[data-slot]').forEach((el) => {
    const i = Number(el.dataset.slot), c = CARDS[h.hand[i]], ok = game.elixir[0] >= c.cost;
    el.classList.toggle('ok', ok); el.classList.toggle('sel', G.sel === i);
    el.querySelector('.dcfill').style.height = ok ? '0%' : `${Math.round((1 - game.elixir[0] / c.cost) * 100)}%`;
  });
}

function fmt(secs) { const s = Math.ceil(secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

function loop(now) {
  if (!G) return;
  const { game, root } = G, R = G.R;
  if (!R) { G.last = now; G.raf = requestAnimationFrame(loop); return; }
  let dt = Math.min(0.1, (now - G.last) / 1000); G.last = now;
  // contagem decrescente
  if (G.count > 0) {
    const before = Math.ceil(G.count); G.count -= dt;
    const k = root.querySelector('#dlK'), n = Math.ceil(G.count);
    if (G.count > 0) { if (n !== G.lastN) { G.lastN = n; k.textContent = n; k.className = 'dl-count go'; void k.offsetWidth; k.className = 'dl-count go pop'; sfx.tick(); } }
    else { k.textContent = L().go; k.className = 'dl-count go pop last'; setTimeout(() => { if (k) k.textContent = ''; k.className = 'dl-count'; }, 700); sfx.win(); }
    dt = 0;
  }
  if (!game.over) {
    G.acc += dt;
    let steps = 0;
    while (G.acc >= TICK && steps < 4) { game.step(); G.acc -= TICK; steps++; if (game.events.length) { R.onEvents(game.events, game); game.events.length = 0; } if (game.over) break; }
    if (steps >= 4) G.acc = 0;
  }
  if (game.over && !G.over) { G.over = true; G.endAt = performance.now(); R.onEvents(game.events, game); game.events.length = 0; setTimeout(showEnd, 1500); }
  R.frame(game, Math.max(dt, 0.001), game.over ? 1 : G.acc / TICK);
  // HUD
  const T = root.querySelector('#dlT'); T.textContent = fmt(game.secsLeft); T.classList.toggle('low', game.secsLeft <= 10);
  root.querySelector('#dlX').hidden = !game.doubleElixir || game.over;
  const el = game.elixir[0]; root.querySelector('#dlEf').style.width = `${(el / MAX_ELIXIR) * 100}%`; root.querySelector('#dlEn').textContent = Math.floor(el);
  const sc = [root.querySelector('#dlE'), root.querySelector('#dlM')], cr = [game.crowns[1], game.crowns[0]];
  sc.forEach((s, i) => { if (G.shown[i] !== cr[i]) { G.shown[i] = cr[i]; s.textContent = `👑 ${cr[i]}`; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); } });
  const hint = root.querySelector('#dlH'); if (hint && (game.tick > 140 || G.plays.length)) hint.style.opacity = 0;
  refreshHand();
  G.raf = requestAnimationFrame(loop);
}

function showEnd() {
  if (!G || G.dead) return;
  const { game, root } = G, R = G.R, tx = L(), r = game.result, win = r === 0, draw = r === -1;
  const end = root.querySelector('#dlEnd');
  end.hidden = false;
  end.innerHTML = `<div class="de-card ${win ? 'w' : draw ? 'd' : 'l'}"><div class="de-ico">${win ? '🏆' : draw ? '🤝' : '💀'}</div><h2>${win ? tx.win : draw ? tx.draw : tx.lose}</h2>
    <div class="de-score">👑 ${game.crowns[0]} — ${game.crowns[1]} 👑</div><div class="de-rew" id="deRew"><span class="dim">…</span></div>
    <div class="de-btns"><button class="dh-play" data-d="again">${tx.again}</button><button class="dh-ghost" data-d="leave">${tx.leave}</button></div></div>`;
  if (win) { R.confettiBurst(160); sfx.win(); } else if (!draw) sfx.lose();
  end.onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; if (b.dataset.d === 'leave') endGame(true); if (b.dataset.d === 'again') { const cb = G.onExit; const send = G.send, S = G.S; endGame(false); cb('again'); } };
  // enviar para validacao (so contas com email e sessao ligada)
  if (G.rewarded) G.send({ t: 'dresult', seed: G.seed, level: G.level, deck: G.deck, plays: G.plays });
  else root.querySelector('#deRew').innerHTML = `<span class="dim">${G.S?.profile?.email ? tx.noserver : tx.guest}</span>`;
  if (G.rewarded) setTimeout(() => { const el = G?.root?.querySelector('#deRew'); if (el && el.textContent.trim() === '…') el.innerHTML = ''; }, 6000);
}
export function duelResult(m) {
  if (!G || !G.root) return;
  const tx = L(), el = G.root.querySelector('#deRew'); if (!el) return;
  if (m.capped) { el.innerHTML = `<span class="dim">${tx.cap}</span>`; return; }
  let h = `<div class="de-tr ${m.delta >= 0 ? 'up' : 'down'}">🏆 ${m.delta >= 0 ? '+' : ''}${m.delta} <small>${tx.trophies} · ${m.tr}</small></div>`;
  if (m.boxes?.length) h += `<div class="de-box">🎁 ${tx.box}</div>`;
  el.innerHTML = h;
}
export function endGame(exit) {
  if (!G) return;
  const g = G; g.dead = true; cancelAnimationFrame(g.raf); window.removeEventListener('resize', g.resize); document.removeEventListener('visibilitychange', g.vis);
  g.root.remove(); document.body.classList.remove('in-duel'); G = null;
  if (exit) g.onExit?.('exit');
}
export const inDuel = () => !!G;
export const newSeed = () => (Math.random() * 4294967296) >>> 0;
