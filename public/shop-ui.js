import { missionsView, merchView, benefits, statsPanel, supportBox } from './club-ui.js';
// Loja, Clube e Ligas (ecras). So aparencia: nada aqui da saldo, premios ou vantagem nos jogos.
const SLOTS = ['frame', 'avatar', 'deck', 'table', 'pieces'];
const SLOT_ICON = { frame: '🖼', avatar: '🙂', deck: '🂠', table: '🟩', pieces: '⛀' };

const name = (it, lang) => it.n[lang] ?? it.n.pt;
const dsc = (it, lang) => it.d[lang] ?? it.d.pt;
const price = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';

function preview(it) {
  if (it.type === 'frame') return `<span class="av lg fr-${it.id.slice(3)}" style="--h:210">🙂</span>`;
  if (it.type === 'avatar') return `<span class="av lg" style="--h:210">${it.emoji}</span>`;
  if (it.type === 'deck') return `<span class="pv-deck" data-d="${it.id}"></span>`;
  if (it.type === 'table') return `<span class="pv-felt" data-t="${it.id}"></span>`;
  return `<span class="pv-pcs" data-p="${it.id}"><i class="pw"></i><i class="pr"></i></span>`;
}

function action(S, it, { t }) {
  const sh = S.shop, p = S.profile, club = sh.club.active;
  const slot = it.type, using = it.type === 'avatar' ? p?.av?.e === it.emoji : sh.eq[slot] === it.id;
  if (it.usable || (it.club && club)) {
    if (using) return `<div class="sp-btn own">✓ ${t('shop.using')}</div>${slot === 'frame' || slot === 'avatar' ? '' : ''}`;
    return `<button class="sp-btn use" data-act="shopuse" data-slot="${slot}" data-id="${it.id}">${t('shop.use')}</button>`;
  }
  if (it.club) return `<button class="sp-btn clubb" data-act="nav" data-v="club">${t('shop.club.incl')}</button>`;
  if (sh.balance) return S.balance >= it.price ? `<button class="sp-btn buy" data-act="shopbuy" data-id="${it.id}">${price(it.price)}</button>` : `<div class="sp-btn soon">${price(it.price)} · ${t('shop.nofunds')}</div>`;
  if (sh.preview) return `<button class="sp-btn buy" data-act="shopbuy" data-id="${it.id}"><s>${price(it.price)}</s> ${t('shop.free')}</button>`;
  return `<div class="sp-btn soon">${price(it.price)} · ${t('shop.soon')}</div>`;
}

