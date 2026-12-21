// Moedas Arena, missões, merchandising, Clube (benefícios, estatísticas, suporte) e chat das salas.
// As moedas só se ganham por atividade; não se compram nem se trocam por saldo (€).
const dt = (ts, lang) => new Date(ts).toLocaleDateString(lang === 'pt' ? 'pt-PT' : lang === 'es' ? 'es-ES' : 'en-IE');

export const coinTxt = (n) => `🪙 ${Number(n).toLocaleString('pt-PT')}`;

/* ---------- acesso só para membros ---------- */
export function lockedView(S, { t }, k) {
  const open = S.shop?.club?.on !== false;
  return `<div class="panel locked"><div class="lockbig">🔒</div><h3>${t(k + '.locked')}</h3><p class="tag">${t(k + '.locked.t')}</p>
    ${open ? `<button class="btn big" data-act="nav" data-v="club">👑 ${t('club.join')}</button>` : `<p class="pvnote">${t('club.closed')}</p>`}</div>`;
}

/* ---------- missões e bónus diário ---------- */
export function missionsView(S, { t }) {
  const w = S.wallet;
  if (!w) return `<div class="panel">${t('connecting')}</div>`;
  if (w.locked) return lockedView(S, { t }, 'wal');
  const dBtn = w.daily.ready
    ? `<button class="btn big" data-act="daily">${t('wal.daily.claim', { c: w.daily.coins })}${w.daily.balance ? ` · +${(w.daily.balance / 100).toFixed(0)} €` : ''}</button>`
    : `<p class="pvnote ok">✓ ${t('wal.daily.done', { c: w.daily.coins })}</p>`;
  const ms = w.mis.map((m) => `<div class="mis ${m.n >= m.goal ? 'ok' : ''}"><div><b>${t('wal.m.' + m.id)}</b><div class="bar"><i style="width:${Math.round(100 * m.n / m.goal)}%"></i></div><small>${m.n}/${m.goal}</small></div>
    ${m.claimed ? `<span class="got">✓</span>` : m.n >= m.goal ? `<button class="btn sm" data-act="mission" data-id="${m.id}">+${m.reward} 🪙</button>` : `<span class="rw">+${m.reward} 🪙</span>`}</div>`).join('');
  const mon = w.monthly.ready ? `<button class="btn big ghost" data-act="monthly">${t('wal.monthly', { c: w.monthly.coins })}</button>` : `<p class="pvnote ok">✓ ${t('wal.monthly.done')}</p>`;
  return `<div class="wallet"><div class="wbal"><span>🪙</span><div><small>${t('wal.balance')}</small><b>${Number(w.coins).toLocaleString('pt-PT')}</b></div>${w.streak > 1 ? `<em class="stag">🔥 ${t('wal.streak', { n: w.streak })}</em>` : ''}</div>
    <p class="tag">${t('wal.rule')}</p>
    <div class="panel"><h3>${t('wal.daily')}</h3>${dBtn}</div>
    <div class="panel"><h3>${t('wal.missions')}</h3>${ms}</div>
    <div class="panel"><h3>${t('wal.more')}</h3><ul class="wmore"><li>📺 ${t('wal.more.ads')}</li><li>🏆 ${t('wal.more.leagues')}</li><li>👑 ${t('wal.more.club')}</li></ul>${mon}</div></div>`;
}

