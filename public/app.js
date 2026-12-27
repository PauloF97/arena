import { t, eur, fnum, num, setLang, getLang, LANGS, storage } from './i18n.js';
import { prizeText, prizeChips, prizeModal, tradeView } from './prize-ui.js';
import { pmView, pmLogHtml, teamView, tmLogHtml, tlHtml } from './social-ui.js';
import { esc, hash, cardFace, cardBack, avatar, chipHtml, ballHtml } from './cards-ui.js';
import { shopView, clubView, leaguesView, showcasePanel, preview as shopPreview } from './shop-ui.js';
import { boxModal, makeReel, reelLoop, DUR as BOX_DUR } from './box-ui.js';
import { marketModals } from './market-ui.js';
import { orderModal, initChat, syncChat, chatIn } from './club-ui.js';
import { sfx, isMuted, setMuted } from './sfx.js';
import { confetti, countUp } from './fx.js';
import { landingView, legalView, legalPage, footerHtml, bizView } from './site.js';
import { AVATARS, AV_COLORS, adminView, adminOnMsg, adminClick, adminSubmit } from './admin-ui.js';
import { duelViews } from './duel-ui.js';
import { tutView, TUT } from './tutorial.js';
import { dueloView, swapModal, swapPrompt, doSwap, setLevel as dlSetLevel, startDuel, endGame as dlEnd, duelResult, newSeed, inDuel, getDeck as dlDeck, pvpTick, pvpEnd, pvpResume, pvpActive } from './duelo-ui.js';
import { stopViews, okWord } from './stop-ui.js';
import { impViews, TALKS as IMP_TALKS } from './impostor-ui.js';
import { charSvg } from './impostor-art.js';
const tutSeen = () => { try { return JSON.parse(storage.get('arena_tut') || '[]'); } catch { return []; } };
const tutOpen = (g, auto) => { if (!TUT[g]) return; S.tut = { game: g, step: 0, auto }; render(); };
const tutClose = () => { if (S.tut) { const seen = tutSeen(); if (!seen.includes(S.tut.game)) storage.set('arena_tut', JSON.stringify([...seen, S.tut.game])); } S.tut = null; render(); };

const $app = document.getElementById('app');
const S = { ws: null, user: null, balance: 0, shown: null, rooms: [], inRoom: null, config: null, room: null, view: 'lobby', house: null, connected: false, seen: new Set(), lastKey: '', create: null, profile: null, board: [], pAt: 0, commits: {}, sel: null, showLast: false, vr: {}, pf: false, acctMode: 'register', menu: false, earn: false, friends: null, wallet: null, stats: null, merch: null, order: null, shopMode: 'cos', chatlog: {}, muted: new Set(), chatOpen: false, chatUnread: 0, supported: false, ads: null, adCur: null, adm: { tab: 'overview', data: {} } };
const gameLabel = (g) => t('game.' + g);
const fxMe = () => (S.profile ? { f: S.profile.eq?.frame ?? null, c: S.profile.club?.active ? 1 : 0 } : null);
const rel = (seat, you, n = 4) => (seat - you + n) % n;

// true so na primeira vez que uma chave aparece: e assim que as animacoes correm uma unica vez
function fresh(key) { if (S.seen.has(key)) return false; S.seen.add(key); if (S.seen.size > 600) S.seen.clear(); return true; }

/* ---------- ligacao ---------- */
let retry = 0;
function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/ws`);
  S.ws = ws;
  ws.onopen = () => { retry = 0; S.connected = true; ws.send(JSON.stringify({ t: 'hello', token: storage.get('arena_token'), name: storage.get('arena_name') || undefined })); };
  ws.onclose = () => { S.connected = false; render(); setTimeout(connect, Math.min(4000, 400 * ++retry)); };
  ws.onmessage = (e) => onMsg(JSON.parse(e.data));
}
const send = (o) => S.ws?.readyState === 1 && S.ws.send(JSON.stringify(o));

function onMsg(m) {
  switch (m.t) {
    case 'welcome':
      storage.set('arena_token', m.token); storage.set('arena_name', m.user.name);
      S.user = m.user; S.config = m.config; send({ t: 'profile' }); if (pvpActive()) setTimeout(() => send({ t: 'dsync' }), 400);
      if (/[?&](pack|gift)=ok/.test(location.search)) { const k = /gift=ok/.test(location.search) ? 'gift' : 'pack'; history.replaceState(null, '', location.pathname + location.hash); toast(t(k === 'gift' ? 'gift.paid' : 'pack.paid'), true); const re = () => { send({ t: 'shop' }); send({ t: 'packs' }); send({ t: 'profile' }); }; re(); setTimeout(re, 3000); setTimeout(re, 8000); }
      if (/[?&]club=ok/.test(location.search)) { history.replaceState(null, '', location.pathname + location.hash); toast(t('club.paid'), true); send({ t: 'shop' }); send({ t: 'wallet' }); }
      break;
    case 'lobby':
      if (S.shown == null) S.shown = m.balance;
      S.rooms = m.rooms; S.balance = m.balance; S.inRoom = m.inRoom;
      if (!m.inRoom && S.room && S.room.room.status !== 'finished') S.room = null;
      if (!loggedIn() || S.room || S.create || S.earn || S.view === 'profile' || S.view === 'admin' || S.view === 'imp-local') { updateWallet(); return; } // em jogo ou a criar torneio: nao refazer o ecra (mataria as animacoes)
      break;
    case 'room': {
      if (!S.room || S.room.room.id !== m.room.id) { S.seen.clear(); S.lastKey = ''; }
      if (m.room.commit && m.room.status !== 'finished' && !S.commits[m.room.id]) S.commits[m.room.id] = m.room.commit;
      const gk = m.game?.game === 'stop' && m.game.phase === 'write' ? { ...m.game, mine: null, filled: null } : m.game;
      const key = JSON.stringify([m.room.status, m.room.filled, m.room.countdownEnd, m.room.players, gk, m.result, m.room.tour, m.room.series]);
      const same = key === S.lastKey; S.lastKey = key; S.room = m; if (!same) S.sel = null;
      if (same) { stopPatch(); tick(); return; }
      break;
    }
    case 'profile':
      S.profile = m.profile; if (m.ads) S.ads = m.ads; if (S.user && m.profile.name) S.user.name = m.profile.name; S.pAt = Date.now(); if (m.board) S.board = m.board; if (m.profile.email && !S.flAsked) { S.flAsked = true; send({ t: 'fl' }); } if (m.profile.prizes?.length && !S.shop) send({ t: 'shop' });
      if (S.room || S.create) return; break;
    case 'boxes': S.boxes = m.b; break;
    case 'market': S.market = m.m;
      if (m.did === 'mlist') { S.sell = null; toast(t('mk.listed'), true); sfx.chip(); }
      else if (m.did === 'mcancel') toast(t('mk.cancelled'), true);
      else if (m.did === 'mbuy') { S.mbuy = null; sfx.win(); const it = S.shop?.items.find((x) => x.id === m.got.id); S.resModal = { id: m.got.id, r: it?.r ?? 'com', dup: null, title: 'mk.bought2' }; }
      else if (m.did === 'contract') { sfx.win(); S.resModal = { ...m.got, title: 'ct.got' }; if (['epi', 'len'].includes(m.got.r)) confetti(2400, m.got.r === 'len' ? 'wn-jackpot' : 'wn-fireworks'); }
      break;
    case 'duelo': S.duelo = m.d; break;
    case 'dq': S.dq = m.on ? Date.now() : null; if (m.on) { clearTimeout(S.dqT); S.dqT = setTimeout(() => { if (S.dq) render(); }, 15200); } break;
    case 'dwait': S.dwait = m.code; if (m.code && S.dinv?.length) { for (const u of S.dinv) send({ t: 'finv', uid: u, kind: 'duelo' }); S.dinv = null; } break;
    case 'fl': S.fl = m.fl; if (S.fsr) for (const r of S.fsr.res) r.rel = m.fl.friends.some((c) => c.id === r.id) ? 'friend' : m.fl.out.some((c) => c.id === r.id) ? 'out' : m.fl.inc.some((c) => c.id === r.id) ? 'in' : 'none'; if (S.flOpen) renderKeep(); else if (S.menu) render(); break;
    case 'fsr': S.fsr = m; { const el = document.getElementById('flres'); if (el) el.innerHTML = flResHtml(); } return;
    case 'tr': S.tr = m; renderKeep(); return;
    case 'trp': S.trp = m; S.trpErr = null; if (S.trc && S.trc.uid === m.uid) { S.trc.give = []; S.trc.want = []; } renderKeep(); return;
    case 'trnote': toast(t('tr.new', { n: m.name }), true); sfx.chip(); return;
    case 'trdone': toast(t('tr.done', { n: m.name }), true); sfx.win(); send({ t: 'profile' }); return;
    case 'pm': S.pm = { uid: m.uid, name: m.name, msgs: m.msgs, on: m.on }; renderKeep(); { const l = document.getElementById('pmlog'); if (l) l.scrollTop = l.scrollHeight; } return;
    case 'pmnew': {
      if (S.pm?.uid === m.uid) { S.pm.msgs.push(m.m); const l = document.getElementById('pmlog'); if (l) { l.innerHTML = pmLogHtml(S, sctx()); l.scrollTop = l.scrollHeight; } if (!m.m.f) send({ t: 'pmread', uid: m.uid }); }
      else if (!m.m.f) { toast(`💬 ${m.name}: ${m.m.x}`, true); const c = S.fl?.friends?.find((x) => x.id === m.uid); if (c) { c.un = (c.un ?? 0) + 1; c.last = m.m.x.slice(0, 40); } if (S.flOpen) renderKeep(); else if (S.menu) render(); }
      return;
    }
    case 'team': S.team = { team: m.team }; if (S.teamOpen) renderKeep(); return;
    case 'teams': S.tl = m; { const el = document.getElementById('tmres'); if (el) el.innerHTML = tlHtml(S, sctx()); } return;
    case 'tmsg': if (S.team?.team) { S.team.team.chat.push(m.m); if (S.team.team.chat.length > 60) S.team.team.chat.shift(); const l = document.getElementById('tmlog'); if (l) { l.innerHTML = tmLogHtml(S, sctx()); l.scrollTop = l.scrollHeight; } } return;
    case 'frnote': toast(t('fl.note.' + m.k, { n: m.name }), true); send({ t: 'fl' }); break;
    case 'frinvite': S.finv = m; clearTimeout(S.finvT); S.finvT = setTimeout(() => { if (S.finv === m) { S.finv = null; render(); } }, 45000); break;
    case 'dmatch': {
      S.dq = null; S.dwait = null;
      if (m.resume && pvpActive()) { pvpResume(m); return; }
      if (inDuel()) return;
      startDuel({ send, seed: m.seed, rewarded: false, S, pvp: m, onExit: () => { render(); if (loggedIn()) send({ t: 'duelo' }); } });
      return;
    }
    case 'dtick': pvpTick(m); return;
    case 'dend': S.duelo = m.d; pvpEnd(m); duelResult({ ...m, ranked: m.ranked }); return;
    case 'dstarted': { if (S.dlWait) { clearTimeout(S.dlWait); S.dlWait = null; dlGo(m.seed, true); } return; }
    case 'dres': S.duelo = m.d; duelResult(m); return;
    case 'boxnew': for (const k of m.tiers) toast(t('box.got', { t: t('box.t.' + k) }), true); sfx.win(); return;
    case 'boxopen': if (S.boxOpen && S.boxes && S.shop) { const o = S.boxOpen; o.res = m.res; o.reel = makeReel(S.boxes, o.tier, m.res); o.t1 = performance.now(); o.stage = 'spin'; clearTimeout(o.timer); o.timer = setTimeout(() => boxFinish(), BOX_DUR + 150); render(); reelLoop(S, sfx); } return;
    case 'ach': for (const id of m.ids) toast('🏅 ' + t('ach.' + id), true); sfx.win(); return;
    case 'proof': runVerify('h' + m.i, m.proof, null); return;
    case 'session': // login noutra conta: guarda o novo token e volta a ligar
      storage.set('arena_token', m.token); storage.set('arena_name', ''); S.profile = null; S.room = null; S.shown = null; S.ws?.close(); return;
    case 'left': S.room = null; S.chatOpen = false; break;
    case 'name': S.user.name = m.name; if (S.profile) S.profile.name = m.name; storage.set('arena_name', m.name); break;
    case 'house': S.house = m; break;
    case 'config': S.config = m.config; break;
    case 'ad': S.ads = m.ads; S.pAt = Date.now(); S.adCur = { ...m.ad, end: Date.now() + m.ad.seconds * 1000 }; S.earn = true; break;
    case 'shop': S.shop = m.shop; break;
    case 'pubprofile': S.pub = m.p; S.pubAll = false; if ((m.p.showcase?.length || m.p.inv?.length) && !S.shop) send({ t: 'shop' }); break;
    case 'replay': S.replay = { ...m.r, i: m.i, step: 0, auto: false }; break;
    case 'packs': S.packs = m.p; break;
    case 'redeemed': toast(t('gift.redeemed', { n: m.days }), true); sfx.win(); send({ t: 'packs' }); break;
    case 'leadok': S.leadSent = true; break;
    case 'pass': S.pass = m.pass; if (m.got) { const g = m.got, it = S.shop?.items.find((x) => x.id === g.id); toast(g.k === 'item' ? t('pass.got', { n: it ? (it.n[getLang()] ?? it.n.pt) : g.id }) : g.k === 'bal' ? `+${eur(g.n)}` : `+${g.n} 🪙`, true); sfx.win(); } break;
    case 'leagues': S.leagues = m.list; break;
    case 'wallet': S.wallet = m.w; S.stats = m.stats; if (m.got) { toast(`+${m.got.coins} 🪙${m.got.balance ? ' · +' + eur(m.got.balance) : ''}`, true); sfx.win(); } break;
    case 'merch': S.merch = m.m; if (m.ordered) { S.order = null; toast(t('merch.ok'), true); sfx.win(); } break;
    case 'supported': S.supported = true; break;
    case 'chat': chatIn(m); return;
    case 'adok': S.ads = m.ads; S.pAt = Date.now(); S.adCur = null; S.earn = false; toast(t('earn.ad.got', { v: eur(m.reward) }), true); sfx.win(); break;
    case 'ok': toast(t('pe.pw.ok'), true); S.pwOk = true; break;
    case 'deleted': storage.set('arena_token', ''); storage.set('arena_name', ''); S.profile = null; S.room = null; S.shown = null; S.ws?.close(); return;
    case 'admin': adminOnMsg(S, m); break;
    case 'redirect': if (/^https:\/\/[a-z0-9.-]*stripe\.com\//.test(m.url)) location.href = m.url; return;
    case 'club-paid': toast(t('club.paid'), true); send({ t: 'shop' }); send({ t: 'wallet' }); send({ t: 'profile' }); return;
    case 'error': document.querySelectorAll('.hand-card.sent').forEach((x) => x.classList.remove('sent')); toast(t('err.' + m.code)); if (S.boxOpen && !S.boxOpen.res) { S.boxOpen = null; render(); } return;
  }
  render();
}

const boxFinish = () => { const o = S.boxOpen; if (!o || o.stage === 'reveal' || !o.res) return; clearTimeout(o.timer); o.stage = 'reveal'; sfx.win(); if (['epi', 'len', 'myt'].includes(o.res.r)) confetti(o.res.r === 'myt' ? 5000 : 2800, o.res.r === 'myt' ? 'wn-supernova' : o.res.r === 'len' ? 'wn-cosmos' : 'wn-fireworks'); render(); };
const ctxUI = () => ({ t, esc, eur, getLang, gameLabel });
const loggedIn = () => !!S.profile?.email;
function dlGo(seed, rewarded) {
  startDuel({ send, seed, rewarded, S, onExit: (how) => { render(); if (how === 'again') setTimeout(dlPlay, 60); if (loggedIn()) send({ t: 'duelo' }); } });
}
function dlPlay() {
  if (inDuel()) return;
  if (loggedIn() && S.connected && S.ws?.readyState === 1) {              // semente emitida pelo servidor: o duelo conta para os troféus
    send({ t: 'dstart' }); clearTimeout(S.dlWait);
    S.dlWait = setTimeout(() => { S.dlWait = null; dlGo(newSeed(), false); }, 2500);
  } else dlGo(newSeed(), false);
}
function toast(msg, ok) {
  const el = document.createElement('div');
  el.className = 'toast' + (ok ? ' ok' : '');
  el.textContent = msg;
  document.getElementById('toasts').appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function updateWallet() {
  const w = $app.querySelector('[data-wallet]');
  if (!w || S.shown === S.balance) return;
  countUp(w, S.shown ?? S.balance, S.balance, fnum, 800);
  if (S.shown != null && S.balance < S.shown) sfx.chip();
  S.shown = S.balance;
}

/* ---------- baralhagem verificavel ---------- */
async function runVerify(key, proof, seen) {
  S.vr[key] = { busy: true }; render();
  try { const { verifyProof } = await import('./engine/verify.js'); S.vr[key] = verifyProof(proof, seen); }
  catch { S.vr[key] = { ok: false, checks: [], err: true }; }
  render();
}
function verifyBox(key, btnAttrs) {
  const v = S.vr[key];
  if (!v) return `<button class="btn sm ghost" data-act="verify" ${btnAttrs}>🔍 ${t('fair.verify')}</button>`;
  if (v.busy) return `<p class="tag center">${t('loading')}</p>`;
  if (v.err) return `<p class="tag center neg">${t('fair.err')}</p>`;
  const lbl = (c) => c.id === 'hash' ? t('fair.hash') : c.id === 'seen' ? t('fair.seen') : t('fair.deal', { n: c.stage + 1, game: gameLabel(c.game) });
  return `<div class="vbox ${v.ok ? 'ok' : 'bad'}"><b>${v.ok ? '✓ ' + t('fair.ok') : '✗ ' + t('fair.bad')}</b>${v.checks.map((c) => `<div class="${c.ok ? 'pos' : 'neg'}">${c.ok ? '✓' : '✗'} ${lbl(c)}</div>`).join('')}</div>`;
}

/* ---------- cabecalho ---------- */
function header() {
  const inRoom = !!S.room;
  const bal = `<b data-wallet>${fnum(S.shown ?? S.balance)}</b>`;
  const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    lobby: svg('<path d="M12 3c2.6 3.2 6.5 5.6 6.5 9a3.5 3.5 0 0 1-6.5 1.8A3.5 3.5 0 0 1 5.5 12C5.5 8.6 9.4 6.2 12 3z"/><path d="M12 14.5l-1.6 4.5h3.2z"/>'),
    leagues: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 20h7M10 17h4"/>'),
    duelo: svg('<path d="M5 4l9 9M4 6l3 3M3 20l5-5M16 4h4v4l-9 9"/><path d="M19 4l-9 9M20 6l-3 3M21 20l-5-5"/>'),
    shop: svg('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    profile: svg('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-3.6 3.5-5.5 7-5.5s6.4 1.9 7 5.5"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>'),
    admin: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>'),
  };
  const items = [['lobby', 'nav.rooms', IC.lobby], ...(S.config?.duelo === false ? [] : [['duelo', 'nav.duelo', IC.duelo]]), ['leagues', 'nav.leagues', IC.leagues], ['shop', 'nav.shop', IC.shop], ['profile', 'nav.profile', IC.profile], ['help', 'nav.help', IC.help], ...(S.profile?.admin ? [['admin', 'nav.admin', IC.admin]] : [])];
  const name = S.user?.name ?? '…';
  const langs = Object.entries(LANGS).map(([k, l]) => `<option value="${k}" ${k === getLang() ? 'selected' : ''}>${l}</option>`).join('');
  const logo = `<a class="logo" href="#/" data-act="nav" data-v="lobby"><svg class="chiplogo" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#d9951a"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="#c8102e"/><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="7.5" stroke-dasharray="14 14.05"/><circle cx="50" cy="50" r="33" fill="#0b1020" stroke="url(#lg)" stroke-width="4"/><path d="M50 30 66 68H56.5L53.6 60.5H46.4L43.5 68H34Z" fill="url(#lg)"/></svg><span class="wm">ARENA<small>PLAY</small></span></a>`;
  const offline = S.connected ? '' : `<div class="offline">${t('reconnecting')}</div>`;
  if (inRoom) return `<header class="topbar"><div class="tb-in">${logo}<div class="sp"></div><div class="balpill static"><span class="coin">F</span>${bal}<small class="dim"> fichas</small></div>
    <button class="icon" data-act="sound" aria-label="sound">${isMuted() ? '🔇' : '🔊'}</button></div>${offline}</header>`;
  const p = S.profile;
  const menu = S.menu ? `<div class="usermenu" role="menu"><div class="um-head">${avatar(name, { size: 'md', av: p?.av, fx: fxMe() })}<div><b>${esc(name)}</b><small>${p ? t('lvl', { n: p.level }) : ''} · ${esc(p?.email ?? '')}</small></div></div>
      ${p ? `<i class="xp"><u style="width:${Math.round(p.into / p.need * 100)}%"></u></i>` : ''}
      ${items.map(([k, l]) => `<button class="um-i ${S.view === k ? 'on' : ''}" data-act="nav" data-v="${k}">${t(l)}</button>`).join('')}
      ${p?.email ? `<button class="um-i" data-act="fl-open">${t('fl.menu')}${unreadTotal() ? ` <span class="flb">${unreadTotal()}</span>` : ''}</button><button class="um-i" data-act="tm-open">${t('tm.menu')}</button>` : ''}
      ${S.installEv ? `<button class="um-i" data-act="install">📲 ${t('install.btn')}</button>` : isIos() && !isStandalone() ? `<button class="um-i" data-act="iosinst">📲 ${t('install.btn')}</button>` : ''}
      <button class="um-i" data-act="sound">${isMuted() ? '🔇 ' + t('sound.off') : '🔊 ' + t('sound.on')}</button>
      <label class="um-i lg">🌐 <select class="lang" data-lang aria-label="Language">${langs}</select></label>
      <button class="um-i out" data-act="logout">${t('acct.logout')}</button></div>` : '';
  const nav = `<nav class="tb-nav">${items.map(([k, l]) => `<button class="${S.view === k ? 'on' : ''}" data-act="nav" data-v="${k}">${t(l)}</button>`).join('')}</nav>`;
  const tabs = `<nav class="tabbar">${items.map(([k, l, ic]) => `<button class="${S.view === k ? 'on' : ''}" data-act="nav" data-v="${k}"><i>${ic}</i><span>${t(l)}</span></button>`).join('')}</nav>`;
  return `<header class="topbar"><div class="tb-in">${logo}${nav}<div class="sp"></div>
    <button class="balpill" data-act="earn" aria-label="${t('earn.title')}"><span class="coin">F</span><span class="bt">${bal}<small>${t('bal.label')}</small></span><i>+</i></button>
    <button class="userbtn" data-act="usermenu" aria-label="${t('menu.account')}" aria-expanded="${!!S.menu}">${avatar(name, { size: 'sm', av: p?.av, fx: fxMe() })}<em>▾</em></button></div>${menu}${offline}</header>${tabs}`;
}