export function shopView(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), sh = S.shop;
  if (!sh) return `<div class="panel">${t('connecting')}</div>`;
  if (!sh.on) return `<div class="panel"><h2>${t('shop.title')}</h2><p class="tag">${t('shop.off')}</p></div>`;
  const mode = ['cos', 'merch', 'mis'].includes(S.shopMode) ? S.shopMode : 'cos';
  const seg = `<div class="seg">${[['cos', '🎨'], ['merch', '🛍'], ['mis', '🪙']].map(([k, ic]) => `<button class="${mode === k ? 'on' : ''}" data-act="shopmode" data-m="${k}">${ic} ${t('shop.mode.' + k)}</button>`).join('')}</div>`;
  if (mode === 'merch') return `<section class="shop"><h1>${t('shop.title')}</h1>${seg}${merchView(S, ctx)}</section>`;
  if (mode === 'mis') return `<section class="shop"><h1>${t('shop.title')}</h1>${seg}${missionsView(S, ctx)}</section>`;
  const tab = SLOTS.includes(S.shopTab) ? S.shopTab : 'frame';
  const tabs = SLOTS.map((s) => `<button class="stab ${s === tab ? 'on' : ''}" data-act="shoptab" data-s="${s}">${SLOT_ICON[s]} ${t('shop.tab.' + s)}</button>`).join('');
  const items = sh.items.filter((i) => i.type === tab).map((it) => `<div class="sitem ${it.club ? 'isclub' : ''}">
    ${it.isNew ? `<em class="stag n">${t('shop.new')}</em>` : it.club ? `<em class="stag c">${t('shop.club')}</em>` : ''}
    <div class="spv">${preview(it)}</div><b>${esc(name(it, lang))}</b><small>${esc(dsc(it, lang))}</small>${action(S, it, ctx)}</div>`).join('');
  const off = tab === 'frame' && sh.eq.frame && sh.eq.frame !== 'none' ? `<button class="btn sm ghost" data-act="shopuse" data-slot="frame" data-id="">${t('shop.unframe')}</button>` : '';
  const banner = sh.club.active
    ? `<button class="clubban on" data-act="nav" data-v="club"><span>👑</span><b>${t('club.active', { d: new Date(sh.club.until).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE') })}</b></button>`
    : `<button class="clubban" data-act="nav" data-v="club"><span>👑</span><div><b>${t('club.title')}</b><small>${t('shop.club.banner')}</small></div><i>›</i></button>`;
  return `<section class="shop"><h1>${t('shop.title')}</h1>${seg}<p class="tag">${t('shop.note')}</p>
    ${sh.balance ? `<p class="pvnote">💶 ${t('shop.balnote')}</p>` : sh.preview ? `<p class="pvnote">🧪 ${t('shop.preview')}</p>` : `<p class="pvnote">${t('shop.nopay')}</p>`}
    ${banner}<div class="stabs">${tabs}</div><div class="sgrid">${items}</div>${off}</section>`;
}

export function clubView(S, ctx) {
  const { t, getLang } = ctx, lang = getLang(), sh = S.shop;
  if (!sh) return `<div class="panel">${t('connecting')}</div>`;
  const plans = sh.club.plans, cur = S.clubPlan === 'month' ? 'month' : 'year';
  const perMonth = price(Math.round(plans.year.price / 12));
  const date = (ts) => new Date(ts).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE');
  const plan = (k, label, sub, best) => `<button class="cplan ${cur === k ? 'on' : ''} ${best ? 'best' : ''}" data-act="clubplan" data-plan="${k}">${best ? `<em class="stag">${t('club.best')}</em>` : ''}<small>${label}</small><b>${price(plans[k].price)}</b><small>${sub}</small></button>`;
  return `<section class="club"><div class="clubhero"><span class="cbadge">${t('shop.club')}</span><div class="crown">👑</div><h1>${t('club.title')}</h1><p>${t('club.tag')}</p></div>${benefits(ctx)}
    ${sh.club.active ? `<p class="pvnote ok">👑 ${t('club.active', { d: date(sh.club.until) })}</p>` : ''}
    ${sh.club.on === false ? `<p class="pvnote">${t('club.closed')}</p>` : `<div class="cplans">${plan('month', t('club.month'), t('club.per.m'), false)}${plan('year', t('club.year'), t('club.permonth', { v: perMonth }), true)}</div>
    ${sh.preview ? `<button class="btn big" data-act="clubjoin">${sh.club.active ? t('club.extend') : t('club.join')} · ${t('shop.free')}</button><p class="pvnote">🧪 ${t('club.pv')}</p>` : (S.config?.pay ? `<button class="btn big" data-act="clubpay">${sh.club.active ? t('club.extend') : t('club.join')} · ${price(plans[cur].price)}</button><p class="pvnote">🔒 ${t('club.pay.note')}</p>` : `<button class="btn big" disabled>${t('shop.soon')}</button><p class="pvnote">${t('shop.nopay')}</p>`)}`}
    ${S.config?.pay && sh.club.managed ? `<p class="center"><button class="btn ghost" data-act="clubportal">${t('club.manage')}</button></p>` : ''}
    ${sh.club.active ? `<div class="panel"><h3>🎁 ${t('club.claims')}</h3>${S.wallet && !S.wallet.locked ? `${S.wallet.daily.ready ? `<button class="btn big" data-act="daily">${t('wal.daily.claim', { c: S.wallet.daily.coins })} ${S.wallet.daily.balance ? ' · +' + (S.wallet.daily.balance / 100).toFixed(2).replace('.', ',') + ' €' : ''}</button>` : `<p class="pvnote ok">✓ ${t('wal.daily.done', { c: S.wallet.daily.coins })}</p>`}
      ${S.wallet.monthly.ready ? `<button class="btn big ghost" data-act="monthly">${t('wal.monthly', { c: S.wallet.monthly.coins })}</button>` : `<p class="pvnote ok">✓ ${t('wal.monthly.done')}</p>`}` : ''}</div>` : ''}
    ${statsPanel(S, ctx)}${supportBox(S, ctx)}
    <p class="tag center">${t('club.note')}</p><p class="center"><button class="btn ghost" data-act="nav" data-v="shop">${t('club.tostore')}</button></p></section>`;
}

