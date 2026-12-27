// Painel de administracao (so em portugues). O servidor valida tudo: isto e so a interface.
export const AVATARS = ['🦊','🐯','🦁','🐼','🐸','🦉','🐙','🦄','🐲','🦅','🐺','🐻','🎩','👑','🃏','⭐','🔥','🌙','🍀','🎯','🚀','💎','🧿','🎲'];
export const AV_COLORS = 12;

const TABS = [['overview', 'Resumo'], ['stats', 'Gráficos'], ['system', 'Sistema'], ['users', 'Utilizadores'], ['rooms', 'Salas e torneios'], ['ads', 'Anúncios'], ['shop', 'Loja e Clube'], ['leagues', 'Ligas'], ['merch', 'Merchandising'], ['leads', 'Pedidos'], ['support', 'Suporte'], ['settings', 'Definições'], ['audit', 'Registo']];
const ITEMS = 'fr-gold fr-flame fr-emerald fr-ice av-ninja av-wizard av-robot dk-gold dk-red tb-blue tb-red pc-gold pc-blue';
const ymd = (ts) => new Date(ts).toISOString().slice(0, 10);
const GNAME = { sueca: 'Sueca', bisca: 'Bisca', copas: 'Copas', domino: 'Dominó', damas: 'Damas', galo: 'Galo', stop: 'Stop', moinho: 'Moinho', subedesce: 'Sobe e Desce', bingo: 'Bingo' };

const load = (tab, send, S) => {
  if (tab === 'overview' || tab === 'settings' || tab === 'ads' || tab === 'shop') send({ t: 'admin:overview' });
  else if (tab === 'stats') send({ t: 'admin:stats' });
  else if (tab === 'system') send({ t: 'admin:system' });
  else if (tab === 'users') send({ t: 'admin:users', q: S.adm.q || '' });
  else if (tab === 'rooms') send({ t: 'admin:rooms' });
  else if (tab === 'leagues') send({ t: 'admin:leagues' });
  else if (tab === 'merch') { send({ t: 'admin:products' }); send({ t: 'admin:orders' }); }
  else if (tab === 'leads') send({ t: 'admin:leads' });
  else if (tab === 'support') send({ t: 'admin:support' });
  else if (tab === 'audit') send({ t: 'admin:audit' });
};


const bars = (rows, f, { color = '#3ecf8e', fmt = (v) => v } = {}) => {
  const vals = rows.map((r) => r[f]), max = Math.max(1, ...vals), W = 300, H = 70, bw = W / rows.length;
  return `<svg viewBox="0 0 ${W} ${H + 16}" class="chart" role="img" aria-label="${f}">${rows.map((r, i) => { const h = Math.round((r[f] / max) * H); return `<rect x="${(i * bw + 1).toFixed(1)}" y="${H - h}" width="${(bw - 2).toFixed(1)}" height="${Math.max(h, r[f] ? 1 : 0)}" rx="1.5" fill="${color}"><title>${r.d}: ${fmt(r[f])}</title></rect>`; }).join('')}
    <text x="0" y="${H + 12}" font-size="8" fill="#9aa3b5">${rows[0].d.slice(5)}</text><text x="${W}" y="${H + 12}" font-size="8" fill="#9aa3b5" text-anchor="end">${rows[rows.length - 1].d.slice(5)}</text><text x="0" y="8" font-size="8" fill="#9aa3b5">máx ${fmt(max)}</text></svg>`;
};

export function adminOnMsg(S, m) {
  const a = S.adm;
  if (m.k === 'done') { a.refresh = true; return; }
  if (m.k === 'settings') { a.data.settings = m.d; a.refresh = true; return; }
  if (m.k === 'backup') { const url = URL.createObjectURL(new Blob([m.d.json], { type: 'application/json' })), el = document.createElement('a'); el.href = url; el.download = m.d.name; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); a.refresh = true; return; }
  a.data[m.k] = m.d;
  if (m.k === 'overview') a.data.settings = m.d.settings;
}


const TIERN = [['bronze', '🥉 Bronze'], ['silver', '🥈 Prata'], ['gold', '🥇 Ouro']];
const itemOpts = (S, esc) => `<option value="">— nenhum —</option>` + (S.shop?.items ?? []).filter((i) => !i.def && !i.club && i.type !== 'emote' && i.type !== 'pass').map((i) => `<option value="${i.id}">${esc(i.n?.pt ?? i.id)} (${i.id})</option>`).join('');
const boxFields = (S, esc, k) => `<div class="agrid">${TIERN.map(([t, l]) => `<label class="fld">${l}<input type="number" name="${k}${t}" min="0" max="50" value="0" inputmode="numeric"></label>`).join('')}</div><label class="fld">Skin / item<select name="${k}item">${itemOpts(S, esc)}</select></label>`;
function giftModal(S, esc) {
  const g = S.adm.gift; if (!g) return '';
  if (g.tour) {
    return `<div class="overlay"><form class="crbox" data-form="adm-tour" data-stop="1"><h3>🏆 Novo torneio oficial</h3>
      <label class="fld">Nome<input name="name" value="Taça Arena" maxlength="28" required></label>
      <div class="fld"><span>Jogos (por ordem)</span><div class="agrid">${Object.keys(GNAME).filter((x) => x !== 'stop').map((x) => `<label class="chk"><input type="checkbox" name="g_${x}" ${x === 'sueca' ? 'checked' : ''}><span>${GNAME[x]}</span></label>`).join('')}</div></div>
      <label class="fld">Entrada (fichas, 0 = grátis)<input type="number" name="fee" min="0" value="0"></label>
      ${[1, 2, 3].map((n) => `<details ${n === 1 ? 'open' : ''}><summary>Prémio do ${n}º lugar</summary>${boxFields(S, esc, 'p' + n)}</details>`).join('')}
      <label class="chk"><input type="checkbox" name="repeat" checked><span>Abrir outro igual quando este começar</span></label>
      <p class="tag">Só caixas e skins. Nunca fichas nem dinheiro.</p>
      <div class="row center"><button class="btn">Criar torneio</button><button type="button" class="btn ghost" data-act="adm-gclose">Cancelar</button></div></form></div>`;
  }
  const who = g.to ? ({ online: 'quem está online', club: 'todo o Clube', all: 'TODOS os membros' })[g.to] : esc(g.name || '');
  return `<div class="overlay"><form class="crbox" data-form="adm-gift" data-stop="1"><h3>📦 Prémio para ${who}</h3>
    ${boxFields(S, esc, 'g')}
    <label class="fld">Dias de Clube (0 = nenhum)<input type="number" name="club" min="0" max="3650" value="0" inputmode="numeric"></label>
    <label class="fld">Mensagem (opcional)<input name="note" maxlength="80" placeholder="Ex.: Obrigado por jogares!"></label>
    ${g.to ? `<p class="pvnote neg">Isto vai para ${who}. Não dá para desfazer.</p>` : ''}
    <div class="row center"><button class="btn">Dar prémio</button><button type="button" class="btn ghost" data-act="adm-gclose">Cancelar</button></div></form></div>`;
}
const readBox = (fd, k) => ({ boxes: TIERN.map(([t]) => ({ tier: t, n: Number(fd.get(k + t) || 0) })).filter((b) => b.n > 0), item: fd.get(k + 'item') || undefined });

