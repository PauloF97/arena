import { boxTab } from './box-ui.js';
import { invTab, marketTab } from './market-ui.js';
import { missionsView, merchView, benefits, statsPanel, supportBox } from './club-ui.js';
// Loja, Clube e Ligas (ecras). So aparencia: nada aqui da saldo, premios ou vantagem nos jogos.
const SLOTS = ['frame', 'avatar', 'deck', 'table', 'pieces', 'title', 'win', 'fx', 'emote'];
const SLOT_ICON = { frame: '🖼', avatar: '🙂', deck: '🂠', table: '🟩', pieces: '⛀', title: '🏅', win: '🎆', fx: '✨', emote: '💬' };
const WIN_E = { 'wn-meteor': '☄️', 'wn-fireworks': '🎆', 'wn-cosmos': '🪐', 'wn-jackpot': '💰', 'wn-season': '🏆', 'wn-hearts': '💖', 'wn-stars': '⭐', 'wn-snow': '❄️', 'wn-gold': '🪙', 'wn-fire': '🔥', 'wn-neon': '🌈', 'wn-royal': '👑' };
const FX_E = { 'fx-comet': '☄️', 'fx-bolt': '⚡', 'fx-dragon': '🐉', 'fx-season': '🏆', 'fx-smoke': '💨', 'fx-hearts': '💖', 'fx-spark': '✨', 'fx-gold': '🪙', 'fx-neon': '⚡', 'fx-flame': '🔥' };
const RAR = ['com', 'rar', 'epi', 'len', 'myt'];

const frEx = (id) => (id === 'fr-sovereign' ? '<i class="mr r1"></i><i class="mr r2"></i>' : '');
const name = (it, lang) => it.n[lang] ?? it.n.pt;
const dsc = (it, lang) => it.d[lang] ?? it.d.pt;
import { fichas } from './i18n.js';
const price = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';       // dinheiro real
const fp = (c) => fichas(c);                                                  // fichas (saldo de jogo)

export function preview(it, lang = 'pt') {
  if (it.type === 'frame') return `<span class="av lg fr-${it.id.slice(3)}" style="--h:210">🙂${frEx(it.id)}</span>`;
  if (it.type === 'avatar') return `<span class="av lg" style="--h:210">${it.emoji}</span>`;
  if (it.type === 'deck') return `<span class="pv-deck" data-d="${it.id}"></span>`;
  if (it.type === 'table') return `<span class="pv-felt" data-t="${it.id}"></span>`;
  if (it.type === 'title') return `<span class="ttl ${it.id}">${name(it, lang)}</span>`;
  if (it.type === 'win') return `<span class="sbig">${WIN_E[it.id] ?? '🎉'}</span>`;
  if (it.type === 'fx') return `<span class="sbig">${FX_E[it.id] ?? '✨'}</span>`;
  if (it.type === 'emote') return `<span class="sbig" style="font-size:24px">${(it.emojis ?? []).slice(0, 4).join(' ')}</span>`;
  return `<span class="pv-pcs" data-p="${it.id}"><i class="pw"></i><i class="pr"></i></span>`;
}

export function action(S, it, { t }) {
  const sh = S.shop, p = S.profile, club = sh.club.active;
  const slot = it.type, using = it.type === 'avatar' ? p?.av?.e === it.emoji : sh.eq[slot] === it.id;
  if (it.usable || (it.club && club)) {
    if (it.type === 'emote') return `<div class="sp-btn own">✓ ${t('shop.owned')}</div>`;
    if (using) return `<div class="sp-btn own">✓ ${t('shop.using')}</div>`;
    return `<button class="sp-btn use" data-act="shopuse" data-slot="${slot}" data-id="${it.id}">${t('shop.use')}</button>`;
  }
  if (it.box) return `<div class="sp-btn soon">📦 ${t('box.only')}</div>`;
  if (it.pass) return `<div class="sp-btn soon">🎖 ${t('shop.passonly')}</div>`;
  if (it.club) return `<button class="sp-btn clubb" data-act="nav" data-v="club">${t('shop.club.incl')}</button>`;
  if (it.ach) return `<div class="sp-btn soon">🔒 ${t('shop.locked')}</div>`;
  if (!it.sale) return `<div class="sp-btn soon">${t('shop.nottoday')}</div>`;
  if (sh.balance) return S.balance >= it.price ? `<button class="sp-btn buy" data-act="shopbuy" data-id="${it.id}">${fp(it.price)}</button>` : `<div class="sp-btn soon">${fp(it.price)} · ${t('shop.nofunds')}</div>`;
  if (sh.preview) return `<button class="sp-btn buy" data-act="shopbuy" data-id="${it.id}"><s>${fp(it.price)}</s> ${t('shop.free')}</button>`;
  return `<div class="sp-btn soon">${fp(it.price)} · ${t('shop.soon')}</div>`;
}

