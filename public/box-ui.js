import { preview } from './shop-ui.js';
// Caixas de itens: separador na loja + animacao de abertura. So aparencia, nada aqui da saldo nem vantagem.
const TIERS = ['bronze', 'silver', 'gold'], RAR = ['com', 'rar', 'epi', 'len', 'myt'];
const SLOT_OK = ['frame', 'avatar', 'deck', 'table', 'pieces', 'title', 'win', 'fx'];
const nm = (it, lang) => it.n[lang] ?? it.n.pt;

// caixa desenhada em CSS (sem imagens)
export const boxArt = (tier, cls = '') => `<span class="bxbox tier-${tier} ${cls}"><i class="bxbody"></i><i class="bxlid"></i><i class="bxglow"></i></span>`;

export function boxTab(S, ctx) {
  const { t, esc, getLang } = ctx, lang = getLang(), B = S.boxes, items = S.shop?.items ?? [];
  if (!B) return `<div class="panel">${t('connecting')}</div>`;
  const cards = TIERS.map((k) => {
    return `<div class="bxcard tier-${k}">${boxArt(k)}<b>${t('box.t.' + k)}</b><span class="bxn">×${B.n[k]}</span>
      <small class="bxmyt">${t('rar.myt')}: ${B.odds[k].myt}%</small>
      <button class="btn ${B.n[k] ? '' : 'ghost'}" data-act="boxopen" data-tier="${k}" ${B.n[k] ? '' : 'disabled'}>${B.n[k] ? t('box.open') : t('box.empty')}</button></div>`;
  }).join('');
  const odds = `<table class="bxodds"><tr><th></th>${RAR.map((r) => `<th class="rc-${r}">${t('rar.' + r)}</th>`).join('')}</tr>${TIERS.map((k) => `<tr><th>${t('box.t.' + k)}</th>${RAR.map((r) => `<td>${B.odds[k][r] ? B.odds[k][r] + '%' : '–'}</td>`).join('')}</tr>`).join('')}</table>`;
  const owned = B.items.filter((i) => i.own).length;
  const grid = [...RAR].reverse().map((r) => B.items.filter((i) => i.r === r)).flat().map((bi) => {
    const it = items.find((x) => x.id === bi.id);
    if (!it) return '';
    return bi.own
      ? `<div class="sitem boxonly r-${it.r}"><span class="rtag">${t('rar.' + it.r)}</span><div class="spv">${preview(it, lang)}</div><b>${esc(nm(it, lang))}</b>${bi.spare ? `<small class="lockn">${t('box.spare', { n: bi.spare })}</small>` : `<small>&nbsp;</small>`}</div>`
      : `<div class="sitem boxonly miss r-${it.r}"><span class="rtag">${t('rar.' + it.r)}</span><div class="spv"><span class="bxq">?</span></div><b>???</b><small>&nbsp;</small></div>`;
  }).join('');
  const hist = B.hist.map((h) => { const it = items.find((x) => x.id === h.id); return it ? `<span class="bxh r-${h.r}" title="${esc(nm(it, lang))}">${esc(nm(it, lang))}${h.dup ? ' ·2' : ''}</span>` : ''; }).join('');
  return `<p class="tag">${t('box.sub')}</p>
    <div class="bxrow">${cards}</div>
    <div class="bxprog"><div class="pbar2"><i style="width:${Math.round(100 * B.pts / B.need)}%"></i></div><small>${t('box.next', { n: B.pts, m: B.need })} · ${t('box.today', { n: B.left })}</small></div>
    <details class="bxdet"><summary>${t('box.how')}</summary><ul><li>${t('box.how1')}</li><li>${t('box.how2')}</li><li>${t('box.how3')}</li><li>${t('box.how4', { n: B.cap })}</li></ul></details>
    <details class="bxdet"><summary>${t('box.odds')}</summary>${odds}<small>${t('box.rule')}</small></details>
    <h3 class="bxh3">${t('box.coll', { n: owned, m: B.items.length })}</h3><div class="sgrid">${grid}</div>
    ${hist ? `<h3 class="bxh3">${t('box.hist')}</h3><div class="bxhist">${hist}</div>` : ''}`;
}

