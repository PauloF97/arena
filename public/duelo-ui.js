// Duelo: ecras (inicio, baralho), jogo em ecra cheio, cartas arrastaveis e ligacao ao servidor.
import { Duel, makeDuel, CARDS, CARD_IDS, DEFAULT_DECK, validDeck, unlockAt, TICK, MAX_ELIXIR, W, H, RIVER_Y, MATCH_SECS } from './duelo-engine.js';
import { thumb, SPELL_ART } from './duelo-art.js';
import { sfx } from './sfx.js';
import { dsfx } from './duelo-sfx.js';
import { storage, getLang } from './i18n.js';

const TX = {
  pt: { title: 'Duelo', play: '⚔️ JOGAR DUELO', train: 'Treino', easy: 'Fácil', normal: 'Normal', hard: 'Difícil', deck: 'O meu baralho', deckHint: 'Escolhe 8 cartas · energia média', coll: 'Cartas',
    league: 'Liga', trophies: 'troféus', next: 'para a próxima liga', rules: 'Duelo de 3 minutos: derruba mais torres que o adversário. A energia ⚡ enche sozinha. Arrasta uma carta para o teu lado da arena.',
    win: 'VITÓRIA!', lose: 'DERROTA', draw: 'EMPATE', again: 'Revanche', leave: 'Sair', quit: 'Desistir do duelo?', go: 'DUELO!', guest: 'Cria conta para guardar troféus e ganhar caixas.',
    box: 'Caixa ganha!', noserver: 'Sem ligação: este duelo não conta para os troféus.', bot: 'Adversário 🤖', yourTurn: 'Arrasta uma carta para a arena', stats: 'Vitórias', cap: 'Limite diário de duelos com prémio atingido.', saved: 'Troféus', sudden: 'x2', online: 'Online', find: '🌐 Procurar adversário', mk: '👥 Criar sala com código', joinb: 'Entrar', codePh: 'CÓDIGO', searching: 'A procurar adversário…', cancel: 'Cancelar', botNow: 'Jogar contra o bot', waitCode: 'Partilha este código com o teu amigo', waiting: 'À espera do amigo…', friendly: 'sala de amigos', friendlyNote: 'Sala de amigos: não conta para troféus.', ranked: 'Online: vitória +25 🏆, derrota -20 🏆.', needAcc: 'Cria conta para jogar online.', copy: 'Copiar', copied: 'Copiado!', m2: 'x2 ENERGIA!', m3: 'x3 ENERGIA!', ot: 'PRORROGAÇÃO' },
  en: { title: 'Duel', play: '⚔️ PLAY DUEL', train: 'Practice', easy: 'Easy', normal: 'Normal', hard: 'Hard', deck: 'My deck', deckHint: 'Pick 8 cards · average cost', coll: 'Cards',
    league: 'League', trophies: 'trophies', next: 'to next league', rules: '3-minute duel: destroy more towers than your opponent. Energy ⚡ refills on its own. Drag a card to your side of the arena.',
    win: 'VICTORY!', lose: 'DEFEAT', draw: 'DRAW', again: 'Rematch', leave: 'Leave', quit: 'Forfeit the duel?', go: 'DUEL!', guest: 'Create an account to keep trophies and earn boxes.',
    box: 'Box earned!', noserver: 'No connection: this duel does not count for trophies.', bot: 'Opponent 🤖', yourTurn: 'Drag a card onto the arena', stats: 'Wins', cap: 'Daily limit of rewarded duels reached.', saved: 'Trophies', sudden: 'x2', online: 'Online', find: '🌐 Find an opponent', mk: '👥 Create room with code', joinb: 'Join', codePh: 'CODE', searching: 'Looking for an opponent…', cancel: 'Cancel', botNow: 'Play the bot', waitCode: 'Share this code with your friend', waiting: 'Waiting for your friend…', friendly: 'friends room', friendlyNote: 'Friends room: does not count for trophies.', ranked: 'Online: win +25 🏆, loss -20 🏆.', needAcc: 'Create an account to play online.', copy: 'Copy', copied: 'Copied!', m2: 'x2 ENERGY!', m3: 'x3 ENERGY!', ot: 'OVERTIME' },
  es: { title: 'Duelo', play: '⚔️ JUGAR DUELO', train: 'Práctica', easy: 'Fácil', normal: 'Normal', hard: 'Difícil', deck: 'Mi mazo', deckHint: 'Elige 8 cartas · coste medio', coll: 'Cartas',
    league: 'Liga', trophies: 'trofeos', next: 'para la siguiente liga', rules: 'Duelo de 3 minutos: destruye más torres que tu rival. La energía ⚡ se recarga sola. Arrastra una carta a tu lado de la arena.',
    win: '¡VICTORIA!', lose: 'DERROTA', draw: 'EMPATE', again: 'Revancha', leave: 'Salir', quit: '¿Abandonar el duelo?', go: '¡DUELO!', guest: 'Crea una cuenta para guardar trofeos y ganar cajas.',
    box: '¡Caja ganada!', noserver: 'Sin conexión: este duelo no cuenta para los trofeos.', bot: 'Rival 🤖', yourTurn: 'Arrastra una carta a la arena', stats: 'Victorias', cap: 'Límite diario de duelos con premio alcanzado.', saved: 'Trofeos', sudden: 'x2', online: 'Online', find: '🌐 Buscar rival', mk: '👥 Crear sala con código', joinb: 'Entrar', codePh: 'CÓDIGO', searching: 'Buscando rival…', cancel: 'Cancelar', botNow: 'Jugar contra el bot', waitCode: 'Comparte este código con tu amigo', waiting: 'Esperando al amigo…', friendly: 'sala de amigos', friendlyNote: 'Sala de amigos: no cuenta para trofeos.', ranked: 'Online: victoria +25 🏆, derrota -20 🏆.', needAcc: 'Crea una cuenta para jugar online.', copy: 'Copiar', copied: '¡Copiado!', m2: '¡x2 ENERGÍA!', m3: '¡x3 ENERGÍA!', ot: 'PRÓRROGA' },
};
const NAMES = {
  pt: { esqueletos: 'Esqueletos', besteiro: 'Besteiro', berserkers: 'Berserkers', canhao: 'Canhão', besta: 'Torre de Besta', flechas: 'Chuva de Flechas', lanceiros: 'Lanceiros', espadachim: 'Espadachim', arqueiros: 'Arqueiros', cavaleiro: 'Cavaleiro', mago: 'Mago', ariete: 'Aríete', balao: 'Balão', catapulta: 'Catapulta', dragao: 'Dragão', golem: 'Golem', bolafogo: 'Bola de Fogo', raio: 'Raio' },
  en: { esqueletos: 'Skeletons', besteiro: 'Crossbowman', berserkers: 'Berserkers', canhao: 'Cannon', besta: 'Crossbow Tower', flechas: 'Arrow Rain', lanceiros: 'Spearmen', espadachim: 'Swordsman', arqueiros: 'Archers', cavaleiro: 'Knight', mago: 'Wizard', ariete: 'Battering Ram', balao: 'Balloon', catapulta: 'Catapult', dragao: 'Dragon', golem: 'Golem', bolafogo: 'Fireball', raio: 'Lightning' },
  es: { esqueletos: 'Esqueletos', besteiro: 'Ballestero', berserkers: 'Berserkers', canhao: 'Cañón', besta: 'Torre de Ballesta', flechas: 'Lluvia de flechas', lanceiros: 'Lanceros', espadachim: 'Espadachín', arqueiros: 'Arqueros', cavaleiro: 'Caballero', mago: 'Mago', ariete: 'Ariete', balao: 'Globo', catapulta: 'Catapulta', dragao: 'Dragón', golem: 'Gólem', bolafogo: 'Bola de fuego', raio: 'Rayo' },
};
const ST = {
  pt: { hp: 'Vida', dmg: 'Dano por golpe', dps: 'Dano/seg', rng: 'Alcance', spd: 'Velocidade', cnt: 'Unidades', melee: 'Corpo a corpo', building: 'Defesa', life: 'Duração', ranged: 'Distância', area: 'Área', towers: 'Só torres', fly: 'Voador', magic: 'Magia', fire: 'Fogo', blunt: 'Impacto', bolt: 'Raio', spell: 'Feitiço', close: 'Fechar', slow: 'Lenta', mid: 'Média', fast: 'Rápida', radius: 'Raio de área', twr: 'Dano a torres', dtype: 'Tipo de dano', tgt: 'Ataca', gnd: 'Terra', air: 'Terra e ar', tw: 'Só torres', swap: 'Trocar por esta', info: 'Toca para ver detalhes', next: 'Próxima carta', lockmsg: 'Chega aos {n} troféus para desbloquear esta carta.', newcard: 'Carta nova desbloqueada!' },
  en: { hp: 'Health', dmg: 'Damage per hit', dps: 'Damage/sec', rng: 'Range', spd: 'Speed', cnt: 'Units', melee: 'Melee', building: 'Defense', life: 'Lifetime', ranged: 'Ranged', area: 'Area', towers: 'Towers only', fly: 'Flying', magic: 'Magic', fire: 'Fire', blunt: 'Impact', bolt: 'Lightning', spell: 'Spell', close: 'Close', slow: 'Slow', mid: 'Medium', fast: 'Fast', radius: 'Area radius', twr: 'Tower damage', dtype: 'Damage type', tgt: 'Targets', gnd: 'Ground', air: 'Ground & air', tw: 'Towers only', swap: 'Swap for this', info: 'Tap for details', next: 'Next card', lockmsg: 'Reach {n} trophies to unlock this card.', newcard: 'New card unlocked!' },
  es: { hp: 'Vida', dmg: 'Daño por golpe', dps: 'Daño/seg', rng: 'Alcance', spd: 'Velocidad', cnt: 'Unidades', melee: 'Cuerpo a cuerpo', building: 'Defensa', life: 'Duración', ranged: 'Distancia', area: 'Área', towers: 'Solo torres', fly: 'Volador', magic: 'Magia', fire: 'Fuego', blunt: 'Impacto', bolt: 'Rayo', spell: 'Hechizo', close: 'Cerrar', slow: 'Lenta', mid: 'Media', fast: 'Rápida', radius: 'Radio de área', twr: 'Daño a torres', dtype: 'Tipo de daño', tgt: 'Ataca', gnd: 'Tierra', air: 'Tierra y aire', tw: 'Solo torres', swap: 'Cambiar por esta', info: 'Toca para ver detalles', next: 'Próxima carta', lockmsg: 'Llega a {n} trofeos para desbloquear esta carta.', newcard: '¡Carta nueva desbloqueada!' },
};
const S_ = () => ST[getLang()] || ST.pt;
// etiquetas de tipo de uma carta: [emoji, chave]
export function tagsOf(id) {
  const c = CARDS[id], t = [];
  if (c.k === 'spell') return [id === 'raio' ? ['⚡', 'bolt'] : id === 'flechas' ? ['🏹', 'ranged'] : ['🔥', 'fire'], ['💥', 'area']];
  if (c.k === 'building') t.push(['🛡️', 'building']);
  t.push(c.shot ? ['🏹', 'ranged'] : ['⚔️', 'melee']);
  if (c.shot === 'orb') t.push(['🔮', 'magic']); if (c.shot === 'fire') t.push(['🔥', 'fire']); if (c.shot === 'rock') t.push(['🪨', 'blunt']);
  if (c.splash) t.push(['💥', 'area']); if (c.towers) t.push(['🏰', 'towers']); if (c.fly) t.push(['🪽', 'fly']);
  return t;
}
export function statsHtml(id) {
  const c = CARDS[id], x = S_(), tags = tagsOf(id), nm_ = nm(id);
  const tg = `<div class="st-tags">${tags.map(([e, k]) => `<span>${e} ${x[k]}</span>`).join('')}</div>`;
  const bar = (v, max, cls) => `<i class="stb ${cls}"><u style="width:${Math.min(100, Math.round(v / max * 100))}%"></u></i>`;
  const row = (lab, val, b) => `<div class="st-r"><span>${lab}</span><b>${val}</b>${b || ''}</div>`;
  if (c.k === 'spell') return `<div class="st"><h3>${nm_} <small>⚡ ${c.cost}</small></h3>${tg}${row('💥 ' + x.dmg, c.dmg, bar(c.dmg, 700, 'dm'))}${row(x.radius, c.rad + ' ▢')}${row('🏰 ' + x.twr, Math.round(c.tower * 100) + '%')}</div>`;
  const dps = Math.round(c.dmg / c.hit), spd = c.spd >= 1.9 ? x.fast : c.spd >= 1.3 ? x.mid : x.slow, rg = c.rng <= 1.2 ? x.melee : c.rng + ' ▢';
  const target = c.towers ? x.tw : c.noair || (c.shot === 'rock') ? x.gnd : c.shot || c.fly ? x.air : x.gnd;
  return `<div class="st"><h3>${nm_} <small>⚡ ${c.cost}</small></h3>${tg}${row('❤️ ' + x.hp, c.hp + (c.n > 1 ? ` × ${c.n}` : ''), bar(c.hp, 2800, 'hp'))}${row('⚔️ ' + x.dmg, c.dmg, bar(c.dmg, 250, 'dm'))}${row(x.dps, dps, bar(dps, 120, 'dp'))}${row(x.rng, rg)}${row(x.spd, spd)}${row(x.tgt, target)}${c.splash ? row(x.radius, c.splash + ' ▢') : ''}${c.life ? row(x.life, c.life + ' s') : ''}</div>`;
}
const L = () => TX[getLang()] || TX.pt;
const icon = (id) => { const t = thumb(id); return t ? `<img class="dim3" src="${t}" alt="" draggable="false">` : SPELL_ART[id]; };
const nm = (id) => (NAMES[getLang()] || NAMES.pt)[id];
export const LEAGUES = [[0, 'Bronze', '🥉'], [400, 'Prata', '🥈'], [1000, 'Ouro', '🥇'], [2000, 'Platina', '💠'], [3500, 'Diamante', '💎']];
const leagueOf = (tr) => { let i = 0; LEAGUES.forEach((l, k) => { if (tr >= l[0]) i = k; }); return i; };