const card = (S, it, ctx, extra = '') => {
  const { t, esc, getLang } = ctx, lang = getLang(), rc = it.r && it.r !== 'com' ? ` r-${it.r}` : '';
  const tryBtn = ['avatar', 'emote'].includes(it.type) && false ? '' : `<button class="tryb" data-act="shoptry" data-id="${it.id}">👁 ${t('shop.try')}</button>`;
  return `<div class="sitem${rc} ${it.box ? 'boxonly' : ''} ${it.club ? 'isclub' : ''} ${it.ach && !it.owned ? 'locked' : ''}">
    <span class="rtag">${t('rar.' + (it.r ?? 'com'))}</span>${it.isNew ? `<em class="stag n">${t('shop.new')}</em>` : it.club ? `<em class="stag c">${t('shop.club')}</em>` : ''}
    <div class="spv">${preview(it, lang)}</div><b>${esc(name(it, lang))}</b><small>${esc(dsc(it, lang))}</small>${extra}${action(S, it, ctx)}${tryBtn}</div>`;
};

const left = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };

function tryModal(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), it = S.shop.items.find((x) => x.id === S.try);
  if (!it) return '';
  let demo = preview(it, lang);
  if (it.type === 'fx') demo = `<span class="demo-card tc fly ${it.id}" style="animation:none">A♥</span>`;
  if (it.type === 'frame') demo = `<span class="av xl fr-${it.id.slice(3)}" style="--h:210">🙂${frEx(it.id)}</span>`;
  if (it.type === 'deck') demo = `<span class="pv-deck" data-d="${it.id}" style="transform:scale(1.8)"></span>`;
  if (it.type === 'title') demo = `<div><b>${esc(S.user?.name ?? '')}</b><span class="ttl">${esc(name(it, lang))}</span></div>`;
  const extra = it.type === 'win' ? `<button class="btn sm" data-act="shoptryfx" data-id="${it.id}">▶ ${t('shop.try.play')}</button>` : '';
  return `<div class="overlay"><div class="trybox"><h3>${esc(name(it, lang))}</h3><div class="trystage" data-t="${it.type === 'table' ? it.id : ''}">${demo}</div><small>${esc(dsc(it, lang))}</small>${extra}<div style="width:100%">${action(S, it, ctx)}</div><button class="btn ghost sm" data-act="shoptry-close">${t('shop.close')}</button></div></div>`;
}