/* ---------- merchandising ---------- */
const CATS = ['all', 'acessorios', 'roupa', 'jogos', 'outros'];
export function merchView(S, { t, esc }) {
  const m = S.merch, w = S.wallet;
  if (!m) return `<div class="panel">${t('connecting')}</div>`;
  if (!m.on) return `<div class="panel"><p class="tag">${t('merch.off')}</p></div>`;
  if (m.locked) return lockedView(S, { t }, 'merch');
  const cat = CATS.includes(S.merchCat) ? S.merchCat : 'all';
  const coins = w?.coins ?? S.profile?.coins ?? 0;
  const chips = CATS.map((c) => `<button class="stab ${c === cat ? 'on' : ''}" data-act="merchcat" data-c="${c}">${t('merch.cat.' + c)}</button>`).join('');
  const cards = m.products.filter((p) => cat === 'all' || p.cat === cat).map((p) => {
    const ph = p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span>${esc(p.emoji)}</span>`;
    const disc = p.price < p.coins;
    let btn;
    if (p.stock < 1) btn = `<div class="sp-btn soon">${t('merch.sold')}</div>`;
    else if (coins < p.price) btn = `<div class="sp-btn soon">${t('merch.need', { n: p.price - coins })}</div>`;
    else btn = `<button class="sp-btn buy" data-act="merchbuy" data-id="${p.id}">${t('merch.get')}</button>`;
    return `<div class="prod ${p.club ? 'isclub' : ''}"><div class="ph">${ph}</div><div class="pt"><b>${esc(p.name)}</b>${p.club ? `<em class="stag c">${t('shop.club')}</em>` : ''}${p.desc ? `<small>${esc(p.desc)}</small>` : ''}
      <div class="pr">${disc ? `<s>${p.coins}</s> ` : ''}${p.price} 🪙</div>${p.stock > 0 && p.stock <= 8 ? `<small class="low">${t('merch.low', { n: p.stock })}</small>` : ''}${btn}</div></div>`;
  }).join('');
  const st = { new: 'merch.st.new', sent: 'merch.st.sent', delivered: 'merch.st.delivered', cancelled: 'merch.st.cancelled' };
  const orders = m.orders.length ? `<div class="panel"><h3>${t('merch.orders')}</h3>${m.orders.map((o) => `<div class="ord"><span><b>${esc(o.name)}</b><small>${o.id} · ${dt(o.at, S.lang)}${o.track ? ' · ' + esc(o.track) : ''}</small></span><span class="os ${o.status}">${t(st[o.status])}</span></div>`).join('')}</div>` : '';
  return `<div class="merch"><div class="wbal sm"><span>🪙</span><div><small>${t('wal.balance')}</small><b>${Number(coins).toLocaleString('pt-PT')}</b></div></div>
    <p class="tag">${t('merch.rule')}</p>${m.discount ? `<p class="pvnote">👑 ${t('merch.disc', { n: m.discount })}</p>` : ''}
    <div class="stabs">${chips}</div><div class="pgrid">${cards || `<p class="tag">${t('merch.empty')}</p>`}</div>${orders}
    <p class="tag center">${t('merch.ship')}</p></div>`;
}
export function orderModal(S, { t, esc }) {
  const p = S.merch?.products.find((x) => x.id === S.order); if (!p) return '';
  const a = S.merch.addr ?? {};
  const f = (n, ph, req = true, ac = '') => `<input name="${n}" ${req ? 'required' : ''} maxlength="100" value="${esc(a[n] ?? '')}" placeholder="${t('merch.f.' + n)}" autocomplete="${ac}">`;
  return `<div class="overlay"><div class="crbox" role="dialog"><h3>${esc(p.emoji)} ${esc(p.name)}</h3><p class="tag">${t('merch.confirm', { n: p.price })}</p>
    <form data-form="order" class="acctform"><input type="hidden" name="id" value="${p.id}">
    ${f('name', '', true, 'name')}${f('line', '', true, 'street-address')}<div class="two">${f('zip', '', true, 'postal-code')}${f('city', '', true, 'address-level2')}</div>${f('country', '', true, 'country-name')}${f('phone', '', false, 'tel')}
    <p class="tag">${t('merch.privacy')}</p>
    <div class="row center"><button class="btn" type="submit">${t('merch.send')}</button><button type="button" class="btn ghost" data-act="order-close">${t('cr.cancel')}</button></div></form></div></div>`;
}

/* ---------- Clube: benefícios, estatísticas, suporte ---------- */
export const CLUB_ICONS = ['🎁', '📺', '📊', '🏠', '🏆', '🚀', '🎨', '🛍', '✨', '💬'];
export function benefits({ t }) {
  return `<div class="cben">${CLUB_ICONS.map((ic, i) => `<div class="b"><i>${ic}</i><b>${t('club.b' + (i + 1))}</b><span>${t('club.b' + (i + 1) + 'd')}</span></div>`).join('')}</div>`;
}
export function statsPanel(S, { t, esc, gameLabel }) {
  const st = S.stats;
  if (!st || st.locked) return `<div class="panel locked"><h3>📊 ${t('club.stats')}</h3><p class="tag">👑 ${t('club.stats.locked')}</p></div>`;
  if (!st.total) return `<div class="panel"><h3>📊 ${t('club.stats')}</h3><p class="tag">${t('club.stats.none')}</p></div>`;
  const ser = st.series, min = Math.min(0, ...ser), max = Math.max(0, ...ser), span = max - min || 1, W = 300, H = 90;
  const pts = ser.map((v, i) => `${ser.length > 1 ? (i * W / (ser.length - 1)).toFixed(1) : W / 2},${(H - (v - min) / span * H).toFixed(1)}`).join(' ');
  const zero = (H - (0 - min) / span * H).toFixed(1);
  const rows = Object.entries(st.byGame).sort((a, b) => b[1].n - a[1].n).map(([g, x]) => `<div class="sbar"><span>${esc(g === 'tour' ? t('tour.name') : gameLabel(g))}</span><div class="bar"><i style="width:${Math.round(100 * x.w / x.n)}%"></i></div><small>${x.w}/${x.n} · ${x.net >= 0 ? '+' : '−'}${(Math.abs(x.net) / 100).toFixed(2).replace('.', ',')} €</small></div>`).join('');
  return `<div class="panel"><h3>📊 ${t('club.stats')}</h3><svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="${t('club.stats.net')}"><line x1="0" x2="${W}" y1="${zero}" y2="${zero}" /><polyline points="${pts}"/></svg><small class="dim">${t('club.stats.net')}</small>${rows}</div>`;
}
export function supportBox(S, { t }) {
  const club = S.profile?.club?.active;
  return `<div class="panel"><h3>💬 ${t('club.support')}${club ? ` <em class="stag c">${t('club.support.prio')}</em>` : ''}</h3>
    <form data-form="support" class="acctform"><textarea name="text" required minlength="5" maxlength="600" rows="3" placeholder="${t('club.support.ph')}"></textarea><button class="btn sm" type="submit">${t('club.support.send')}</button></form>${S.supported ? `<p class="pvnote ok">✓ ${t('club.support.ok')}</p>` : ''}</div>`;
}

/* ---------- chat das salas (fora do render principal: mantém foco e texto) ---------- */
let dock, sig = '', ctx;
const line = (m, me, esc, muted) => muted.has(m.uid) ? '' : `<div class="cmsg ${me ? 'mine' : ''} ${m.emo ? 'emo' : ''}"><b class="${m.c ? 'gold' : ''}">${esc(m.n)}${m.c ? ' 👑' : ''}</b> <span>${esc(m.txt)}</span>${me ? '' : `<button data-c="rep" data-u="${m.uid}" data-n="${esc(m.n)}" data-x="${esc(m.txt)}" aria-label="report">🚩</button><button data-c="mute" data-u="${m.uid}" aria-label="mute">🔇</button>`}</div>`;
const emoTray = (S) => { const packs = S.profile?.emotes ?? []; return packs.length ? `<div class="emotray">${packs.map((p) => p.emojis.map((e, i) => `<button data-c="emote" data-e="${p.id}:${i}" aria-label="emote">${e}</button>`).join('')).join('')}</div>` : ''; };
export function initChat(c) {
  ctx = c;
  dock = document.createElement('div'); dock.id = 'chatdock'; document.body.appendChild(dock);
  // o teclado do telemovel nao tapa a caixa de escrita: acompanha a area visivel
  const vv = window.visualViewport, fit = () => { const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; dock.style.setProperty('--kb', kb + 'px'); const l = document.getElementById('chatlog'); if (l) l.scrollTop = l.scrollHeight; };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  dock.addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return; const { S, send, t, toast } = ctx, k = b.dataset.c;
    if (k === 'toggle') { S.chatOpen = !S.chatOpen; S.chatUnread = 0; sig = ''; syncChat(); if (S.chatOpen) dock.querySelector('input')?.focus(); }
    else if (k === 'emote') { send({ t: 'chat', emote: b.dataset.e }); sig = ''; syncChat(); }
    else if (k === 'emo') { send({ t: 'chat', text: b.dataset.e }); S.chatOpen = false; sig = ''; syncChat(); }
    else if (k === 'mute') { S.muted.add(b.dataset.u); toast(t('chat.muted'), true); sig = ''; syncChat(); }
    else if (k === 'rep') { send({ t: 'report', uid: b.dataset.u, name: b.dataset.n, text: b.dataset.x }); toast(t('chat.reported'), true); }
  });
  dock.addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.querySelector('input'); if (i.value.trim()) { ctx.send({ t: 'chat', text: i.value }); i.value = ''; ctx.S.chatOpen = false; sig = ''; syncChat(); } });
}
export function syncChat() {
  if (!dock) return;
  const { S, t, esc } = ctx, r = S.room?.room;
  const on = !!r && r.chat !== 'off';
  const log = S.chatlog?.[r?.id] ?? [];
  const next = on ? `${r.id}|${r.chat}|${S.chatOpen ? 1 : 0}|${S.muted.size}|${S.chatUnread || 0}` : '';
  if (next === sig) return; sig = next;
  if (!on) { dock.innerHTML = ''; return; }
  const emo = ['👍', '😂', '🔥', '🍀', '👏', '😮', '😢', '🎉', '🤝', '😎'].map((e) => `<button type="button" data-c="emo" data-e="${e}">${e}</button>`).join('');
  const sheet = S.chatOpen ? `<div class="chatsheet"><div class="chead"><b>💬 ${t('chat.title')}</b><button data-c="toggle" aria-label="close">✕</button></div>
    <div id="chatlog" class="clog">${log.length ? log.map((m) => line(m, m.uid === S.user?.id, esc, S.muted)).join('') : `<p class="dim">${t('chat.empty')}</p>`}</div>
    <div class="emo">${emo}</div>
    ${emoTray(S)}${r.chat === 'on' ? `<form class="cin"><input enterkeyhint="send" maxlength="120" placeholder="${t('chat.ph')}" autocomplete="off"><button class="btn sm">➤</button></form>` : ''}</div>` : '';
  dock.classList.toggle('open', !!S.chatOpen);
  dock.innerHTML = `${S.chatOpen ? '<div class="cbackdrop" data-c="toggle"></div>' : ''}${sheet}<button class="chatfab" data-c="toggle" aria-label="chat">💬${S.chatUnread ? `<i>${S.chatUnread}</i>` : ''}</button>`;
  const el = document.getElementById('chatlog'); if (el) el.scrollTop = el.scrollHeight;
}
export function chatIn(m) {
  const { S, esc } = ctx;
  (S.chatlog ??= {})[m.rid] ??= []; const L = S.chatlog[m.rid]; L.push(m.m); if (L.length > 40) L.shift();
  if (S.muted.has(m.m.uid)) return;
  if (!S.chatOpen) {
    let f = document.getElementById('chatfloat'); if (!f) { f = document.createElement('div'); f.id = 'chatfloat'; document.body.appendChild(f); }
    const b = document.createElement('div'); b.className = 'cbub' + (m.m.uid === S.user?.id ? ' mine' : '') + (m.m.emo ? ' emo' : ''); b.innerHTML = `<b>${esc(m.m.n ?? '')}</b> ${esc(m.m.txt ?? '')}`;
    f.appendChild(b); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => b.classList.add('out'), 5200); setTimeout(() => b.remove(), 5800);
  }
  const el = document.getElementById('chatlog');
  if (S.chatOpen && el) { el.querySelector('p.dim')?.remove(); el.insertAdjacentHTML('beforeend', line(m.m, m.m.uid === S.user?.id, esc, S.muted)); el.scrollTop = el.scrollHeight; }
  else if (m.m.uid !== S.user?.id) { S.chatUnread = (S.chatUnread || 0) + 1; sig = ''; syncChat(); }
}