let BEST = 0;      // melhores trofeus da conta: define que cartas estao desbloqueadas
export const isOpen = (id) => unlockAt(id) <= BEST;
export const getDeck = () => { try { const d = JSON.parse(storage.get('arena_duel_deck') || 'null'); if (validDeck(d) && d.every(isOpen)) return d; } catch {} return DEFAULT_DECK.slice(); };
const setDeck = (d) => storage.set('arena_duel_deck', JSON.stringify(d));
const getLevel = () => ['easy', 'normal', 'hard'].includes(storage.get('arena_duel_level')) ? storage.get('arena_duel_level') : 'normal';

const cardHtml = (id, extra = '') => { const c = CARDS[id]; return `<div class="dc ${c.rar} ${extra}" data-card="${id}"><b class="dce">${c.cost}</b><span class="dtg">${tagsOf(id).slice(0, 2).map((t) => t[0]).join('')}</span><span class="dem">${icon(id)}</span><small>${nm(id)}</small></div>`; };

// ---------- ecra inicial (dentro da loja de ecras da app) ----------
export function dueloView(S) {
  BEST = S.duelo?.best || S.duelo?.tr || 0;
  const tx = L(), d = S.duelo || { tr: 0, w: 0, l: 0, d: 0 }, li = leagueOf(d.tr), lg = LEAGUES[li], nx = LEAGUES[li + 1];
  const pct = nx ? Math.round(((d.tr - lg[0]) / (nx[0] - lg[0])) * 100) : 100, deck = getDeck(), lvl = getLevel();
  const avg = (deck.reduce((a, c) => a + CARDS[c].cost, 0) / 8).toFixed(1);
  return `<section class="duelhome">
    <div class="dh-hero"><div class="dh-league"><span class="dh-shield">${lg[2]}</span><div><small>${tx.league}</small><b>${lg[1]}</b></div><div class="dh-tr">🏆 ${d.tr} <small>${tx.trophies}</small></div></div>
      <div class="dh-bar"><i style="width:${pct}%"></i></div><small class="dim">${nx ? `${nx[0] - d.tr} ${tx.trophies} ${tx.next}` : '👑'}</small></div>
    <div class="dh-lv">${['easy', 'normal', 'hard'].map((k) => `<button class="${lvl === k ? 'on' : ''}" data-act="dl-level" data-l="${k}">${tx[k]}</button>`).join('')}</div>
    <button class="dh-play" data-act="dl-play">${tx.play}</button>
    <div class="dh-online"><h3>🌐 ${tx.online}</h3>${S.profile?.email ? `<button class="dh-play alt" data-act="dl-queue">${tx.find}</button><p class="dim dh-rules">${tx.ranked}</p><div class="dh-row"><button class="dh-ghost" data-act="dl-mkroom">${tx.mk}</button></div><div class="dh-row"><button class="dh-ghost" data-act="fl-open">👥 ${getLang() === 'en' ? 'Invite a friend' : getLang() === 'es' ? 'Invitar a un amigo' : 'Convidar um amigo'}${S.fl?.friends?.some((c) => c.on) ? ` · ${S.fl.friends.filter((c) => c.on).length} online` : ''}</button></div><div class="dh-row"><input id="dlCode" class="dh-code" maxlength="6" placeholder="${tx.codePh}" autocapitalize="characters" autocomplete="off"><button class="dh-ghost" data-act="dl-joincode">${tx.joinb}</button></div>` : `<p class="tag">${tx.needAcc}</p>`}</div>
    <p class="dim dh-rules">${tx.rules}</p>
    <div class="dh-sec"><h3>${tx.deck}</h3><small>${tx.deckHint}: <b>${avg}</b> ⚡</small></div>
    <p class="dim dh-rules">${S_().info}</p><div class="dh-deck">${deck.map((c) => `<button class="dcb" data-act="dl-info" data-c="${c}">${cardHtml(c, 'sel')}</button>`).join('')}</div>
    <div class="dh-sec"><h3>${tx.coll}</h3></div>
    ${(() => { const nx_ = CARD_IDS.filter((c) => !isOpen(c)).sort((a, b) => unlockAt(a) - unlockAt(b))[0]; return nx_ ? `<p class="dim dh-rules">🔒 ${S_().next}: <b>${nm(nx_)}</b> · 🏆 ${unlockAt(nx_)}</p>` : ''; })()}
    <div class="dh-deck">${CARD_IDS.filter((c) => !deck.includes(c)).sort((a, b) => unlockAt(a) - unlockAt(b)).map((c) => isOpen(c) ? `<button class="dcb" data-act="dl-swap" data-c="${c}">${cardHtml(c)}</button>` : `<button class="dcb locked" data-act="dl-info" data-c="${c}">${cardHtml(c, 'lock')}<span class="dlk">🔒 ${unlockAt(c)}🏆</span></button>`).join('')}</div>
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
  if (S.dq) return `<div class="overlay"><div class="crbox swapbox dq"><div class="dq-spin"></div><h3>${L().searching}</h3><button class="dh-ghost" data-act="dl-qx">${L().cancel}</button>${Date.now() - S.dq > 15000 ? `<button class="dh-play sm" data-act="dl-botnow">${L().botNow}</button>` : ''}</div></div>`;
  if (S.dwait) return `<div class="overlay"><div class="crbox swapbox dq"><p class="tag">${L().waitCode}</p><div class="dq-code">${S.dwait}</div><div class="dq-spin"></div><small class="dim">${L().waiting}</small><div class="dh-row"><button class="dh-ghost" data-act="dl-copy" data-c="${S.dwait}">${L().copy}</button><button class="dh-ghost" data-act="dl-wx">${L().cancel}</button></div></div></div>`;
  if (S.dlInfo && !S.dlSwap) return `<div class="overlay" data-act="dl-infox"><div class="crbox swapbox"><div class="st-top">${cardHtml(S.dlInfo, 'sel')}${statsHtml(S.dlInfo)}</div>${isOpen(S.dlInfo) ? '' : `<p class="tag">🔒 ${S_().lockmsg.replace('{n}', unlockAt(S.dlInfo))}</p>`}<button class="dh-play sm" data-act="dl-infox">${S_().close}</button></div></div>`;
  if (!S.dlSwap) return '';
  const deck = getDeck(), tx = L();
  return `<div class="overlay" data-act="dl-swapx"><div class="crbox swapbox"><div class="st-top">${cardHtml(S.dlSwap, 'sel')}${statsHtml(S.dlSwap)}</div><p class="tag">${getLang() === 'en' ? 'Replace which card?' : getLang() === 'es' ? '¿Qué carta sustituir?' : 'Trocar por qual carta?'}</p>
    <div class="dh-deck">${deck.map((c) => `<button class="dcb" data-act="dl-swapdo" data-c="${c}">${cardHtml(c)}</button>`).join('')}</div></div></div>`;
}
export function doSwap(newId, out) { const d = getDeck(), i = d.indexOf(out); if (i < 0 || d.includes(newId) || !isOpen(newId)) return; d[i] = newId; setDeck(d); }
export function setLevel(l) { storage.set('arena_duel_level', l); }

// ---------- jogo ----------
let G = null;   // estado do jogo em curso

export function startDuel({ send, seed, rewarded, onExit, S, pvp }) {
  if (G) return;
  BEST = S?.duelo?.best || S?.duelo?.tr || 0;
  const tx = L(), deck = pvp ? pvp.decks[pvp.me] : getDeck(), level = getLevel();
  const root = document.createElement('div'); root.id = 'dl'; root.className = 'dl';
  root.innerHTML = `<div class="dl-top"><button class="dl-x" data-d="quit" aria-label="x">✕</button><div class="dl-time"><b id="dlT">3:00</b><em id="dlX" hidden>${tx.sudden}</em></div><div class="dl-score"><span class="sc e" id="dlE">👑 0</span><span class="sc m" id="dlM">👑 0</span></div></div>
    <div class="dl-arena" id="dlA"><canvas id="dlC"></canvas><div class="dl-ov" id="dlO"></div><div class="dl-flash"></div><div class="dl-count" id="dlK"></div><div class="dl-hint" id="dlH">${tx.yourTurn}</div></div>
    <div class="dl-bot"><div class="dl-el"><div class="dl-elf"><i id="dlEf"></i></div><div class="dl-ten">${'<s></s>'.repeat(10)}</div><b id="dlEn">5</b></div>
      <div class="dl-hand" id="dlHand"></div></div><div class="dl-end" id="dlEnd" hidden></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('#dlC'), R = null;
  const game = pvp ? new Duel({ seed, level: 'none', decks: pvp.decks }) : makeDuel(seed, level, deck);
  G = { me: pvp ? pvp.me : 0, pvp, allowed: 0, sched: new Map(), root, R, game, send, seed, rewarded, onExit, level, deck, plays: [], acc: 0, last: performance.now(), count: pvp ? Math.max(0.05, (pvp.startIn || 0) / 1000) : 3.2, started: false, sel: -1, over: false, raf: 0, handSig: '', S, shown: [0, 0], dead: false, endAt: 0 };
  const resize = () => { G?.R?.resize(); };
  G.resize = resize; window.addEventListener('resize', resize);
  bindInput();
  if (pvp?.resume) { pvpResume(pvp, true); G.count = 0; }
  if (pvp) { const v = root.querySelector('.dl-hint'); if (v) v.textContent = `vs ${pvp.names[1 - pvp.me]}${pvp.ranked ? '' : ' · ' + L().friendly}`; }
  const g0 = G;
  import('./duelo-3d.js').then((m) => {
    if (G !== g0 || g0.dead) return;
    try { m.setMe(g0.me); const R3 = new m.Renderer(cv, root.querySelector('#dlO')); R3.sfx = sfx; g0.R = R3; R3.resize(); setTimeout(resize, 60); g0.last = performance.now(); }
    catch (err) { console.error(err); g0.dead = true; alert(getLang() === 'en' ? 'Your device cannot show the 3D arena.' : getLang() === 'es' ? 'Tu dispositivo no puede mostrar la arena 3D.' : 'O teu dispositivo não consegue mostrar a arena 3D.'); endGame(true); }
  }).catch((err) => { console.error(err); endGame(true); });
  buildHand();
  G.vis = () => { G.last = performance.now(); }; document.addEventListener('visibilitychange', G.vis);
  G.raf = requestAnimationFrame(loop);
  dsfx.preload(); document.body.classList.add('in-duel'); window.__duelo = G;
}