export function shopView(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), sh = S.shop;
  if (!sh) return `<div class="panel">${t('connecting')}</div>`;
  if (!sh.on) return `<div class="panel"><h2>${t('shop.title')}</h2><p class="tag">${t('shop.off')}</p></div>`;
  const ICON = { today: '🔥', box: '📦', inv: '🎒', mkt: '🏪', pass: '🎖', col: '📚', ach: '🏆', packs: '💎', merch: '🛍', mis: '🪙' };
  const SECS = [['items', '🎁', ['box', 'inv', 'today', 'packs', 'col', 'ach']], ['mkt', '🏪', ['mkt']], ['club', '👑', ['pass', 'mis', 'merch']]];
  const all = SECS.flatMap(([, , l]) => l), mode = all.includes(S.shopMode) ? S.shopMode : 'box';
  const sec = SECS.find(([, , l]) => l.includes(mode));
  const secBar = `<div class="shopsecs">${SECS.map(([k, ic, l]) => `<button class="${sec[0] === k ? 'on' : ''}" data-act="shopmode" data-m="${l[0]}">${ic} ${t('shop.sec.' + k)}${k === 'items' && S.profile?.boxes ? `<em class="bxbadge">${S.profile.boxes}</em>` : ''}</button>`).join('')}</div>`;
  const sub = sec[2].length > 1 ? `<div class="seg sub-tabs">${sec[2].map((k) => `<button class="${mode === k ? 'on' : ''}" data-act="shopmode" data-m="${k}">${ICON[k]} ${t('shop.mode.' + k)}</button>`).join('')}</div>` : '';
  const seg = secBar + sub;
  const head = `<h1>${t('shop.title')}</h1>${seg}`;
  if (mode === 'inv') return `<section class="shop"><h1>${t('shop.mode.inv')}</h1>${seg}${invTab(S, ctx)}</section>`;
  if (mode === 'mkt') return `<section class="shop"><h1>${t('mk.title')}</h1>${seg}${marketTab(S, ctx)}</section>`;
  if (mode === 'box') return `<section class="shop"><h1>${t('box.title')}</h1>${seg}${boxTab(S, ctx)}</section>`;
  if (mode === 'merch') return `<section class="shop">${head}${merchView(S, ctx)}</section>`;
  if (mode === 'mis') return `<section class="shop">${head}${missionsView(S, ctx)}</section>`;
  if (mode === 'packs') return `<section class="shop">${head}${packsTab(S, ctx)}</section>`;
  if (mode === 'pass') return `<section class="shop">${head}${passTab(S, ctx)}</section>`;
  if (mode === 'col') return `<section class="shop">${head}${colTab(S, ctx)}</section>`;
  const note = sh.balance ? '' : sh.preview ? `<p class="pvnote">🧪 ${t('shop.preview')}</p>` : `<p class="pvnote">${t('shop.nopay')}</p>`;
  const byId = (id) => sh.items.find((i) => i.id === id);
  let body = '';
  if (mode === 'today') {
    const f = sh.today.featured && byId(sh.today.featured), list = sh.today.on ? sh.today.ids.map(byId).filter(Boolean) : sh.items.filter((i) => i.sale && i.id !== f?.id);
    body = `<div class="todaybar"><span>${sh.today.on ? t('shop.today.sub') : t('shop.today.all')}</span>${sh.today.on ? `<span>${t('shop.resets')} <b>${left(sh.today.endsAt - Date.now())}</b></span>` : ''}</div>
      ${f ? `<div class="feat"><div class="spv">${preview(f, lang)}</div><div class="fi"><span class="rtag" style="--rc:#f4c04a">★ ${t('rar.len')}</span><b>${esc(name(f, lang))}</b><small>${esc(dsc(f, lang))}</small>${action(S, f, ctx)}<button class="tryb" data-act="shoptry" data-id="${f.id}">👁 ${t('shop.try')}</button></div></div>` : ''}
      <div class="sgrid">${list.map((it) => card(S, it, ctx)).join('')}</div>`;
  } else if (mode === 'ach') {
    const list = sh.items.filter((i) => i.ach).sort((a, b) => Number(b.owned) - Number(a.owned) || (b.ach.cur / b.ach.n) - (a.ach.cur / a.ach.n));
    body = `<p class="tag">${t('shop.ach.sub')}</p><div class="sgrid">${list.map((it) => card(S, it, ctx, `<div class="achbar"><i style="width:${Math.round(100 * it.ach.cur / it.ach.n)}%"></i></div><small class="lockn">${it.ach.cur}/${it.ach.n}${it.owned ? ' ✓' : ''}</small>`)).join('')}</div>`;
  } else {
    const tab = SLOTS.includes(S.shopTab) ? S.shopTab : 'frame';
    const tabs = SLOTS.map((s) => `<button class="stab ${s === tab ? 'on' : ''}" data-act="shoptab" data-s="${s}">${SLOT_ICON[s]} ${t('shop.tab.' + s)}</button>`).join('');
    const list = sh.items.filter((i) => i.type === tab && (i.usable || (i.club && sh.club.active)));
    const off = tab !== 'avatar' && tab !== 'emote' && sh.eq[tab] && sh.eq[tab] !== 'none' ? `<button class="btn sm ghost" data-act="shopuse" data-slot="${tab}" data-id="">${t('shop.unequip')}</button>` : '';
    body = `<div class="stabs">${tabs}</div><div class="sgrid">${list.map((it) => card(S, it, ctx)).join('') || `<p class="tag">${t('shop.mine.empty')}</p>`}</div>${off}`;
  }
  const banner = sh.club.active
    ? `<button class="clubban on" data-act="nav" data-v="club"><span>👑</span><b>${t('club.active', { d: new Date(sh.club.until).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE') })}</b></button>`
    : `<button class="clubban" data-act="nav" data-v="club"><span>👑</span><div><b>${t('club.title')}</b><small>${t('shop.club.banner')}</small></div><i>›</i></button>`;
  return `<section class="shop">${head}<p class="tag">${t('shop.note')}</p>${note}${banner}${body}</section>${S.try ? tryModal(S, ctx) : ''}`;
}

