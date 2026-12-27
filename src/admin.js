// Painel de administracao: so contas cujo email esta em ADMIN_EMAILS (variavel de ambiente).
import { series, dayKey, exportData, daily } from './ops.js';
import { GAMES } from './rooms.js';
import { publicProfile, ensure } from './profile.js';
import { cleanAd } from './ads.js';
import { START_BALANCE } from './store.js';
import { grant, cleanLeague, BY_ID, LEAGUE_MAX } from './shop.js';
import { awardPrize, normPrize, describe as prizeText } from './prizes.js';
import { addCoins, ticketsSorted } from './club.js';
import { clubCfg, cleanClubCfg } from './clubcfg.js';
import { cleanProduct, setOrder, MAX_PRODUCTS } from './merch.js';

const list = (process.env.ADMIN_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
export const isAdminEmail = (email) => !!email && list.includes(String(email).toLowerCase());

export function adminHandle(env, u, m, reply, ctx) {
  const { mgr, store } = env;
  const h = store.house, S = h.settings;
  const find = (id) => store.users.get(String(m.id));
  switch (m.t) {
    case 'admin:overview': {
      const all = [...store.users.values()], reg = all.filter((x) => x.email);
      const rooms = [...mgr.rooms.values()];
      reply({ t: 'admin', k: 'overview', d: {
        users: reg.length, anon: all.length - reg.length, online: ctx.onlineCount(), balances: reg.reduce((a, x) => a + x.balance, 0),
        rooms: { open: rooms.filter((r) => r.status === 'open').length, live: rooms.filter((r) => ['playing', 'countdown'].includes(r.status)).length },
        house: { rake: h.rake, roomsPlayed: h.roomsPlayed, byGame: h.byGame, adViews: h.adViews ?? 0, adPaid: h.adPaid ?? 0 }, shopActs: h.shopPreviewActs ?? 0, coins: all.reduce((a, x) => a + (x.coins ?? 0), 0), openLeads: (h.leads ?? []).filter((x) => x.status === 'new').length, openOrders: (h.orders ?? []).filter((o) => ['new', 'sent'].includes(o.status)).length, openTickets: (h.tickets ?? []).filter((x) => x.open).length + (h.reports ?? []).filter((x) => x.open).length, settings: S, games: Object.keys(GAMES),
      } });
      return null;
    }
    case 'admin:stats': {
      const now = Date.now(), reg = [...store.users.values()].filter((x) => x.email), k30 = dayKey(now - 29 * 86400000), k7 = dayKey(now - 6 * 86400000);
      const old = reg.filter((x) => x.created && now - x.created > 7 * 86400000);
      const sr = series(store, 30, now), sum = (f) => sr.reduce((a, x) => a + x[f], 0);
      reply({ t: 'admin', k: 'stats', d: { series: sr, kpi: { users: reg.length, mau: reg.filter((x) => (x.seenDay ?? '') >= k30).length, wau: reg.filter((x) => (x.seenDay ?? '') >= k7).length, clubActive: reg.filter((x) => (x.club?.until ?? 0) > now).length, retained: old.length ? Math.round(100 * old.filter((x) => (x.seenDay ?? '') >= k7).length / old.length) : null, club30: sum('club'), shop30: sum('shop'), rake30: sum('rake'), games30: sum('games'), signups30: sum('signups') } } });
      return null;
    }
    case 'admin:system': {
      reply({ t: 'admin', k: 'system', d: { errors: h.errors ?? [], lastBackup: h.lastBackup ?? null, remote: !!store.remote, users: store.users.size, errs24: daily(h).errs ?? 0 } });
      return null;
    }
    case 'admin:backup': {
      const data = exportData(store); h.lastBackup = { at: data.at, by: u.email, users: data.users.length };
      store.audit(u.email, `copia de seguranca descarregada (${data.users.length} contas)`);
      reply({ t: 'admin', k: 'backup', d: { name: `arena-copia-${dayKey()}.json`, json: JSON.stringify(data) } }); return null;
    }
    case 'admin:errclear': { h.errors = []; store.audit(u.email, 'registo de erros limpo'); store.save(); reply({ t: 'admin', k: 'system', d: { errors: [], lastBackup: h.lastBackup ?? null, remote: !!store.remote, users: store.users.size, errs24: daily(h).errs ?? 0 } }); return null; }
    case 'admin:packs': { S.packs = { ...(S.packs ?? {}), on: !!m.on }; store.audit(u.email, `pacotes com dinheiro real ${S.packs.on ? 'ligados' : 'desligados'}`); store.save(); reply({ t: 'admin', k: 'settings', d: S }); return null; }
    case 'admin:leads': { reply({ t: 'admin', k: 'leads', d: h.leads ?? [] }); return null; }
    case 'admin:leadset': {
      const L = h.leads ?? [], i = L.findIndex((x) => x.id === String(m.id)); if (i < 0) return { ok: false, error: 'E_BAD_CONFIG' };
      if (m.del) L.splice(i, 1); else L[i].status = ['new', 'contacted', 'done'].includes(m.status) ? m.status : L[i].status;
      store.save(); reply({ t: 'admin', k: 'leads', d: L }); return null;
    }
    case 'admin:users': {
      const q = String(m.q || '').toLowerCase().trim();
      const rows = [...store.users.values()].filter((x) => x.email && (!q || x.email.includes(q) || x.name.toLowerCase().includes(q) || x.id.includes(q)))
        .sort((a, b) => (b.created ?? 0) - (a.created ?? 0)).slice(0, 60)
        .map((x) => ({ id: x.id, name: x.name, email: x.email, balance: x.balance, coins: x.coins ?? 0, club: (x.club?.until ?? 0) > Date.now(), played: x.played, won: x.won, created: x.created ?? null, banned: !!x.banned, admin: !!x.admin, online: ctx.isOnline(x.id) }));
      reply({ t: 'admin', k: 'users', d: rows });
      return null;
    }
    case 'admin:reset': {   // volta a conta ao estado de recem-criada (mantem login, nome, email, admin)
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      if (mgr.userRoom.has(x.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const KEEP = /^(id|token|name|email|pw|created|admin|banned|tos\w*|terms\w*|consent\w*|cus\w*|stripe\w*)$/;
      for (const k of Object.keys(x)) if (!KEEP.test(k)) delete x[k];
      x.balance = START_BALANCE; x.played = 0; x.won = 0;
      store.audit(u.email, `conta de ${x.name} reposta ao estado inicial`); store.save();
      ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) }); env.lobbyChanged();
      reply({ t: 'admin', k: 'done', d: { id: x.id, balance: x.balance } }); return null;
    }
    case 'admin:balance': {
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      const cents = Math.round(Number(m.cents));
      if (!Number.isFinite(cents) || Math.abs(cents) > 1e7) return { ok: false, error: 'E_BAD_CONFIG' };
      const before = x.balance;
      const target = m.mode === 'set' ? cents : before + cents;
      if (target < 0) return { ok: false, error: 'E_BAD_CONFIG' };
      store.adjust(x, target - before);
      store.audit(u.email, `saldo de ${x.email}: ${before} -> ${target} (${String(m.reason || '').slice(0, 80) || 'sem motivo'})`);
      ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) });
      env.lobbyChanged(); reply({ t: 'admin', k: 'done', d: { id: x.id, balance: x.balance } });
      return null;
    }
    case 'admin:ban': {
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      if (x.admin) return { ok: false, error: 'E_BAD_CONFIG' };
      x.banned = !!m.on; store.save();
      store.audit(u.email, `${x.banned ? 'bloqueou' : 'desbloqueou'} ${x.email}`);
      if (x.banned) { const r = mgr.currentRoom(x.id); if (r && r.status === 'open') mgr.leave(x); }
      ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) });
      reply({ t: 'admin', k: 'done', d: { id: x.id } });
      return null;
    }
    case 'admin:rake': {
      const pct = Number(m.pct);
      if (!(pct >= 0 && pct <= 30) || !Number.isInteger(pct)) return { ok: false, error: 'E_BAD_CONFIG' };
      store.audit(u.email, `comissao ${S.rakePct}% -> ${pct}%`);
      S.rakePct = pct; store.save(); mgr.applyRake();
      reply({ t: 'admin', k: 'settings', d: S }); ctx.configChanged();
      return null;
    }
    case 'admin:game': {
      const g = String(m.game);
      if (!(g in GAMES) && g !== 'duelo' && g !== 'farsante') return { ok: false, error: 'E_BAD_CONFIG' };
      S.off = S.off.filter((x) => x !== g);
      if (!m.on) S.off.push(g);
      store.audit(u.email, `jogo ${g} ${m.on ? 'ativado' : 'desativado'}`);
      store.save(); mgr.ensureOpen();
      reply({ t: 'admin', k: 'settings', d: S }); ctx.configChanged();
      return null;
    }
    case 'admin:rooms': {
      reply({ t: 'admin', k: 'rooms', d: [...mgr.rooms.values()].filter((r) => r.status !== 'finished' && !r.preset.practice).map((r) => ({ id: r.id, game: r.games.join('+'), name: r.preset.name ?? null, fee: r.preset.fee, seats: r.preset.seats, status: r.status, rakePct: Math.round(r.rake * 100), isPrivate: !!r.preset.private, official: !!r.preset.official, repeat: !!r.preset.repeat, prizes: r.preset.prizes ?? null, players: r.seats.filter(Boolean).map((s) => s.name) })) });
      return null;
    }
    case 'admin:gift': {          // dar caixas, itens ou Clube a um membro, ao Clube ou a todos
      const p = normPrize({ boxes: m.boxes, item: m.item, club: m.club }); if (!p) return { ok: false, error: 'E_BAD_CONFIG' };
      const note = String(m.note ?? '').replace(/[<>]/g, '').trim().slice(0, 80);
      let targets;
      if (m.to === 'all') targets = [...store.users.values()].filter((x) => x.email && !x.banned);
      else if (m.to === 'club') targets = [...store.users.values()].filter((x) => x.email && !x.banned && (x.club?.until ?? 0) > Date.now());
      else if (m.to === 'online') targets = [...store.users.values()].filter((x) => x.email && !x.banned && ctx.isOnline(x.id));
      else { const x = find(); if (!x || !x.email) return { ok: false, error: 'E_NO_USER' }; targets = [x]; }
      if (targets.length > 5000) return { ok: false, error: 'E_BAD_CONFIG' };
      for (const x of targets) { awardPrize(store, ctx, x, p, 'admin', note); ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) }); }
      store.audit(u.email, `deu prémio (${prizeText(p)}) a ${m.to && ['all', 'club', 'online'].includes(m.to) ? `${targets.length} membros (${m.to})` : targets[0].email}`);
      store.save(); reply({ t: 'admin', k: 'done', d: { n: targets.length } }); return null;
    }
    case 'admin:tour': {          // torneio oficial com prémios
      const r = mgr.createOfficial({ name: m.name, games: m.games, seats: m.seats, fee: m.fee, payout: m.payout, prizes: m.prizes, repeat: !!m.repeat });
      if (!r.ok) return r;
      store.audit(u.email, `criou o torneio oficial «${String(m.name ?? '').slice(0, 28)}»`); store.save();
      reply({ t: 'admin', k: 'done', d: { id: r.id } }); return null;
    }
    case 'admin:closeroom': {
      const ok = mgr.closeRoom(String(m.id));
      store.audit(u.email, `fechou a sala ${m.id} (entradas devolvidas)`);
      reply({ t: 'admin', k: 'done', d: { ok } });
      return null;
    }
    case 'admin:ad': {
      S.ad = cleanAd(S.ad, m); store.save(); store.audit(u.email, `anuncios: ${S.ad.on ? 'ligados' : 'desligados'}, ${S.ad.reward} cent por ver, ${S.ad.perDay}/dia`);
      reply({ t: 'admin', k: 'settings', d: S }); return null;
    }
    case 'admin:shop': {
      const sh = S.shop;
      if (m.preview !== undefined) sh.preview = !!m.preview;
      if (m.on !== undefined) sh.on = !!m.on;
      if (m.balance !== undefined) sh.balance = !!m.balance;
      if (m.rotate !== undefined) sh.rotate = !!m.rotate;
      store.audit(u.email, `loja (rotacao diaria ${sh.rotate === false ? 'desligada: tudo à venda' : 'ligada'}): ${sh.on ? 'ligada' : 'desligada'}, itens com saldo ${sh.balance ? 'sim' : 'nao'}, pre-visualizacao ${sh.preview ? 'ligada (tudo gratis)' : 'desligada (sem pagamentos)'}`);
      store.save(); reply({ t: 'admin', k: 'settings', d: S }); return null;
    }
    case 'admin:grant': {
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      const r = grant(x, { item: m.item, club: m.club, revoke: m.revoke }); if (!r.ok) return r;
      store.audit(u.email, m.revoke ? `retirou o Clube a ${x.email}` : `deu ${m.club ? `Clube ${Math.round(Number(m.club))} dias` : (BY_ID[m.item]?.n.pt ?? m.item)} a ${x.email}`);
      store.save(); ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) });
      reply({ t: 'admin', k: 'done', d: { id: x.id } }); return null;
    }
    case 'admin:leagues': { h.leagues ??= []; reply({ t: 'admin', k: 'leagues', d: h.leagues.map((l) => ({ ...l, scores: undefined, players: Object.keys(l.scores).length })) }); return null; }
    case 'admin:league': {
      h.leagues ??= [];
      const cur = m.id ? h.leagues.find((l) => l.id === String(m.id)) : null;
      if (m.id && !cur) return { ok: false, error: 'E_BAD_CONFIG' };
      if (!cur && h.leagues.length >= LEAGUE_MAX) return { ok: false, error: 'E_BAD_CONFIG' };
      const c = cleanLeague(m, cur); if (!c) return { ok: false, error: 'E_BAD_CONFIG' };
      if (cur) Object.assign(cur, c); else h.leagues.push({ id: 'lg' + Date.now().toString(36), scores: {}, ...c });
      store.audit(u.email, `liga "${c.name}" ${cur ? 'alterada' : 'criada'}`);
      store.save(); reply({ t: 'admin', k: 'leagues', d: h.leagues.map((l) => ({ ...l, scores: undefined, players: Object.keys(l.scores).length })) }); return null;
    }
    case 'admin:leaguedel': {
      h.leagues = (h.leagues ?? []).filter((l) => { if (l.id === String(m.id)) { store.audit(u.email, `liga "${l.name}" apagada`); return false; } return true; });
      store.save(); reply({ t: 'admin', k: 'leagues', d: h.leagues.map((l) => ({ ...l, scores: undefined, players: Object.keys(l.scores).length })) }); return null;
    }
    case 'admin:coins': {
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      const n = Math.round(Number(m.coins));
      if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 100000) return { ok: false, error: 'E_BAD_CONFIG' };
      addCoins(x, n); store.save(); store.audit(u.email, `moedas de ${x.email}: ${n > 0 ? '+' : ''}${n} (${String(m.reason || '').slice(0, 60) || 'sem motivo'})`);
      ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) });
      reply({ t: 'admin', k: 'done', d: { id: x.id } }); return null;
    }
    case 'admin:early': {
      const g = String(m.game); if (!(g in GAMES)) return { ok: false, error: 'E_BAD_CONFIG' };
      S.early = (S.early ?? []).filter((x) => x !== g); if (m.on) S.early.push(g);
      store.audit(u.email, `acesso antecipado ${g}: ${m.on ? 'so Clube' : 'aberto a todos'}`); store.save();
      reply({ t: 'admin', k: 'settings', d: S }); ctx.configChanged(); return null;
    }
    case 'admin:merchon': { S.merch = { on: !!m.on }; store.audit(u.email, `merchandising ${m.on ? 'ligado' : 'desligado'}`); store.save(); reply({ t: 'admin', k: 'settings', d: S }); return null; }
    case 'admin:club': {
      S.club = cleanClubCfg(clubCfg(h), m); store.save();
      store.audit(u.email, `Clube: subscricao ${S.club.on ? 'aberta' : 'fechada'}, ${S.club.priceMonth}/${S.club.priceYear} cent, moedas diarias ${S.club.daily}, desconto ${S.club.discount}%`);
      reply({ t: 'admin', k: 'settings', d: S }); return null;
    }
    case 'admin:weekly': { S.weekly = !!m.on; store.save(); reply({ t: 'admin', k: 'settings', d: S }); return null; }
    case 'admin:products': reply({ t: 'admin', k: 'products', d: h.products }); return null;
    case 'admin:product': {
      const cur = m.id ? h.products.find((p) => p.id === String(m.id)) : null;
      if (m.id && !cur) return { ok: false, error: 'E_BAD_CONFIG' };
      if (!cur && h.products.length >= MAX_PRODUCTS) return { ok: false, error: 'E_BAD_CONFIG' };
      const c = cleanProduct(m, cur); if (!c) return { ok: false, error: 'E_BAD_CONFIG' };
      if (cur) Object.assign(cur, c); else h.products.push({ id: 'p' + Date.now().toString(36), ...c });
      store.audit(u.email, `produto "${c.name}" ${cur ? 'alterado' : 'criado'} (${c.coins} moedas, stock ${c.stock})`);
      store.save(); reply({ t: 'admin', k: 'products', d: h.products }); return null;
    }
    case 'admin:productdel': {
      h.products = h.products.filter((p) => { if (p.id === String(m.id)) { store.audit(u.email, `produto "${p.name}" apagado`); return false; } return true; });
      store.save(); reply({ t: 'admin', k: 'products', d: h.products }); return null;
    }
    case 'admin:orders': reply({ t: 'admin', k: 'orders', d: h.orders.slice(0, 100) }); return null;
    case 'admin:order': {
      const r = setOrder(h, store, m.id, String(m.status), m.track); if (!r.ok) return r;
      store.audit(u.email, `encomenda ${r.order.id}: ${r.order.status}`); store.save();
      const x = store.users.get(r.order.uid); if (x) ctx.sendUser(x.id, { t: 'profile', profile: publicProfile(ensure(x)) });
      reply({ t: 'admin', k: 'orders', d: h.orders.slice(0, 100) }); return null;
    }
    case 'admin:support': reply({ t: 'admin', k: 'support', d: { tickets: ticketsSorted(h).slice(0, 60), reports: h.reports.slice(0, 40) } }); return null;
    case 'admin:ticket': {
      const t = h.tickets.find((x) => x.id === String(m.id)); if (t) t.open = false;
      const r = h.reports.find((x) => x.id === String(m.id)); if (r) r.open = false;
      store.save(); reply({ t: 'admin', k: 'support', d: { tickets: ticketsSorted(h).slice(0, 60), reports: h.reports.slice(0, 40) } }); return null;
    }
    case 'admin:mute': {
      const x = find(); if (!x || x.admin) return { ok: false, error: 'E_NO_USER' };
      const hrs = Math.max(0, Math.min(720, Math.round(Number(m.hours) || 0)));
      x.muteUntil = hrs ? Date.now() + hrs * 3600000 : 0; store.audit(u.email, `chat de ${x.email ?? x.name}: ${hrs ? 'silenciado ' + hrs + 'h' : 'reativado'}`); store.save();
      reply({ t: 'admin', k: 'done', d: { id: x.id } }); return null;
    }
    case 'admin:audit': reply({ t: 'admin', k: 'audit', d: h.audit.slice(0, 100) }); return null;
    default: return null;
  }
}
