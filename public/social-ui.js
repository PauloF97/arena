// Social: mensagens privadas entre amigos e equipas (vistas). A logica de cliques fica no app.js.
const time = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function pmLogHtml(S, ctx) {
  const { esc, t } = ctx, p = S.pm; if (!p) return '';
  if (!p.msgs.length) return `<p class="dim center">${t('pm.empty')}</p>`;
  return p.msgs.map((m) => `<div class="xm ${m.f ? 'mine' : ''}"><span>${esc(m.x)}</span><small>${time(m.at)}</small></div>`).join('');
}
export function pmView(S, ctx) {
  const { esc, t } = ctx, p = S.pm; if (!p) return '';
  return `<div class="overlay" data-act="pm-close"><div class="crbox flbox pmbox" role="dialog" data-stop="1">
    <div class="fl-top"><h2 class="pmh"><span>💬</span><span class="pmn">${esc(p.name)}</span><i class="dot ${p.on ? "on" : ""}"></i></h2><span class="fl-b"><button class="btn sm ghost" data-act="pm-report" title="${t('pm.report')}">🚩</button><button class="btn sm ghost" data-act="pm-close" data-btn="1">✕</button></span></div>
    <div id="pmlog" class="chatlog">${pmLogHtml(S, ctx)}</div>
    <div class="fl-s"><input id="pmSay" maxlength="120" autocomplete="off" placeholder="${t('pm.ph')}"><button class="btn sm" data-act="pm-send">${t('tm.send')}</button></div></div></div>`;
}