export function clubView(S, ctx) {
  const { t, getLang } = ctx, lang = getLang(), sh = S.shop;
  if (!sh) return `<div class="panel">${t('connecting')}</div>`;
  const plans = sh.club.plans, cur = S.clubPlan === 'month' ? 'month' : 'year';
  const perMonth = price(Math.round(plans.year.price / 12));
  const date = (ts) => new Date(ts).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE');
  const plan = (k, label, sub, best) => `<button class="cplan ${cur === k ? 'on' : ''} ${best ? 'best' : ''}" data-act="clubplan" data-plan="${k}">${best ? `<em class="stag">${t('club.best')}</em>` : ''}<small>${label}</small><b>${price(plans[k].price)}</b><small>${sub}</small></button>`;
  return `<section class="club"><div class="clubhero"><span class="cbadge">${t('shop.club')}</span><div class="crown">👑</div><h1>${t('club.title')}</h1><p>${t('club.tag')}</p></div>${compare(ctx)}
    ${sh.club.active ? `<p class="pvnote ok">👑 ${t('club.active', { d: date(sh.club.until) })}</p>` : ''}
    ${sh.club.on === false ? `<p class="pvnote">${t('club.closed')}</p>` : `<div class="cplans">${plan('month', t('club.month'), t('club.per.m'), false)}${plan('year', t('club.year'), t('club.permonth', { v: perMonth }), true)}</div>
    ${sh.preview ? `<button class="btn big" data-act="clubjoin">${sh.club.active ? t('club.extend') : t('club.join')} · ${t('shop.free')}</button><p class="pvnote">🧪 ${t('club.pv')}</p>` : (S.config?.pay ? `<button class="btn big" data-act="clubpay">${sh.club.active ? t('club.extend') : t('club.join')} · ${price(plans[cur].price)}</button><p class="pvnote">🔒 ${t('club.pay.note')}</p>` : `<button class="btn big" disabled>${t('shop.soon')}</button><p class="pvnote">${t('shop.nopay')}</p>`)}`}
    ${S.config?.pay && sh.club.managed ? `<p class="center"><button class="btn ghost" data-act="clubportal">${t('club.manage')}</button></p>` : ''}
    ${sh.club.active ? `<div class="panel"><h3>🎁 ${t('club.claims')}</h3>${S.wallet && !S.wallet.locked ? `${S.wallet.daily.ready ? `<button class="btn big" data-act="daily">${t('wal.daily.claim', { c: S.wallet.daily.coins })} ${S.wallet.daily.balance ? ' · +' + (S.wallet.daily.balance / 100).toFixed(2).replace('.', ',') + ' €' : ''}</button>` : `<p class="pvnote ok">✓ ${t('wal.daily.done', { c: S.wallet.daily.coins })}</p>`}
      ${S.wallet.monthly.ready ? `<button class="btn big ghost" data-act="monthly">${t('wal.monthly', { c: S.wallet.monthly.coins })}</button>` : `<p class="pvnote ok">✓ ${t('wal.monthly.done')}</p>`}` : ''}</div>` : ''}
    ${giftsPanel(S, ctx)}${statsPanel(S, ctx)}${supportBox(S, ctx)}
    <p class="tag center">${t('club.note')}</p><p class="center"><button class="btn ghost" data-act="nav" data-v="shop">${t('club.tostore')}</button></p></section>`;
}