/* ---------- lobby ---------- */
const tierOf = (fee) => (fee <= 100 ? 1 : fee <= 200 ? 2 : fee <= 500 ? 3 : 4);

function gameArt(g) {
  if (g === 'bingo') return `<div class="gart bingo">${[12, 47, 81].map((n, i) => `<span style="--i:${i}">${ballHtml(n, 'sm')}</span>`).join('')}</div>`;
  const cards = g === 'sueca' ? ['7S', 'AH', 'KD'] : g === 'bisca' ? ['AC', '7H', 'JD'] : g === 'copas' ? ['QS', '5H', 'AH'] : g === 'domino' || g === 'damas' || g === 'galo' || g === 'moinho' || g === 'stop' || g === 'impostor' ? null : ['3C', '5H', 'JS'];
  if (!cards && g === 'stop') return `<div class="gart stp"><b>A</b></div>`;
  if (!cards && g === 'impostor') return `<div class="gart impa">${[0, 3, 1].map((i) => `<span class="imp-ch sm">${charSvg(i, { mask: i === 3 })}</span>`).join('')}</div>`;
  if (!cards && g === 'galo') return `<div class="gart gal"><b>✕</b><b>○</b><b>✕</b></div>`;
  if (!cards && g === 'moinho') return `<div class="gart moi"><svg viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80"/><rect x="32" y="32" width="36" height="36"/><path d="M50 10V32M50 68V90M10 50H32M68 50H90"/><circle cx="10" cy="10" r="7" class="a"/><circle cx="50" cy="10" r="7" class="a"/><circle cx="90" cy="10" r="7" class="a"/><circle cx="50" cy="68" r="7" class="b"/></svg></div>`;
  if (!cards && g === 'damas') return `<div class="gart dam"><span class="pc w"></span><span class="pc r"></span><span class="pc w k"></span></div>`;
  if (!cards) return `<div class="gart dom">${[[6, 6], [6, 4], [4, 2]].map(([a, b], i) => domTile(a, b, 'h', '', `--i:${i}`)).join('')}</div>`;
  return `<div class="gart">${cards.map((c, i) => `<div class="card3d mini2" style="--i:${i}">${cardFace(c)}</div>`).join('')}</div>`;
}

function roomCard(r) {
  const open = r.status === 'open';
  const seats = r.players.map((p) => (p ? avatar(p.name, { bot: p.bot, size: 'sm', av: p.av, fx: p.fx }) : '<span class="av sm empty"></span>')).join('');
  const can = S.balance >= r.fee && !S.inRoom && open;
  const rake = S.config ? Math.round(S.config.rake * 100) : 10;
  return `<div class="rcard ${r.mine ? 'mine' : ''}">
    <div class="rtop">${chipHtml(eur(r.fee), tierOf(r.fee))}
      <div class="rprize"><small>${t('prize')}</small><b>${eur(r.prize)}</b></div></div>
    <div class="seats">${seats}</div>
    <div class="rmeta"><span class="fill">${r.filled}/${r.seats}</span></div>
    ${open ? `<button class="btn" data-act="join" data-id="${r.id}" ${can ? '' : 'disabled'}>${S.balance < r.fee ? t('noFunds') : t('join')}</button>` : `<button class="btn" disabled>${t('starting')}</button>`}
  </div>`;
}

const gIcon = { impostor: '🎭', stop: '✋', sueca: '♠', bisca: '♣', copas: '♥', domino: '🁣', damas: '⛀', galo: '✕', moinho: '◫', subedesce: '↕', bingo: '●' };
const gChips = (games) => games.map((g, i) => `<span class="gchip ${g}">${games.length > 1 ? i + 1 + '. ' : ''}${gIcon[g] ?? ''} ${esc(gameLabel(g))}</span>`).join('');

function customCard(r) {
  const open = r.status === 'open';
  const seats = r.players.map((p) => (p ? avatar(p.name, { bot: p.bot, size: 'sm', av: p.av, fx: p.fx }) : '<span class="av sm empty"></span>')).join('');
  const can = S.balance >= r.fee && !S.inRoom && open;
  return `<div class="rcard custom ${r.mine ? 'mine' : ''} ${r.official ? 'official' : ''}">
    ${r.official ? `<span class="tag offl">🏆 ${t('pz.official')}</span>` : ''}
    <div class="cm-name"><b>${esc(r.name || t('tour.name'))}</b><small class="dim">${t('by', { name: esc(r.host || '') })}</small></div>
    <div class="gchips">${gChips(r.games)}</div>
    <div class="rtop">${chipHtml(eur(r.fee), tierOf(r.fee))}<div class="rprize"><small>${t('prize')}</small><b>${eur(r.prize)}</b></div></div>
    ${prizeChips(S, r.prizes, prctx())}
    <div class="seats">${seats}</div>
    <div class="rmeta"><span class="fill">${r.filled}/${r.seats}</span></div>
    ${open ? `<button class="btn" data-act="join" data-id="${r.id}" ${can ? '' : 'disabled'}>${S.balance < r.fee && r.fee ? t('noFunds') : t('join')}</button>` : `<button class="btn" disabled>${t('starting')}</button>`}
  </div>`;
}

function communitySection() {
  const rooms = S.rooms.filter((r) => (r.custom || r.official) && r.status !== 'playing' && !r.isPrivate);
  return `<section class="gsec cm"><div class="gh"><div class="cm-ico">🏆</div><div><h2>${t('sec.custom')}</h2><p class="blurb">${t('sec.custom.sub')}</p></div></div>
    <div class="cm-actions"><button class="btn" data-act="fr-open" ${S.inRoom ? 'disabled' : ''}>🤝 ${t('fr.btn')}</button><button class="btn" data-act="cr-open" ${S.inRoom ? 'disabled' : ''}>➕ ${t('create.btn')}</button>
      <form class="cm-code" data-form="code"><input name="code" maxlength="5" placeholder="${t('code.ph')}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t('code.ph')}"><button class="btn ghost" type="submit" ${S.inRoom ? 'disabled' : ''}>🔑 ${t('code.go')}</button></form></div>
    ${rooms.length ? `<div class="grid">${rooms.map(customCard).join('')}</div>` : `<p class="dim cm-empty">${t('cm.empty')}</p>`}</section>`;
}

