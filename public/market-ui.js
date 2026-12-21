import { preview, action } from './shop-ui.js';
// Inventario, mercado entre jogadores e contratos. Saldo de demonstracao, sem valor real; so aparencia.
const RAR = ['com', 'rar', 'epi', 'len', 'myt'], RANK = Object.fromEntries(RAR.map((r, i) => [r, i]));
const SLOTS = ['frame', 'avatar', 'deck', 'table', 'pieces', 'title', 'win', 'fx', 'emote'];
const SLOT_ICON = { frame: '🖼', avatar: '🙂', deck: '🂠', table: '🟩', pieces: '⛀', title: '🏅', win: '🎆', fx: '✨', emote: '💬' };
const nm = (it, lang) => it.n[lang] ?? it.n.pt;
const rcls = (r) => (r && r !== 'com' ? ` r-${r}` : '');

const chips = (act, key, cur, list, label) => `<div class="fchips">${list.map((k) => `<button class="fchip ${cur === k ? 'on' : ''}" data-act="${act}" data-k="${k}">${label(k)}</button>`).join('')}</div>`;

export function invTab(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), sh = S.shop, M = S.market;
  const slot = S.invSlot ?? 'all', rar = S.invRar ?? 'all';
  const own = sh.items.filter((i) => i.usable || (i.club && sh.club.active));
  const list = own.filter((i) => (slot === 'all' || i.type === slot) && (rar === 'all' || (i.r ?? 'com') === rar))
    .sort((a, b) => RANK[b.r ?? 'com'] - RANK[a.r ?? 'com'] || nm(a, lang).localeCompare(nm(b, lang)));
  const cards = list.map((it) => `<div class="sitem${rcls(it.r)} ${it.box ? 'boxonly' : ''}"><span class="rtag">${t('rar.' + (it.r ?? 'com'))}</span><div class="spv">${preview(it, lang)}</div><b>${esc(nm(it, lang))}</b>
    ${it.spare ? `<small class="lockn">${t('inv.spare', { n: it.spare })}</small>` : '<small>&nbsp;</small>'}${action(S, it, ctx)}
    ${it.box ? (sh.club.active ? `<button class="tryb sellb" data-act="sellopen" data-id="${it.id}">💰 ${t('inv.sell')}</button>` : `<button class="tryb sellb" data-act="nav" data-v="club">👑 ${t('inv.sell')}</button>`) : ''}</div>`).join('');
  const ct = M ? `<details class="bxdet" ${M.contract.groups.some((g) => g.spare >= M.contract.n) ? 'open' : ''}><summary>🔁 ${t('ct.title')}</summary><p class="tag">${t('ct.sub')}</p><div class="ctrow">${M.contract.groups.map((g) => `<div class="ctcell rc-${g.r}"><b>${t('rar.' + g.r)}</b><small>${t('ct.need', { n: Math.min(g.spare, 99) })}</small><button class="btn sm" data-act="contractgo" data-r="${g.r}" ${g.spare >= M.contract.n ? '' : 'disabled'}>${t('ct.btn')}</button></div>`).join('')}</div></details>` : '';
  return `<p class="tag">${t('inv.count', { n: own.length })} · ${t('inv.sellable')}</p>${ct}
    <div class="fbar">${chips('invslot', 'slot', slot, ['all', ...SLOTS], (k) => (k === 'all' ? t('inv.all') : SLOT_ICON[k]))}${chips('invrar', 'rar', rar, ['all', ...RAR], (k) => (k === 'all' ? t('inv.all') : t('rar.' + k)))}</div>
    <div class="sgrid">${cards || `<p class="tag">${t('inv.empty')}</p>`}</div>`;
}