export function leaguesView(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), list = S.leagues;
  if (!list) return `<div class="panel">${t('connecting')}</div>`;
  const dstr = (ts) => new Date(ts).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE');
  const cards = list.filter((l) => !l.ended || l.joined).map((l) => {
    const days = Math.max(0, Math.ceil((l.end - Date.now()) / 86400000));
    const status = l.ended ? t('lg.ended') : l.open ? t('lg.days', { n: days }) : t('lg.soon', { d: dstr(l.start) });
    const spons = l.sponsor?.name ? `<div class="lgsp"><span>${t('lg.by')}</span>${l.sponsor.url ? `<a class="lgs" href="${esc(l.sponsor.url)}" target="_blank" rel="noopener noreferrer sponsored">${esc(l.sponsor.name)}</a>` : `<b class="lgs">${esc(l.sponsor.name)}</b>`}</div>` : '';
    const medals = ['🥇', '🥈', '🥉', '4.º', '5.º'];
    const prizes = l.prizes.length ? `<div class="lgprz">${l.prizes.map((p, i) => `<div><span>${medals[i]}</span><b>${esc(p.label)}</b><small>${t('lg.place', { n: p.place })}</small></div>`).join('')}</div>` : '';
    const rows = l.top.map((r) => `<div class="lgrow ${r.me ? 'mine' : ''}"><span class="p">${r.pos}</span><span class="n">${esc(r.name)}</span><span class="s">${r.p} ${t('lg.pts')}</span></div>`).join('');
    const me = l.me && !l.top.some((r) => r.me) ? `<div class="lgrow mine"><span class="p">${l.me.pos}</span><span class="n">${t('lg.you')}</span><span class="s">${l.me.p} ${t('lg.pts')}</span></div>` : '';
    const act = l.ended ? '' : l.locked ? `<button class="btn big ghost" data-act="nav" data-v="club">👑 ${t('lg.clubonly')}</button>` : l.joined ? `<p class="pvnote ok">✓ ${t('lg.joined')}</p>` : l.open ? `<button class="btn big" data-act="ljoin" data-id="${l.id}">${t('lg.join')}</button>` : '';
    return `<article class="league ${l.open ? '' : 'idle'}">${spons}<h2>${esc(l.name)}</h2>${l.desc ? `<p class="dim">${esc(l.desc)}</p>` : ''}
      <div class="lgmeta"><span>⏱ ${status}</span><span>👥 ${t(l.players === 1 ? 'lg.player1' : 'lg.players', { n: l.players })}</span><span>${l.game === 'any' ? t('lg.any') : esc(ctx.gameLabel(l.game))}</span><span>${t('lg.free')}</span></div>${prizes}
      <div class="lgbox"><b>${t('lg.board')}</b>${rows || `<p class="tag">${t('lg.empty')}</p>`}${me}</div>${act}</article>`;
  }).join('');
  return `<section class="leagues"><h1>${t('lg.title')}</h1><p class="tag">${t('lg.sub')}</p>${cards || `<div class="panel"><p>${t('lg.none')}</p></div>`}<p class="tag center">${t('lg.rules')}</p></section>`;
}