/* ---------- criar torneio ---------- */
const DUEL2 = ['damas', 'galo', 'moinho'];
const newCreate = () => ({ name: '', games: [], fee: 100, seats: 4, payout: 'podium', rake: 10, private: false, theme: '', chat: 'on', pzbox: '', pzitem: '' });
function createView() {
  const c = S.create, cfg = S.config, cards = c.games.some((g) => g !== 'bingo'), multi = c.games.length > 1;
  const seats = c.games.some((g) => DUEL2.includes(g)) ? 2 : cards ? 4 : c.seats;
  const rakePct = Math.round(cfg.rake * 100), pool = c.fee * seats, rake = Math.floor(pool * rakePct / 100);
  const payouts = Object.entries(cfg.payouts).filter(([, sh]) => sh.length <= seats).map(([k]) => k);
  if (!payouts.includes(c.payout)) c.payout = 'winner';
  const sel = (name, opts, cur) => `<select data-cr="${name}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const duel = c.games.some((g) => DUEL2.includes(g));
  const picker = Object.keys(cfg.games).filter((g) => g !== 'stop' && g !== 'impostor').map((g) => `<button type="button" class="gpick ${g}" data-act="cr-add" data-g="${g}" ${c.games.length >= 4 || (duel && true) || (c.games.length && DUEL2.includes(g)) ? 'disabled' : ''}>${gIcon[g]} ${esc(gameLabel(g))}</button>`).join('');
  const seq = c.games.length ? c.games.map((g, i) => `<span class="gchip ${g}">${i + 1}. ${gIcon[g]} ${esc(gameLabel(g))} <button type="button" data-act="cr-rm" data-i="${i}" aria-label="remove">✕</button></span>`).join('') : `<span class="dim">${t('cr.empty')}</span>`;
  const ok = c.games.length > 0 && S.balance >= c.fee;
  const clubOn = !!S.profile?.club?.active;
  return `<div class="overlay"><div class="crbox" role="dialog" aria-label="${t('cr.title')}">
    <h3>${t('cr.title')}</h3>
    <label>${t('cr.name')}<input data-cr="name" maxlength="28" value="${esc(c.name)}" placeholder="${t('cr.name.ph')}" autocomplete="off"></label>
    <div class="fld"><span>${t('cr.games')}</span><div class="picker">${picker}</div><div class="gchips seq">${seq}</div><small class="dim">${t('cr.games.hint')}</small></div>
    <div class="two">
      <label>${t('cr.fee')}${sel('fee', cfg.fees.map((f) => [f, eur(f)]), c.fee)}</label>
      <label>${t('cr.seats')}${cards ? `<select disabled><option>${duel ? '2' : t('cr.seats.cards')}</option></select>` : sel('seats', Array.from({ length: 9 }, (_, i) => [i + 2, i + 2]), c.seats)}</label>
    </div>
    <div class="two">
      <label>${t('cr.payout')}${multi ? sel('payout', payouts.map((k) => [k, t('payout.' + k)]), c.payout) : `<select disabled><option>${t('payout.winner')}</option></select>`}</label>
    </div>
    ${clubOn ? `<div class="two"><label>🎨 ${t('cr.theme')}${sel('theme', [['', t('cr.theme.mine')], ...(S.shop?.items ?? []).filter((i) => i.type === 'table' && (i.usable || i.club)).map((i) => [i.id, i.n[getLang()] ?? i.n.pt])], c.theme)}</label>
      <label>💬 ${t('cr.chat')}${sel('chat', [['on', t('cr.chat.on')], ['emoji', t('cr.chat.emoji')], ['off', t('cr.chat.off')]], c.chat)}</label></div>` : `<p class="tag">👑 ${t('cr.club.perks')}</p>`}
    ${clubOn ? `<div class="fld"><span>🏆 ${t('pz.sponsor')}</span><div class="two"><label>${t('pz.sp.box')}${sel('pzbox', [['', t('pz.sp.none')], ...['bronze', 'silver', 'gold'].map((k) => [k, t('box.t.' + k)])], c.pzbox)}</label><label>${t('pz.sp.item')}${sel('pzitem', [['', t('pz.sp.none')], ...(S.shop?.items ?? []).filter((i) => i.box && i.owned && !i.def && i.type !== 'emote').map((i) => [i.id, i.n[getLang()] ?? i.n.pt])], c.pzitem)}</label></div><small class="dim">${t('pz.sp.hint')}</small></div>` : ''}
    <label class="chk"><input type="checkbox" data-cr="private" ${c.private ? 'checked' : ''}> 🔒 ${t('cr.private')}</label>
    <p class="tag">${t('cr.summary', { pool: eur(pool), rake: eur(rake), prize: eur(pool - rake) })}</p>
    <p class="tag">${t('cr.single')}</p>
    <div class="row center"><button class="btn" data-act="cr-go" ${ok ? '' : 'disabled'}>${t('cr.create')}</button><button class="btn ghost" data-act="cr-close">${t('cr.cancel')}</button></div></div></div>`;
}

const bonusLeft = () => Math.max(0, (S.profile?.bonusIn ?? 1) - (Date.now() - S.pAt));
function bonusBanner() {
  if (!S.profile || S.inRoom) return '';
  const ready = bonusLeft() <= 0;
  return `<button class="earnbar" data-act="earn"><span class="ei">🎁</span><span class="et"><b>${t('earn.btn')}</b><small>${ready ? '● ' + t('bonus.claim', { v: eur(S.profile.bonus) }) : t('earn.btn.sub')}</small></span><i>›</i></button>`;
}
function refillBanner() {
  const r = S.profile?.refill; if (!r?.low || S.inRoom) return '';
  return `<div class="refillbar"><span class="ei">🔷</span><span class="et"><b>${t('refill.t')}</b><small>${r.ready ? t('refill.s', { m: eur(r.min) }) : t('refill.wait')}</small></span>${r.ready ? `<button class="btn sm" data-act="refill">${t('refill.btn', { v: eur(r.amount) })}</button>` : ''}</div>`;
}
/* ---------- ganhar saldo ---------- */
function earnView() {
  const p = S.profile, a = S.ads, ad = S.adCur;
  const v = eur(a?.reward ?? 0);
  if (ad?.club) return `<div class="overlay"><div class="earnbox"><h3>👑 ${t('club.title')}</h3><p>${t('earn.club')}</p><button class="btn" data-act="adclaim">${t('earn.club.claim', { v })}</button><button class="btn ghost" data-act="earn-close">${t('earn.close')}</button></div></div>`;
  if (ad) {
    const link = ad.url ? `<a class="adlink" href="${esc(ad.url)}" target="_blank" rel="noopener noreferrer sponsored">${esc(ad.cta)} ›</a>` : '';
    return `<div class="overlay"><div class="earnbox"><div class="adbox"><small class="adlabel">${t('earn.ad.label')}</small><h3>${esc(ad.title)}</h3><p>${esc(ad.text)}</p>${link}</div>
      <div class="adbar"><u data-adbar data-adend="${ad.end}" data-adtotal="${ad.seconds * 1000}"></u></div>
      <button class="btn" data-act="adclaim" disabled><span data-adtxt="${t('earn.ad.claim', { v })}" data-adwait="${t('earn.ad.wait2', { s: '§' })}">${t('earn.ad.wait2', { s: ad.seconds })}</span></button>
      <p class="tag center">${t('earn.virtual')}</p></div></div>`;
  }
  const left = bonusLeft(), hrs = Math.ceil(left / 3600000);
  let adState;
  if (!a?.on) adState = `<p class="tag">${t('earn.ad.off')}</p>`;
  else if (a.left <= 0) adState = `<p class="tag">${t('earn.ad.none')}</p>`;
  else { const wait = Math.max(0, a.nextIn - (Date.now() - S.pAt)); adState = wait > 0 ? `<p class="tag">${t('earn.ad.wait', { s: Math.ceil(wait / 1000) })}</p>` : `<button class="btn" data-act="adstart">${p?.club?.active ? '👑 ' + t('earn.club.claim', { v }) : '▶ ' + t('earn.ad.watch', { v })}</button><p class="tag">${t('earn.ad.left', { n: a.left })}</p>`; }
  return `<div class="overlay"><div class="earnbox"><h3>${t('earn.title')}</h3>
    <div class="ecard"><div><b>🎁 ${t('earn.bonus')}</b><p>${t('earn.bonus.t', { v: eur(p?.bonus ?? 0) })}</p></div>${left > 0 ? `<small class="dim">${t('earn.bonus.wait', { h: hrs })}</small>` : `<button class="btn sm" data-act="bonus">${t('bonus.claim', { v: eur(p?.bonus ?? 0) })}</button>`}</div>
    <div class="ecard col"><div><b>📺 ${t('earn.ad')}</b><p>${t('earn.ad.t', { s: a?.seconds ?? 15, v })}</p></div>${adState}</div>
    <p class="tag center">${t('earn.virtual')}</p><button class="btn ghost" data-act="earn-close">${t('earn.close')}</button></div></div>`;
}

function saveBanner() {
  if (!S.config?.accounts || !S.profile || S.profile.email) return '';
  return `<button class="bonus save" data-act="goprofile"><span>💾</span><b>${t('acct.banner')}</b><small>${t('acct.banner.sub')}</small></button>`;
}
const G_PLAYERS = { sueca: '4', bisca: '4', copas: '4', domino: '4', damas: '2', galo: '2', moinho: '2', subedesce: '4', bingo: '2–10', stop: '2–4', impostor: '3–8' };
function gameTile(g, playing) {
  const open = S.rooms.filter((r) => !r.custom && !r.practice && r.game === g && r.status !== 'playing');
  const min = open.length ? Math.min(...open.map((r) => r.fee)) : null, live = playing.some((r) => r.game === g);
  return `<button class="gtile" data-act="gfilter" data-g="${g}">${live ? '<span class="gt-live" title="live"></span>' : ''}<div class="gt-art">${gameArt(g)}</div><b>${esc(gameLabel(g))}</b><small>${t('gt.p', { n: G_PLAYERS[g] ?? '4' })}</small><em>${min != null ? t('gt.from', { p: eur(min) }) : t('gt.free')}</em></button>`;
}
function lobbyView() {
  const playing = S.rooms.filter((r) => r.status === 'playing' && !r.custom && !r.practice);
  const gkeys = Object.keys(S.config?.games ?? {}), gf = gkeys.includes(S.gfilter) ? S.gfilter : 'all';
  if (gf !== 'all') {
    const g = gf, open = S.rooms.filter((r) => !r.custom && !r.practice && r.game === g && r.status !== 'playing').sort((a, b) => a.fee - b.fee);
    const live = playing.filter((r) => r.game === g).length;
    return `<button class="gback" data-act="gfilter" data-g="all">← ${t('gt.back')}</button>
      <section class="gsec gpage"><div class="gh">${gameArt(g)}<div><h2>${esc(gameLabel(g))}</h2><p class="blurb">${t('blurb.' + g)}${live ? ` <span class="livepill"><i></i>${t('live', { n: live })}</span>` : ''}</p></div></div>
      <div class="gactions"><button class="btn" data-act="practice" data-g="${g}" ${S.inRoom ? 'disabled' : ''}>🤖 ${t('practice.btn')}</button><button class="btn ghost" data-act="tut" data-g="${g}">❓ ${t('tut.btn')}</button>${FR_GAMES.includes(g) ? `<button class="btn ghost" data-act="fr-open" data-g="${g}" ${S.inRoom ? 'disabled' : ''}>🤝 ${t('fr.btn')}</button>` : ''}${g === 'impostor' ? `<button class="btn ghost" data-act="imp-local">📱 ${t('imp.local')}</button>` : ''}</div>
      <div class="glevel">${levelPick('lvl')}</div>
      ${open.length ? `<h3 class="gsub">${t('gt.rooms')}</h3><div class="grid">${open.map(roomCard).join('')}</div>` : `<p class="dim gnone">${t('gt.noroom')}</p>`}</section>`;
  }
  const hero = `<section class="hero"><div class="hero-txt"><h1>${t('hero.title')}</h1><p>${t('hero.sub')}</p><button class="btn herocr" data-act="cr-open" ${S.inRoom ? 'disabled' : ''}>➕ ${t('create.btn')}</button></div></section>`;
  const dlBanner = `<button class="dlbanner" data-act="nav" data-v="duelo"><span class="dlb-ico">⚔️</span><span class="dlb-t"><b>${t('dl.banner')}</b><small>${t('dl.banner.s')}</small></span><i>›</i></button>`;
  return hero + refillBanner() + bonusBanner() + communitySection() + `<h2 class="gtitle">${t('gt.all')}</h2><div class="gtiles">${gkeys.map((g) => gameTile(g, playing)).join('')}</div>`;
}

/* ---------- sala de espera ---------- */
function setImmersive(on) {
  S.immersive = on; document.documentElement.classList.toggle('immersive', on);
  try { if (on) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.(); } catch {}
  render();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.immersive) { S.immersive = false; document.documentElement.classList.remove('immersive'); render(); } });
/* arrastar cartas livremente: levanta, segue o dedo e joga ao largar sobre a mesa */
let drag = null;
document.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  const el = e.target.closest?.('.hand-card.ok, .dhand.ok, .pc.can'); if (!el) return;
  drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, kind: el.matches('.pc') ? 'pc' : el.matches('.dhand') ? 'dom' : 'card' };
});
const cellAt = (x, y) => {                                   // casa do tabuleiro de damas sob o dedo
  const bd = document.querySelector('.dboard'); if (!bd) return -1;
  const r = bd.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return -1;
  const vc = Math.min(7, Math.floor(((x - r.left) / r.width) * 8)), vr = Math.min(7, Math.floor(((y - r.top) / r.height) * 8));
  const flip = S.room?.game?.you === 1; return (flip ? 7 - vr : vr) * 8 + (flip ? 7 - vc : vc);
};
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.hypot(dx, dy) < 9) return;
    drag.on = true; drag.el.classList.add('dragging'); try { drag.el.setPointerCapture(e.pointerId); } catch {}
    document.documentElement.classList.add('dragmode'); sfx.card();
    if (drag.kind === 'pc') {                                // mostra logo as casas possiveis
      const from = Number(drag.el.closest('.c')?.dataset.i), mv = S.room?.game?.moves ?? [];
      drag.from = from; drag.tos = new Set(mv.filter((m) => m.from === from).map((m) => m.to));
      drag.tos.forEach((i) => document.querySelector(`.dboard .c[data-i="${i}"]`)?.classList.add('hint'));
    }
  }
  if (drag.kind === 'pc') { drag.el.style.transform = `translate(${dx}px,${dy}px) scale(1.18)`; const c = cellAt(e.clientX, e.clientY); drag.over = drag.tos.has(c); drag.to = c; return; }
  drag.el.style.transform = `translate(${dx}px,${dy}px) rotate(${Math.max(-18, Math.min(18, dx / 12))}deg) scale(1.18)`;
  if (drag.kind === 'dom') {
    const ch = document.querySelector('.domchain'), r = ch?.getBoundingClientRect();
    drag.over = !!r && dy < -50 && e.clientY < r.bottom + 70;
    drag.endSide = r && e.clientX < r.left + r.width / 2 ? 'L' : 'R';
    drag.el.classList.toggle('over', drag.over);
    ch?.classList.toggle('target', drag.over); ch?.classList.toggle('endL', drag.over && drag.endSide === 'L'); ch?.classList.toggle('endR', drag.over && drag.endSide === 'R');
    return;
  }
  drag.over = dy < -70; drag.el.classList.toggle('over', drag.over);
  document.querySelector('.trickzone')?.classList.toggle('target', drag.over);
});
const endDrag = (e, cancel) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; document.documentElement.classList.remove('dragmode');
  document.querySelector('.trickzone')?.classList.remove('target');
  document.querySelector('.domchain')?.classList.remove('target', 'endL', 'endR');
  if (!d.on) return;
  d.el.classList.remove('dragging', 'over'); d.el.style.transform = '';
  window.__noClick = Date.now();
  if (d.kind === 'pc') {
    document.querySelectorAll('.dboard .hint').forEach((x) => x.classList.remove('hint'));
    if (!cancel && d.over) { S.dsel = null; sfx.card(); window.__dropMove = Date.now(); send({ t: 'act', a: { t: 'move', from: d.from, to: d.to } }); } else render();
    return;
  }
  if (d.kind === 'dom') {
    if (cancel || !d.over) return;
    const id = d.el.dataset.tile, ms = S.room?.game?.moves?.filter((m) => m.tile === id) ?? [];
    if (!ms.length) return;
    const end = ms.length === 1 ? ms[0].end : (ms.some((m) => m.end === d.endSide) ? d.endSide : ms[0].end);
    S.dsel = null; d.el.classList.add('sent'); sfx.card(); send({ t: 'act', a: { t: 'play', tile: id, end }, });
    return;
  }
  if (!cancel && d.over) { S.sel = null; d.el.classList.add('sent'); send({ t: 'act', a: { t: 'play', card: d.el.dataset.card } }); }
};
document.addEventListener('pointerup', (e) => endDrag(e, false));
document.addEventListener('pointercancel', (e) => endDrag(e, true));
const FR_GAMES = ['sueca', 'bisca', 'copas', 'domino', 'stop', 'impostor'];
const SOLO_G = ['copas', 'stop', 'impostor'];
const impKMax = (n) => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));
function impSetup(f) {
  const n = f.seats ?? 5, k = Math.min(f.impostors ?? 1, impKMax(n));
  const seats = [3, 4, 5, 6, 7, 8].map((x) => `<button type="button" class="gpick ${n === x ? 'on' : ''}" data-act="fr-imp-seats" data-n="${x}">${x}</button>`).join('');
  const ks = [1, 2, 3].map((x) => `<button type="button" class="gpick ${k === x ? 'on' : ''}" data-act="fr-imp-k" data-n="${x}" ${x > impKMax(n) ? 'disabled' : ''}>${x}</button>`).join('');
  const talks = IMP_TALKS.map((x) => `<button type="button" class="gpick ${(f.talk ?? 90) === x ? 'on' : ''}" data-act="fr-imp-talk" data-n="${x}">${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}</button>`).join('');
  return `<div class="fld"><span>${t('imp.players')}</span><div class="picker">${seats}</div></div><div class="fld"><span>${t('imp.nimp.l')}</span><div class="picker">${ks}</div><p class="tag">${t('imp.nimp.max', { m: impKMax(n) })}</p></div>
    <div class="fld"><span>${t('imp.talk.l')}</span><div class="picker">${talks}</div></div>
    <div class="fld"><button type="button" class="opt ${f.hints !== false ? 'on' : ''}" data-act="fr-imp-hints"><i>💡</i><span><b>${t('imp.hints.l')}</b><small>${t('imp.hints.d')}</small></span></button></div><p class="tag">${t('fr.imp')}</p>`;
}
function friendsModal() {
  const f = S.friends, on = S.config?.games ?? {}, solo = f.games.find((g) => SOLO_G.includes(g)), copas = !!solo, teams = !copas;
  const pick = FR_GAMES.filter((g) => g in on).map((g) => `<button type="button" class="gpick ${g}" data-act="fr-game" data-g="${g}" ${(solo && g !== solo) || (f.games.length && !solo && SOLO_G.includes(g)) || f.games.length >= 8 ? 'disabled' : ''}>${gIcon[g]} ${esc(gameLabel(g))}</button>`).join('');
  const seq = f.games.length ? f.games.map((g, i) => `<button type="button" class="gchip ${g}" data-act="fr-del" data-i="${i}" title="✕">${i + 1}. ${gIcon[g]} ${esc(gameLabel(g))} ✕</button>`).join('') : `<span class="tag">${t('fr.pickgames')}</span>`;
  const targets = [1, 3, 5, 10].map((n) => `<button type="button" class="gpick ${f.target === n ? 'on' : ''}" data-act="fr-target" data-n="${n}">${n}</button>`).join('') + `<button type="button" class="gpick ${![1, 3, 5, 10].includes(f.target) ? 'on' : ''}" data-act="fr-target-x">✎ ${![1, 3, 5, 10].includes(f.target) ? f.target : t('fr.other')}</button>`;
  const modes = [['duo', '🤝'], ['duel', '⚔️'], ['full', '👥']].map(([k, ic]) => `<button type="button" class="opt ${f.mode === k ? 'on' : ''}" data-act="fr-mode" data-m="${k}"><i>${ic}</i><span><b>${t('fr.m.' + k)}</b><small>${t('fr.m.' + k + '.d')}</small></span></button>`).join('');
  const multi = f.games.length > 1 || f.target > 1, ren = f.games.some((g) => g === 'sueca' || g === 'bisca');
  return `<div class="overlay"><div class="crbox" role="dialog"><h3>🤝 ${t('fr.title')}</h3><p class="tag">${t('fr.sub')}</p>
    <div class="fld"><span>${t('fr.game')}</span><div class="picker">${pick}</div><div class="gchips seq">${seq}</div>${f.games.length > 1 ? `<p class="tag">${t('fr.rot')}</p>` : ''}</div>
    ${solo === 'impostor' ? '' : `<div class="fld"><span>${t('fr.target')}</span><div class="picker">${targets}</div>${multi ? `<p class="tag">${t('fr.target.d', { n: f.target })}</p>` : ''}</div>`}
    ${solo === 'impostor' ? impSetup(f) : teams ? `<div class="fld"><span>${t('fr.how')}</span><div class="fmodes">${modes}</div></div>` : `<p class="tag">${t(solo === 'stop' ? 'fr.stop' : 'fr.copas')}</p>`}
    <div class="fld"><span>${t('bot.level')}</span>${levelPick('lvl')}</div>
    ${ren ? `<div class="fld"><button type="button" class="opt ${f.renounce ? 'on' : ''}" data-act="fr-ren"><i>🚩</i><span><b>${t('fr.ren')}</b><small>${t('fr.ren.d')}</small></span></button></div>` : ''}
    <p class="tag">🔒 ${t('fr.note')}</p>
    <div class="row center"><button class="btn" data-act="fr-go" ${f.games.length ? '' : 'disabled'}>${t('fr.create')}</button><button class="btn ghost" data-act="fr-close">${t('cr.cancel')}</button></div></div></div>`;
}
function seriesBar(room, full = false) {
  const sr = room.series, me = S.room.seat, top = Math.max(...sr.score);
  const five = (n) => '<i class="five">||||</i> '.repeat(Math.floor(n / 5)) + '|'.repeat(n % 5);
  if (!full) { // linha compacta por cima da mesa
    const a = sr.teams ? sr.score[me % 2] : sr.score[me], o = sr.teams ? sr.score[(me + 1) % 2] : Math.max(...sr.score.filter((_, i) => i !== me));
    return `<div class="serieschip"><span>🏆 ${t('fr.series.short', { n: sr.target })}</span><span class="sa">${five(a) || '–'} <b>${a}</b></span><span class="sx">·</span><span class="so"><b>${o}</b> ${five(o) || '–'}</span><small>${t('fr.series.g', { n: sr.round + 1 })}</small></div>`;
  }
  const rows = sr.teams
    ? [0, 1].map((k) => { const mine = k === me % 2; const names = room.players.filter((_, i) => i % 2 === k).map((p) => esc(p?.name ?? '…')).join(' + '); return `<div class="srow ${mine ? 'us' : 'them'}"><span class="sn">${names}</span><span class="tk">${five(sr.score[k]) || '–'}</span><b class="sc">${sr.score[k]}</b>${sr.score[k] === top && top > 0 ? '<span class="ball">🏆</span>' : ''}</div>`; }).join('')
    : room.players.map((p, i) => `<div class="srow ${i === me ? 'us' : ''}"><span class="sn">${esc(p?.name ?? '…')}</span><span class="tk">${five(sr.score[i]) || '–'}</span><b class="sc">${sr.score[i]}</b>${sr.score[i] === top && top > 0 ? '<span class="ball">🏆</span>' : ''}</div>`).join('');
  return `<div class="seriesbar"><div class="sh"><b>${t('fr.series.title', { n: sr.target })}</b><span class="dim">${t('fr.series.round', { n: sr.round + 1, game: esc(gameLabel(room.game)) })}</span></div>${rows}</div>`;
}
function seriesInter(room) {
  const sr = room.series, i = sr.inter, me = S.room.seat, won = i.gain?.includes(sr.teams ? me % 2 : me);
  const nxt = sr.games[(sr.round + 1) % sr.games.length];
  return `<div class="overlay"><div class="result"><div class="trophy">${!i.gain?.length ? '🤝' : won ? '🏆' : '🎴'}</div><h3>${t(!i.gain?.length ? 'fr.inter.draw' : won ? 'fr.inter.win' : 'fr.inter.lose')}</h3>
    ${seriesBar(room, true)}<p class="tag center">${t('fr.inter.next', { game: esc(gameLabel(nxt)) })}</p></div></div>`;
}
const botLevel = () => (['easy', 'normal', 'hard'].includes(S.botLevel) ? S.botLevel : (S.botLevel = storage.get('arena_level') || 'normal'));
const levelPick = () => `<span class="lvlpick" role="group" aria-label="${t('bot.level')}">${['easy', 'normal', 'hard'].map((k) => `<button type="button" class="${botLevel() === k ? 'on' : ''}" data-act="botlevel" data-l="${k}">${t('bot.' + k)}</button>`).join('')}</span>`;
function friendsWait(room) {
  if (room.imp) return IMP.impWait(room);
  const me = S.room.seat, cd = room.status === 'countdown', teams = room.game !== 'copas' && room.game !== 'stop';
  const humans = room.players.filter((p) => p && !p.bot).length;
  const spot = (cls, s) => {
    const p = room.players[s], tm = !teams ? '' : (s % 2 === me % 2 ? 'us' : 'them');
    const tag = !teams ? '' : `<small class="${tm}">${t(tm === 'us' ? 'fr.team.us' : 'fr.team.them')}${s === (me + 2) % 4 ? ' · ' + t('fr.partner') : ''}</small>`;
    if (p) return `<div class="fseat ${cls} ${s === me ? 'me' : ''}">${avatar(p.name, { bot: p.bot, size: 'lg', av: p.av, fx: p.fx })}<b ${pubAttr(p)}>${esc(p.name)}${s === me ? ` (${t('you')})` : ''}</b>${tag}</div>`;
    return `<button class="fseat ${cls} empty" data-act="sit" data-seat="${s}" ${cd ? 'disabled' : ''}><span class="av lg empty">＋</span><b>${t('fr.free')}</b>${tag}</button>`;
  };
  const share = navigator.share ? `<button class="btn sm ghost" data-act="fr-share" data-code="${esc(room.code)}">💬 ${t('fr.share')}</button>` : '';
  const start = room.hostMine
    ? `<button class="btn big" data-act="fstart" ${cd ? 'disabled' : ''}>${cd ? t('fr.starting') : t('fr.start', { h: humans, b: 4 - humans })}</button><p class="tag center">${t('fr.start.hint')}</p>`
    : `<p class="tag center">${cd ? t('fr.starting') : t('fr.wait.host', { name: esc(room.host ?? '') })}</p>`;
  return `<div class="waitroom friends"><div class="codebox"><small>${t('code.share')}</small><b>${esc(room.code)}</b><button class="btn sm ghost" data-act="copy" data-code="${esc(room.code)}">${t('code.copy')}</button>${share}</div>
    <p class="tag center">${t('fr.pick')}</p>
    <div class="ftable"><div class="ffelt"></div>${teams ? `<div class="fvs"><span class="us">${t('fr.team.us')}</span> ${t('fr.vs')} <span class="them">${t('fr.team.them')}</span></div>` : ''}
      ${spot('fs-t', (me + 2) % 4)}${spot('fs-l', (me + 1) % 4)}${spot('fs-r', (me + 3) % 4)}${spot('fs-b', me)}</div>
    ${cd ? `<p class="waitmsg center"><b data-cd="${room.countdownEnd}">5</b></p>` : ''}${start}
    <div class="row center"><button class="btn ghost" data-act="leave">${t('fr.leave')}</button></div></div>`;
}
function waitView(room) {
  if (room.friends) return friendsWait(room);
  const cd = room.status === 'countdown';
  const wps = room.players.map((p) => (p
    ? `<div class="wp">${avatar(p.name, { bot: p.bot, size: 'lg', av: p.av, fx: p.fx })}<span>${esc(p.name)}</span></div>`
    : `<div class="wp"><span class="av lg empty"></span><span class="dim">${t('free')}</span></div>`)).join('');
  const p = cd ? 100 : Math.round((room.filled / room.seats) * 100);
  const ring = cd ? `data-ring="${room.countdownEnd}" data-total="${Math.max(500, room.countdownEnd - Date.now())}"` : '';
  return `<div class="waitroom"><div class="cdring ${cd ? 'live' : ''}" style="--p:${p}" ${ring}><div>${cd ? `<b data-cd="${room.countdownEnd}">5</b>` : `<b>${room.filled}/${room.seats}</b>`}</div></div>
    ${room.code ? `<div class="codebox"><small>${t('code.share')}</small><b>${esc(room.code)}</b><button class="btn sm ghost" data-act="copy" data-code="${esc(room.code)}">${t('code.copy')}</button></div>` : ''}
    <p class="waitmsg">${cd ? t('wait.full') : t('wait.need', { n: room.seats - room.filled })}</p><div class="wps">${wps}</div>
    ${cd || room.practice ? '' : `<p class="tag center">${t('wait.hint')}</p><p class="tag center">${t('wait.invite')}</p>`}
    <div class="row center"><button class="btn ghost" data-act="leave">${room.practice ? t('practice.cancel') : t('leave')}</button></div></div>`;
}

/* ---------- mesa 3D (Sueca e Sobe e Desce) ---------- */
function turnBanner(g, room, text, dk) {
  const mine = g.turn === g.you;
  if (mine && fresh(`my:${dk}:${g.hand.length}:${g.phase ?? ''}:${(g.bids ?? []).filter((x) => x != null).length}:${g.trick.length}`)) sfx.turn();
  const tl = room.deadline && mine ? `<div class="timer"><i data-dl="${room.deadline}" data-total="${Math.max(500, room.deadline - Date.now())}"></i></div>` : '';
  return `<div class="banner ${mine ? 'turn' : ''}">${mine ? text : g.turn == null ? '…' : t('turn.of', { name: esc(room.players[g.turn].name) })}${tl}</div>`;
}

const ttl = (id) => (id ? `<span class="ttl ${id}">${t('ttl.' + id)}</span>` : '');
function seatBox(room, g, seat, pos, badge, dk) {
  const p = room.players[seat], turn = g.turn === seat;
  const ring = turn && room.deadline ? `data-ring="${room.deadline}" data-total="${Math.max(500, room.deadline - Date.now())}"` : '';
  const dealt = fresh(`deal:${dk}:${seat}`);
  const backs = Array.from({ length: g.counts[seat] }, (_, i) => `<div class="card3d mini ${dealt ? 'deal' : ''}" style="--k:${i}">${cardBack()}</div>`).join('');
  return `<div class="seat ${pos} ${turn ? 'turn' : ''}">
    <div class="avwrap ${turn ? 'ring' : ''}" ${ring}>${avatar(p.name, { bot: p.bot, size: 'md', av: p.av, fx: p.fx })}${g.dealer === seat ? '<i class="dealer">D</i>' : ''}</div>
    <div class="nm" ${pubAttr(p)}>${esc(p.name)}${ttl(p.fx?.t)}</div><div class="backs">${backs}</div>${badge}</div>`;
}

function handHtml(g, canPlay, dk) {
  const n = g.hand.length, dealt = n > 0 && fresh(`hand:${dk}`);
  if (dealt && n) sfx.deal();
  return `<div class="hand">${g.hand.map((c, i) => {
    const d = i - (n - 1) / 2, ok = canPlay && g.legal.includes(c), no = canPlay && !ok;
    return `<button class="card3d hand-card ${ok ? 'ok' : ''} ${no ? 'no' : ''} ${ok && S.sel === c ? 'sel' : ''} ${dealt ? 'deal' : ''}" style="--d:${d.toFixed(2)};--k:${i}" data-act="play" data-card="${c}" ${ok ? '' : 'disabled'}>${cardFace(c)}</button>`;
  }).join('')}</div>`;
}

function lastTrickHtml(room, g) {
  if (!g.lastTrick || g.pending) return '';
  const lt = g.lastTrick, open = S.showLast;
  const btn = `<button class="lastbtn" data-act="lasttrick">${open ? '✕' : '↺'} ${t('last.btn')}</button>`;
  if (!open) return btn;
  const cards = lt.cards.map((p) => `<div class="lc ${p.seat === lt.winner ? 'w' : ''}"><div class="card3d">${cardFace(p.card)}</div><small>${esc((room.players[p.seat]?.name ?? '').replace(' 🤖', ''))}</small></div>`).join('');
  return btn + `<div class="lastpanel"><div class="lcs">${cards}</div><p class="tag center">${t('trickToShort', { name: esc(room.players[lt.winner].name) })}</p></div>`;
}
function trickHtml(g, dk, room) {
  const sweeping = !!g.pending, w = g.pending?.winner;
  const dirs = { 0: [0, 240], 1: [-300, 0], 2: [0, -240], 3: [300, 0] };
  const sv = sweeping ? dirs[rel(w, g.you)] : [0, 0];
  const from = { 0: [0, 230], 1: [-290, -10], 2: [0, -220], 3: [290, -10] };
  const cards = g.trick.map((p) => {
    const r = rel(p.seat, g.you), isNew = fresh(`tc:${dk}:${p.card}`);
    if (isNew) sfx.card();
    return `<div class="tc p${r} ${isNew ? 'fly' : ''} ${isNew && room?.players?.[p.seat]?.fx?.p ? room.players[p.seat].fx.p : ''} ${w === p.seat ? 'win' : ''}" style="--rot:${(hash(p.card) % 15) - 7}deg;--fx:${from[r][0]}px;--fy:${from[r][1]}px;--spin:${r % 2 ? -40 : 40}deg"><div class="card3d">${cardFace(p.card)}</div></div>`;
  }).join('');
  if (sweeping && fresh(`sweep:${dk}:${g.trick[0]?.card}`)) setTimeout(() => sfx.sweep(), 1350);
  return `<div class="trickzone ${sweeping ? 'sweep' : ''}" style="--sx:${sv[0]}px;--sy:${sv[1]}px">${cards}</div>`;
}

function deckHtml(g, dk) {
  if (g.game === 'copas') return '';
  const flip = fresh(`trump:${dk}`);
  return `<div class="deck"><div class="stack">${[0, 1, 2].map((i) => `<div class="card3d dk" style="--i:${i}">${cardBack()}</div>`).join('')}</div>
    <div class="card3d trump ${flip ? 'flipin' : ''}">${cardFace(g.trumpCard)}</div><span class="lbl">${t('trump')}${g.stock != null ? ` · ${t('stock', { n: g.stock })}` : ''}</span></div>`;
}
const potHtml = (room) => room.practice ? '' : `<div class="potbox"><div class="chipstack"><i></i><i></i><i></i></div><div><small>${t('prize')}</small><b>${eur(room.prize)}</b></div></div>`;

const renBtn = (g) => (g.renounce && !g.done ? `<button class="renbtn" data-act="ren-open">🚩 ${t('ren.btn')}</button>` : '');
const renSheet = (room, g) => (S.ren && g?.renounce && !g.done ? `<div class="overlay"><div class="rensheet"><b>${t('ren.who')}</b><small>${t('ren.d')}</small><div class="renpl">${room.players.map((p, i) => (i === g.you ? '' : `<button class="btn ghost" data-act="ren-acc" data-s="${i}">${esc(p.name)}${i === (g.you + 2) % 4 ? ` (${t('ren.partner')})` : ''}</button>`)).join('')}</div><button class="btn ghost sm" data-act="ren-close">${t('cr.cancel')}</button></div></div>` : '');
function stage(room, g, { badge, mine, extra = '', dk, canPlay }) {
  return `<div class="stage"><div class="felt-wrap"><div class="felt"></div></div>
    ${potHtml(room)}${deckHtml(g, dk)}
    ${seatBox(room, g, (g.you + 1) % 4, 'left', badge((g.you + 1) % 4), dk)}
    ${seatBox(room, g, (g.you + 2) % 4, 'north', badge((g.you + 2) % 4), dk)}
    ${seatBox(room, g, (g.you + 3) % 4, 'right', badge((g.you + 3) % 4), dk)}
    ${trickHtml(g, dk, room)}${lastTrickHtml(room, g)}${extra}${renBtn(g)}
    <div class="me"><div class="meinfo ${g.turn === g.you ? 'turn' : ''}">${avatar(room.players[g.you].name, { size: 'sm', av: room.players[g.you].av })}<span class="nm">${esc(room.players[g.you].name)} (${t('you')})</span>${mine}</div>
      ${handHtml(g, canPlay, dk)}</div></div>`;
}

function copasView(room, g) {
  const dk = room.id;
  const banner = g.pending
    ? `<div class="banner">${t('trickTo', { name: esc(room.players[g.pending.winner].name), pts: g.pending.points })}</div>`
    : turnBanner(g, room, t('turn.sueca'), dk);
  const scores = [0, 1, 2, 3].map((s) => `<div class="tm ${s === g.you ? 'us' : 'them'}"><div class="tl"><span>${esc(room.players[s].name)}</span><b>${g.points[s]}</b></div></div>`).join('');
  return `<div class="scorebar copas">${scores}<div class="tn">${t('trickN', { n: Math.min(10, g.trickCount + 1) })}</div></div>${banner}
    <p class="tag center">${t('copas.hint')}</p>
    ${stage(room, g, { dk, canPlay: g.turn === g.you && !g.pending, badge: (s) => `<div class="badge">${g.points[s]} ${t('copas.pts')}</div>`, mine: `<span class="badge">${g.points[g.you]} ${t('copas.pts')}</span>` })}`;
}

/* ---------- Domino ---------- */
const PIPS = { 1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[27, 22], [73, 22], [27, 50], [73, 50], [27, 78], [73, 78]] };
const domHalf = (n) => `<span class="dh">${(PIPS[n] || []).map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('')}</span>`;
const domTile = (a, b, dir, cls = '', style = '') => `<span class="dtile ${dir} ${cls}" style="${style}">${domHalf(a)}${domHalf(b)}</span>`;
function domSeat(room, g, seat, pos) {
  const p = room.players[seat], turn = g.turn === seat;
  const ring = turn && room.deadline ? `data-ring="${room.deadline}" data-total="${Math.max(500, room.deadline - Date.now())}"` : '';
  const backs = Array.from({ length: g.counts[seat] }, () => '<i class="dback"></i>').join('');
  return `<div class="seat ${pos} ${turn ? 'turn' : ''}"><div class="avwrap ${turn ? 'ring' : ''}" ${ring}>${avatar(p.name, { bot: p.bot, size: 'md', av: p.av, fx: p.fx })}</div>
    <div class="nm" ${pubAttr(p)}>${esc(p.name)}${ttl(p.fx?.t)}</div><div class="backs dbacks">${backs}</div></div>`;
}
function dominoView(room, g) {
  const dk = room.id, mine = g.turn === g.you, partner = (g.you + 2) % 4;
  const myMoves = g.moves || [];
  const playable = new Set(myMoves.map((m) => m.tile));
  const sel = S.dsel && playable.has(S.dsel) ? S.dsel : null;
  const chain = g.board.map((b, i) => { const nw = fresh(`dt:${dk}:${b.l}-${b.r}`); if (nw && g.board.length > 1) sfx.card(); return `<span class="dc ${b.l === b.r ? 'dbl' : ''} ${nw && g.board.length > 1 ? 'pop' : ''}">${domTile(b.l, b.r, b.l === b.r ? 'v' : 'h', 'on')}</span>`; }).join('') || `<span class="dempty">${t('dom.first', { tile: g.start.replace('-', ' | ') })}</span>`;
  const [l, r] = g.ends ?? [];
  const hand = g.hand.map((id) => { const [a, b] = id.split('-').map(Number); const ok = mine && playable.has(id);
    return `<button class="dhand ${ok ? 'ok' : 'no'} ${sel === id ? 'sel' : ''}" data-act="dplay" data-tile="${id}" ${ok ? '' : 'disabled'}>${domTile(a, b, 'v')}</button>`; }).join('');
  const choose = sel ? `<div class="dchoose"><span>${t('dom.where')}</span><button class="btn sm" data-act="dend" data-end="L">◀ ${l}</button><button class="btn sm" data-act="dend" data-end="R">${r} ▶</button></div>` : '';
  const pass = mine && !myMoves.length ? `<button class="btn ghost dpass" data-act="dpass">${t('dom.pass')}</button>` : '';
  const left = (g.you + 1) % 4, top = (g.you + 2) % 4, right = (g.you + 3) % 4;
  return `<div class="scorebar"><div class="tm us"><div class="tl"><span>${t('we', { a: esc(room.players[g.you].name), b: esc(room.players[partner].name) })}</span></div></div>
      <div class="tn">${t('dom.ends')}: <b>${l ?? '–'}</b> · <b>${r ?? '–'}</b></div><div class="tm them"><div class="tl"><span>${t('they')}</span></div></div></div>
    ${turnBanner({ ...g, hand: g.hand, trick: [] }, room, t('turn.domino'), dk)}
    <div class="stage dom"><div class="felt-wrap"><div class="felt"></div></div>${potHtml(room)}
      ${domSeat(room, g, left, 'left')}${domSeat(room, g, top, 'north')}${domSeat(room, g, right, 'right')}
      <div class="domchain">${chain}</div>
      <div class="me"><div class="meinfo ${mine ? 'turn' : ''}">${avatar(room.players[g.you].name, { size: 'sm', av: room.players[g.you].av })}<span class="nm">${esc(room.players[g.you].name)} (${t('you')})</span><span class="badge">${g.counts[g.you]}</span></div></div></div>
    ${choose}<div class="domhand">${hand}</div>${pass}`;
}

const DUEL = duelViews({ t, esc, avatar, turnBanner, S });
const STOPV = stopViews({ t, esc, avatar, S });
const IMP = impViews({ t, esc, avatar, S, send: (o) => send(o), render: () => render(), toast: (m, ok) => toast(m, ok), sfx });
/* ---------- Damas ---------- */
function damasView(room, g) {
  const me = g.you, opp = 1 - me, mine = g.turn === me;
  const flip = me === 1;                                    // vermelhas veem o tabuleiro virado: as suas pecas ficam em baixo
  const mv = g.moves || [];
  const sel = S.dsel != null && mv.some((m) => m.from === S.dsel) ? S.dsel : null;
  const froms = new Set(mv.map((m) => m.from)), tos = new Set(mv.filter((m) => m.from === sel).map((m) => m.to));
  const caps = new Set(g.last?.caps ?? []);
  const cells = [];
  for (let vr = 0; vr < 8; vr++) for (let vc = 0; vc < 8; vc++) {
    const r = flip ? 7 - vr : vr, c = flip ? 7 - vc : vc, i = r * 8 + c, dark = (r + c) % 2 === 1, p = g.board[i];
    const side = p ? (p === 'w' || p === 'W' ? 'w' : 'r') : '', k = p === 'W' || p === 'R';
    const can = mine && froms.has(i), isSel = sel === i, hint = tos.has(i);
    const trail = g.last && (g.last.from === i || g.last.to === i);
    const piece = p ? `<span class="pc ${side} ${k ? 'k' : ''} ${isSel ? 'sel' : ''} ${can && !isSel ? 'can' : ''}">${k ? '<i>♛</i>' : ''}</span>` : '';
    cells.push(`<button class="c ${dark ? 'd' : 'l'} ${hint ? 'hint' : ''} ${trail ? 'trail' : ''}" data-act="dcell" data-i="${i}" ${dark && (can || hint) ? '' : 'tabindex="-1"'} aria-label="${'abcdefgh'[c]}${8 - r}">${piece}</button>`);
  }
  const co = (arr, f) => arr.map((x, i) => `<span class="co" style="${f(i)}">${x}</span>`).join('');
  const letters = (flip ? [...'HGFEDCBA'] : [...'ABCDEFGH']), nums = flip ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const cell = '(100% - 40px) / 8';
  const coords = co(letters, (i) => `bottom:5px;left:calc(20px + ${i} * ${cell} + ${cell} / 2 - 3px)`) + co(letters, (i) => `top:5px;left:calc(20px + ${i} * ${cell} + ${cell} / 2 - 3px)`)
    + co(nums, (i) => `left:7px;top:calc(20px + ${i} * ${cell} + ${cell} / 2 - 6px)`) + co(nums, (i) => `right:7px;top:calc(20px + ${i} * ${cell} + ${cell} / 2 - 6px)`);
  const lost = (side) => 12 - g.counts[side];
  const plate = (seat, you) => {
    const p = room.players[seat], turn = g.turn === seat, taken = lost(1 - seat);
    const ring = turn && room.deadline ? `data-ring="${room.deadline}" data-total="${Math.max(500, room.deadline - Date.now())}"` : '';
    return `<div class="dpl ${turn ? 'turn' : ''}"><span class="avwrap ${turn ? 'ring' : ''}" ${ring}>${avatar(p.name, { bot: p.bot, size: 'sm', av: p.av, fx: p.fx })}</span>
      <b>${esc(p.name)}${you ? ` (${t('you')})` : ''}</b><span class="dsp"></span><span class="dcap">${Array.from({ length: taken }, () => `<i class="${seat === 0 ? 'r' : 'w'}"></i>`).join('')}</span><small>${seat === 0 ? t('dm.white') : t('dm.red')}</small></div>`;
  };
  const forced = mine && mv.some((m) => m.caps > 0);
  const banner = turnBanner({ ...g, hand: [], trick: [] }, room, forced ? t('turn.damascap') : t('turn.damas'), room.id);
  return `${plate(opp, false)}${banner}<div class="dtable"><div class="dframe"><div class="dboard">${cells.join('')}</div>${coords}</div></div>${plate(me, true)}
    <p class="tag center">${t('dm.legend')}</p>`;
}

function suecaView(room, g) {
  const myTeam = g.you % 2, partner = (g.you + 2) % 4, dk = room.id;
  const us = g.points[myTeam], them = g.points[1 - myTeam];
  const trickNo = Math.min(10, (g.trickCount ?? 10 - g.counts[g.you]) + 1);
  const banner = g.pending
    ? `<div class="banner">${t('trickTo', { name: esc(room.players[g.pending.winner].name), pts: g.pending.points })}</div>`
    : turnBanner(g, room, t('turn.sueca'), dk);
  const bar = (label, v, cls) => `<div class="tm ${cls}"><div class="tl"><span>${label}</span><b>${v}</b></div><div class="tb"><i style="width:${Math.min(100, (v / 61) * 100)}%"></i></div></div>`;
  return `<div class="scorebar">${bar(t('we', { a: esc(room.players[g.you].name), b: esc(room.players[partner].name) }), us, 'us')}
      <div class="tn">${t('trickN', { n: trickNo })}</div>${bar(t('they'), them, 'them')}</div>${banner}
    ${stage(room, g, { dk, canPlay: g.turn === g.you && !g.pending, badge: (s) => `<div class="badge">${t('tricksWon', { n: g.tricksWon[s] })}</div>`, mine: `<span class="badge">${t('tricksWon', { n: g.tricksWon[g.you] })}</span>` })}`;
}

function sdView(room, g) {
  const dk = `${room.id}:${g.roundIdx}`, myTurn = g.turn === g.you;
  let banner;
  if (g.phase === 'roundEnd') banner = `<div class="banner">${t('roundEnd')}</div>`;
  else if (g.pending) banner = `<div class="banner">${t('trickToShort', { name: esc(room.players[g.pending.winner].name) })}</div>`;
  else if (g.phase === 'bid') banner = turnBanner(g, room, t('turn.bid'), dk);
  else banner = turnBanner(g, room, t('turn.play'), dk);
  const badge = (s) => {
    const b = g.bids[s], w = g.tricksWon[s], cls = b == null ? '' : w > b ? 'bad' : w === b ? 'good' : '';
    return `<div class="badge ${cls}" title="${t('betMade', { b: b ?? '?', w, s: g.scores[s] }).replace(/<[^>]+>/g, '')}">🎯 ${b ?? '?'} · ✔ ${w} · ${g.scores[s]}</div>`;
  };
  const nd = g.phase === 'play' && g.bids[g.you] != null ? g.bids[g.you] - g.tricksWon[g.you] : null;
  const need = nd == null ? '' : `<span class="badge need ${nd === 0 ? 'good' : nd < 0 ? 'bad' : ''}">${nd > 0 ? t('need.more', { n: nd }) : nd === 0 ? t('need.done') : t('need.over')}</span>`;
  const bidPanel = g.phase === 'bid' && myTurn
    ? `<div class="bidpanel"><small>${t('turn.bid')}</small><em class="hint">${t('bid.hint')}</em><div class="bids">${Array.from({ length: g.size + 1 }, (_, k) => `<button class="bid-chip" data-act="bid" data-n="${k}" ${g.validBids.includes(k) ? '' : 'disabled'}>${k}</button>`).join('')}</div></div>` : '';
  const hist = g.history.length ? `<details class="panel hist-d" open><summary>${t('betsTable')}</summary><table class="sc"><tr><th>${t('roundCol')}</th>${room.players.map((p) => `<th>${esc(p.name)}</th>`).join('')}</tr>
    ${g.history.map((h, i) => `<tr><td>${i + 1} · ${h.size}</td>${h.bids.map((b, s) => `<td>${b}/${h.won[s]} <span class="${h.delta[s] >= 0 ? 'pos' : 'neg'}">${h.delta[s] >= 0 ? '+' : ''}${h.delta[s]}</span></td>`).join('')}</tr>`).join('')}
    <tr><th>${t('total')}</th>${g.scores.map((s) => `<th>${s}</th>`).join('')}</tr></table></details>` : '';
  return `<div class="scorebar sd"><div class="tn">${t('round', { n: Math.min(g.roundIdx + 1, g.rounds), total: g.rounds, size: g.size })}</div>
      <div class="tn dim">${t('dealer', { name: esc(room.players[g.dealer].name) })}</div></div>${banner}
    ${stage(room, g, { dk, canPlay: g.phase === 'play' && myTurn && !g.pending, badge, mine: badge(g.you) + need, extra: bidPanel })}${hist}`;
}

/* ---------- bingo ---------- */
function bingoView(room, g) {
  const m = new Set(g.drawn), dk = room.id;
  const newBall = g.last != null && fresh(`ball:${dk}:${g.drawn.length}`);
  const mineHit = newBall && g.card.flat().includes(g.last);
  if (newBall) { sfx.ball(); if (mineHit) setTimeout(() => sfx.stamp(), 700); }
  const nm = (arr) => arr.map((s) => esc(room.players[s].name)).join(', ');
  const tb = Array.from({ length: 11 }, (_, i) => `<span class="tb" style="--d:${(2.4 + (i % 5) * 0.7).toFixed(1)}s;--r:${28 + (i % 4) * 14}px;--a0:${i * 33}deg;--bh:${(i * 40) % 360};--bs:30px;${i % 2 ? 'animation-direction:reverse' : ''}">${ballHtml(1 + ((i * 17) % 90), 'sm')}</span>`).join('');
  const recent = g.drawn.slice(-9, -1).reverse().map((n) => ballHtml(n, 'xs')).join('');
  const lineP = Math.floor(room.prize * (S.config?.lineShare ?? 0.2));
  const cells = g.card.flat().map((n) => `<div class="tcell ${n ? (m.has(n) ? 'hit' + (mineHit && n === g.last ? ' new' : '') : '') : 'blank'}">${n || ''}</div>`).join('');
  const board = Array.from({ length: 90 }, (_, i) => `<span class="${m.has(i + 1) ? 'd' : ''}" style="--bh:${Math.floor(i / 10) * 40}">${i + 1}</span>`).join('');
  return `<div class="scorebar sd"><div class="tn">${t('ball', { n: g.drawn.length })}</div>
      <div class="tn dim">${t('prize')} · <b>${t('line')}</b> ${eur(lineP)} · <b>${t('bingo')}</b> ${eur(room.prize - lineP)}</div></div>
    ${g.lineWinners ? `<div class="banner win">${t('lineWin', { names: nm(g.lineWinners) })}</div>` : ''}
    ${g.bingoWinners ? `<div class="banner turn">${t('bingoWin', { names: nm(g.bingoWinners) })}</div>` : ''}
    <div class="bingo"><div class="bcol"><div class="machine">
        <div class="cage ${newBall ? 'drawing' : ''}">${tb}<i class="glass"></i></div><div class="chute"></div>
        <div class="bigball ${newBall ? 'drop' : ''}">${g.last != null ? ballHtml(g.last, 'xl') : '<span class="ball3d xl empty"><i>–</i></span>'}</div></div>
        <div class="hist">${recent}</div></div>
      <div class="bcol"><div class="ticket"><div class="tgrid">${cells}</div></div><p class="tag center">${t('autoMark')}</p>
        <div class="board">${board}</div></div></div>`;
}

/* ---------- resultado ---------- */
const cardTxt = (c) => c.slice(0, -1) + ({ H: '♥', S: '♠', D: '♦', C: '♣' }[c.slice(-1)] ?? '');
const sumText = (r, room) => (String(r.summary.k).startsWith('sum.imp') ? t(r.summary.k, { word: r.summary.word, imps: (r.summary.imps ?? []).map((i) => (r.names?.[i] ?? '').replace(' 🤖', '')).join(', ') }) : String(r.summary.k).startsWith('sum.renounce')
  ? t(r.summary.k, { name: (r.names?.[r.summary.seat] ?? '').replace(' 🤖', ''), card: r.summary.card ? cardTxt(r.summary.card) : '', n: r.summary.trick ?? '', had: (r.summary.had ?? []).map(cardTxt).join(' ') })
  : t(r.summary.k, r.summary));
function practiceResult(room) {
  const r = S.room.result, seat = S.room.seat, win = r.winners.includes(seat), isFresh = fresh('result:' + room.id);
  if (isFresh && win) { sfx.win(); confetti(2800, S.profile?.eq?.win); }
  const rows = room.players.map((p, i) => `<tr class="${i === seat ? 'mine' : ''}"><td>${avatar(r.names[i], { bot: p?.bot, size: 'xs', av: p?.av, fx: p?.fx })} ${r.winners.includes(i) ? '🏆 ' : ''}${esc(r.names[i])}${i === seat ? ` (${t('you')})` : ''}${r.totals ? ` <small class="dim">· ${t('pts', { n: r.totals[i] })}</small>` : ''}</td></tr>`).join('');
  return `<div class="overlay ${isFresh ? '' : 'still'}"><div class="result ${win ? 'won' : ''}"><div class="trophy">${win ? '🏆' : '🎲'}</div><h3 class="${win ? 'win' : ''}">${room.game === 'impostor' ? t(win ? 'imp.win' : 'imp.lose') : win ? t(room.friends ? 'fr.win' : 'practice.win') : t(room.friends ? 'fr.lose' : 'practice.lose')}</h3>
    <p class="dim">${esc(sumText(r, room))}</p><table class="rt">${rows}</table><p class="tag center">${t('practice.note')}</p>
    ${r.proof ? `<div class="fairbox"><small>🔒 ${t('fair.title')}</small>${verifyBox('res', '')}</div>` : ''}
    <div class="row center"><button class="btn" data-act="again">${t('practice.again')}</button><button class="btn ghost" data-act="back">${t('res.back')}</button></div></div></div>`;
}
function resultView(room) {
  if (room.practice) return practiceResult(room);
  const r = S.room.result, seat = S.room.seat, me = r.payouts[seat], net = me - room.fee;
  const win = me > room.fee, isFresh = fresh('result:' + room.id);
  if (isFresh) { if (win) { sfx.win(); confetti(2800, S.profile?.eq?.win); } else if (me < room.fee) sfx.lose(); }
  const signed = (c) => (c > 0 ? '+' : c < 0 ? '−' : '') + eur(Math.abs(c));
  const rows = room.players.map((p, i) => `<tr class="${i === seat ? 'mine' : ''}"><td>${avatar(r.names[i], { bot: p?.bot, size: 'xs', av: p?.av, fx: p?.fx })} ${r.winners.includes(i) ? '🏆 ' : r.lineWinners.includes(i) ? '🎯 ' : ''}${esc(r.names[i])}${i === seat ? ` (${t('you')})` : ''}${r.totals ? ` <small class="dim">· ${t('pts', { n: r.totals[i] })}</small>` : ''}</td><td>${r.payouts[i] ? '+' + eur(r.payouts[i]) : eur(0)}</td></tr>`).join('');
  const title = me > room.fee ? `<h3 class="win">${t('res.win')}</h3>` : me === room.fee ? `<h3>${t('res.tie')}</h3>` : me > 0 ? `<h3>${t('res.part')}</h3>` : `<h3 class="lose">${t('res.lose')}</h3>`;
  return `<div class="overlay ${isFresh ? '' : 'still'}"><div class="result ${win ? 'won' : ''}">${win ? '<div class="rays"></div>' : ''}<div class="trophy">${win ? '🏆' : me === room.fee ? '🤝' : '🎲'}</div>${title}
    <p class="dim">${esc(t(r.summary.k, r.summary))}</p>
    <div class="amt ${net >= 0 ? 'pos' : 'neg'}" ${isFresh ? `data-anim="${net}"` : ''}>${signed(net)}</div><p class="tag center">${t('res.detail', { p: eur(me), e: eur(room.fee) })}</p>
    <table class="rt">${rows}</table>
    ${r.proof ? `<div class="fairbox"><small>🔒 ${t('fair.title')}</small>${verifyBox('res', '')}</div>` : ''}
    <div class="row center"><button class="btn" data-act="again">${t('res.again')}</button><button class="btn ghost" data-act="back">${t('res.back')}</button></div></div></div>`;
}

function roomView() {
  const { room, game } = S.room;
  const title = room.custom ? esc(room.name || t('tour.name')) : esc(gameLabel(room.game));
  const head = `<div class="rhead"><h1>${title}</h1><button class="pill fspill" data-act="fs">⛶ ${t('fs.title')}</button>${TUT[room.game ?? room.games?.[0]] ? `<button class="pill fspill" data-act="tut" data-g="${room.game ?? room.games?.[0]}">❓ ${t('tut.btn')}</button>` : ''}${room.friends ? `<span class="pill">🤝 ${t('fr.pill')}</span>` : room.practice ? `<span class="pill">${t('practice.pill')}</span>` : `${room.isPrivate ? `<span class="pill">🔒 ${t('private')}</span>` : ''}<span class="pill">${t('entry')} <b>${eur(room.fee)}</b></span><span class="pill">${t('prize')} <b>${eur(room.prize)}</b></span>`}${room.commit ? `<span class="pill fair" title="${t('fair.commit.tip')}">🔒 ${room.commit.slice(0, 8)}</span>` : ''}<span class="pill demo-s">${t('demo.short')}</span></div>${room.prizes?.some(Boolean) ? `<div class="rhead prz">🏆 ${prizeChips(S, room.prizes, prctx())}</div>` : ''}`;
  if (room.status === 'open' || room.status === 'countdown') return head + waitView(room);
  let body = '';
  if (game) body = game.game === 'sueca' || game.game === 'bisca' ? suecaView(room, game) : game.game === 'copas' ? copasView(room, game) : game.game === 'domino' ? dominoView(room, game) : game.game === 'damas' ? damasView(room, game) : game.game === 'stop' ? STOPV.stopView(room.room ?? room, game) : game.game === 'impostor' ? IMP.impView(room, game) : game.game === 'galo' ? DUEL.galoView(room, game) : game.game === 'moinho' ? DUEL.moinhoView(room, game) : game.game === 'subedesce' ? sdView(room, game) : bingoView(room, game);
  const bar = room.tour ? tourBar(room) : room.series && room.status !== 'open' && room.status !== 'countdown' ? seriesBar(room) : '';
  const inter = room.tour?.inter && !room.tour.inter.last && room.status === 'playing' ? interView(room) : '';
  const sinter = room.series?.inter && !room.series.inter.last && room.status === 'playing' ? seriesInter(room) : '';
  const fsb = `<button class="fsfab" data-act="fs" aria-label="${t('fs.title')}">${S.immersive ? '✕' : '⛶'}</button>`;
  return fsb + head + bar + body + renSheet(room, game) + inter + sinter + (room.status === 'finished' ? resultView(room) : '');
}

/* ---------- torneio com varios jogos ---------- */
function standings(room, withDelta) {
  const tr = room.tour, me = S.room.seat, pts = tr.inter?.points;
  const rows = room.players.map((p, i) => ({ i, name: p?.name ?? '', total: tr.totals[i], d: pts?.[i] ?? 0 })).sort((a, b) => b.total - a.total);
  return rows.map((r, k) => `<tr class="${r.i === me ? 'mine' : ''}"><td>${k + 1}.</td><td>${esc(r.name)}${r.i === me ? ` (${t('you')})` : ''}</td><td>${withDelta && r.d ? `<span class="pos">+${r.d}</span> ` : ''}<b>${t('pts', { n: r.total })}</b></td></tr>`).join('');
}
function tourBar(room) {
  const tr = room.tour, me = S.room.seat;
  const order = room.players.map((p, i) => i).sort((a, b) => tr.totals[b] - tr.totals[a]);
  const top = order.slice(0, 4);
  if (!top.includes(me) && me >= 0) top[3] = me;
  const chips = top.map((i) => `<span class="tp ${i === me ? 'me2' : ''}">${esc((room.players[i]?.name ?? '').replace(' 🤖', ''))} <b>${tr.totals[i]}</b></span>`).join('');
  return `<div class="tourbar"><span class="ts">${t('tour.stage', { n: Math.min(tr.stage + 1, tr.total), m: tr.total })}</span><div class="gchips">${gChips(room.games.map((g, i) => g)).replace(/gchip /g, 'gchip mini ')}</div><div class="tps">${chips}</div></div>`;
}
function interView(room) {
  const tr = room.tour, nxt = room.games[tr.inter.stage + 1];
  return `<div class="overlay"><div class="result"><div class="trophy">🏁</div><h3>${t('tour.inter', { n: tr.inter.stage + 1, game: esc(gameLabel(tr.inter.game)) })}</h3>
    <p class="dim">${t('tour.standings')}</p><table class="rt">${standings(room, true)}</table>
    <p class="tag center">${nxt ? t('tour.next', { game: esc(gameLabel(nxt)) }) : t('tour.final')}</p></div></div>`;
}

/* ---------- conta (email) ---------- */
function acctPanel(p) {
  if (!S.config?.accounts) return '';
  if (p.email) return `<div class="panel"><h3>👤 ${t('acct.title')}</h3><p class="tag">${t('acct.on', { e: esc(p.email) })}</p><button class="btn sm ghost" data-act="logout">${t('acct.logout')}</button></div>`;
  return '';
}

/* ---------- perfil ---------- */
function profileEdit(p) {
  const cur = p.av || { e: null, c: 0 };
  const emojis = [null, ...AVATARS].map((e) => `<button type="button" class="avopt ${cur.e === e ? 'on' : ''}" data-act="avemoji" data-e="${e ?? ''}">${e ?? 'Aa'}</button>`).join('');
  const colors = Array.from({ length: AV_COLORS }, (_, c) => `<button type="button" class="avc ${cur.c === c ? 'on' : ''}" style="--h:${c * 30}" data-act="avcolor" data-c="${c}" aria-label="${c}"></button>`).join('');
  const d = S.avDraft || cur;
  return `<div class="panel"><h3>✏️ ${t('pe.title')}</h3>
    <div class="avprev">${avatar(S.pn ?? p.name, { size: 'lg', av: d })}</div>
    <form data-form="profile" class="acctform"><label class="fld">${t('pe.name')}<input name="name" required minlength="2" maxlength="16" value="${esc(S.pn ?? p.name)}"></label>
    <div class="fld"><span>${t('pe.avatar')}</span><div class="avgrid">${emojis}</div><div class="avcolors">${colors}</div></div>
    <button class="btn sm" type="submit">${t('pe.save')}</button></form>
    <details class="pe-more"><summary>${t('pe.pw')}</summary><form data-form="password" class="acctform">
      <input type="password" name="old" required autocomplete="current-password" placeholder="${t('pe.pw.old')}"><input type="password" name="new" required minlength="8" maxlength="72" autocomplete="new-password" placeholder="${t('pe.pw.new')}"><button class="btn sm" type="submit">${t('pe.pw')}</button></form></details>
    <details class="pe-more"><summary class="neg">${t('pe.del')}</summary><p class="tag">${t('pe.del.t')}</p><form data-form="deleteacct" class="acctform">
      <input type="password" name="password" required autocomplete="current-password" placeholder="${t('pe.del.pw')}"><button class="btn sm danger" type="submit">${t('pe.del')}</button></form></details></div>`;
}

const ACH = ['first_game', 'first_win', 'wins5', 'games10', 'all3', 'tour_win', 'big_win', 'streak3'];
const ACH_ICON = { first_game: '🎴', first_win: '🥇', wins5: '🏆', games10: '🎲', all3: '🃏', tour_win: '👑', big_win: '💰', streak3: '🔥' };
function privPanel(p) {
  if (!p.email) return '';
  const v = p.priv?.inv ?? 'public', n = S.fl?.friends?.length ?? 0, on = S.fl?.friends?.filter((c) => c.on).length ?? 0;
  const opt = (k) => `<button type="button" class="chip ${v === k ? 'on' : ''}" data-act="pv-inv" data-v="${k}" aria-pressed="${v === k}">${t('pv.' + k)}</button>`;
  return `<div class="panel"><h3>👥 ${t('fl.title')}</h3><div class="row"><button class="btn sm" data-act="fl-open">${t('fl.btn')} (${n})${on ? ` · ${t('fl.onl', { n: on })}` : ''}</button><button class="btn sm" data-act="tm-open">${t('tm.menu')}</button></div>
    <h4>🔒 ${t('pv.title')}</h4><p class="tag">${t('pv.inv')}</p><div class="chips">${['public', 'friends', 'private'].map(opt).join('')}</div>
    <label class="fl-hide"><input type="checkbox" data-act="pv-search" ${p.priv?.hide ? '' : 'checked'}> ${t('pv.search')}</label><p class="tag">${t('pv.note')}</p></div>`;
}
function profileView() {
  const p = S.profile;
  if (!p) { send({ t: 'profile' }); return `<div class="panel">${t('loading')}</div>`; }
  const now = Date.now(), left = bonusLeft();
  const hrs = Math.ceil(left / 3600000);
  const rate = p.played ? Math.round((p.won / p.played) * 100) : 0;
  const signed = (c) => (c > 0 ? '+' : c < 0 ? '−' : '') + eur(Math.abs(c));
  const stat = (k, v) => `<div class="st"><b>${v}</b><small>${t(k)}</small></div>`;
  const ach = ACH.map((id) => `<div class="ach ${p.ach.includes(id) ? 'on' : ''}"><i>${ACH_ICON[id]}</i><b>${t('ach.' + id)}</b><small>${t('ach.' + id + '.d')}</small></div>`).join('');
  const hist = p.history.length ? p.history.map((h) => `<div class="hrow"><span class="hg">${h.game === 'tour' ? '🏆' : gIcon[h.game] ?? ''}</span>
      <span class="hn"><b>${esc(h.name || (h.game === 'tour' ? t('tour.name') : gameLabel(h.game)))}</b><small>${new Date(h.at).toLocaleDateString(getLang(), { day: '2-digit', month: 'short' })} · ${t('entry')} ${eur(h.fee)}</small></span>
      <b class="${h.net >= 0 ? 'pos' : 'neg'}">${signed(h.net)}</b>
      ${h.hasLog ? `<button class="btn sm ghost" data-act="replay" data-i="${h.i}" title="${t('replay.title')}">▶</button>` : ''}${h.hasProof ? (S.vr['h' + h.i] ? verifyBox('h' + h.i, '') : `<button class="btn sm ghost" data-act="hverify" data-i="${h.i}">🔍</button>`) : ''}</div>`).join('') : `<p class="tag">${t('hist.empty')}</p>`;
  const lim = (v) => `<option value="${v ?? ''}" ${p.limit === v ? 'selected' : ''}>${v == null ? t('lim.none') : eur(v)}</option>`;
  const pend = p.limitNext ? `<p class="tag">${t('lim.pending', { v: p.limitNext.v == null ? t('lim.none') : eur(p.limitNext.v), h: Math.max(1, Math.ceil((p.limitNext.at - now) / 3600000)) })}</p>` : '';
  const paused = p.pauseUntil > now ? `<p class="tag neg">${t('pause.active', { h: Math.ceil((p.pauseUntil - now) / 3600000) })}</p>` : '';
  const board = S.board.length ? S.board.map((b, i) => `<div class="hrow"><span class="hg">${i + 1}.</span><span class="hn"><b ${pubAttr(b)}>${esc(b.name)}</b><small>${t('lvl', { n: Math.floor(Math.sqrt(b.xp / 60)) + 1 })} · ${b.won}/${b.played}</small></span><b class="gold">${b.xp} XP</b></div>`).join('') : '';
  return `<div class="profile">
    <div class="panel pf-head">${avatar(p.name, { size: 'lg', av: p.av, fx: fxMe() })}<div class="pf-n"><h2>${esc(p.name)}</h2><span class="lvl">${t('lvl', { n: p.level })}</span>
      <i class="xp big"><u style="width:${Math.round(p.into / p.need * 100)}%"></u></i><small>${t('xp.to', { a: p.into, b: p.need })}</small></div></div>
    <div class="stats">${stat('st.played', p.played)}${stat('st.won', p.won)}${stat('st.rate', rate + '%')}${stat('st.net', `<span class="${p.net >= 0 ? 'pos' : 'neg'}">${signed(p.net)}</span>`)}</div>
    ${profileEdit(p)}
    ${acctPanel(p)}
    ${privPanel(p)}
    ${showcasePanel(S, { t, esc, getLang })}
    ${p.replays?.length ? `<div class="panel"><h3>▶ ${t('replay.recent')}</h3>${p.replays.map((r) => `<div class="hrow"><span class="hg">${gIcon[r.game] ?? ''}</span><span class="hn"><b>${esc(gameLabel(r.game))}</b><small>${new Date(r.at).toLocaleString(getLang(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><button class="btn sm ghost" data-act="replay" data-p="1" data-i="${r.i}">▶ ${t('replay.title')}</button></div>`).join('')}</div>` : ''}
    <div class="panel"><h3>${t('bonus.title')}</h3>${left > 0 ? `<p class="tag">${t('bonus.wait', { h: hrs })}</p>` : `<button class="btn sm" data-act="bonus">🎁 ${t('bonus.claim', { v: eur(p.bonus) })}</button>`}</div>
    <div class="panel"><h3>${t('ach.title')}</h3><div class="achs">${ach}</div></div>
    <div class="panel"><h3>${t('hist.title')}</h3>${hist}</div>
    ${board ? `<div class="panel"><h3>${t('board.title')}</h3>${board}</div>` : ''}
    <div class="panel"><h3>🛡 ${t('rg.title')}</h3><p class="tag">${t('rg.t')}</p>
      <label class="fld">${t('lim.label')}<select data-pf="limit">${lim(null)}${p.limits.map(lim).join('')}</select></label>
      <p class="tag">${t('lim.spent', { a: eur(p.spent) })}</p>${pend}
      <label class="fld">${t('pause.label')}<select data-pf="pause"><option value="">—</option>${p.pauses.map((h) => `<option value="${h}">${h < 48 ? h + ' h' : h / 24 + ' ' + t('days')}</option>`).join('')}</select></label>${paused}
      <p class="tag">${t('rg.note')}</p></div></div>`;
}

/* ---------- ajuda e casa ---------- */
function helpView() {
  const r = S.config ? Math.round(S.config.rake * 100) : 10;
  return `<div class="help panel"><h3>${t('help.fair')}</h3><p>${t('help.fair.t')}</p>
  <h3>${t('help.money')}</h3>${t('help.money.html', { r, rest: 100 - r })}
  <h3>${t('help.sueca')}</h3><p>${t('help.sueca.t')}</p>
  <h3>${t('game.bisca')}</h3><p>${t('help.bisca.t')}</p>
  <h3>${t('game.copas')}</h3><p>${t('help.copas.t')}</p>
  <h3>${t('game.domino')}</h3><p>${t('help.domino.t')}</p>
  <h3>${t('game.damas')}</h3><p>${t('help.damas.t')}</p>
  <h3>${t('game.stop')}</h3><p>${t('help.stop.t')}</p>
  <h3>${t('game.impostor')}</h3><p>${t('help.impostor.t')}</p>
  <h3>${t('game.galo')}</h3><p>${t('help.galo.t')}</p>
  <h3>${t('game.moinho')}</h3><p>${t('help.moinho.t')}</p>
  <h3>${t('help.sd')}</h3><p>${t('help.sd.t')}</p>
  <h3>${t('help.bingo')}</h3><p>${t('help.bingo.t')}</p>
  <h3>${t('help.time')}</h3><p>${t('help.time.t')}</p>
  <h3>${t('help.real')}</h3><p>${t('help.real.t')}</p></div>`;
}
function houseView() {
  if (!S.house) { send({ t: 'house' }); return `<div class="panel">${t('loading')}</div>`; }
  const h = S.house.house;
  const by = Object.entries(h.byGame || {}).map(([g, v]) => `<div>${esc(gameLabel(g))}</div><div>${eur(v)}</div>`).join('') || '<div>—</div><div>—</div>';
  return `<div class="panel"><h3 style="margin-top:0">${t('house.title')}</h3>
    <div class="kv"><div>${t('house.rooms')}</div><div>${num(h.roomsPlayed)}</div><div>${t('house.rake', { r: Math.round(S.house.rake * 100) })}</div><div><b class="gold">${eur(h.rake)}</b></div>${by}
    <div>${t('house.botIn')}</div><div>${eur(h.botFunded)}</div><div>${t('house.botWon')}</div><div>${eur(h.botWon)}</div></div>
    <p class="tag">${t('house.note')}</p><button class="btn sm ghost" data-act="house">${t('house.refresh')}</button></div>`;
}

/* ---------- render ---------- */
function animateDamas() {
  const g = S.room?.game; if (!g || g.game !== 'damas' || !g.last) return;
  const L = g.last, key = `dm:${S.room.room.id}:${L.from}:${L.to}:${g.board.join('')}`;
  if (!fresh(key)) return;
  const mover = g.board[L.to]; if (!mover) return;
  const mineMove = (mover === 'w' || mover === 'W') === (g.you === 0);
  if (mineMove && Date.now() - (window.__dropMove || 0) < 2500) return;          // jogada arrastada: a peca ja esta onde a largaste
  const q = (i) => document.querySelector(`.dboard .c[data-i="${i}"]`), el = q(L.to)?.querySelector('.pc'), a = q(L.from);
  if (!el || !a) return;
  const ra = a.getBoundingClientRect(), rb = q(L.to).getBoundingClientRect();
  const dx = ra.left - rb.left, dy = ra.top - rb.top, far = Math.hypot(dx, dy) > rb.width * 1.6;
  el.style.zIndex = 60;
  el.animate([{ transform: `translate(${dx}px,${dy - 2}px) scale(1)` }, { transform: `translate(${dx / 2}px,${dy / 2 - 10}px) scale(1.16)`, offset: .5 }, { transform: 'translateY(-2px) scale(1)' }],
    { duration: far ? 520 : 380, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => { el.style.zIndex = ''; sfx.card(); };
  const ghostSide = (mover === 'w' || mover === 'W') ? 'r' : 'w';
  (L.caps ?? []).forEach((ci, k) => {
    const cell = q(ci); if (!cell) return;
    const gh = document.createElement('span'); gh.className = `pc ${ghostSide} ghost`; cell.appendChild(gh);
    gh.animate([{ opacity: 1, transform: 'translateY(-2px) scale(1)' }, { opacity: 0, transform: 'translateY(-14px) scale(.5)' }], { duration: 420, delay: 180 + k * 150, easing: 'ease-in', fill: 'both' }).onfinish = () => gh.remove();
  });
}
/* ---------- amigos ---------- */
const KEEP = ['flq', 'pmSay', 'tmSay', 'tmq', 'tmName', 'tmTag', 'tmDesc'];
function renderKeep() {
  const saved = KEEP.map((id) => { const e = document.getElementById(id); return e ? { id, v: e.value, f: document.activeElement === e, p: e.selectionStart } : null; }).filter(Boolean);
  render();
  for (const x of saved) { const n = document.getElementById(x.id); if (n) { n.value = x.v; if (x.f) { n.focus(); try { n.setSelectionRange(x.p, x.p); } catch {} } } }
}
const prctx = () => ({ t, esc, getLang });
const sctx = () => ({ t, esc, avatar, getLang });
const unreadTotal = () => (S.fl?.inc?.length ?? 0) + (S.fl?.friends ?? []).reduce((a, c) => a + (c.un ?? 0), 0);
const flAgo = (ts) => { if (!ts) return t('fl.never'); const m = Math.max(1, Math.round((Date.now() - ts) / 60000)); return t('fl.seen', { t: m < 2 ? t('fl.now') : m < 60 ? t('fl.ago.m', { n: m }) : m < 1440 ? t('fl.ago.h', { n: Math.round(m / 60) }) : t('fl.ago.d', { n: Math.round(m / 1440) }) }); };
const flWho = (c, sub) => `<button class="fl-who" data-act="pubp" data-u="${esc(c.id)}">${avatar(c.name, { size: 'sm', av: c.av, fx: c.fx })}<span class="fl-n"><b>${esc(c.name)}</b><small>${sub}</small></span></button>`;
const flSub = (c) => (c.on ? `<i class="dot on"></i>${t('fl.on')}${c.act ? ' · ' + t('fl.a.' + c.act) : ''}` : `<i class="dot"></i>${flAgo(c.seen)}`) + ` · 🏆 ${c.tr ?? 0}`;
function flResHtml() {
  const f = S.fsr; if (!f) return `<p class="dim center">${t('fl.hint')}</p>`;
  if (!f.res.length) return `<p class="dim center">${t('fl.nores')}</p>`;
  return f.res.map((c) => `<div class="fl-row">${flWho(c, flSub(c))}${c.rel === 'friend' ? `<span class="tag">✓ ${t('fl.isfriend')}</span>` : c.rel === 'out' ? `<span class="tag">${t('fl.sent')}</span>` : `<button class="btn sm" data-act="fl-add" data-u="${esc(c.id)}">${c.rel === 'in' ? t('fl.accept') : '+ ' + t('fl.add')}</button>`}</div>`).join('');
}
function flView() {
  if (!S.flOpen) return '';
  const d = S.fl ?? { friends: [], inc: [], out: [], hide: false }, inTable = !!S.room?.code && S.room?.hostMine;
  const sec = (title, rows) => rows ? `<h4>${title}</h4>${rows}` : '';
  const inc = d.inc.map((c) => `<div class="fl-row">${flWho(c, '')}<span class="fl-b"><button class="btn sm" data-act="fl-acc" data-u="${esc(c.id)}">${t('fl.accept')}</button><button class="btn sm ghost" data-act="fl-rem" data-u="${esc(c.id)}">${t('fl.decline')}</button></span></div>`).join('');
  const fr = d.friends.map((c) => `<div class="fl-row">${flWho(c, flSub(c))} <span class="fl-b"><button class="btn sm ghost" data-act="tr-open" data-u="${esc(c.id)}" data-n="${esc(c.name)}" aria-label="${t('tr.btn')}" title="${t('tr.btn')}">🔁</button><button class="btn sm ghost" data-act="pm-open" data-u="${esc(c.id)}" data-n="${esc(c.name)}" aria-label="chat">💬${c.un ? `<span class="flb">${c.un}</span>` : ''}</button>${c.on ? `${S.config?.duelo === false ? '' : `<button class="btn sm" data-act="fl-duelo" data-u="${esc(c.id)}">${t('fl.duelo')}</button>`}${inTable ? `<button class="btn sm ghost" data-act="fl-mesa" data-u="${esc(c.id)}">${t('fl.mesa')}</button>` : ''}` : ''}<button class="btn sm ghost" data-act="fl-rem" data-u="${esc(c.id)}" data-n="${esc(c.name)}" aria-label="${t('fl.rem')}">✕</button></span></div>`).join('');
  const blk = (d.blk ?? []).map((c) => `<div class="fl-row">${flWho(c, '')}<button class="btn sm ghost" data-act="fl-unblock" data-u="${esc(c.id)}">${t('fl.unblock')}</button></div>`).join('');
  const out = d.out.map((c) => `<div class="fl-row">${flWho(c, '')}<button class="btn sm ghost" data-act="fl-rem" data-u="${esc(c.id)}">${t('fl.cancel')}</button></div>`).join('');
  return `<div class="overlay" data-act="fl-close"><div class="crbox flbox" role="dialog" data-stop="1"><div class="fl-top"><h2>👥 ${t('fl.title')}</h2><button class="btn sm ghost" data-act="tr-open">${t('tr.menu')}${S.tr?.open?.some((o) => !o.mine) ? ' •' : ''}</button><button class="btn sm ghost" data-act="fl-close" data-btn="1" aria-label="${t('shop.close')}">✕</button></div>
    <div class="fl-s"><input id="flq" type="search" maxlength="24" autocomplete="off" placeholder="${t('fl.ph')}" value="${esc(S.flq ?? '')}"><button class="btn sm" data-act="fl-search">${t('fl.find')}</button></div>
    <div id="flres" class="fl-res">${flResHtml()}</div>
    ${sec(t('fl.req'), inc)}
    <h4>${t('fl.friends')} (${d.friends.filter((c) => c.on).length}/${d.friends.length} ${t('fl.on').toLowerCase()})</h4>${fr || `<p class="dim">${t('fl.empty')}</p>`}
    ${sec(t('fl.out'), out)}
    ${blk ? `<h4>🚫 ${t('fl.blocked')}</h4>${blk}` : ''}
    <label class="fl-hide"><input type="checkbox" data-act="fl-hide" ${d.hide ? '' : 'checked'}> ${t('fl.hide')}</label></div></div>`;
}
function finvView() {
  const v = S.finv; if (!v) return '';
  return `<div class="overlay"><div class="crbox swapbox"><h3>${v.kind === 'team' ? t('tm.invt', { n: esc(v.name), t: esc(v.tname ?? '') }) : t(v.kind === 'duelo' ? 'fl.invd' : 'fl.invm', { n: esc(v.name) })}</h3><div class="row center"><button class="btn" data-act="fl-invok">${t('fl.join')}</button><button class="btn ghost" data-act="fl-invno">${t('fl.decline')}</button></div></div></div>`;
}
/* ---------- perfil publico e repeticao de jogos ---------- */
const pubAttr = (p) => (p?.uid && p.uid !== S.user?.id ? `data-act="pubp" data-u="${esc(p.uid)}"` : '');
const RARO = { myt: 4, len: 3, epi: 2, rar: 1, com: 0 };
function pubInv(p, lang) {
  if (p.inv == null) return p.invVis && p.invVis !== 'public' ? `<p class="tag center">${t(p.invVis === 'friends' ? 'pinv.friends' : 'pinv.private')}</p>` : '';
  const its = p.inv.map((id) => S.shop?.items.find((x) => x.id === id)).filter(Boolean).sort((a, b) => (RARO[b.r ?? 'com'] - RARO[a.r ?? 'com']) || (a.n?.[lang] ?? a.n?.pt ?? '').localeCompare(b.n?.[lang] ?? b.n?.pt ?? ''));
  const shown = S.pubAll ? its : its.slice(0, 9);
  const cards = shown.map((it) => `<div class="sitem pinvi${it.r && it.r !== 'com' ? ' r-' + it.r : ''}"><span class="rtag">${t('rar.' + (it.r ?? 'com'))}</span><div class="spv">${shopPreview(it, lang)}</div><b>${esc(it.n?.[lang] ?? it.n?.pt ?? it.id)}</b></div>`).join('');
  return `<h4>🎒 ${t('pinv.title')} · ${t('pinv.n', { n: p.inv.length })}${p.spare ? ` · ${t('pinv.spare', { n: p.spare })}` : ''}</h4>${p.dc != null ? `<p class="tag">🃏 ${t('pinv.cards', { a: p.dc, b: p.dcTotal })}</p>` : ''}
    ${its.length ? `<div class="pinv">${cards}</div>${its.length > 9 ? `<div class="row center"><button class="btn sm ghost" data-act="pinv-all">${S.pubAll ? t('pinv.less') : t('pinv.all') + ' (' + its.length + ')'}</button></div>` : ''}` : `<p class="tag">${S.shop ? t('pinv.empty') : t('loading')}</p>`}`;
}
function pubView() {
  const p = S.pub; if (!p) return '';
  const rate = p.played ? Math.round((p.won / p.played) * 100) : 0, lang = getLang();
  const items = (p.showcase ?? []).map((id) => S.shop?.items.find((x) => x.id === id)).filter(Boolean);
  const stat = (k, v) => `<div class="st"><b>${v}</b><small>${t(k)}</small></div>`;
  const ach = ACH.filter((id) => p.ach.includes(id)).map((id) => `<span class="pbadge" title="${esc(t('ach.' + id))}">${ACH_ICON[id]}</span>`).join('');
  return `<div class="overlay" data-act="pubclose"><div class="crbox pubbox" role="dialog" data-stop="1">
    <div class="pf-head">${avatar(p.name, { size: 'lg', av: p.av, fx: p.fx })}<div class="pf-n"><h2>${p.team ? `<span class="tmtag">${esc(p.team.tag)}</span> ` : ''}${esc(p.name)}${ttl(p.fx?.t)}</h2><span class="lvl">${t('lvl', { n: p.level })}</span>${p.fx?.c ? ' <span class="lvl">👑</span>' : ''}${p.rel ? `<small class="pf-on"><i class="dot ${p.on ? 'on' : ''}"></i>${p.on ? t('fl.on') : t('fl.off')}</small>` : ''}</div></div>
    <div class="stats">${stat('st.played', p.played)}${stat('st.won', p.won)}${stat('st.rate', rate + '%')}${stat('pub.best', p.best)}${p.tr != null ? stat('pub.tr', '🏆 ' + p.tr) : ''}</div>
    ${ach ? `<div class="pbadges">${ach}</div>` : ''}
    ${items.length ? `<h4>🏅 ${t('show.title')}</h4><div class="scslots">${items.map((it) => `<div class="scslot on"><span>${shopPreview(it, lang)}</span><small>${esc(it.n[lang] ?? it.n.pt)}</small></div>`).join('')}</div>` : ''}
    ${pubInv(p, lang)}
    ${p.since ? `<p class="tag center">${t('pub.since', { d: new Date(p.since).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE', { month: 'long', year: 'numeric' }) })}</p>` : ''}
    <div class="row center">${p.rel === 'none' ? `<button class="btn" data-act="pub-add" data-u="${esc(p.uid)}">+ ${t('fl.add')}</button>` : p.rel === 'in' ? `<button class="btn" data-act="pub-acc" data-u="${esc(p.uid)}">${t('fl.accept')}</button>` : p.rel === 'out' ? `<span class="tag">${t('fl.sent')}</span>` : p.rel === 'friend' ? `<span class="tag">✓ ${t('fl.isfriend')}</span>${p.on && S.config?.duelo !== false ? `<button class="btn" data-act="fl-duelo" data-u="${esc(p.uid)}">${t('fl.duelo')}</button>` : ''}` : ''}<button class="btn ghost" data-act="pubclose" data-btn="1">${t('shop.close')}</button></div>
    ${p.rel != null ? `<div class="row center"><button class="btn sm ghost" data-act="${p.blocked ? 'fl-unblock' : 'fl-block'}" data-u="${esc(p.uid)}" data-n="${esc(p.name)}">🚫 ${t(p.blocked ? 'fl.unblock' : 'fl.block')}</button></div>` : ''}</div></div>`;
}
let rpTimer = null;
const rpStop = () => { clearInterval(rpTimer); rpTimer = null; if (S.replay) S.replay.auto = false; };
const rpCard = (c) => { const r = String(c).slice(0, -1), su = String(c).slice(-1); const sym = { S: '♠', H: '♥', D: '♦', C: '♣' }[su] ?? su; return `<b class="${su === 'H' || su === 'D' ? 'red' : ''}">${r === 'T' ? '10' : esc(r)}${sym}</b>`; };
function mvText(m, names) {
  const who = esc(names[m.s] || `#${m.s + 1}`);
  if (m.card) return `${who} ${rpCard(m.card)}`;
  if (m.t === 'accuse') return `${who} 🚩 → ${esc(names[m.target] || '')}`;
  if (m.tile) return `${who} 🁣 [${m.tile.replace('-', '|')}]${m.end ? ' ' + (m.end === 'L' ? '◀' : '▶') : ''}`;
  if (m.t === 'pass') return `${who} ⏭ ${t('replay.pass')}`;
  if (m.g === 'galo' && m.i !== undefined) return `${who} ${m.s === 0 ? '✕' : '○'} ${m.i + 1}`;
  if (m.g === 'moinho') return m.t === 'remove' ? `${who} ✂ #${m.at + 1}` : m.t === 'place' ? `${who} ◉ #${m.to + 1}` : `${who} ◉ #${m.from + 1} → #${m.to + 1}`;
  if (m.from !== undefined && m.to !== undefined) { const sq = (i) => String.fromCharCode(97 + (i % 8)) + (8 - Math.floor(i / 8)); return `${who} ⛀ ${sq(m.from)} → ${sq(m.to)}`; }
  if (m.t === 'bid') return `${who} 🎯 ${t('replay.bid')} ${m.n}`;
  return who;
}
function replayView() {
  const r = S.replay; if (!r) return '';
  const total = r.moves.length, cur = r.moves[Math.min(r.step, total - 1)];
  const lines = r.moves.map((m, i) => `<div class="rpl ${i === r.step ? 'cur' : i < r.step ? 'past' : ''}" data-act="rp-go" data-n="${i}"><i>${i + 1}</i><span>${mvText(m, r.names)}</span></div>`).join('');
  const big = cur?.card ? `<div class="rpbig"><div class="card3d">${cardFace(cur.card)}</div><b>${mvText(cur, r.names)}</b></div>` : `<div class="rpbig"><b>${cur ? mvText(cur, r.names) : ''}</b></div>`;
  return `<div class="overlay"><div class="crbox rpbox" role="dialog"><h3>▶ ${t('replay.title')} · ${esc(gameLabel(r.game))}</h3>
    <p class="tag">${new Date(r.at).toLocaleDateString(getLang())} · ${r.names.map((n, i) => `${i === r.seat ? '⭐ ' : ''}${esc(n)}`).join(' · ')}</p>${big}
    <div class="rpctl"><button class="btn sm ghost" data-act="rp-first">⏮</button><button class="btn sm ghost" data-act="rp-prev">◀</button><span>${Math.min(r.step + 1, total)} / ${total}</span><button class="btn sm ghost" data-act="rp-next">▶</button><button class="btn sm ghost" data-act="rp-last">⏭</button><button class="btn sm ${r.auto ? '' : 'ghost'}" data-act="rp-auto">${r.auto ? '⏸' : '⏵'} ${t('replay.auto')}</button></div>
    <div class="rplist">${lines}</div><div class="row center"><button class="btn ghost" data-act="rp-close">${t('shop.close')}</button></div></div></div>`;
}
function stopPatch() {
  const g = S.room?.game; if (!g || g.game !== 'stop' || g.phase !== 'write') return;
  document.querySelectorAll('[data-fill]').forEach((el) => { const v = g.filled?.[Number(el.dataset.fill)]; if (v != null) el.textContent = `${v}/${g.cats.length}`; });
}
let stopTimer = null;
const stopBtn = () => { const g = S.room?.game, b = document.querySelector('.st-go'); if (!g || !b || !S.stopDraft) return; const on = S.stopDraft.vals.every((v) => okWord(v, g.letter)) && g.stopper == null; b.disabled = !on; b.textContent = on ? '✋ ' + b.dataset.stop : b.dataset.fill; };
const stopSend = () => { clearTimeout(stopTimer); const g = S.room?.game; if (g?.game === 'stop' && g.phase === 'write' && S.stopDraft) send({ t: 'act', a: { t: 'fillall', a: S.stopDraft.vals } }); };
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'sellp') { const v = Math.round(parseFloat(String(el.value).replace(',', '.'))) || 0, n = document.getElementById('sellnet'); if (n) n.textContent = t('mk.sellFee', { v: eur(Math.round(v * (100 - Number(el.dataset.fee)) / 100)), f: el.dataset.fee }); return; } if (!el.classList?.contains('stin') || !S.stopDraft) return;
  S.stopDraft.vals[Number(el.dataset.i)] = el.value; el.closest('.st-row')?.classList.toggle('ok', okWord(el.value, S.room?.game?.letter ?? ''));
  stopBtn(); clearTimeout(stopTimer); stopTimer = setTimeout(stopSend, 250);
});
document.addEventListener('focusout', (e) => { if (e.target.classList?.contains('stin')) stopSend(); });
document.addEventListener('input', (e) => { IMP.onInput(e); });
document.addEventListener('keydown', (e) => { IMP.onKey(e); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.classList?.contains('stin')) return;
  e.preventDefault(); const all = [...document.querySelectorAll('.stin')], i = all.indexOf(e.target);
  if (i < all.length - 1) all[i + 1].focus(); else e.target.blur();
});
function render() {
  const ae = document.activeElement, keepImp = ae?.classList?.contains('imp-in') ? [ae.dataset.k, ae.selectionStart] : null, keep = ae?.classList?.contains('stin') ? [ae.dataset.i, ae.selectionStart] : null;
  try { renderInner(); } finally { if (keepImp) { const el = document.querySelector(`.imp-in[data-k="${keepImp[0]}"]`); if (el) { el.focus(); try { el.setSelectionRange(keepImp[1], keepImp[1]); } catch {} } } if (keep) { const el = document.querySelector(`.stin[data-i="${keep[0]}"]`); if (el) { el.focus(); try { el.setSelectionRange(keep[1], keep[1]); } catch {} } } }
}
function renderInner() {
  let body;
  if (location.hash === '#/empresas') { $app.classList.remove('in-room'); $app.innerHTML = bizView(S); return; }
  const pub = legalPage();
  if (pub) { $app.classList.remove('in-room'); $app.innerHTML = legalView(); return; }
  if (S.config && S.profile && !loggedIn()) {
    $app.classList.remove('in-room'); $app.innerHTML = landingView(S, { gameArt, gameLabel });
    if (S.scrollAuth) { S.scrollAuth = false; document.getElementById('auth')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return;
  }
  if (!S.config || !S.profile) body = `<div class="panel">${t('connecting')}</div>`;
  else if (S.room) body = roomView();
  else if (S.view === 'duelo' && S.config?.duelo !== false) body = dueloView(S) + swapModal(S);
  else if (S.view === 'imp-local') body = IMP.localView();
  else if (S.view === 'profile') body = profileView();
  else if (S.view === 'help') body = helpView();
  else if (S.view === 'shop') body = shopView(S, ctxUI());
  else if (S.view === 'club') body = clubView(S, ctxUI());
  else if (S.view === 'leagues') body = leaguesView(S, ctxUI());
  else if (S.view === 'admin' && S.profile.admin) body = adminView(S, { eur, esc, t, gameLabel });
  else body = lobbyView();
  { const q = S.profile?.eq ?? {}, d = document.documentElement.dataset; d.deck = q.deck ?? 'dk-blue'; d.table = q.table ?? 'tb-green'; d.pieces = q.pieces ?? 'pc-classic'; if (S.room?.room.theme) d.table = S.room.room.theme; }
  $app.classList.toggle('in-room', !!S.room);
  $app.innerHTML = header() + `<main class="${S.room ? 'inroom' : ''}">${body}</main>` + (S.room ? '' : footerHtml()) + (S.create && !S.room && S.config ? createView() : '') + (S.earn && !S.room ? earnView() : '') + (S.order && !S.room ? orderModal(S, { t, esc }) : '') + (S.friends && !S.room ? friendsModal() : '') + flView() + tradeView(S, prctx()) + prizeModal(S, prctx()) + pmView(S, sctx()) + teamView(S, sctx()) + finvView() + pubView() + replayView() + tutView(S, { esc, getLang, gameLabel, gameArt });
  if (S.boxOpen && !S.room) $app.insertAdjacentHTML('beforeend', boxModal(S, ctxUI()));
  if ((S.sell || S.mbuy || S.resModal) && !S.room) $app.insertAdjacentHTML('beforeend', marketModals(S, ctxUI()));
  const w = $app.querySelector('[data-wallet]');
  if (w && S.shown != null && S.shown !== S.balance) { countUp(w, S.shown, S.balance, fnum, 800); if (S.balance < S.shown) sfx.chip(); }
  S.shown = S.balance;
  syncChat(); animateDamas(); { const c = $app.querySelector('.rpl.cur'); if (c) { const L = c.parentElement; L.scrollTop = c.offsetTop - L.clientHeight / 2; } }
  $app.querySelectorAll('[data-anim]').forEach((el) => {
    const to = Number(el.dataset.anim);
    countUp(el, 0, to, (c) => (c > 0 ? '+' : c < 0 ? '−' : '') + eur(Math.abs(c)), 1100);
  });
  tick();
}

function tick() {
  const now = Date.now();
  document.querySelectorAll('[data-adend]').forEach((el) => {
    const left = Math.max(0, el.dataset.adend - now), btn = document.querySelector('[data-act=adclaim]');
    el.style.width = (100 - (left / el.dataset.adtotal) * 100) + '%';
    const tx = document.querySelector('[data-adtxt]');
    if (btn && tx) { btn.disabled = left > 0; tx.textContent = left > 0 ? tx.dataset.adwait.replace('§', Math.ceil(left / 1000)) : tx.dataset.adtxt; }
  });
  document.querySelectorAll('[data-cd]').forEach((el) => (el.textContent = Math.max(0, Math.ceil((el.dataset.cd - now) / 1000))));
  document.querySelectorAll('[data-dl]').forEach((el) => (el.style.width = Math.max(0, Math.min(100, ((el.dataset.dl - now) / el.dataset.total) * 100)) + '%'));
  document.querySelectorAll('[data-ring]').forEach((el) => el.style.setProperty('--p', Math.max(0, Math.min(100, ((el.dataset.ring - now) / el.dataset.total) * 100)).toFixed(1)));
}
setInterval(tick, 200);

/* ---------- eventos ---------- */
$app.addEventListener('click', (e) => {
  if (S.menu && !e.target.closest('.usermenu, [data-act=usermenu]')) { S.menu = false; render(); }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a === 'sound') { setMuted(!isMuted()); if (!isMuted()) sfx.chip(); render(); return; }
  if (a.startsWith('imp-') && IMP.click(a, el)) return;
  if (a === 'join') { sfx.chip(); send({ t: 'join', roomId: el.dataset.id }); }
  else if (a === 'leave') { setImmersive(false); send({ t: 'leave' }); }
  else if (a === 'fs') setImmersive(!S.immersive);
  else if (a === 'clubpay') { el.disabled = true; send({ t: 'clubpay', plan: S.clubPlan === 'month' ? 'month' : 'year' }); }
  else if (a === 'clubportal') send({ t: 'clubportal' });
  else if (a === 'adm-backup') send({ t: 'admin:backup' });
  else if (a === 'adm-errclear') send({ t: 'admin:errclear' });
  else if (a === 'gfilter') { S.gfilter = el.dataset.g; render(); window.scrollTo(0, 0); }
  else if (a === 'packbuy') { el.disabled = true; send({ t: 'packbuy', id: el.dataset.id }); }
  else if (a === 'giftbuy') { el.disabled = true; send({ t: 'giftbuy', g: el.dataset.g }); }
  else if (a === 'giftcopy') { navigator.clipboard?.writeText(el.dataset.code).then(() => toast(t('gift.copied'), true)).catch(() => {}); }
  else if (a === 'pubp') { send({ t: 'pubprofile', uid: el.dataset.u }); }
  else if (a === 'pubclose') { if (e.target.closest('[data-stop]') && !el.dataset.btn) return; S.pub = null; render(); }
  else if (a === 'replay') send({ t: 'replay', i: Number(el.dataset.i), p: el.dataset.p ? 1 : 0 });
  else if (a === 'rp-close') { rpStop(); S.replay = null; render(); }
  else if (a === 'rp-go') { rpStop(); S.replay.step = Number(el.dataset.n); render(); }
  else if (a === 'rp-first') { rpStop(); S.replay.step = 0; render(); }
  else if (a === 'rp-last') { rpStop(); S.replay.step = S.replay.moves.length - 1; render(); }
  else if (a === 'rp-prev') { rpStop(); S.replay.step = Math.max(0, S.replay.step - 1); render(); }
  else if (a === 'rp-next') { rpStop(); S.replay.step = Math.min(S.replay.moves.length - 1, S.replay.step + 1); render(); }
  else if (a === 'rp-auto') { const r = S.replay; if (r.auto) { rpStop(); } else { r.auto = true; if (r.step >= r.moves.length - 1) r.step = 0; rpTimer = setInterval(() => { if (!S.replay || S.replay.step >= S.replay.moves.length - 1) { rpStop(); } else { S.replay.step++; sfx.card(); } render(); }, 900); } render(); }
  else if (a === 'install') { const ev = S.installEv; S.installEv = null; ev?.prompt(); render(); }
  else if (a === 'iosinst') { toast(t('install.ios'), true); }
  else if (a === 'botlevel') { S.botLevel = el.dataset.l; storage.set('arena_level', S.botLevel); render(); }
  else if (a === 'stopgo') { clearTimeout(stopTimer); const g = S.room?.game; if (g?.game === 'stop' && S.stopDraft) send({ t: 'act', a: { t: 'stop', a: S.stopDraft.vals } }); }
  else if (a === 'stopflag') { send({ t: 'act', a: { t: 'contest', seat: Number(el.dataset.s), cat: Number(el.dataset.c) } }); }
  else if (a === 'tut') tutOpen(el.dataset.g, false);
  else if (a === 'tut-next') { if (S.tut) { S.tut.step++; render(); } }
  else if (a === 'tut-prev') { if (S.tut) { S.tut.step = Math.max(0, S.tut.step - 1); render(); } }
  else if (a === 'tut-close') { if (el.classList.contains('overlay') && e.target.closest('[data-stop]')) return; tutClose(); }
  else if (a === 'practice') { if (!tutSeen().includes(el.dataset.g)) tutOpen(el.dataset.g, true); sfx.chip(); send({ t: 'practice', game: el.dataset.g, level: botLevel() }); }
  else if (a === 'authmode') { e.preventDefault(); S.acctMode = el.dataset.m; if (el.dataset.go) S.scrollAuth = true; render(); }
  else if (a === 'avemoji') { S.avDraft = { ...(S.avDraft || S.profile.av || { c: 0 }), e: el.dataset.e || null }; render(); }
  else if (a === 'avcolor') { S.avDraft = { ...(S.avDraft || S.profile.av || { e: null }), c: Number(el.dataset.c) }; render(); }
  else if (adminClick(S, el, send, render, confirm, t)) { /* tratado */ }
  else if (a === 'play') {
    if (Date.now() - (window.__noClick || 0) < 400) return;
    const c = el.dataset.card;
    if (matchMedia('(pointer: coarse)').matches && S.sel !== c) { // no telemovel: 1.º toque levanta a carta, 2.º toque joga
      S.sel = c; sfx.card();
      $app.querySelectorAll('.hand-card.sel').forEach((x) => x.classList.remove('sel'));
      el.classList.add('sel'); return;
    }
    S.sel = null; el.classList.add('sent'); send({ t: 'act', a: { t: 'play', card: c } });
  }
  else if (a === 'dplay') {
    const id = el.dataset.tile, ms = S.room?.game?.moves?.filter((m) => m.tile === id) ?? [];
    if (ms.length === 1) { S.dsel = null; sfx.card(); send({ t: 'act', a: { t: 'play', tile: id, end: ms[0].end } }); }
    else if (ms.length > 1) { const [l, r] = S.room.game.ends; if (l === r) { S.dsel = null; sfx.card(); send({ t: 'act', a: { t: 'play', tile: id, end: 'R' } }); } else { S.dsel = id; render(); } }
  }
  else if (a === 'dend') { const id = S.dsel; S.dsel = null; sfx.card(); send({ t: 'act', a: { t: 'play', tile: id, end: el.dataset.end } }); }
  else if (a === 'gcell') { sfx.card(); send({ t: 'act', a: { t: 'place', i: Number(el.dataset.i) } }); }
  else if (a === 'mcell') {
    const g = S.room?.game, i = Number(el.dataset.i), mv = g?.moves ?? []; if (!g) return;
    if (mv.some((m) => m.t === 'remove' && m.at === i)) { S.msel = null; sfx.card(); send({ t: 'act', a: { t: 'remove', at: i } }); }
    else if (mv.some((m) => m.t === 'place' && m.to === i)) { sfx.card(); send({ t: 'act', a: { t: 'place', to: i } }); }
    else if (S.msel != null && mv.some((m) => m.t === 'move' && m.from === S.msel && m.to === i)) { const f = S.msel; S.msel = null; sfx.card(); send({ t: 'act', a: { t: 'move', from: f, to: i } }); }
    else if (mv.some((m) => m.t === 'move' && m.from === i)) { S.msel = i; sfx.card(); render(); }
    else if (S.msel != null) { S.msel = null; render(); }
  }
  else if (a === 'dcell') {
    const i = Number(el.dataset.i), g = S.room?.game, mv = g?.moves ?? [];
    const to = S.dsel != null ? mv.find((m) => m.from === S.dsel && m.to === i) : null;
    if (to) { S.dsel = null; sfx.card(); send({ t: 'act', a: { t: 'move', from: to.from, to: to.to } }); }
    else if (mv.some((m) => m.from === i)) { S.dsel = i; sfx.card(); render(); }
    else if (S.dsel != null) { S.dsel = null; render(); }
  }
  else if (a === 'shoptab') { S.shopTab = el.dataset.s; render(); }
  else if (a === 'shoptry') { S.try = el.dataset.id; sfx.chip(); render(); }
  else if (a === 'passclaim') { sfx.chip(); send({ t: 'passclaim', lane: el.dataset.lane, lv: Number(el.dataset.lv) }); }
  else if (a === 'colclaim') { sfx.chip(); send({ t: 'colclaim', id: el.dataset.id }); }
  else if (a === 'scopen') { S.scpick = !S.scpick; if (!S.shop) send({ t: 'shop' }); render(); }
  else if (a === 'scset') { const cur = S.profile?.showcase ?? [], id = el.dataset.id; const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-3); send({ t: 'showcase', ids: next }); }
  else if (a === 'shoptry-close') { S.try = null; render(); }
  else if (a === 'shoptryfx') { confetti(2200, el.dataset.id); }
  else if (a === 'shopbuy') { sfx.chip(); send({ t: 'buy', id: el.dataset.id }); }
  else if (a === 'shopuse') { const id = el.dataset.id || null, slot = el.dataset.slot; sfx.card(); if (slot === 'avatar') { const it = S.shop?.items.find((x) => x.id === id); send({ t: 'avatar', e: it?.emoji ?? null, c: S.profile?.av?.c ?? 0 }); } else send({ t: 'equip', slot, id }); }
  else if (a === 'clubplan') { S.clubPlan = el.dataset.plan; render(); }
  else if (a === 'clubjoin') { sfx.win(); send({ t: 'club', plan: S.clubPlan === 'month' ? 'month' : 'year' }); }
  else if (a === 'boxopen') { const k = el.dataset.tier; if (!S.boxes || S.boxes.n[k] < 1 || S.boxOpenBusy) return; S.boxOpen = { tier: k, stage: 'shake', res: null, t0: Date.now() }; sfx.chip(); send({ t: 'openbox', tier: k }); render(); }
  else if (a === 'boxequip') { const slot = el.dataset.slot, id = el.dataset.id; sfx.card(); if (S.boxOpen) S.boxOpen.eq = true; if (slot === 'avatar') { const it = S.shop?.items.find((x) => x.id === id); send({ t: 'avatar', e: it?.emoji ?? null, c: S.profile?.av?.c ?? 0 }); } else send({ t: 'equip', slot, id }); }
  else if (a === 'boxskip') { if (S.boxOpen) { S.boxOpen.t1 = performance.now() - BOX_DUR; boxFinish(); } }
  else if (a === 'invslot') { S.invSlot = el.dataset.k; render(); }
  else if (a === 'invrar') { S.invRar = el.dataset.k; render(); }
  else if (a === 'mkslot') { S.mkSlot = el.dataset.k; render(); }
  else if (a === 'mkrar') { S.mkRar = el.dataset.k; render(); }
  else if (a === 'mksort') { S.mkSort = el.dataset.k; render(); }
  else if (a === 'sellopen') { S.sell = el.dataset.id; if (!S.market) send({ t: 'market' }); sfx.chip(); render(); }
  else if (a === 'sellclose') { S.sell = null; render(); }
  else if (a === 'sellgo') { const v = parseFloat(String(document.getElementById('sellp')?.value ?? '').replace(',', '.')); send({ t: 'mlist', item: el.dataset.id, price: Math.round(v), boost: !!document.getElementById('sellboost')?.checked }); }
  else if (a === 'mbuyopen') { S.mbuy = el.dataset.id; sfx.chip(); render(); }
  else if (a === 'mbuyclose') { S.mbuy = null; render(); }
  else if (a === 'mbuy') send({ t: 'mbuy', id: el.dataset.id });
  else if (a === 'mcancel') send({ t: 'mcancel', id: el.dataset.id });
  else if (a === 'contractgo') send({ t: 'contract', r: el.dataset.r });
  else if (a === 'resclose') { S.resModal = null; render(); }
  else if (a === 'boxclose') { clearTimeout(S.boxOpen?.timer); S.boxOpen = null; render(); }
  else if (a === 'shopmode') { S.shopMode = el.dataset.m; if (S.shopMode === 'box') { send({ t: 'boxes' }); send({ t: 'shop' }); } if (S.shopMode === 'inv' || S.shopMode === 'mkt') { send({ t: 'market' }); send({ t: 'shop' }); } if (S.shopMode === 'merch' || S.shopMode === 'mis') { send({ t: 'wallet' }); send({ t: 'merch' }); } if (S.shopMode === 'pass' || S.shopMode === 'col') send({ t: 'pass' }); if (S.shopMode === 'packs') send({ t: 'packs' }); render(); }
  else if (a === 'fr-open') { S.friends = { games: [FR_GAMES.includes(el.dataset.g) ? el.dataset.g : 'sueca'], target: 1, mode: 'duo', seats: 5, impostors: 1, hints: true, talk: 90 }; render(); }
  else if (a === 'fr-imp-seats') { S.friends.seats = Number(el.dataset.n); S.friends.impostors = Math.min(S.friends.impostors ?? 1, impKMax(S.friends.seats)); sfx.chip(); render(); }
  else if (a === 'fr-imp-k') { S.friends.impostors = Number(el.dataset.n); sfx.chip(); render(); }
  else if (a === 'fr-imp-talk') { S.friends.talk = Number(el.dataset.n); sfx.chip(); render(); }
  else if (a === 'fr-imp-hints') { S.friends.hints = S.friends.hints === false; sfx.chip(); render(); }
  else if (a === 'fr-ren') { S.friends.renounce = !S.friends.renounce; sfx.chip(); render(); }
  else if (a === 'ren-open') { S.ren = true; render(); }
  else if (a === 'ren-close') { S.ren = false; render(); }
  else if (a === 'ren-acc') { S.ren = false; sfx.chip(); send({ t: 'act', a: { t: 'accuse', seat: Number(el.dataset.s) } }); render(); }
  else if (a === 'fr-close') { S.friends = null; render(); }
  else if (a === 'fr-game') { S.friends.games.push(el.dataset.g); sfx.chip(); render(); }
  else if (a === 'fr-del') { S.friends.games.splice(Number(el.dataset.i), 1); render(); }
  else if (a === 'fr-target') { S.friends.target = Number(el.dataset.n); sfx.chip(); render(); }
  else if (a === 'fr-target-x') { const n = Math.floor(Number(prompt(t('fr.target.ask'), String(S.friends.target)))); if (n >= 1 && n <= 20) { S.friends.target = n; render(); } }
  else if (a === 'fr-mode') { S.friends.mode = el.dataset.m; sfx.chip(); render(); }
  else if (a === 'fr-go') { if (!S.friends.games.length) return; send({ t: 'friends', games: S.friends.games, target: S.friends.target, mode: S.friends.mode, renounce: !!S.friends.renounce, level: botLevel(), seats: S.friends.seats, impostors: S.friends.impostors, hints: S.friends.hints, talk: S.friends.talk }); S.friends = null; sfx.chip(); }
  else if (a === 'sit') { sfx.card(); send({ t: 'sit', seat: Number(el.dataset.seat) }); }
  else if (a === 'fstart') send({ t: 'fstart' });
  else if (a === 'fr-share') { navigator.share({ title: 'Arena', text: t('fr.share.txt', { c: el.dataset.code }), url: location.origin }).catch(() => {}); }
  else if (a === 'merchcat') { S.merchCat = el.dataset.c; render(); }
  else if (a === 'merchbuy') { S.order = el.dataset.id; sfx.chip(); render(); }
  else if (a === 'order-close') { S.order = null; render(); }
  else if (a === 'daily') send({ t: 'daily' });
  else if (a === 'monthly') send({ t: 'monthly' });
  else if (a === 'mission') send({ t: 'mission', id: el.dataset.id });
  else if (a === 'ljoin') { sfx.chip(); send({ t: 'leagueJoin', id: el.dataset.id }); }
  else if (a === 'dpass') send({ t: 'act', a: { t: 'pass' } });
  else if (a === 'bid') { sfx.chip(); send({ t: 'act', a: { t: 'bid', n: Number(el.dataset.n) } }); }
  else if (a === 'earn') { S.earn = true; S.adCur = null; S.menu = false; send({ t: 'profile' }); render(); }
  else if (a === 'earn-close') { S.earn = false; S.adCur = null; render(); }
  else if (a === 'adstart') send({ t: 'adstart' });
  else if (a === 'adclaim') send({ t: 'adclaim' });
  else if (a === 'usermenu') { S.menu = !S.menu; render(); }
  else if (a === 'dl-level') { dlSetLevel(el.dataset.l); render(); }
  else if (a === 'dl-swap') { swapPrompt(S, el.dataset.c, render); }
  else if (a === 'dl-queue') { send({ t: 'dq', deck: dlDeck() }); }
  else if (a === 'dl-qx') { send({ t: 'dqx' }); S.dq = null; render(); }
  else if (a === 'dl-botnow') { send({ t: 'dqx' }); S.dq = null; render(); dlPlay(); }
  else if (a === 'fl-open') { S.menu = false; S.flOpen = true; S.fsr = null; S.flq = ''; send({ t: 'fl' }); render(); clearInterval(S.flT); S.flT = setInterval(() => S.flOpen ? send({ t: 'fl' }) : clearInterval(S.flT), 20000); }
  else if (a === 'fl-close') { if (e.target.closest('[data-stop]') && !el.dataset.btn) return; S.flOpen = false; render(); }
  else if (a === 'fl-search') { const v = (document.getElementById('flq')?.value || '').trim(); S.flq = v; if (v.length >= 2) send({ t: 'fsearch', q: v }); else toast(t('err.E_SHORT')); }
  else if (a === 'fl-add') { send({ t: 'fadd', uid: el.dataset.u }); if (S.fsr) { const r = S.fsr.res.find((c) => c.id === el.dataset.u); if (r) r.rel = r.rel === 'in' ? 'friend' : 'out'; const box = document.getElementById('flres'); if (box) box.innerHTML = flResHtml(); } }
  else if (a === 'pub-add') { send({ t: 'fadd', uid: el.dataset.u }); if (S.pub) S.pub.rel = 'out'; render(); }
  else if (a === 'pub-acc') { send({ t: 'facc', uid: el.dataset.u }); if (S.pub) S.pub.rel = 'friend'; render(); }
  else if (a === 'pz-ok') { send({ t: 'prizeseen' }); if (S.profile) S.profile.prizes = []; render(); }
  else if (a === 'tr-open') { S.trOpen = true; S.trc = el.dataset.u ? { uid: el.dataset.u, name: el.dataset.n ?? '', give: [], want: [] } : null; S.trp = null; S.trpErr = null; if (!S.shop) send({ t: 'shop' }); send({ t: 'trview' }); if (el.dataset.u) send({ t: 'trpeek', uid: el.dataset.u }); render(); }
  else if (a === 'tr-close') { S.trOpen = false; S.trc = null; render(); }
  else if (a === 'tr-tg') { const c = S.trc; if (c) { const list = el.dataset.side === 'give' ? c.give : c.want, id = el.dataset.id, n = list.filter((x) => x === id).length, max = el.dataset.side === 'give' ? (S.trp?.mine.find((i) => i.id === id)?.n ?? 1) : 1; if (n >= max) { for (let i = list.length - 1; i >= 0; i--) if (list[i] === id) list.splice(i, 1); } else if (list.length < (S.tr?.max ?? 5)) list.push(id); render(); } }
  else if (a === 'tr-send') { const c = S.trc; if (c && c.give.length && c.want.length) { send({ t: 'trnew', to: c.uid, give: c.give, want: c.want }); S.trc = null; toast(t('tr.sent'), true); } render(); }
  else if (a === 'tr-acc') send({ t: 'tracc', id: el.dataset.id });
  else if (a === 'tr-dec') send({ t: 'trdec', id: el.dataset.id });
  else if (a === 'pm-open') { S.pm = { uid: el.dataset.u, name: el.dataset.n ?? '', msgs: [], on: false }; const c = S.fl?.friends?.find((x) => x.id === el.dataset.u); if (c) c.un = 0; send({ t: 'pmopen', uid: el.dataset.u }); render(); }
  else if (a === 'pm-close') { if (e.target.closest('[data-stop]') && !el.dataset.btn) return; S.pm = null; render(); }
  else if (a === 'pm-send') { const i = document.getElementById('pmSay'); const v = i?.value.trim(); if (v && S.pm) { send({ t: 'pmsend', uid: S.pm.uid, text: v }); i.value = ''; i.focus(); } }
  else if (a === 'pm-report') { const l = [...(S.pm?.msgs ?? [])].reverse().find((x) => !x.f); send({ t: 'report', uid: S.pm?.uid, name: S.pm?.name, text: l?.x ?? '(chat)' }); toast(t('pm.reported'), true); }
  else if (a === 'tm-open') { S.menu = false; S.teamOpen = true; S.team = null; S.tl = null; S.tmTab = 'chat'; send({ t: 'team' }); send({ t: 'teams' }); if (!S.fl) send({ t: 'fl' }); render(); }
  else if (a === 'tm-close') { if (e.target.closest('[data-stop]') && !el.dataset.btn) return; S.teamOpen = false; render(); }
  else if (a === 'tm-tab') { S.tmTab = el.dataset.v; if (S.tmTab === 'invite') send({ t: 'fl' }); renderKeep(); if (S.tmTab === 'chat') { const l = document.getElementById('tmlog'); if (l) l.scrollTop = l.scrollHeight; } }
  else if (a === 'tm-create') { send({ t: 'tcreate', name: document.getElementById('tmName')?.value, tag: document.getElementById('tmTag')?.value, desc: document.getElementById('tmDesc')?.value, open: !!document.getElementById('tmOpen')?.checked }); }
  else if (a === 'tm-join') { send({ t: 'tjoin', id: el.dataset.id }); }
  else if (a === 'tm-leave') { if (confirm(t('tm.leaveq'))) send({ t: 'tleave' }); }
  else if (a === 'tm-disband') { if (confirm(t('tm.disbandq'))) send({ t: 'tdisband' }); }
  else if (a === 'tm-kick') { if (confirm(t('tm.kickq', { n: el.dataset.n }))) send({ t: 'tkick', uid: el.dataset.u }); }
  else if (a === 'tm-xfer') { if (confirm(t('tm.xferq', { n: el.dataset.n }))) send({ t: 'txfer', uid: el.dataset.u }); }
  else if (a === 'tm-inv') { send({ t: 'tinvite', uid: el.dataset.u }); toast(t('tm.invsent', { n: el.dataset.n }), true); }
  else if (a === 'tm-save') { send({ t: 'tedit', desc: document.getElementById('tmDesc')?.value, open: !!document.getElementById('tmOpen')?.checked }); toast('✓', true); }
  else if (a === 'tm-say') { const i = document.getElementById('tmSay'); const v = i?.value.trim(); if (v) { send({ t: 'tsay', text: v }); i.value = ''; i.focus(); } }
  else if (a === 'pv-inv') { send({ t: 'fpriv', inv: el.dataset.v }); }
  else if (a === 'pv-search') { send({ t: 'fpriv', hide: !el.checked }); }
  else if (a === 'pinv-all') { S.pubAll = !S.pubAll; render(); }
  else if (a === 'fl-block') { if (confirm(t('fl.blockq', { n: el.dataset.n }))) { send({ t: 'fblock', uid: el.dataset.u }); if (S.pub) { S.pub.rel = 'none'; S.pub.blocked = true; } render(); } }
  else if (a === 'fl-unblock') { send({ t: 'funblock', uid: el.dataset.u }); if (S.pub) S.pub.blocked = false; render(); }
  else if (a === 'fl-acc') { send({ t: 'facc', uid: el.dataset.u }); }
  else if (a === 'fl-rem') { if (!el.dataset.n || confirm(t('fl.remq', { n: el.dataset.n }))) send({ t: 'frem', uid: el.dataset.u }); }
  else if (a === 'fl-hide') { send({ t: 'fhide', on: !el.checked }); }
  else if (a === 'fl-duelo') { const u = el.dataset.u; S.flOpen = false; S.pub = null; S.view = 'duelo'; if (S.dwait) send({ t: 'finv', uid: u, kind: 'duelo' }); else { S.dinv = [u]; send({ t: 'dmk', deck: dlDeck() }); } toast(t('fl.invsent', { n: S.fl?.friends.find((c) => c.id === u)?.name ?? '' }), true); render(); }
  else if (a === 'fl-mesa') { send({ t: 'finv', uid: el.dataset.u, kind: 'mesa' }); toast(t('fl.invsent', { n: S.fl?.friends.find((c) => c.id === el.dataset.u)?.name ?? '' }), true); }
  else if (a === 'fl-invok') { const v = S.finv; S.finv = null; if (v.kind === 'team') { send({ t: 'tjoin', id: v.code }); S.teamOpen = true; S.team = null; send({ t: 'team' }); render(); return; } if (v.kind === 'duelo') { S.view = 'duelo'; send({ t: 'dcode', code: v.code, deck: dlDeck() }); } else send({ t: 'code', code: v.code }); render(); }
  else if (a === 'fl-invno') { S.finv = null; render(); }
  else if (a === 'dl-mkroom') { send({ t: 'dmk', deck: dlDeck() }); }
  else if (a === 'dl-wx') { send({ t: 'dleave' }); S.dwait = null; render(); }
  else if (a === 'dl-joincode') { const v = (document.getElementById('dlCode')?.value || '').trim().toUpperCase(); if (v) send({ t: 'dcode', code: v, deck: dlDeck() }); }
  else if (a === 'dl-copy') { try { navigator.clipboard.writeText(el.dataset.c); toast('✓', true); } catch { /* sem area de transferencia */ } }
  else if (a === 'dl-info') { S.dlInfo = el.dataset.c; render(); }
  else if (a === 'dl-infox') { if (e.target === el) { S.dlInfo = null; render(); } }
  else if (a === 'dl-swapx') { if (e.target === el) { S.dlSwap = null; render(); } }
  else if (a === 'dl-swapdo') { doSwap(S.dlSwap, el.dataset.c); S.dlSwap = null; sfx.chip(); render(); }
  else if (a === 'dl-play') { dlPlay(); }
  else if (a === 'cr-open') { S.create = newCreate(); if (S.profile?.club?.active) send({ t: 'shop' }); render(); }
  else if (a === 'cr-close') { S.create = null; render(); }
  else if (a === 'cr-add') { if (S.create.games.length < 4) S.create.games.push(el.dataset.g); sfx.chip(); render(); }
  else if (a === 'cr-rm') { S.create.games.splice(Number(el.dataset.i), 1); render(); }
  else if (a === 'cr-go') {
    const c = S.create, cards = c.games.some((g) => g !== 'bingo');
    send({ t: 'create', cfg: { name: c.name, games: c.games, fee: c.fee, seats: cards ? 4 : c.seats, payout: c.games.length > 1 ? c.payout : 'winner', private: c.private, theme: c.theme || undefined, chat: c.chat, prizes: (c.pzbox || c.pzitem) ? [{ ...(c.pzbox ? { box: { tier: c.pzbox, n: 1 } } : {}), ...(c.pzitem ? { item: c.pzitem } : {}) }] : undefined } });
    S.create = null; sfx.chip();
  }
  else if (a === 'copy') { navigator.clipboard?.writeText(el.dataset.code).then(() => toast(t('code.copied'), true), () => toast(el.dataset.code, true)); }
  else if (a === 'nav') { e.preventDefault(); S.menu = false; S.view = el.dataset.v; if (S.view === 'profile') { send({ t: 'profile' }); send({ t: 'shop' }); } if (S.view === 'duelo' && loggedIn()) send({ t: 'duelo' }); if (S.view === 'shop' || S.view === 'club') { send({ t: 'boxes' }); send({ t: 'shop' }); send({ t: 'wallet' }); send({ t: 'merch' }); send({ t: 'pass' }); send({ t: 'packs' }); } if (S.view === 'leagues') send({ t: 'leagues' }); if (S.view === 'admin') send({ t: 'admin:overview' }); render(); }
  else if (a === 'goprofile') { S.view = 'profile'; send({ t: 'profile' }); render(); }
  else if (a === 'logout') {
    if (confirm(t('acct.logout.confirm'))) { storage.set('arena_token', ''); storage.set('arena_name', ''); S.profile = null; S.room = null; S.shown = null; S.ws?.close(); }
  }
  else if (a === 'refill') { sfx.win(); send({ t: 'refill' }); }
  else if (a === 'bonus') { sfx.win(); send({ t: 'bonus' }); }
  else if (a === 'lasttrick') { S.showLast = !S.showLast; render(); }
  else if (a === 'again') { S.room = null; S.lastKey = ''; S.showLast = false; send({ t: 'again' }); render(); }
  else if (a === 'verify') { const pr = S.room?.result?.proof; if (pr) runVerify('res', pr, S.commits[S.room.room.id]); }
  else if (a === 'hverify') send({ t: 'proof', i: Number(el.dataset.i) });
  else if (a === 'back') { S.room = null; S.lastKey = ''; render(); }
  else if (a === 'house') send({ t: 'house' });
  else if (a === 'rename') { const n = prompt(t('rename.prompt'), S.user?.name || ''); if (n) send({ t: 'name', name: n }); }
});
$app.addEventListener('input', (e) => { if (S.create && e.target.matches('[data-cr=name]')) S.create.name = e.target.value; });
$app.addEventListener('submit', (e) => {
  const f = e.target.dataset?.form;
  if (f === 'acct-register' || f === 'acct-login') {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (f === 'acct-login' && S.profile?.played > 0 && !S.profile.email && !confirm(t('acct.login.warn'))) return;
    send(f === 'acct-login' ? { t: 'login', email: fd.get('email'), password: fd.get('password') } : { t: 'register', email: fd.get('email'), password: fd.get('password'), name: fd.get('name'), consent: fd.get('terms') === 'on', age: fd.get('age') === 'on' });
    return;
  }
  if (f === 'profile') {
    e.preventDefault(); const fd = new FormData(e.target), d = S.avDraft || S.profile.av || { e: null, c: 0 };
    send({ t: 'name', name: fd.get('name') }); send({ t: 'avatar', e: d.e ?? null, c: d.c ?? 0 }); S.avDraft = null; S.pn = null; toast(t('pe.saved'), true); return;
  }
  if (f === 'password') { e.preventDefault(); const fd = new FormData(e.target); send({ t: 'password', old: fd.get('old'), new: fd.get('new') }); e.target.reset(); return; }
  if (f === 'deleteacct') { e.preventDefault(); if (confirm(t('pe.del.confirm'))) send({ t: 'deleteacct', password: new FormData(e.target).get('password') }); return; }
  if (f === 'order') { e.preventDefault(); const fd = new FormData(e.target); send({ t: 'order', id: fd.get('id'), addr: Object.fromEntries(['name', 'line', 'zip', 'city', 'country', 'phone'].map((k) => [k, fd.get(k)])) }); return; }
  if (f === 'redeem') { e.preventDefault(); const c = new FormData(e.target).get('code'); if (String(c).trim()) send({ t: 'redeem', code: c }); e.target.reset(); return; }
  if (f === 'lead') { e.preventDefault(); const fd = new FormData(e.target); S.leadSent = false; send({ t: 'lead', ...Object.fromEntries(['name', 'company', 'email', 'phone', 'kind', 'people', 'msg', 'website'].map((k) => [k, fd.get(k)])) }); return; }
  if (f === 'support') { e.preventDefault(); S.supported = false; send({ t: 'support', text: new FormData(e.target).get('text') }); e.target.reset(); return; }
  if (adminSubmit(S, e, send)) return;
  if (!e.target.matches('[data-form=code]')) return;
  e.preventDefault();
  const code = new FormData(e.target).get('code');
  if (code) send({ t: 'code', code });
});
$app.addEventListener('change', (e) => {
  const k = e.target.dataset?.cr;
  if (S.create && k && k !== 'name') {
    S.create[k] = k === 'private' ? e.target.checked : ['payout', 'theme', 'chat', 'pzbox', 'pzitem'].includes(k) ? e.target.value : Number(e.target.value);
    render(); return;
  }
  if (e.target.dataset?.pf) {
    const v = e.target.value;
    if (e.target.dataset.pf === 'limit') send({ t: 'limit', v: v === '' ? null : Number(v) });
    else if (v && confirm(t('pause.confirm'))) send({ t: 'pause', h: Number(v) });
    else render();
    return;
  }
  if (e.target.matches('[data-lang]')) { setLang(e.target.value); document.title = 'Arena · ' + t('lp.eyebrow'); render(); }
});