export function adminView(S, { eur, esc, t }) {
  const real = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';
  const a = S.adm, d = a.data;
  if (a.refresh) { a.refresh = false; setTimeout(() => S.__load?.(), 0); }
  const nav = `<div class="adtabs">${TABS.map(([k, l]) => `<button class="${a.tab === k ? 'on' : ''}" data-act="adm-tab" data-tab="${k}">${l}</button>`).join('')}</div>`;
  const dt = (x) => (x ? new Date(x).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  let body = '<p class="tag">A carregar…</p>';
  if (a.tab === 'overview' && d.overview) {
    const o = d.overview, by = Object.entries(o.house.byGame || {}).map(([g, v]) => `<div>${GNAME[g] || 'Torneios'}</div><div>${eur(v)}</div>`).join('');
    body = `<div class="stats"><div class="st"><b>${o.users}</b><small>Contas</small></div><div class="st"><b>${o.online}</b><small>Ligados agora</small></div><div class="st"><b>${o.rooms.open}</b><small>Salas abertas</small></div><div class="st"><b>${o.rooms.live}</b><small>Jogos em curso</small></div></div>
      <div class="panel"><h3>💰 Comissão acumulada (saldo demo)</h3><p class="adbig">${eur(o.house.rake)}</p><div class="kv"><div>Jogos concluídos</div><div>${o.house.roomsPlayed}</div>${by}<div>Saldo total dos jogadores</div><div>${eur(o.balances)}</div><div>Contas anónimas</div><div>${o.anon}</div><div>Anúncios vistos</div><div>${o.house.adViews}</div><div>Saldo dado por anúncios</div><div>${eur(o.house.adPaid)}</div></div></div>`;
  } else if (a.tab === 'stats' && d.stats) {
    const { series, kpi } = d.stats, pct = (n, m) => (m ? Math.round((100 * n) / m) + '%' : '—');
    const card = (title, f, o) => `<div class="panel chartbox"><h3>${title}</h3>${bars(series, f, o)}</div>`;
    body = `<div class="stats"><div class="st"><b>${kpi.users}</b><small>Contas</small></div><div class="st"><b>${kpi.wau}</b><small>Ativos 7 dias</small></div><div class="st"><b>${kpi.mau}</b><small>Ativos 30 dias</small></div><div class="st"><b>${kpi.retained == null ? '—' : kpi.retained + '%'}</b><small>Voltaram (contas com +7 dias)</small></div></div>
      <div class="stats"><div class="st"><b>${kpi.clubActive}</b><small>Membros do Clube</small></div><div class="st"><b>${pct(kpi.clubActive, kpi.users)}</b><small>Conversão em Clube</small></div><div class="st"><b>${real(kpi.club30)}</b><small>Receita Clube (30 d)</small></div><div class="st"><b>${eur(kpi.shop30 || 0)}</b><small>Cosméticos e presentes 30 dias</small></div><div class="st"><b>${eur(kpi.rake30)}</b><small>Comissão demo (30 d)</small></div></div>
      ${card('👥 Jogadores ativos por dia', 'dau', { color: '#5aa9ff' })}${card('🆕 Novas contas por dia', 'signups', { color: '#b57bff' })}${card('🎲 Jogos concluídos por dia', 'games')}
      ${card('👑 Receita do Clube por dia (Stripe)', 'club', { color: '#f4c04a', fmt: (v) => real(v) })}${card('💶 Comissão demo por dia', 'rake', { color: '#f4c04a', fmt: (v) => eur(v) })}
      <p class="tag">A receita do Clube é a recebida pela Stripe (já com IVA incluído). A comissão é saldo de demonstração, sem valor real. Os dias anteriores a esta versão não têm dados.</p>
      <button class="btn sm ghost" data-act="adm-tab" data-tab="stats">Atualizar</button>`;
  } else if (a.tab === 'system' && d.system) {
    const y = d.system, old = y.lastBackup ? Math.floor((Date.now() - y.lastBackup.at) / 86400000) : null;
    const errs = y.errors.map((e) => `<div class="hrow"><span class="hg">${e.src === 'client' ? '📱' : '🖥'}</span><span class="hn"><b>${esc(e.msg)}${e.n > 1 ? ` ×${e.n}` : ''}</b><small>${dt(e.at)}${e.extra ? ' · ' + esc(e.extra) : ''}</small>${e.stack ? `<pre class="errst">${esc(e.stack)}</pre>` : ''}</span></div>`).join('');
    body = `<div class="panel"><h3>💾 Cópia de segurança</h3>
      <p class="tag">${y.lastBackup ? `Última cópia descarregada: ${dt(y.lastBackup.at)} (${y.lastBackup.users} contas) por ${esc(y.lastBackup.by)}.` : 'Ainda nunca descarregaste uma cópia.'}</p>
      ${old == null || old > 7 ? `<p class="pvnote neg">⚠ Convém descarregar uma cópia pelo menos uma vez por semana.</p>` : ''}
      <button class="btn" data-act="adm-backup">⬇ Descarregar cópia (JSON)</button>
      <p class="tag">${y.remote ? 'Os dados estão guardados na base de dados (Supabase).' : 'Os dados estão num ficheiro do servidor, com uma cópia diária local (7 dias).'} A cópia descarregada não inclui palavras-passe nem sessões. ${y.users} contas.</p></div>
    <div class="panel"><h3>🛠 Erros (${y.errs24} nas últimas 24 h hoje)</h3>${errs || '<p class="tag">Sem erros registados. 🎉</p>'}
      ${y.errors.length ? '<button class="btn sm ghost" data-act="adm-errclear">Limpar registo</button>' : ''}</div>
    <button class="btn sm ghost" data-act="adm-tab" data-tab="system">Atualizar</button>`;
  } else if (a.tab === 'leads') {
    const L = [...(d.leads || [])].reverse(), KN = { company: 'Empresa', school: 'Escola', event: 'Evento', other: 'Outro' }, ST = { new: 'novo', contacted: 'contactado', done: 'concluído' };
    body = `<div class="panel"><h3>🏢 Pedidos de orçamento (empresas e eventos)</h3>${L.map((x) => `<div class="adrow"><div class="adn"><b>${esc(x.name)}${x.company ? ' · ' + esc(x.company) : ''}</b> <em>${ST[x.status] || x.status}</em><small>${KN[x.kind] || x.kind}${x.people ? ' · ' + x.people + ' pessoas' : ''} · ${dt(x.at)} · <a href="mailto:${esc(x.email)}">${esc(x.email)}</a>${x.phone ? ' · ' + esc(x.phone) : ''}</small><small>${esc(x.msg)}</small></div>
      <div class="adact"><button class="btn sm ghost" data-act="adm-lead" data-id="${x.id}" data-st="contacted">Contactado</button><button class="btn sm ghost" data-act="adm-lead" data-id="${x.id}" data-st="done">Concluído</button><button class="btn sm ghost" data-act="adm-lead" data-id="${x.id}" data-st="del">Apagar</button></div></div>`).join('') || '<p class="tag">Ainda sem pedidos.</p>'}</div>`;
  } else if (a.tab === 'users') {
    const rows = (d.users || []).map((u) => `<div class="adrow"><div class="adn"><b>${esc(u.name)}</b>${u.admin ? ' <em>admin</em>' : ''}${u.banned ? ' <em class="bad">suspensa</em>' : ''}${u.online ? ' <i class="on"></i>' : ''}<small>${esc(u.email)} · ${u.played} jogos · criada ${dt(u.created)}</small></div><b class="gold">${eur(u.balance)}</b>
      <div class="adact"><button class="btn sm ghost" data-act="adm-add" data-id="${u.id}" data-name="${esc(u.name)}">± Saldo</button><button class="btn sm ghost" data-act="adm-set" data-id="${u.id}" data-name="${esc(u.name)}">= Saldo</button><button class="btn sm ghost" data-act="adm-item" data-id="${u.id}" data-name="${esc(u.name)}">🎁 Item</button><button class="btn sm ghost" data-act="adm-gift" data-id="${u.id}" data-name="${esc(u.name)}">📦 Prémio</button><button class="btn sm ghost" data-act="adm-club" data-id="${u.id}" data-name="${esc(u.name)}">👑 Clube</button><button class="btn sm ghost" data-act="adm-reset" data-id="${u.id}" data-name="${esc(u.name)}">♻️ Reset</button><button class="btn sm ghost" data-act="adm-coins" data-id="${u.id}" data-name="${esc(u.name)}">🪙 Moedas (${u.coins ?? 0})</button><button class="btn sm ghost" data-act="adm-mute" data-id="${u.id}" data-name="${esc(u.name)}">🔇 Chat</button>${u.admin ? '' : `<button class="btn sm ghost" data-act="adm-ban" data-id="${u.id}" data-on="${u.banned ? 0 : 1}" data-name="${esc(u.name)}">${u.banned ? 'Reativar' : 'Suspender'}</button>`}</div></div>`).join('') || '<p class="tag">Sem resultados.</p>';
    body = `<form data-form="adm-search" class="adsearch"><input name="q" value="${esc(a.q || '')}" placeholder="Procurar por nome, email ou id"><button class="btn sm">Procurar</button></form><div class="panel"><div class="adact"><button class="btn sm" data-act="adm-gift" data-to="online">📦 Dar a quem está online</button><button class="btn sm ghost" data-act="adm-gift" data-to="club">📦 Dar a todo o Clube</button><button class="btn sm ghost" data-act="adm-gift" data-to="all">📦 Dar a TODOS</button></div></div><div class="panel">${rows}</div>`;
  } else if (a.tab === 'rooms') {
    const rows = (d.rooms || []).map((r) => `<div class="adrow"><div class="adn"><b>${esc(r.name || r.game.split('+').map((g) => GNAME[g]).join(' + '))}</b>${r.isPrivate ? ' 🔒' : ''}<small>${r.status} · entrada ${eur(r.fee)} · comissão ${r.rakePct}% · ${r.players.length}/${r.seats}${r.players.length ? ' · ' + r.players.map(esc).join(', ') : ''}</small></div>
      <div class="adact"><button class="btn sm ghost" data-act="adm-close" data-id="${r.id}">Fechar e devolver entradas</button></div></div>`).join('') || '<p class="tag">Sem salas.</p>';
    body = `<div class="panel"><h3>🏆 Torneios oficiais</h3><p class="tag">Cria um torneio com prémios (caixas, skins, dias de Clube). Nunca fichas nem dinheiro.</p><button class="btn sm" data-act="adm-tour">Criar torneio oficial</button></div><div class="panel">${rows}</div><button class="btn sm ghost" data-act="adm-tab" data-tab="rooms">Atualizar</button>`;
  } else if (a.tab === 'settings' && d.settings) {
    const st = d.settings;
    body = `<div class="panel"><h3>Comissão da casa</h3><p class="tag">Fixa para todos os torneios. Os jogadores não a escolhem. A alteração aplica-se a salas ainda vazias; quem já entrou numa sala mantém a comissão que viu.</p>
      <form data-form="adm-rake" class="adsearch"><input name="pct" type="number" min="0" max="30" step="1" value="${st.rakePct}"><span>%</span><button class="btn sm">Guardar</button></form></div>
      <div class="panel"><h3>Jogos</h3><p class="tag">Desligar um jogo fecha as salas vazias e impede novas entradas. Os jogos em curso terminam normalmente.</p>
      ${[...Object.keys(GNAME), 'duelo', 'farsante'].map((g) => { const on = !st.off.includes(g); return `<div class="adrow"><div class="adn"><b>${GNAME[g] ?? (g === 'farsante' ? '🎭 Farsante (impostor)' : '⚔️ Duelo (3D)')}</b><small>${on ? 'ativo' : 'desativado'}</small></div><div class="adact"><button class="btn sm ${on ? 'ghost' : ''}" data-act="adm-game" data-game="${g}" data-on="${on ? 0 : 1}">${on ? 'Desativar' : 'Ativar'}</button></div></div>`; }).join('')}
      <p class="tag">Novos tipos de jogo exigem desenvolvimento: aqui só se ligam ou desligam os que existem.</p></div>`;
  } else if (a.tab === 'ads' && d.settings) {
    const ad = d.settings.ad, f = (n, l, v, extra = '') => `<label class="fld">${l}<input name="${n}" value="${esc(String(v))}" ${extra}></label>`;
    body = `<div class="panel"><h3>Anúncios (ganhar saldo)</h3><p class="tag">O jogador vê este espaço patrocinado durante alguns segundos e recebe saldo virtual. Isto é um espaço teu: para usar uma rede de anúncios (por exemplo Google AdSense) é preciso conta aprovada, o código da rede, e um aviso de consentimento de cookies, que ainda não estão ligados.</p>
      <form data-form="adm-ad" class="acctform"><label class="chk"><input type="checkbox" name="on" ${ad.on ? 'checked' : ''}><span>Anúncios ligados</span></label>
      ${f('reward', 'Saldo por anúncio (cêntimos)', ad.reward, 'type=number min=0 max=1000')}${f('seconds', 'Duração (segundos, 5–60)', ad.seconds, 'type=number min=5 max=60')}${f('perDay', 'Máximo por jogador por dia', ad.perDay, 'type=number min=0 max=100')}${f('cooldown', 'Intervalo entre anúncios (segundos)', ad.cooldown, 'type=number min=0 max=3600')}
      ${f('title', 'Título', ad.title, 'maxlength=60')}${f('text', 'Texto', ad.text, 'maxlength=200')}${f('url', 'Ligação (https://…, opcional)', ad.url, 'maxlength=300')}${f('cta', 'Texto do botão', ad.cta, 'maxlength=24')}
      <button class="btn sm" type="submit">Guardar</button></form></div>`;
  } else if (a.tab === 'shop' && d.settings) {
    const sh = d.settings.shop ?? { on: true, preview: true };
    const C = d.settings.club ?? {}, cf = (n, l, v, x = '') => `<label class="fld">${l}<input name="${n}" value="${esc(String(v ?? ''))}" type="number" min="0" step="any" ${x}></label>`;
    const clubPanel = `<div class="panel"><h3>👑 Subscrição do Clube</h3><p class="tag">O Clube dá acesso às Moedas Arena, às missões e ao merchandising. Fechar a subscrição impede novos membros e renovações; quem já é membro mantém os benefícios até ao fim do período.</p>
      <div class="adrow"><div class="adn"><b>Subscrição</b><small>${C.on ? 'ABERTA: os jogadores podem subscrever' : 'FECHADA: ninguém novo entra nem renova'}</small></div><div class="adact"><button class="btn sm ${C.on ? 'ghost' : ''}" data-act="adm-clubon" data-on="${C.on ? 0 : 1}">${C.on ? 'Fechar' : 'Abrir'}</button></div></div>
      <form data-form="adm-clubcfg" class="acctform">
      ${cf('priceMonth', 'Preço mensal (€)', (C.priceMonth ?? 0) / 100)}${cf('priceYear', 'Preço anual (€)', (C.priceYear ?? 0) / 100)}
      ${cf('daily', 'Moedas por dia (bónus diário)', C.daily)}${cf('streakStep', 'Moedas extra por cada dia seguido', C.streakStep)}${cf('streakMax', 'Máximo de moedas extra por sequência', C.streakMax)}${cf('monthly', 'Moedas do bónus mensal', C.monthly)}
      ${cf('mPlay', 'Missão «jogar 3 partidas» (moedas)', C.mPlay)}${cf('mPaid', 'Missão «sala com entrada» (moedas)', C.mPaid)}${cf('mAds', 'Missão «ver 2 anúncios» (moedas)', C.mAds)}
      ${cf('balanceDaily', 'Saldo demo diário do Clube (€)', (C.balanceDaily ?? 0) / 100)}${cf('discount', 'Desconto em merchandising (%)', C.discount)}${cf('freeRooms', 'Salas personalizadas por dia sem Clube', C.freeRooms)}
      ${cf('w1', 'Torneio semanal: moedas 1.º', C.weekly?.[0])}${cf('w2', 'Torneio semanal: moedas 2.º', C.weekly?.[1])}${cf('w3', 'Torneio semanal: moedas 3.º', C.weekly?.[2])}
      <button class="btn sm" type="submit">Guardar</button></form></div>`;
    body = clubPanel + `<div class="panel"><h3>Loja e Clube</h3><p class="tag">Só aparência (molduras, avatares, baralhos, mesas, peças) e o Clube (sem anúncios e itens exclusivos). Nada dá saldo, prémios nem vantagem nos jogos.</p>
      <div class="adrow"><div class="adn"><b>Loja</b><small>${sh.on ? 'ligada' : 'desligada'}</small></div><div class="adact"><button class="btn sm ${sh.on ? 'ghost' : ''}" data-act="adm-shop" data-k="on" data-v="${sh.on ? 0 : 1}">${sh.on ? 'Desligar' : 'Ligar'}</button></div></div>
      <div class="adrow"><div class="adn"><b>Pacotes e presentes (dinheiro real, Stripe)</b><small>${d.settings.packs?.on === false ? 'DESLIGADOS' : 'LIGADOS'} — cosméticos e códigos de Clube pagos com cartão; nunca dão vantagem no jogo</small></div><div class="adact"><button class="btn sm ${d.settings.packs?.on === false ? '' : 'ghost'}" data-act="adm-packs" data-v="${d.settings.packs?.on === false ? 1 : 0}">${d.settings.packs?.on === false ? 'Ligar' : 'Desligar'}</button></div></div>
      <div class="adrow"><div class="adn"><b>Loja rotativa</b><small>${sh.rotate === false ? 'DESLIGADA: todos os itens estão sempre à venda' : 'LIGADA: todos os dias só 6 itens + 1 destaque estão à venda (muda à meia-noite UTC)'}</small></div><div class="adact"><button class="btn sm ${sh.rotate === false ? '' : 'ghost'}" data-act="adm-shop" data-k="rotate" data-v="${sh.rotate === false ? 1 : 0}">${sh.rotate === false ? 'Ligar rotação' : 'Desligar rotação'}</button></div></div>
      <div class="adrow"><div class="adn"><b>Itens com saldo de demonstração</b><small>${sh.balance ? 'LIGADO: os itens da loja pagam-se com o saldo (€ virtual) do jogador' : 'DESLIGADO: os itens seguem o modo pré-visualização / pagamentos'}</small></div><div class="adact"><button class="btn sm ${sh.balance ? 'ghost' : ''}" data-act="adm-shop" data-k="balance" data-v="${sh.balance ? 0 : 1}">${sh.balance ? 'Desligar' : 'Ligar'}</button></div></div>
      <div class="adrow"><div class="adn"><b>Modo pré-visualização (Clube)</b><small>(só funciona se o servidor tiver CLUB_PREVIEW=1) ${sh.preview ? 'LIGADO: todos os itens e o Clube ativam-se grátis, sem cobrar (não há pagamentos ligados)' : 'DESLIGADO: comprar devolve "pagamentos ainda não ligados"; só tu podes dar itens'}</small></div><div class="adact"><button class="btn sm ${sh.preview ? 'ghost' : ''}" data-act="adm-shop" data-k="preview" data-v="${sh.preview ? 0 : 1}">${sh.preview ? 'Desligar' : 'Ligar'}</button></div></div>
      <p class="tag">Para cobrar a sério falta ligar um processador de pagamentos (por exemplo Stripe), com conta tua, entidade e faturação. Até lá, deixa a pré-visualização desligada quando quiseres impedir ativações grátis e dá itens e Clube aos utilizadores no separador Utilizadores (botões 🎁 e 👑).</p>
      <p class="tag">Ativações em pré-visualização até agora: <b>${d.overview?.shopActs ?? 0}</b> · Moedas Arena em circulação: <b>${d.overview?.coins ?? 0}</b></p></div>
      <div class="panel"><h3>Acesso antecipado (só Clube)</h3><p class="tag">Os jogos marcados só abrem a membros do Clube; os outros veem "Acesso antecipado" até os abrires a todos.</p>
      ${Object.keys(GNAME).map((g) => { const on = (d.settings.early ?? []).includes(g); return `<div class="adrow"><div class="adn"><b>${GNAME[g]}</b><small>${on ? 'só Clube' : 'aberto a todos'}</small></div><div class="adact"><button class="btn sm ${on ? '' : 'ghost'}" data-act="adm-early" data-game="${g}" data-on="${on ? 0 : 1}">${on ? 'Abrir a todos' : 'Só Clube'}</button></div></div>`; }).join('')}</div>
      <div class="panel"><h3>Torneio semanal do Clube</h3><p class="tag">Todas as semanas é criada uma liga só para membros, com prémios em Moedas Arena (300 / 150 / 75) pagos automaticamente no fim.</p>
      <div class="adrow"><div class="adn"><b>Criação automática</b><small>${d.settings.weekly === false ? 'desligada' : 'ligada'}</small></div><div class="adact"><button class="btn sm ghost" data-act="adm-weekly" data-on="${d.settings.weekly === false ? 1 : 0}">${d.settings.weekly === false ? 'Ligar' : 'Desligar'}</button></div></div></div>`;
  } else if (a.tab === 'leagues') {
    const e = a.edit, f = (n, l, v, x = '') => `<label class="fld">${l}<input name="${n}" value="${esc(String(v ?? ''))}" ${x}></label>`;
    const rows = (d.leagues || []).map((l) => `<div class="adrow"><div class="adn"><b>${esc(l.name)}</b>${l.on ? '' : ' <em class="bad">desligada</em>'}<small>${l.game === 'any' ? 'todos os jogos' : GNAME[l.game]} · ${ymd(l.start)} → ${ymd(l.end)} · ${l.players} inscritos${l.sponsor?.name ? ' · ' + esc(l.sponsor.name) : ''}</small></div>
      <div class="adact"><button class="btn sm ghost" data-act="adm-ledit" data-id="${l.id}">Editar</button><button class="btn sm ghost" data-act="adm-lon" data-id="${l.id}" data-on="${l.on ? 0 : 1}">${l.on ? 'Desligar' : 'Ligar'}</button><button class="btn sm ghost" data-act="adm-ldel" data-id="${l.id}" data-name="${esc(l.name)}">Apagar</button></div></div>`).join('') || '<p class="tag">Ainda não há ligas.</p>';
    body = `<div class="panel"><h3>Ligas patrocinadas</h3><p class="tag">Inscrição grátis. Os pontos vêm dos jogos em salas com entrada (5 por jogo, 25 por vitória). Prémios reais de patrocinadores exigem regulamento próprio: convém rever com um advogado antes de lançar.</p>${rows}</div>
      <div class="panel"><h3>${e ? 'Editar liga' : 'Nova liga'}</h3><form data-form="adm-league" class="acctform"><input type="hidden" name="id" value="${esc(e?.id ?? '')}">
      ${f('name', 'Nome', e?.name, 'maxlength=60 required')}${f('sponsor', 'Patrocinador (nome)', e?.sponsor?.name, 'maxlength=40')}${f('url', 'Ligação do patrocinador (https://…, opcional)', e?.sponsor?.url, 'maxlength=300')}
      <label class="fld">Jogo<select name="game">${['any', ...Object.keys(GNAME)].map((g) => `<option value="${g}" ${(e?.game ?? 'any') === g ? 'selected' : ''}>${g === 'any' ? 'Todos os jogos' : GNAME[g]}</option>`).join('')}</select></label>
      ${f('start', 'Início', ymd(e?.start ?? Date.now()), 'type=date required')}${f('end', 'Fim', ymd(e?.end ?? Date.now() + 30 * 86400000), 'type=date required')}
      ${f('p1', '1.º prémio', e?.prizes?.[0]?.label, 'maxlength=40')}${f('p2', '2.º prémio', e?.prizes?.[1]?.label, 'maxlength=40')}${f('p3', '3.º prémio', e?.prizes?.[2]?.label, 'maxlength=40')}${f('desc', 'Descrição curta', e?.desc, 'maxlength=200')}
      <label class="chk"><input type="checkbox" name="club" ${e?.club ? 'checked' : ''}><span>👑 Só para membros do Clube</span></label>
      ${f('c1', 'Moedas 1.º lugar (opcional)', e?.coins?.[0], 'type=number min=0')}${f('c2', 'Moedas 2.º lugar', e?.coins?.[1], 'type=number min=0')}${f('c3', 'Moedas 3.º lugar', e?.coins?.[2], 'type=number min=0')}
      <button class="btn sm" type="submit">${e ? 'Guardar alterações' : 'Criar liga'}</button>${e ? ' <button class="btn sm ghost" type="button" data-act="adm-lnew">Cancelar</button>' : ''}</form></div>`;
  } else if (a.tab === 'merch') {
    const e = a.pedit, f = (n, l, v, x = '') => `<label class="fld">${l}<input name="${n}" value="${esc(String(v ?? ''))}" ${x}></label>`;
    const ST = { new: 'Nova', sent: 'Enviada', delivered: 'Entregue', cancelled: 'Cancelada' };
    const prods = (d.products || []).map((p) => `<div class="adrow"><div class="adn"><b>${esc(p.emoji)} ${esc(p.name)}</b>${p.on ? '' : ' <em class="bad">oculto</em>'}<small>${p.coins} 🪙 · stock ${p.stock} · ${p.cat}</small></div>
      <div class="adact"><button class="btn sm ghost" data-act="adm-pedit" data-id="${p.id}">Editar</button><button class="btn sm ghost" data-act="adm-pon" data-id="${p.id}" data-on="${p.on ? 0 : 1}">${p.on ? 'Ocultar' : 'Mostrar'}</button><button class="btn sm ghost" data-act="adm-pdel" data-id="${p.id}" data-name="${esc(p.name)}">Apagar</button></div></div>`).join('') || '<p class="tag">Sem produtos.</p>';
    const ords = (d.orders || []).map((o) => `<div class="adrow"><div class="adn"><b>${o.id} · ${esc(o.name)}</b> <em class="${o.status === 'cancelled' ? 'bad' : ''}">${ST[o.status]}</em><small>${dt(o.at)} · ${o.coins} 🪙 · ${esc(o.uname)}${o.email ? ' (' + esc(o.email) + ')' : ''}<br>${esc(o.addr.name)} — ${esc(o.addr.line)}, ${esc(o.addr.zip)} ${esc(o.addr.city)}, ${esc(o.addr.country)}${o.addr.phone ? ' · ' + esc(o.addr.phone) : ''}${o.track ? '<br>Seguimento: ' + esc(o.track) : ''}</small></div>
      ${['new', 'sent'].includes(o.status) ? `<div class="adact">${o.status === 'new' ? `<button class="btn sm" data-act="adm-osent" data-id="${o.id}">Marcar enviada</button>` : ''}<button class="btn sm ghost" data-act="adm-odone" data-id="${o.id}">Entregue</button><button class="btn sm ghost" data-act="adm-ocancel" data-id="${o.id}">Cancelar e devolver 🪙</button></div>` : ''}</div>`).join('') || '<p class="tag">Sem encomendas.</p>';
    const on = d.settings?.merch?.on !== false;
    body = `<div class="panel"><h3>Merchandising</h3><p class="tag">Só membros do Clube com subscrição ativa veem a loja e trocam Moedas Arena por produtos reais. As moedas só se ganham por atividade e nunca se convertem a partir do saldo. O stock, o envio e a faturação são da tua responsabilidade. As moradas só tu as vês, usa-as só para o envio.</p>
      <div class="adrow"><div class="adn"><b>Loja de merchandising</b><small>${on ? 'ligada' : 'desligada'}</small></div><div class="adact"><button class="btn sm ghost" data-act="adm-merchon" data-on="${on ? 0 : 1}">${on ? 'Desligar' : 'Ligar'}</button></div></div></div>
      <div class="panel"><h3>Produtos</h3>${prods}</div>
      <div class="panel"><h3>${e ? 'Editar produto' : 'Novo produto'}</h3><form data-form="adm-product" class="acctform"><input type="hidden" name="id" value="${esc(e?.id ?? '')}">
      ${f('name', 'Nome', e?.name, 'maxlength=60 required')}${f('emoji', 'Emoji (se não houver foto)', e?.emoji ?? '🎁', 'maxlength=4')}${f('img', 'Foto (https://…, opcional)', e?.img, 'maxlength=300')}${f('desc', 'Descrição curta', e?.desc, 'maxlength=200')}
      ${f('coins', 'Preço em Moedas Arena', e?.coins ?? 500, 'type=number min=1 required')}${f('stock', 'Stock', e?.stock ?? 10, 'type=number min=0 required')}
      <label class="fld">Categoria<select name="cat">${['acessorios', 'roupa', 'jogos', 'outros'].map((c) => `<option value="${c}" ${(e?.cat ?? 'acessorios') === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <button class="btn sm" type="submit">${e ? 'Guardar' : 'Criar produto'}</button>${e ? ' <button class="btn sm ghost" type="button" data-act="adm-pnew">Cancelar</button>' : ''}</form></div>
      <div class="panel"><h3>Encomendas</h3>${ords}</div>`;
  } else if (a.tab === 'support') {
    const s = d.support ?? { tickets: [], reports: [] };
    body = `<div class="panel"><h3>Pedidos de suporte</h3><p class="tag">Os membros do Clube aparecem primeiro.</p>${s.tickets.map((x) => `<div class="adrow"><div class="adn"><b>${x.club ? '👑 ' : ''}${esc(x.name)}</b>${x.open ? '' : ' <em>fechado</em>'}<small>${dt(x.at)}${x.email ? ' · ' + esc(x.email) : ''}<br>${esc(x.text)}</small></div>${x.open ? `<div class="adact"><button class="btn sm ghost" data-act="adm-tkdone" data-id="${x.id}">Fechar</button></div>` : ''}</div>`).join('') || '<p class="tag">Sem pedidos.</p>'}</div>
      <div class="panel"><h3>Denúncias do chat</h3>${s.reports.map((x) => `<div class="adrow"><div class="adn"><b>${esc(x.target)}</b> denunciado por ${esc(x.from)}${x.open ? '' : ' <em>tratado</em>'}<small>${dt(x.at)} · “${esc(x.text)}”</small></div>${x.open ? `<div class="adact"><button class="btn sm" data-act="adm-mute" data-id="${x.targetId}" data-name="${esc(x.target)}">Silenciar</button><button class="btn sm ghost" data-act="adm-tkdone" data-id="${x.id}">Tratado</button></div>` : ''}</div>`).join('') || '<p class="tag">Sem denúncias.</p>'}</div>`;
  } else if (a.tab === 'audit') {
    body = `<div class="panel">${(d.audit || []).map((x) => `<div class="adrow"><div class="adn"><b>${esc(x.what)}</b><small>${dt(x.at)} · ${esc(x.who || '')}</small></div></div>`).join('') || '<p class="tag">Sem registos.</p>'}</div>`;
  }
  return `<div class="admin"><h2>⚙️ Administração</h2>${nav}${body}${giftModal(S, esc)}</div>`;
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

  if (a === 'adm-gift') { S.adm.gift = { id: el.dataset.id, to: el.dataset.to, name: el.dataset.name }; if (!S.shop) send({ t: 'shop' }); render(); return true; }
  if (a === 'adm-tour') { S.adm.gift = { tour: true }; if (!S.shop) send({ t: 'shop' }); render(); return true; }
  if (a === 'adm-gclose') { S.adm.gift = null; render(); return true; }
  if (a === 'adm-ban') { if (confirmFn(`${el.dataset.on === '1' ? 'Suspender' : 'Reativar'} ${el.dataset.name}?`)) send({ t: 'admin:ban', id: el.dataset.id, on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-close') { if (confirmFn('Fechar a sala e devolver as entradas a todos?')) send({ t: 'admin:closeroom', id: el.dataset.id }); return true; }
  if (a === 'adm-reset') { if (confirm(`Repor a conta de ${el.dataset.name} ao estado inicial?\nApaga itens, caixas, saldo, moedas, Clube, estatísticas e histórico. Mantém login e nome.`)) { send({ t: 'admin:reset', id: el.dataset.id }); if (el.dataset.id === S.user?.id) setTimeout(() => location.reload(), 900); setTimeout(() => send({ t: 'admin:users', q: S.adm.q || '' }), 600); } return true; }
  if (a === 'adm-item') { const it = prompt(`Item para dar a ${el.dataset.name}:\n${ITEMS}`); if (it && it.trim()) send({ t: 'admin:grant', id: el.dataset.id, item: it.trim() }); return true; }
  if (a === 'adm-club') { const d = prompt(`Dias de Clube para dar a ${el.dataset.name} (1-3650, 3650 = ~10 anos). Escreve 0 para RETIRAR o Clube:`, '30'); if (d === '0') send({ t: 'admin:grant', id: el.dataset.id, revoke: true }); else if (d && Number(d) > 0) send({ t: 'admin:grant', id: el.dataset.id, club: Number(d) }); return true; }
  if (a === 'adm-packs') { send({ t: 'admin:packs', on: el.dataset.v === '1' }); return true; }
  if (a === 'adm-lead') { if (el.dataset.st === 'del') { if (confirmFn('Apagar este pedido?')) send({ t: 'admin:leadset', id: el.dataset.id, del: true }); } else send({ t: 'admin:leadset', id: el.dataset.id, status: el.dataset.st }); return true; }
  if (a === 'adm-shop') { send({ t: 'admin:shop', [el.dataset.k]: el.dataset.v === '1' }); return true; }
  if (a === 'adm-ledit') { S.adm.edit = (S.adm.data.leagues || []).find((l) => l.id === el.dataset.id) ?? null; render(); return true; }
  if (a === 'adm-lnew') { S.adm.edit = null; render(); return true; }
  if (a === 'adm-lon') { send({ t: 'admin:league', id: el.dataset.id, on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-ldel') { if (confirmFn(`Apagar a liga "${el.dataset.name}" e a classificação?`)) send({ t: 'admin:leaguedel', id: el.dataset.id }); return true; }
  if (a === 'adm-clubon') { send({ t: 'admin:club', on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-coins') { const v = prompt(`Moedas a dar (ou tirar, com -) a ${el.dataset.name}:`, '100'); if (v && Number(v)) send({ t: 'admin:coins', id: el.dataset.id, coins: Number(v), reason: prompt('Motivo (fica no registo):') || '' }); return true; }
  if (a === 'adm-mute') { const v = prompt(`Silenciar o chat de ${el.dataset.name} durante quantas horas? (0 = reativar)`, '24'); if (v != null && v !== '') send({ t: 'admin:mute', id: el.dataset.id, hours: Number(v) }); return true; }
  if (a === 'adm-early') { send({ t: 'admin:early', game: el.dataset.game, on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-weekly') { send({ t: 'admin:weekly', on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-merchon') { send({ t: 'admin:merchon', on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-pedit') { S.adm.pedit = (S.adm.data.products || []).find((p) => p.id === el.dataset.id) ?? null; render(); return true; }
  if (a === 'adm-pnew') { S.adm.pedit = null; render(); return true; }
  if (a === 'adm-pon') { send({ t: 'admin:product', id: el.dataset.id, on: el.dataset.on === '1' }); return true; }
  if (a === 'adm-pdel') { if (confirmFn(`Apagar o produto "${el.dataset.name}"?`)) send({ t: 'admin:productdel', id: el.dataset.id }); return true; }
  if (a === 'adm-osent') { const tr = prompt('Código de seguimento (opcional):') ?? ''; send({ t: 'admin:order', id: el.dataset.id, status: 'sent', track: tr }); return true; }
  if (a === 'adm-odone') { send({ t: 'admin:order', id: el.dataset.id, status: 'delivered' }); return true; }
  if (a === 'adm-ocancel') { if (confirmFn('Cancelar a encomenda? As moedas e o stock são devolvidos.')) send({ t: 'admin:order', id: el.dataset.id, status: 'cancelled' }); return true; }
  if (a === 'adm-tkdone') { send({ t: 'admin:ticket', id: el.dataset.id }); return true; }
  if (a === 'adm-game') { send({ t: 'admin:game', game: el.dataset.game, on: el.dataset.on === '1' }); return true; }
  return false;
}

export function adminSubmit(S, e, send) {
  const f = e.target.dataset?.form;
  if (f === 'adm-gift') {
    e.preventDefault(); const fd = new FormData(e.target), g = S.adm.gift, b = readBox(fd, 'g'), club = Number(fd.get('club') || 0);
    if (!b.boxes.length && !b.item && !club) return true;
    send({ t: 'admin:gift', ...(g.to ? { to: g.to } : { id: g.id }), boxes: b.boxes, item: b.item, club: club || undefined, note: String(fd.get('note') || '').trim() });
    S.adm.gift = null; return true;
  }
  if (f === 'adm-tour') {
    e.preventDefault(); const fd = new FormData(e.target), games = Object.keys(GNAME).filter((x) => fd.get('g_' + x));
    const pr = [1, 2, 3].map((n) => { const b = readBox(fd, 'p' + n); return b.boxes.length || b.item ? { boxes: b.boxes, item: b.item } : null; });
    const k = pr.filter(Boolean).length; if (!games.length || !k) return true;
    send({ t: 'admin:tour', name: fd.get('name'), games, fee: Number(fd.get('fee') || 0), prizes: pr, repeat: fd.get('repeat') === 'on', payout: k > 2 ? 'podium' : k > 1 ? 'top2' : 'winner' });
    S.adm.gift = null; return true;
  }
  if (f === 'adm-search') { e.preventDefault(); S.adm.q = new FormData(e.target).get('q'); send({ t: 'admin:users', q: S.adm.q }); return true; }
  if (f === 'adm-ad') { e.preventDefault(); const fd = new FormData(e.target); send({ t: 'admin:ad', on: fd.get('on') === 'on', reward: fd.get('reward'), seconds: fd.get('seconds'), perDay: fd.get('perDay'), cooldown: fd.get('cooldown'), title: fd.get('title'), text: fd.get('text'), url: fd.get('url'), cta: fd.get('cta') }); return true; }
  if (f === 'adm-league') {
    e.preventDefault(); const fd = new FormData(e.target), id = fd.get('id');
    send({ t: 'admin:league', ...(id ? { id } : {}), name: fd.get('name'), sponsor: fd.get('sponsor'), url: fd.get('url'), game: fd.get('game'), desc: fd.get('desc'),
      start: Date.parse(fd.get('start') + 'T00:00:00'), end: Date.parse(fd.get('end') + 'T23:59:59'), prizes: [fd.get('p1'), fd.get('p2'), fd.get('p3')].filter(Boolean), club: fd.get('club') === 'on', coins: [fd.get('c1'), fd.get('c2'), fd.get('c3')].filter(Boolean).map(Number) });
    S.adm.edit = null; return true;
  }
  if (f === 'adm-product') {
    e.preventDefault(); const fd = new FormData(e.target), id = fd.get('id');
    send({ t: 'admin:product', ...(id ? { id } : {}), name: fd.get('name'), emoji: fd.get('emoji'), img: fd.get('img'), desc: fd.get('desc'), coins: fd.get('coins'), stock: fd.get('stock'), cat: fd.get('cat') });
    S.adm.pedit = null; return true;
  }
  if (f === 'adm-clubcfg') {
    e.preventDefault(); const fd = new FormData(e.target), n = (k) => Number(fd.get(k));
    send({ t: 'admin:club', priceMonth: Math.round(n('priceMonth') * 100), priceYear: Math.round(n('priceYear') * 100), daily: n('daily'), streakStep: n('streakStep'), streakMax: n('streakMax'), monthly: n('monthly'), mPlay: n('mPlay'), mPaid: n('mPaid'), mAds: n('mAds'), balanceDaily: Math.round(n('balanceDaily') * 100), discount: n('discount'), freeRooms: n('freeRooms'), weekly: [n('w1'), n('w2'), n('w3')] });
    return true;
  }
  if (f === 'adm-rake') { e.preventDefault(); send({ t: 'admin:rake', pct: Number(new FormData(e.target).get('pct')) }); return true; }
  return false;
}