const itemOf = (S, id) => S.shop?.items.find((i) => i.id === id);
const rewardCell = (S, ctx, r, lane) => {
  const { t, esc, getLang } = ctx, lang = getLang(), x = r[lane], P = S.pass, done = lane === 'free' ? r.freeDone : r.clubDone, ok = P.lvl >= r.lv && (lane === 'free' || P.club);
  let body;
  if (x.k === 'item') { const it = itemOf(S, x.id); body = it ? `${it.type === 'title' ? '<span class="rbig">🏅</span>' : `<span class="rpv">${preview(it, lang)}</span>`}<small>${esc(name(it, lang))}</small>` : `<small>${esc(x.id)}</small>`; }
  else if (x.k === 'bal') body = `<span class="rbig">🔷</span><small>+${fp(x.n)}</small>`;
  else body = `<span class="rbig">🪙</span><small>+${x.n}</small>`;
  const st = done ? `<i class="rst ok">✓</i>` : ok ? `<button class="rst go" data-act="passclaim" data-lane="${lane}" data-lv="${r.lv}">${t('pass.claim')}</button>` : lane === 'club' && !P.club ? `<i class="rst">🔒</i>` : `<i class="rst"></i>`;
  return `<div class="rcell ${lane} ${done ? 'done' : ok ? 'ready' : ''}">${body}${st}</div>`;
};
function passTab(S, ctx) {
  const { t } = ctx, P = S.pass;
  if (!P) return `<div class="panel">${t('connecting')}</div>`;
  const days = Math.max(1, Math.ceil((P.endsAt - Date.now()) / 86400000));
  const rows = P.rewards.map((r) => `<div class="prow ${P.lvl >= r.lv ? 'reach' : ''}"><b class="plv">${r.lv}</b>${rewardCell(S, ctx, r, 'free')}${rewardCell(S, ctx, r, 'club')}</div>`).join('');
  return `<div class="passhead"><div><small>${t('pass.season')} ${P.season}</small><h2>🎖 ${t('pass.title')}</h2></div><div class="plvbig"><b>${P.lvl}</b><small>/ ${P.max}</small></div></div>
    <i class="xp big"><u style="width:${P.lvl >= P.max ? 100 : Math.round(P.into / P.per * 100)}%"></u></i>
    <p class="tag">${t('pass.sub', { n: P.per, d: days })}</p>
    ${P.club ? '' : `<button class="clubban" data-act="nav" data-v="club"><span>👑</span><div><b>${t('pass.clublane')}</b><small>${t('pass.clublane.d')}</small></div><i>›</i></button>`}
    <div class="pheads"><span></span><b>${t('pass.free')}</b><b class="gold">👑 ${t('pass.club')}</b></div><div class="plist">${rows}</div>`;
}
const colName = (t, id) => t('col.' + id);
function colTab(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), P = S.pass;
  if (!P) return `<div class="panel">${t('connecting')}</div>`;
  const cards = P.cols.map((c) => {
    const n = c.items.filter((i) => i.own).length, full = n === c.items.length, rw = itemOf(S, c.reward);
    const thumbs = c.items.map((x) => { const it = itemOf(S, x.id); return it ? `<div class="cthumb ${x.own ? 'own' : ''}"><span>${preview(it, lang)}</span><small>${esc(name(it, lang))}</small></div>` : ''; }).join('');
    const act = c.done ? `<div class="sp-btn own">✓ ${t('col.done')}</div>` : full ? `<button class="sp-btn buy" data-act="colclaim" data-id="${c.id}">🎁 ${t('col.claim')}</button>` : `<div class="sp-btn soon">${n}/${c.items.length}</div>`;
    return `<article class="colcard ${full ? 'full' : ''}"><h3>${colName(t, c.id)} <small>${n}/${c.items.length}</small></h3><div class="cthumbs">${thumbs}</div>
      <div class="crew"><span>${t('col.reward')}:</span>${rw ? `<span class="ttl">${esc(name(rw, lang))}</span>` : ''}</div>${act}</article>`;
  }).join('');
  return `<p class="tag">${t('col.sub')}</p><div class="cols">${cards}</div>`;
}

export function showcasePanel(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), sh = S.shop;
  if (!sh) return '';
  const sc = (S.profile?.showcase ?? []).map((id) => itemOf(S, id)).filter(Boolean);
  const slots = [0, 1, 2].map((i) => sc[i] ? `<button class="scslot on" data-act="scopen"><span>${preview(sc[i], lang)}</span><small>${esc(name(sc[i], lang))}</small></button>` : `<button class="scslot" data-act="scopen"><span>＋</span></button>`).join('');
  const owned = S.scpick ? sh.items.filter((i) => i.usable && i.type !== 'emote' && !i.def && i.type !== 'avatar' || (i.usable && i.type === 'avatar' && !i.def)) : [];
  const pick = S.scpick ? `<div class="scpick">${owned.map((i) => `<button class="scit ${sc.some((x) => x.id === i.id) ? 'on' : ''}" data-act="scset" data-id="${i.id}"><span>${preview(i, lang)}</span><small>${esc(name(i, lang))}</small></button>`).join('') || `<p class="tag">${t('shop.mine.empty')}</p>`}</div>` : '';
  return `<div class="panel"><h3>🏅 ${t('show.title')}</h3><p class="tag">${t('show.sub')}</p><div class="scslots">${slots}</div>${pick}</div>`;
}

