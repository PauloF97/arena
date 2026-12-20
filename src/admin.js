// Painel de administracao: so contas cujo email esta em ADMIN_EMAILS (variavel de ambiente).
import { GAMES } from './rooms.js';
import { publicProfile, ensure } from './profile.js';
import { cleanAd } from './ads.js';
import { grant, cleanLeague, BY_ID, LEAGUE_MAX } from './shop.js';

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
        house: { rake: h.rake, roomsPlayed: h.roomsPlayed, byGame: h.byGame, adViews: h.adViews ?? 0, adPaid: h.adPaid ?? 0 }, shopActs: h.shopPreviewActs ?? 0, settings: S, games: Object.keys(GAMES),
      } });
      return null;
    }
    case 'admin:users': {
      const q = String(m.q || '').toLowerCase().trim();
      const rows = [...store.users.values()].filter((x) => x.email && (!q || x.email.includes(q) || x.name.toLowerCase().includes(q) || x.id.includes(q)))
        .sort((a, b) => (b.created ?? 0) - (a.created ?? 0)).slice(0, 60)
        .map((x) => ({ id: x.id, name: x.name, email: x.email, balance: x.balance, played: x.played, won: x.won, created: x.created ?? null, banned: !!x.banned, admin: !!x.admin, online: ctx.isOnline(x.id) }));
      reply({ t: 'admin', k: 'users', d: rows });
      return null;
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
      if (!(g in GAMES)) return { ok: false, error: 'E_BAD_CONFIG' };
      S.off = S.off.filter((x) => x !== g);
      if (!m.on) S.off.push(g);
      store.audit(u.email, `jogo ${g} ${m.on ? 'ativado' : 'desativado'}`);
      store.save(); mgr.ensureOpen();
      reply({ t: 'admin', k: 'settings', d: S }); ctx.configChanged();
      return null;
    }
    case 'admin:rooms': {
      reply({ t: 'admin', k: 'rooms', d: [...mgr.rooms.values()].filter((r) => r.status !== 'finished' && !r.preset.practice).map((r) => ({ id: r.id, game: r.games.join('+'), name: r.preset.name ?? null, fee: r.preset.fee, seats: r.preset.seats, status: r.status, rakePct: Math.round(r.rake * 100), isPrivate: !!r.preset.private, players: r.seats.filter(Boolean).map((s) => s.name) })) });
      return null;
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
      store.audit(u.email, `loja: ${sh.on ? 'ligada' : 'desligada'}, pre-visualizacao ${sh.preview ? 'ligada (tudo gratis)' : 'desligada (sem pagamentos)'}`);
      store.save(); reply({ t: 'admin', k: 'settings', d: S }); return null;
    }
    case 'admin:grant': {
      const x = find(); if (!x) return { ok: false, error: 'E_NO_USER' };
      const r = grant(x, { item: m.item, club: m.club }); if (!r.ok) return r;
      store.audit(u.email, `deu ${m.club ? `Clube ${Math.round(Number(m.club))} dias` : (BY_ID[m.item]?.n.pt ?? m.item)} a ${x.email}`);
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
    case 'admin:audit': reply({ t: 'admin', k: 'audit', d: h.audit.slice(0, 100) }); return null;
    default: return null;
  }
}