export function tmLogHtml(S, ctx) {
  const { esc } = ctx, tm = S.team?.team; if (!tm) return '';
  return tm.chat.map((m) => m.sys ? `<div class="xm sys"><span>${esc(m.x)}</span></div>` : `<div class="xm ${m.uid === S.user?.id ? 'mine' : ''}"><b>${esc(m.n)}</b><span>${esc(m.x)}</span><small>${time(m.ts)}</small></div>`).join('');
}
export function tlHtml(S, ctx) {
  const { esc, t } = ctx, l = S.tl; if (!l) return '';
  if (!l.res.length) return `<p class="dim center">${t('tm.nores')}</p>`;
  return l.res.map((x, i) => `<div class="fl-row"><span class="fl-who" style="cursor:default"><span class="tmtag">${esc(x.tag)}</span><span class="fl-n"><b>${esc(x.name)}</b><small>${t('tm.of', { a: x.n, b: x.max })} · 🏆 ${x.tr}${x.desc ? ' · ' + esc(x.desc) : ''}</small></span></span>${x.n >= x.max ? `<span class="tag">${t('tm.full')}</span>` : x.open ? `<button class="btn sm" data-act="tm-join" data-id="${esc(x.id)}">${t('tm.join')}</button>` : `<span class="tag">${t('tm.lock')}</span>`}</div>`).join('');
}
export function teamView(S, ctx) {
  if (!S.teamOpen) return '';
  const { esc, t, avatar, getLang } = ctx, tm = S.team?.team, me = S.user?.id;
  const head = `<div class="fl-top"><h2>🛡 ${tm ? `<span class="tmtag">${esc(tm.tag)}</span> ${esc(tm.name)}` : t('tm.title')}</h2><button class="btn sm ghost" data-act="tm-close" data-btn="1">✕</button></div>`;
  if (S.team == null) return `<div class="overlay" data-act="tm-close"><div class="crbox flbox" data-stop="1">${head}<p class="dim center">${t('loading')}</p></div></div>`;
  if (!tm) {
    return `<div class="overlay" data-act="tm-close"><div class="crbox flbox" role="dialog" data-stop="1">${head}<p class="dim">${t('tm.none')}</p>
      <h4>➕ ${t('tm.create')}</h4>
      <div class="tmform"><input id="tmName" maxlength="20" placeholder="${t('tm.name')}" autocomplete="off"><input id="tmTag" maxlength="4" placeholder="${t('tm.tag')}" autocomplete="off" autocapitalize="characters"><input id="tmDesc" maxlength="100" placeholder="${t('tm.desc')}" autocomplete="off">
      <label class="fl-hide"><input type="checkbox" id="tmOpen" checked> ${t('tm.open')}</label><button class="btn" data-act="tm-create">${t('tm.create')}</button></div>
      <h4>🏆 ${t('tm.top')}</h4><div class="fl-s"><input id="tmq" maxlength="20" placeholder="${t('tm.search')}" autocomplete="off"></div><div id="tmres" class="fl-res">${tlHtml(S, ctx)}</div></div></div>`;
  }
  const mine = tm.owner === me, tab = S.tmTab ?? 'chat';
  const tabs = ['chat', 'members', 'invite', ...(mine ? ['settings'] : [])].map((k) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="tm-tab" data-v="${k}">${{ chat: '💬 ' + t('tm.chat'), members: '👥 ' + t('tm.members'), invite: '➕ ' + t('tm.invite').split(' ')[0], settings: '⚙' }[k]}</button>`).join('');
  let body = '';
  if (tab === 'chat') body = `<div id="tmlog" class="chatlog">${tmLogHtml(S, ctx)}</div><div class="fl-s"><input id="tmSay" maxlength="120" autocomplete="off" placeholder="${t('tm.say')}"><button class="btn sm" data-act="tm-say">${t('tm.send')}</button></div>`;
  else if (tab === 'members') body = tm.members.map((m) => `<div class="fl-row"><button class="fl-who" data-act="pubp" data-u="${esc(m.id)}">${avatar(m.name, { size: 'sm', av: m.av, fx: m.fx })}<span class="fl-n"><b>${esc(m.name)}${m.role === 'owner' ? ' 👑' : ''}</b><small><i class="dot ${m.on ? 'on' : ''}"></i>${m.on ? t('fl.on') : t('fl.off')} · 🏆 ${m.tr}</small></span></button>${mine && m.id !== me ? `<span class="fl-b"><button class="btn sm ghost" data-act="tm-xfer" data-u="${esc(m.id)}" data-n="${esc(m.name)}" title="${t('tm.xfer')}">👑</button><button class="btn sm ghost" data-act="tm-kick" data-u="${esc(m.id)}" data-n="${esc(m.name)}" title="${t('tm.kick')}">✕</button></span>` : ''}</div>`).join('');
  else if (tab === 'invite') {
    const ids = new Set(tm.members.map((m) => m.id)), on = (S.fl?.friends ?? []).filter((c) => c.on && !ids.has(c.id));
    body = on.length ? on.map((c) => `<div class="fl-row"><span class="fl-who" style="cursor:default">${avatar(c.name, { size: 'sm', av: c.av, fx: c.fx })}<span class="fl-n"><b>${esc(c.name)}</b></span></span><button class="btn sm" data-act="tm-inv" data-u="${esc(c.id)}" data-n="${esc(c.name)}">✉ ${t('tm.invite').split(' ')[0]}</button></div>`).join('') : `<p class="dim center">${t('tm.noinv')}</p>`;
  } else body = `<div class="tmform"><input id="tmDesc" maxlength="100" value="${esc(tm.desc)}" placeholder="${t('tm.desc')}"><label class="fl-hide"><input type="checkbox" id="tmOpen" ${tm.open ? 'checked' : ''}> ${t('tm.open')}</label><button class="btn" data-act="tm-save">${t('tm.save')}</button><button class="btn ghost" data-act="tm-disband">${t('tm.disband')}</button></div>`;
  return `<div class="overlay" data-act="tm-close"><div class="crbox flbox" role="dialog" data-stop="1">${head}
    <p class="tag">${tm.desc ? esc(tm.desc) + ' · ' : ''}${t('tm.of', { a: tm.n, b: tm.max })} · 🏆 ${tm.tr} ${t('tm.tr')} · ${tm.open ? '🔓' : '🔒'}</p>
    <div class="chips tmtabs">${tabs}</div>${body}
    ${mine ? '' : `<div class="row center"><button class="btn sm ghost" data-act="tm-leave">${t('tm.leave')}</button></div>`}</div></div>`;
}