const payOn = (S) => !!S.config?.pay;
function packsTab(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), P = S.packs;
  if (!P) return `<div class="panel">${t('connecting')}</div>`;
  if (!P.on) return `<div class="panel"><p class="tag">${t('packs.off')}</p></div>`;
  const cards = P.packs.map((k) => {
    const own = k.items.filter((i) => i.own).length, full = own === k.items.length;
    const thumbs = k.items.map((x) => { const it = itemOf(S, x.id); return it ? `<div class="cthumb ${x.own ? 'own' : ''}" style="filter:none;${x.own ? '' : 'opacity:1'}"><span>${preview(it, lang)}</span><small>${esc(name(it, lang))}</small></div>` : ''; }).join('');
    const act = full ? `<div class="sp-btn own">✓ ${t('packs.owned')}</div>` : payOn(S) ? `<button class="sp-btn buy" data-act="packbuy" data-id="${k.id}">${price(k.price)}</button>` : `<div class="sp-btn soon">${price(k.price)} · ${t('shop.soon')}</div>`;
    return `<article class="colcard pack"><h3>${t('pack.' + k.id)} <small>${price(k.price)}</small></h3><p class="tag">${t('pack.' + k.id + '.d')}</p><div class="cthumbs">${thumbs}</div>${own && !full ? `<p class="tag">${t('packs.have', { a: own, b: k.items.length })}</p>` : ''}${act}</article>`;
  }).join('');
  return `<p class="tag">${t('packs.sub')}</p><p class="pvnote">🔒 ${t('packs.note')}</p><div class="cols">${cards}</div><p class="tag">${t('packs.legal')}</p>`;
}

export function giftsPanel(S, ctx) {
  const { t, esc } = ctx, P = S.packs;
  if (!P) return '';
  const opts = P.gifts.map((g) => `<button class="cplan" data-act="giftbuy" data-g="${g.id}" ${payOn(S) ? '' : 'disabled'}><small>${t('gift.' + g.id)}</small><b>${price(g.price)}</b></button>`).join('');
  const mine = P.mine.length ? `<h4>${t('gift.mine')}</h4>${P.mine.map((g) => `<div class="hrow"><span class="hn"><b class="mono">${esc(g.code)}</b><small>${t('gift.days', { n: g.days })} · ${g.used ? t('gift.used') : t('gift.free')}</small></span>${g.used ? '' : `<button class="btn sm ghost" data-act="giftcopy" data-code="${esc(g.code)}">📋</button>`}</div>`).join('')}` : '';
  return `<div class="panel"><h3>🎁 ${t('gift.title')}</h3><p class="tag">${t('gift.sub')}</p><div class="cplans">${opts}</div><p class="pvnote">${t('packs.legal')}</p>${mine}
    <h4>${t('gift.redeem')}</h4><form class="cm-code" data-form="redeem"><input name="code" maxlength="20" placeholder="ARENA-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t('gift.redeem')}"><button class="btn sm" type="submit">${t('gift.go')}</button></form></div>`;
}

const CMP = [['ads', 1, 1], ['daily', 1, 1], ['stats', 1, 1], ['rooms', 1, 1], ['pass', 1, 1], ['weekly', 0, 1], ['early', 0, 1], ['month', 0, 1], ['merch', 0, 1], ['gold', 0, 1], ['support', 0, 1]];
function compare({ t }) {
  const cell = (k, c) => `<span class="${c ? 'cm-y' : 'cm-n'}">${t('cmp.' + k + (c ? '.c' : '.f'))}</span>`;
  return `<section class="cmp" aria-label="${t('cmp.title')}"><h2>${t('cmp.title')}</h2>
    <div class="cmp-h"><span></span><b>${t('cmp.free')}</b><b class="gold">👑 ${t('shop.club')}</b></div>
    ${CMP.map(([k]) => `<div class="cmp-r"><span class="cmp-l">${t('cmp.' + k)}</span>${cell(k, 0)}${cell(k, 1)}</div>`).join('')}</section>`;
}
