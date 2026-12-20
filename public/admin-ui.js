// Painel de administracao (so em portugues). O servidor valida tudo: isto e so a interface.
export const AVATARS = ['🦊','🐯','🦁','🐼','🐸','🦉','🐙','🦄','🐲','🦅','🐺','🐻','🎩','👑','🃏','⭐','🔥','🌙','🍀','🎯','🚀','💎','🧿','🎲'];
export const AV_COLORS = 12;

const TABS = [['overview', 'Resumo'], ['users', 'Utilizadores'], ['rooms', 'Salas e torneios'], ['ads', 'Anúncios'], ['settings', 'Definições'], ['audit', 'Registo']];
const GNAME = { sueca: 'Sueca', bisca: 'Bisca', copas: 'Copas', domino: 'Dominó', damas: 'Damas', subedesce: 'Sobe e Desce', bingo: 'Bingo' };

const load = (tab, send, S) => {
  if (tab === 'overview' || tab === 'settings' || tab === 'ads') send({ t: 'admin:overview' });
  else if (tab === 'users') send({ t: 'admin:users', q: S.adm.q || '' });
  else if (tab === 'rooms') send({ t: 'admin:rooms' });
  else if (tab === 'audit') send({ t: 'admin:audit' });
};

export function adminOnMsg(S, m) {
  const a = S.adm;
  if (m.k === 'done') { a.refresh = true; return; }
  if (m.k === 'settings') { a.data.settings = m.d; a.refresh = true; return; }
  a.data[m.k] = m.d;
  if (m.k === 'overview') a.data.settings = m.d.settings;
}