function buildHand() {
  const { game, root } = G, h = game.hand[G.me], box = root.querySelector('#dlHand');
  box.innerHTML = `<div class="dl-next"><small>${getLang() === 'en' ? 'NEXT' : getLang() === 'es' ? 'SIG.' : 'SEG.'}</small><div class="dc mini ${CARDS[h.queue[0]].rar}"><b class="dce">${CARDS[h.queue[0]].cost}</b><span class="dem">${icon(h.queue[0])}</span></div></div>` +
    h.hand.map((id, i) => `<div class="dc ${CARDS[id].rar}" data-slot="${i}" data-card="${id}"><b class="dce">${CARDS[id].cost}</b><span class="dem">${icon(id)}</span><small>${nm(id)}</small><i class="dcfill"></i></div>`).join('');
  G.handSig = h.hand.join() + h.queue[0];
}

function bindInput() {
  const { root } = G, arena = root.querySelector('#dlA');
  const world = (e) => { const r = arena.getBoundingClientRect(), p = G.R.toWorld(e.clientX - r.left, e.clientY - r.top); return p; };
  const place = (slot, x, y) => {
    const game = G.game; if (game.over || G.count > 0 || slot < 0 || (G.pvp && !G.allowed)) return false;
    const id = game.hand[G.me].hand[slot], c = CARDS[id], me = G.me, own = (yy) => (me ? Math.min(yy, RIVER_Y - 1.8) : Math.max(yy, RIVER_Y + 1.8));
    if (game.elixir[me] < c.cost) { shakeCard(slot); return false; }
    if (c.k !== 'spell') { if (!game.canPlace(me, x, y, false)) { y = own(y); if (!game.canPlace(me, x, y, false)) return false; } }
    x = Math.max(0.8, Math.min(W - 0.8, x)); y = Math.max(0.8, Math.min(H - 0.8, y));
    const t = game.tick;
    if (G.pvp) { G.sel = -1; G.send({ t: 'dplay', a: { s: slot, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 } }); sfx.tick(); refreshHand(); return true; }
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
    const b = e.target.closest('[data-d]'); if (b?.dataset.d === 'quit') { if (G.game.over || confirm(L().quit)) { if (G.pvp && !G.game.over) G.send({ t: 'dleave' }); endGame(true); } return; }
    if (G.sel >= 0 && e.target.closest('#dlA')) { const w = world(e); place(G.sel, w.x, w.y); }
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 8) drag.moved = true;
    if (!drag.moved) return;
    const w = world(e), off = drag.touch ? 2.2 : 0, y = w.y - off, c = CARDS[drag.id];
    const me = G.me, here = c.k === 'spell' || G.game.canPlace(me, w.x, y, false), own = (yy) => (me ? Math.min(yy, RIVER_Y - 1.8) : Math.max(yy, RIVER_Y + 1.8));   // inclui a zona do inimigo quando a torre dessa faixa cai
    G.R.drag = { card: drag.id, x: w.x, y: c.k === 'spell' || here ? y : own(y), ok: (c.k === 'spell' ? w.x > -1 && w.x < W + 1 : here) && G.game.elixir[G.me] >= c.cost };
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
  const h = game.hand[G.me], sig = h.hand.join() + h.queue[0];
  if (sig !== G.handSig) { const old = G.handSig; buildHand(); root.querySelectorAll('[data-slot]').forEach((el) => { el.classList.add('deal'); setTimeout(() => el.classList.remove('deal'), 420); }); }
  root.querySelectorAll('[data-slot]').forEach((el) => {
    const i = Number(el.dataset.slot), c = CARDS[h.hand[i]], ok = game.elixir[G.me] >= c.cost;
    el.classList.toggle('ok', ok); el.classList.toggle('sel', G.sel === i);
    el.querySelector('.dcfill').style.height = ok ? '0%' : `${Math.round((1 - game.elixir[G.me] / c.cost) * 100)}%`;
  });
}