export function marketTab(S, ctx) {
  const { t, esc, eur, getLang } = ctx, lang = getLang(), M = S.market, sh = S.shop;
  if (!M || !sh) return `<div class="panel">${t('connecting')}</div>`;
  const by = (id) => sh.items.find((i) => i.id === id);
  const slot = S.mkSlot ?? 'all', rar = S.mkRar ?? 'all', sort = S.mkSort ?? 'price';
  let ls = M.listings.map((l) => ({ ...l, it: by(l.item) })).filter((l) => l.it && (slot === 'all' || l.it.type === slot) && (rar === 'all' || l.it.r === rar));
  ls = ls.sort(sort === 'rar' ? (a, b) => RANK[b.it.r] - RANK[a.it.r] || a.price - b.price : (a, b) => a.price - b.price);
  const card = (l) => `<div class="sitem mkc${rcls(l.it.r)} boxonly"><span class="rtag">${t('rar.' + l.it.r)}</span><div class="spv">${preview(l.it, lang)}</div><b>${esc(nm(l.it, lang))}</b>
    <small>${l.mine ? '' : t('mk.by', { n: esc(l.seller) })}${M.ref[l.item] ? `${l.mine ? '' : ' · '}${t('mk.ref', { p: eur(M.ref[l.item]) })}` : '&nbsp;'}</small>
    ${l.boost ? '<em class="stag n" style="background:#ffd700;color:#1a1200">★</em>' : ''}${l.mine ? `<button class="sp-btn use" data-act="mcancel" data-id="${l.id}">${t('mk.cancel')} · ${eur(l.price)}</button>` : M.club ? `<button class="sp-btn buy" data-act="mbuyopen" data-id="${l.id}" ${S.balance >= l.price ? '' : 'disabled'}>${eur(l.price)}</button>` : `<button class="sp-btn clubb" data-act="nav" data-v="club">👑 ${eur(l.price)}</button>`}</div>`;
  const sold = M.sold.map((s) => { const it = by(s.item); return it ? `<span class="bxh r-${it.r}">${esc(nm(it, lang))} · ${t('mk.net', { v: eur(s.net) })}</span>` : ''; }).join('');
  const recent = M.recent.map((s) => { const it = by(s.item); return it ? `<span class="bxh r-${it.r}">${esc(nm(it, lang))} · ${eur(s.price)}</span>` : ''; }).join('');
  return `<p class="tag">${t('mk.sub', { n: M.fee })}</p>
    ${M.club ? '' : `<button class="clubban" data-act="nav" data-v="club"><span>👑</span><div><b>${t('mk.club')}</b><small>${t('mk.clubBtn')}</small></div><i>›</i></button>`}
    ${!M.club ? '' : M.ready ? `<p class="pvnote ok">${t('mk.buyLeft', { v: eur(M.buyLeft) })}</p>` : `<p class="pvnote">${t('mk.new')}</p>`}
    <div class="fbar">${chips('mkslot', 'slot', slot, ['all', ...SLOTS.slice(0, 8)], (k) => (k === 'all' ? t('inv.all') : SLOT_ICON[k]))}${chips('mkrar', 'rar', rar, ['all', ...RAR], (k) => (k === 'all' ? t('inv.all') : t('rar.' + k)))}${chips('mksort', 'sort', sort, ['price', 'rar'], (k) => t('mk.sort.' + k))}</div>
    <div class="sgrid">${ls.map(card).join('') || `<p class="tag">${t('mk.empty')}</p>`}</div>
    ${sold ? `<h3 class="bxh3">${t('mk.sold')}</h3><div class="bxhist">${sold}</div>` : ''}${recent ? `<h3 class="bxh3">${t('mk.recent')}</h3><div class="bxhist">${recent}</div>` : ''}`;
}

export function marketModals(S, ctx) {
  const { t, esc, eur, getLang } = ctx, lang = getLang(), sh = S.shop, M = S.market, by = (id) => sh?.items.find((i) => i.id === id);
  if (S.sell && sh && M) {
    const it = by(S.sell), [lo, hi] = M.range[it?.r ?? 'com'] ?? [10, 300]; if (!it) return '';
    const ref = M.ref[it.id], def = ref ?? lo;
    return `<div class="overlay"><div class="trybox sellbox"><h3>${t('mk.sellTitle', { n: esc(nm(it, lang)) })}</h3><div class="bxpv sm">${preview(it, lang)}</div><span class="rtag" style="--rc:var(--rc-${it.r})">${t('rar.' + it.r)}</span>
      <label class="sellf">${t('mk.sellPrice')}<input id="sellp" inputmode="decimal" value="${(def / 100).toFixed(2).replace('.', ',')}" data-lo="${lo}" data-hi="${hi}" data-fee="${M.fee}"></label>
      <small>${t('mk.sellRange', { a: eur(lo), b: eur(hi) })}${ref ? ' · ' + t('mk.ref', { p: eur(ref) }) : ''}</small>
      <small id="sellnet" class="lockn">${t('mk.sellFee', { v: eur(Math.round(def * (100 - M.fee) / 100)), f: M.fee })}</small>
      <label class="sellboost"><input type="checkbox" id="sellboost" ${M.coins >= M.boostCost ? '' : 'disabled'}> ⭐ ${t('mk.boost', { n: M.boostCost, c: M.coins })}</label>
      <div class="bxbtns"><button class="btn" data-act="sellgo" data-id="${it.id}">${t('mk.sellGo')}</button><button class="btn ghost" data-act="sellclose">${t('mk.no')}</button></div></div></div>`;
  }
  if (S.mbuy && M) {
    const l = M.listings.find((x) => x.id === S.mbuy), it = l && by(l.item); if (!it) return '';
    return `<div class="overlay"><div class="trybox"><h3>${esc(nm(it, lang))}</h3><div class="bxpv sm">${preview(it, lang)}</div><span class="rtag" style="--rc:var(--rc-${it.r})">${t('rar.' + it.r)}</span>
      <p>${t('mk.confirm', { n: esc(nm(it, lang)), p: eur(l.price) })}</p><div class="bxbtns"><button class="btn" data-act="mbuy" data-id="${l.id}">${t('mk.yes')} · ${eur(l.price)}</button><button class="btn ghost" data-act="mbuyclose">${t('mk.no')}</button></div></div></div>`;
  }
  if (S.resModal && sh) {
    const r = S.resModal, it = by(r.id); if (!it) return '';
    return `<div class="overlay boxov"><div class="bxwrap rr-${r.r}"><h3 class="bxtitle">${t(r.title ?? 'ct.got')}</h3><div class="bxitem r-${r.r} rr-${r.r}"><span class="rtag">${t('rar.' + r.r)}</span><div class="bxpv">${preview(it, lang)}</div><b>${esc(nm(it, lang))}</b><small>${esc(it.d[lang] ?? it.d.pt)}</small>${r.dup === null ? '' : r.dup ? `<em class="dup">${t('box.dup')}</em>` : `<em class="new">${t('box.new')}</em>`}</div>
      <div class="bxbtns"><button class="btn" data-act="resclose">${t('box.close')}</button></div></div></div>`;
  }
  return '';
}