// ---- abertura estilo "roleta": os itens passam, abrandam e param no marcador ----
export const CW = 108, STRIDE = 116, WIN_AT = 52, REEL_N = 64, DUR = 6800;
const weighted = (odds, rng) => { let x = rng() * 100, last = 'com'; for (const [r, p] of Object.entries(odds)) { if (p <= 0) continue; last = r; if (x < p) return r; x -= p; } return last; };
export function makeReel(B, tier, res) {
  const by = (r) => B.items.filter((i) => i.r === r), pick = (r) => { const a = by(r); return a[Math.floor(Math.random() * a.length)]?.id; };
  const ids = Array.from({ length: REEL_N }, () => pick(weighted(B.odds[tier], Math.random)) ?? B.items[0].id);
  ids[WIN_AT] = res.id;
  const side = WIN_AT + (Math.random() < 0.5 ? 1 : -1);
  if (res.r !== 'myt' && Math.random() < 0.12) ids[side] = pick('myt');                    // quase-mitico ao lado (tensao)
  else if (!['len', 'myt'].includes(res.r) && Math.random() < 0.45) ids[side] = pick('len');
  else if (res.r === 'com' && Math.random() < 0.5) ids[WIN_AT + 1] = pick('epi');
  return { ids, jit: Math.round((Math.random() - 0.5) * CW * 0.7) };
}
const winW = () => Math.min(innerWidth * 0.96, 620);
export function reelX(o, cw) {
  const k = Math.min(1, Math.max(0, (performance.now() - o.t1) / DUR)), e = 1 - Math.pow(1 - k, 5);
  return -(WIN_AT * STRIDE + CW / 2 + o.reel.jit - cw / 2) * e;
}
let raf = 0;
export function reelLoop(S, sfx) {
  cancelAnimationFrame(raf); let last = -1;
  const f = () => {
    const o = S.boxOpen; if (!o || o.stage !== 'spin') return;
    const el = document.querySelector('.bxreel');
    if (el) { const cw = el.parentElement.clientWidth, x = reelX(o, cw); el.style.transform = `translate3d(${x}px,0,0)`; const idx = Math.floor((-x + cw / 2) / STRIDE); if (idx !== last) { if (last >= 0) sfx.tick(); last = idx; } }
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}

export function boxModal(S, ctx) {
  const o = S.boxOpen; if (!o) return '';
  const { t, esc, getLang } = ctx, lang = getLang(), res = o.res, items = S.shop?.items ?? [], it = res && items.find((x) => x.id === res.id);
  if (!o.reel || !it) return `<div class="overlay boxov"><div class="boxstage shake tier-${o.tier}">${boxArt(o.tier, 'big shake')}<p>${t('box.opening')}</p></div></div>`;
  const done = o.stage === 'reveal', cw = winW(), x = done ? reelX({ ...o, t1: 0 }, cw) : reelX(o, cw);
  const cards = o.reel.ids.map((id, i) => {
    const c = items.find((y) => y.id === id); if (!c) return '';
    const r = c.r ?? 'com';
    return `<div class="bxc r-${r} ${i === WIN_AT ? 'win' : ''}"><span class="bxcp">${preview(c, lang)}</span><b>${esc(nm(c, lang))}</b></div>`;
  }).join('');
  const canEq = SLOT_OK.includes(it.type), left = S.boxes?.n?.[o.tier] ?? 0;
  const using = it.type === 'avatar' ? S.profile?.av?.e === it.emoji : S.shop?.eq?.[it.type] === it.id;
  const result = done ? `<div class="bxitem r-${res.r} rr-${res.r}"><span class="rtag">${t('rar.' + res.r)}</span><b>${esc(nm(it, lang))}</b><small>${esc(it.d[lang] ?? it.d.pt)}</small><em class="${res.dup ? 'dup' : 'new'}">${res.dup ? t('box.dup') : t('box.new')}</em></div>
    <div class="bxbtns">${canEq && !res.dup ? (using || o.eq ? `<span class="pvnote ok">✓ ${t('box.equipped')}</span>` : `<button class="btn" data-act="boxequip" data-slot="${it.type}" data-id="${it.id}">${t('box.equip')}</button>`) : ''}
      ${left ? `<button class="btn ${canEq && !res.dup ? 'ghost' : ''}" data-act="boxopen" data-tier="${o.tier}">${t('box.again', { n: left })}</button>` : ''}
      <button class="btn ghost" data-act="boxclose">${t('box.close')}</button></div>` : `<div class="bxbtns"><button class="btn ghost sm" data-act="boxskip">${t('box.skip')}</button></div>`;
  return `<div class="overlay boxov"><div class="bxwrap tier-${o.tier} ${done ? 'done rr-' + res.r : ''}">
    <h3 class="bxtitle">${t('box.t.' + o.tier)}</h3>
    <div class="bxwin"><i class="bxmark"></i><div class="bxreel" style="transform:translate3d(${x}px,0,0)">${cards}</div><i class="bxfade l"></i><i class="bxfade r"></i></div>
    ${result}${done && res.r === 'myt' ? '<i class="bxflash myt"></i><div class="bxmythic">★ ' + t('rar.myt') + ' ★</div>' : done && res.r === 'len' ? '<i class="bxflash"></i>' : ''}</div></div>`;
}