export function adminView(S, { eur, esc, t }) {
  const a = S.adm, d = a.data;
  if (a.refresh) { a.refresh = false; setTimeout(() => S.__load?.(), 0); }
  const nav = `<div class="adtabs">${TABS.map(([k, l]) => `<button class="${a.tab === k ? 'on' : ''}" data-act="adm-tab" data-tab="${k}">${l}</button>`).join('')}</div>`;
  const dt = (x) => (x ? new Date(x).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  let body = '<p class="tag">A carregar…</p>';
  if (a.tab === 'overview' && d.overview) {
    const o = d.overview, by = Object.entries(o.house.byGame || {}).map(([g, v]) => `<div>${GNAME[g] || 'Torneios'}</div><div>${eur(v)}</div>`).join('');
    body = `<div class="stats"><div class="st"><b>${o.users}</b><small>Contas</small></div><div class="st"><b>${o.online}</b><small>Ligados agora</small></div><div class="st"><b>${o.rooms.open}</b><small>Salas abertas</small></div><div class="st"><b>${o.rooms.live}</b><small>Jogos em curso</small></div></div>
      <div class="panel"><h3>💰 Comissão acumulada (saldo demo)</h3><p class="adbig">${eur(o.house.rake)}</p><div class="kv"><div>Jogos concluídos</div><div>${o.house.roomsPlayed}</div>${by}<div>Saldo total dos jogadores</div><div>${eur(o.balances)}</div><div>Contas anónimas</div><div>${o.anon}</div><div>Anúncios vistos</div><div>${o.house.adViews}</div><div>Saldo dado por anúncios</div><div>${eur(o.house.adPaid)}</div></div></div>`;
  } else if (a.tab === 'users') {
    const rows = (d.users || []).map((u) => `<div class="adrow"><div class="adn"><b>${esc(u.name)}</b>${u.admin ? ' <em>admin</em>' : ''}${u.banned ? ' <em class="bad">suspensa</em>' : ''}${u.online ? ' <i class="on"></i>' : ''}<small>${esc(u.email)} · ${u.played} jogos · criada ${dt(u.created)}</small></div><b class="gold">${eur(u.balance)}</b>
      <div class="adact"><button class="btn sm ghost" data-act="adm-add" data-id="${u.id}" data-name="${esc(u.name)}">± Saldo</button><button class="btn sm ghost" data-act="adm-set" data-id="${u.id}" data-name="${esc(u.name)}">= Saldo</button>${u.admin ? '' : `<button class="btn sm ghost" data-act="adm-ban" data-id="${u.id}" data-on="${u.banned ? 0 : 1}" data-name="${esc(u.name)}">${u.banned ? 'Reativar' : 'Suspender'}</button>`}</div></div>`).join('') || '<p class="tag">Sem resultados.</p>';
    body = `<form data-form="adm-search" class="adsearch"><input name="q" value="${esc(a.q || '')}" placeholder="Procurar por nome, email ou id"><button class="btn sm">Procurar</button></form><div class="panel">${rows}</div>`;
  } else if (a.tab === 'rooms') {
    const rows = (d.rooms || []).map((r) => `<div class="adrow"><div class="adn"><b>${esc(r.name || r.game.split('+').map((g) => GNAME[g]).join(' + '))}</b>${r.isPrivate ? ' 🔒' : ''}<small>${r.status} · entrada ${eur(r.fee)} · comissão ${r.rakePct}% · ${r.players.length}/${r.seats}${r.players.length ? ' · ' + r.players.map(esc).join(', ') : ''}</small></div>
      <div class="adact"><button class="btn sm ghost" data-act="adm-close" data-id="${r.id}">Fechar e devolver entradas</button></div></div>`).join('') || '<p class="tag">Sem salas.</p>';
    body = `<div class="panel">${rows}</div><button class="btn sm ghost" data-act="adm-tab" data-tab="rooms">Atualizar</button>`;
  } else if (a.tab === 'settings' && d.settings) {
    const st = d.settings;
    body = `<div class="panel"><h3>Comissão da casa</h3><p class="tag">Fixa para todos os torneios. Os jogadores não a escolhem. A alteração aplica-se a salas ainda vazias; quem já entrou numa sala mantém a comissão que viu.</p>
      <form data-form="adm-rake" class="adsearch"><input name="pct" type="number" min="0" max="30" step="1" value="${st.rakePct}"><span>%</span><button class="btn sm">Guardar</button></form></div>
      <div class="panel"><h3>Jogos</h3><p class="tag">Desligar um jogo fecha as salas vazias e impede novas entradas. Os jogos em curso terminam normalmente.</p>
      ${Object.keys(GNAME).map((g) => { const on = !st.off.includes(g); return `<div class="adrow"><div class="adn"><b>${GNAME[g]}</b><small>${on ? 'ativo' : 'desativado'}</small></div><div class="adact"><button class="btn sm ${on ? 'ghost' : ''}" data-act="adm-game" data-game="${g}" data-on="${on ? 0 : 1}">${on ? 'Desativar' : 'Ativar'}</button></div></div>`; }).join('')}
      <p class="tag">Novos tipos de jogo exigem desenvolvimento: aqui só se ligam ou desligam os que existem.</p></div>`;
  } else if (a.tab === 'ads' && d.settings) {
    const ad = d.settings.ad, f = (n, l, v, extra = '') => `<label class="fld">${l}<input name="${n}" value="${esc(String(v))}" ${extra}></label>`;
    body = `<div class="panel"><h3>Anúncios (ganhar saldo)</h3><p class="tag">O jogador vê este espaço patrocinado durante alguns segundos e recebe saldo virtual. Isto é um espaço teu: para usar uma rede de anúncios (por exemplo Google AdSense) é preciso conta aprovada, o código da rede, e um aviso de consentimento de cookies, que ainda não estão ligados.</p>
      <form data-form="adm-ad" class="acctform"><label class="chk"><input type="checkbox" name="on" ${ad.on ? 'checked' : ''}><span>Anúncios ligados</span></label>
      ${f('reward', 'Saldo por anúncio (cêntimos)', ad.reward, 'type=number min=0 max=1000')}${f('seconds', 'Duração (segundos, 5–60)', ad.seconds, 'type=number min=5 max=60')}${f('perDay', 'Máximo por jogador por dia', ad.perDay, 'type=number min=0 max=100')}${f('cooldown', 'Intervalo entre anúncios (segundos)', ad.cooldown, 'type=number min=0 max=3600')}
      ${f('title', 'Título', ad.title, 'maxlength=60')}${f('text', 'Texto', ad.text, 'maxlength=200')}${f('url', 'Ligação (https://…, opcional)', ad.url, 'maxlength=300')}${f('cta', 'Texto do botão', ad.cta, 'maxlength=24')}
      <button class="btn sm" type="submit">Guardar</button></form></div>`;
  } else if (a.tab === 'audit') {
    body = `<div class="panel">${(d.audit || []).map((x) => `<div class="adrow"><div class="adn"><b>${esc(x.what)}</b><small>${dt(x.at)} · ${esc(x.who || '')}</small></div></div>`).join('') || '<p class="tag">Sem registos.</p>'}</div>`;
  }
  return `<div class="admin"><h2>⚙️ Administração</h2>${nav}${body}</div>`;
}

export function adminClick(S, el, send, render, confirmFn) {
  const a = el.dataset.act;
  if (!a.startsWith('adm-')) return false;
  S.__load = () => load(S.adm.tab, send, S) || render();
  if (a === 'adm-tab') { S.adm.tab = el.dataset.tab; load(S.adm.tab, send, S); render(); return true; }
  if (a === 'adm-add' || a === 'adm-set') {
    const set = a === 'adm-set';
    const v = prompt(set ? `Definir o saldo de ${el.dataset.name} para (€):` : `Somar ou subtrair ao saldo de ${el.dataset.name} (€, ex.: 5 ou -2,50):`);
    if (v == null || v.trim() === '') return true;
    const n = Number(v.replace(',', '.'));
    if (!Number.isFinite(n)) return true;
    const reason = prompt('Motivo (fica no registo):') || '';
    send({ t: 'admin:balance', id: el.dataset.id, mode: set ? 'set' : 'add', cents: Math.round(n * 100), reason });
    return true;
  }
  if (a === 'adm-ban') { if (confirmFn(`${el.dataset.on === '1' ? 'Suspender' : 'Reativar'} ${el.dataset.name}?`)) send({ t: 'admin:ban', id: el.dataset.id, on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-close') { if (confirmFn('Fechar a sala e devolver as entradas a todos?')) send({ t: 'admin:closeroom', id: el.dataset.id }); return true; }
  if (a === 'adm-game') { send({ t: 'admin:game', game: el.dataset.game, on: el.dataset.on === '1' }); return true; }
  return false;
}

export function adminSubmit(S, e, send) {
  const f = e.target.dataset?.form;
  if (f === 'adm-search') { e.preventDefault(); S.adm.q = new FormData(e.target).get('q'); send({ t: 'admin:users', q: S.adm.q }); return true; }
  if (f === 'adm-ad') { e.preventDefault(); const fd = new FormData(e.target); send({ t: 'admin:ad', on: fd.get('on') === 'on', reward: fd.get('reward'), seconds: fd.get('seconds'), perDay: fd.get('perDay'), cooldown: fd.get('cooldown'), title: fd.get('title'), text: fd.get('text'), url: fd.get('url'), cta: fd.get('cta') }); return true; }
  if (f === 'adm-rake') { e.preventDefault(); send({ t: 'admin:rake', pct: Number(new FormData(e.target).get('pct')) }); return true; }
  return false;
}