export function leaguesView(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), list = S.leagues;
  if (!list) return `<div class="panel">${t('connecting')}</div>`;
  const dstr = (ts) => new Date(ts).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE');
  const cards = list.map((l) => {
    const days = Math.max(0, Math.ceil((l.end - Date.now()) / 86400000));
    const status = l.ended ? t('lg.ended') : l.open ? t('lg.days', { n: days }) : t('lg.soon', { d: dstr(l.start) });
    const spons = l.sponsor?.name ? `<div class="lgsp"><span>${t('lg.by')}</span>${l.sponsor.url ? `<a class="lgs" href="${esc(l.sponsor.url)}" target="_blank" rel="noopener noreferrer sponsored">${esc(l.sponsor.name)}</a>` : `<b class="lgs">${esc(l.sponsor.name)}</b>`}</div>` : '';
    const medals = ['🥇', '🥈', '🥉', '4.º', '5.º'];
    const prizes = l.prizes.length ? `<div class="lgprz">${l.prizes.map((p, i) => `<div><span>${medals[i]}</span><b>${esc(p.label)}</b><small>${t('lg.place', { n: p.place })}</small></div>`).join('')}</div>` : '';
    const rows = l.top.map((r) => `<div class="lgrow ${r.me ? 'me' : ''}"><span class="p">${r.pos}</span><span class="n">${esc(r.name)}</span><span class="s">${r.p} ${t('lg.pts')}</span></div>`).join('');
    const me = l.me && !l.top.some((r) => r.me) ? `<div class="lgrow me"><span class="p">${l.me.pos}</span><span class="n">${t('lg.you')}</span><span class="s">${l.me.p} ${t('lg.pts')}</span></div>` : '';
    const act = l.ended ? '' : l.joined ? `<p class="pvnote ok">✓ ${t('lg.joined')}</p>` : l.open ? `<button class="btn big" data-act="ljoin" data-id="${l.id}">${t('lg.join')}</button>` : '';
    return `<article class="league ${l.open ? '' : 'idle'}">${spons}<h2>${esc(l.name)}</h2>${l.desc ? `<p class="dim">${esc(l.desc)}</p>` : ''}
      <div class="lgmeta"><span>⏱ ${status}</span><span>👥 ${t('lg.players', { n: l.players })}</span><span>${l.game === 'any' ? t('lg.any') : esc(ctx.gameLabel(l.game))}</span><span>${t('lg.free')}</span></div>${prizes}
      <div class="lgbox"><b>${t('lg.board')}</b>${rows || `<p class="tag">${t('lg.empty')}</p>`}${me}</div>${act}</article>`;
  }).join('');
  return `<section class="leagues"><h1>${t('lg.title')}</h1><p class="tag">${t('lg.sub')}</p>${cards || `<div class="panel"><p>${t('lg.none')}</p></div>`}<p class="tag center">${t('lg.rules')}</p></section>`;
}