function banner(text, hot) {
  const k = G?.q?.K; if (!k || G.count > 0) return;
  k.textContent = text; k.className = 'dl-count mult' + (hot ? ' hot' : ''); void k.offsetWidth; k.className += ' pop'; sfx.crown?.();
  setTimeout(() => { if (G?.q?.K === k) { k.textContent = ''; k.className = 'dl-count'; } }, 1700);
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
    else { k.textContent = L().go; k.className = 'dl-count go pop last'; dsfx.start(); setTimeout(() => { if (k) k.textContent = ''; k.className = 'dl-count'; }, 700); sfx.win(); }
    dt = 0;
  }
  if (!game.over) {
    G.acc += dt;
    let steps = 0;
    const pv = G.pvp, may = () => !pv || game.tick < G.allowed, behind = () => pv && G.allowed - game.tick > 5;
    while ((G.acc >= TICK || behind()) && may() && steps < (pv ? 8 : 4)) { if (pv) { const ps = G.sched.get(game.tick); if (ps) { for (const p of ps) game.play(p.team, p.s, p.x, p.y); G.sched.delete(game.tick); } } game.step(); G.acc = Math.max(0, G.acc - TICK); steps++; if (game.events.length) { for (const e of game.events) if (e.k === 'mult' || e.k === 'ot') banner(e.k === 'ot' ? L().ot : e.m === 3 ? L().m3 : L().m2, e.k === 'ot' || e.m === 3); R.onEvents(game.events, game); game.events.length = 0; } if (game.over) break; }
    if (steps >= (pv ? 8 : 4)) G.acc = 0;
    if (pv && game.tick >= G.allowed) G.acc = Math.min(G.acc, TICK * 0.9);
  }
  if (game.over && !G.over) { G.over = true; G.endAt = performance.now(); R.onEvents(game.events, game); game.events.length = 0; setTimeout(showEnd, 1500); }
  R.frame(game, Math.max(dt, 0.001), game.over ? 1 : G.acc / TICK);
  // HUD
  const q = G.q ||= { T: root.querySelector('#dlT'), X: root.querySelector('#dlX'), Ef: root.querySelector('#dlEf'), En: root.querySelector('#dlEn'), sc: [root.querySelector('#dlE'), root.querySelector('#dlM')], H: root.querySelector('#dlH'), K: root.querySelector('#dlK'), bar: root.querySelector('.dl-el') };
  const ts = fmt(game.secsLeft); if (ts !== G.ts) { G.ts = ts; q.T.textContent = ts; q.T.classList.toggle('low', game.secsLeft <= 10); }
  const mu = game.over ? 1 : game.mult; if (mu !== G.mu) { G.mu = mu; q.X.hidden = mu < 2; q.X.textContent = game.ot ? L().ot : `x${mu}`; q.bar.classList.toggle('boost', mu === 2); q.bar.classList.toggle('boost3', mu === 3); }
  const el = game.elixir[G.me], ew = `${Math.round((el / MAX_ELIXIR) * 100)}%`; if (ew !== G.ew) { G.ew = ew; q.Ef.style.width = ew; } const en = Math.floor(el); if (en !== G.en) { G.en = en; q.En.textContent = en; }
  const sc = q.sc, cr = [game.crowns[1 - G.me], game.crowns[G.me]];
  sc.forEach((s, i) => { if (G.shown[i] !== cr[i]) { G.shown[i] = cr[i]; s.textContent = `👑 ${cr[i]}`; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); } });
  if (q.H && !G.hintOff && (game.tick > 140 || G.plays.length)) { G.hintOff = true; q.H.style.opacity = 0; }
  if (now - (G.hAt || 0) > 90) { G.hAt = now; refreshHand(); }
  G.raf = requestAnimationFrame(loop);
}

