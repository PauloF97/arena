// Prémios (admin/torneios) e trocas entre amigos: vistas. A lógica de cliques fica no app.js.
const itemName = (S, id, lang) => { const it = S.shop?.items?.find((x) => x.id === id); return it ? (it.n[lang] ?? it.n.pt) : id; };

export function prizeText(S, p, ctx) {
  const { t, getLang } = ctx, out = [];
  const bx = p.boxes ? Object.entries(p.boxes) : p.box ? [[p.box.tier, p.box.n]] : [];
  for (const [k, n] of bx) out.push(`📦 ${n}× ${t('box.t.' + k)}`);
  if (p.item) out.push(`🎁 ${itemName(S, p.item, getLang())}`);
  if (p.club) out.push(`👑 ${t('pz.club', { n: p.club })}`);
  return out.join(' · ');
}
export function prizeChips(S, prizes, ctx) {
  if (!prizes?.some(Boolean)) return '';
  const { esc, t } = ctx, med = ['🥇', '🥈', '🥉'];
  return `<div class="pzrow">${prizes.map((p, i) => (p ? `<span class="pzchip">${med[i]} ${esc(prizeText(S, p, ctx))}</span>` : '')).join('')}</div>`;
}
export function prizeModal(S, ctx) {
  const { esc, t } = ctx, list = S.profile?.prizes; if (!list?.length || S.room) return '';
  return `<div class="overlay"><div class="crbox pzbox" role="dialog" data-stop="1"><h3>🏆 ${t('pz.title')}</h3>
    ${list.map((z) => `<div class="pzitem"><b>${esc(prizeText(S, z.p, ctx))}</b><small class="dim">${z.why === 'tour' ? t('pz.tour') : t('pz.admin')}${z.note ? ` · ${esc(z.note)}` : ''}${z.dup ? ` · ${t('pz.dup')}` : ''}</small></div>`).join('')}
    <div class="row center"><button class="btn" data-act="pz-ok">${t('pz.ok')}</button></div></div></div>`;
}
const tile = (S, id, n, sel, act, side, ctx) => `<button type="button" class="trit ${sel ? 'on' : ''}" data-act="${act}" data-id="${id}" data-side="${side}">${ctx.esc(itemName(S, id, ctx.getLang()))}${n > 1 ? ` <small>×${n}</small>` : ''}${sel > 1 ? ` <b>(${sel})</b>` : ''}</button>`;
export function tradeView(S, ctx) {
  if (!S.trOpen) return '';
  const { esc, t, getLang } = ctx, d = S.tr, c = S.trc;
  const nm = (ids) => ids.map((i) => esc(itemName(S, i, getLang()))).join(', ');
  const offers = (d?.open ?? []).map((o) => `<div class="trrow"><div><b>${esc(o.who?.name ?? '?')}</b><small class="dim">${o.mine ? t('tr.you') : t('tr.they')}: ${nm(o.give)}<br>${o.mine ? t('tr.they') : t('tr.you')}: ${nm(o.want)}</small></div>
    <span class="fl-b">${o.mine ? '' : `<button class="btn sm" data-act="tr-acc" data-id="${o.id}">${t('tr.accept')}</button>`}<button class="btn sm ghost" data-act="tr-dec" data-id="${o.id}">${o.mine ? t('tr.cancel') : t('tr.decline')}</button></span></div>`).join('') || `<p class="dim center">${t('tr.none')}</p>`;
  let comp = '';
  if (c) {
    const cnt = (a, id) => a.filter((x) => x === id).length;
    const mine = S.trp?.mine ?? [], theirs = S.trp?.items ?? [];
    comp = `<h4>${t('tr.with', { n: esc(c.name) })}</h4>
      <p class="tag">${t('tr.give')}</p><div class="trgrid">${mine.map((i) => tile(S, i.id, i.n, cnt(c.give, i.id), 'tr-tg', 'give', ctx)).join('') || `<span class="dim">${t('tr.noitems')}</span>`}</div>
      <p class="tag">${t('tr.want')}</p><div class="trgrid">${S.trpErr ? `<span class="dim">${t(S.trpErr)}</span>` : theirs.map((i) => tile(S, i.id, 1, cnt(c.want, i.id), 'tr-tg', 'want', ctx)).join('') || `<span class="dim">${t('tr.noitems')}</span>`}</div>
      <div class="row center"><button class="btn" data-act="tr-send" ${c.give.length && c.want.length ? '' : 'disabled'}>${t('tr.send')}</button></div>`;
  }
  return `<div class="overlay" data-act="tr-close"><div class="crbox flbox" role="dialog" data-stop="1"><div class="fl-top"><h2>🔁 ${t('tr.title')}</h2><button class="btn sm ghost" data-act="tr-close">✕</button></div>
    ${d && !d.club ? `<p class="tag">👑 ${t('tr.club')}</p>` : ''}<p class="tag">${t('tr.hint')}</p>${offers}${comp}</div></div>`;
}