initChat({ S, send, t, esc, toast });
/* PWA: instalar como app + service worker; erros do browser vao para o registo do admin */
function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
function isStandalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEv = e; render(); });
window.addEventListener('appinstalled', () => { S.installEv = null; render(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('/sw.js').catch(() => {});
const reportErr = (msg, stack, src) => { try { send({ t: 'clienterr', msg: String(msg ?? '').slice(0, 300), stack: String(stack ?? '').slice(0, 500), src: String(src ?? '').slice(0, 120) }); } catch { /* sem ligacao */ } };
window.addEventListener('error', (e) => reportErr(e.message, e.error?.stack, `${(e.filename || '').split('/').pop()}:${e.lineno}`));
window.addEventListener('unhandledrejection', (e) => reportErr(e.reason?.message ?? e.reason, e.reason?.stack, 'promise'));
document.title = 'Arena · ' + t('lp.eyebrow');
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
let tmDeb = null;
document.addEventListener('input', (e) => { if (e.target?.id !== 'tmq') return; clearTimeout(tmDeb); const v = e.target.value.trim(); tmDeb = setTimeout(() => send({ t: 'teams', q: v }), 350); });
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const id = e.target?.id; if (id === 'pmSay') document.querySelector('[data-act=pm-send]')?.click(); else if (id === 'tmSay') document.querySelector('[data-act=tm-say]')?.click(); });
let flDeb = null;
document.addEventListener('input', (e) => { if (e.target?.id !== 'flq') return; clearTimeout(flDeb); const v = e.target.value.trim(); S.flq = v; if (v.length < 2) { S.fsr = null; const b = document.getElementById('flres'); if (b) b.innerHTML = flResHtml(); return; } flDeb = setTimeout(() => send({ t: 'fsearch', q: v }), 450); });
document.addEventListener('keydown', (e) => { if (e.target?.id === 'flq' && e.key === 'Enter') { clearTimeout(flDeb); const v = e.target.value.trim(); if (v.length >= 2) send({ t: 'fsearch', q: v }); } });
connect();
window.__arena = S;