function showEnd() {
  if (!G || G.dead) return;
  const { game, root } = G, R = G.R, tx = L(), r = G.forceRes ?? game.result, win = r === G.me, draw = r === -1;
  const end = root.querySelector('#dlEnd');
  end.hidden = false;
  end.innerHTML = `<div class="de-card ${win ? 'w' : draw ? 'd' : 'l'}"><div class="de-ico">${win ? '🏆' : draw ? '🤝' : '💀'}</div><h2>${win ? tx.win : draw ? tx.draw : tx.lose}</h2>
    <div class="de-score">👑 ${game.crowns[G.me]} — ${game.crowns[1 - G.me]} 👑</div><div class="de-rew" id="deRew"><span class="dim">…</span></div>
    <div class="de-btns">${G.pvp ? `<button class="dh-play" data-d="leave">${tx.leave}</button>` : `<button class="dh-play" data-d="again">${tx.again}</button><button class="dh-ghost" data-d="leave">${tx.leave}</button>`}</div></div>`;
  if (win) { R.confettiBurst(160); sfx.win(); } else if (!draw) sfx.lose();
  end.onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; if (b.dataset.d === 'leave') endGame(true); if (b.dataset.d === 'again') { if (G.pvp) { endGame(true); return; } const cb = G.onExit; const send = G.send, S = G.S; endGame(false); cb('again'); } };
  // enviar para validacao (so contas com email e sessao ligada)
  if (G.pvp) { if (G.dend) duelResult(G.dend); else root.querySelector('#deRew').innerHTML = '<span class="dim">…</span>'; }
  else if (G.rewarded) G.send({ t: 'dresult', seed: G.seed, level: G.level, deck: G.deck, plays: G.plays });
  else root.querySelector('#deRew').innerHTML = `<span class="dim">${G.S?.profile?.email ? tx.noserver : tx.guest}</span>`;
  if (G.rewarded || G.pvp) setTimeout(() => { const el = G?.root?.querySelector('#deRew'); if (el && el.textContent.trim() === '…') el.innerHTML = ''; }, 6000);
}
export function duelResult(m) {
  if (!G || !G.root) return;
  const tx = L(), el = G.root.querySelector('#deRew'); if (!el) return;
  if (m.capped) { el.innerHTML = `<span class="dim">${tx.cap}</span>`; return; }
  if (m.ranked === false || (G.pvp && !G.pvp.ranked)) { el.innerHTML = `<span class="dim">${tx.friendlyNote}</span>`; return; }
  let h = `<div class="de-tr ${m.delta >= 0 ? 'up' : 'down'}">🏆 ${m.delta >= 0 ? '+' : ''}${m.delta} <small>${tx.trophies} · ${m.tr}</small></div>`;
  if (m.boxes?.length) h += `<div class="de-box">🎁 ${tx.box}</div>`;
  if (m.unl?.length) { BEST = Math.max(BEST, m.tr); h += `<div class="de-box">🆕 ${S_().newcard} ${m.unl.map(nm).join(', ')}</div>`; }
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

// ---------- duelo online ----------
export function pvpTick(m) {
  if (!G?.pvp || G.pvp.id !== m.id) return;
  for (const p of m.plays || []) { (G.sched.get(p.t) || G.sched.set(p.t, []).get(p.t)).push(p); }
  G.allowed = Math.max(G.allowed, m.n);
}
export function pvpEnd(m) {
  if (!G?.pvp || G.pvp.id !== m.id) return;
  G.dend = m; G.pvp.ranked = m.ranked ?? G.pvp.ranked;
  if (!G.game.over) { G.forceRes = m.result; if (m.forfeit && !G.over) { G.over = true; setTimeout(showEnd, 600); } }
  else if (G.root.querySelector('#deRew')) duelResult(m);
}
export function pvpResume(m, init) {
  if (!G?.pvp || G.pvp.id !== m.id) return;
  if (!init) { G.game = new Duel({ seed: m.seed, level: 'none', decks: m.decks }); G.sched = new Map(); G.acc = 0; }
  for (const p of m.plays || []) (G.sched.get(p.t) || G.sched.set(p.t, []).get(p.t)).push(p);
  G.allowed = m.n; G.count = 0;
  const g = G.game; while (g.tick < G.allowed && !g.over) { const ps = G.sched.get(g.tick); if (ps) { for (const p of ps) g.play(p.team, p.s, p.x, p.y); G.sched.delete(g.tick); } g.step(); g.events.length = 0; }
}
export const pvpActive = () => !!G?.pvp;
