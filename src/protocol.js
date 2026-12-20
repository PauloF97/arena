// Mensagens do cliente (iguais no servidor Node e na versao que corre no browser).
import { adInfo, adStart, adClaim } from './ads.js';
import { publicProfile, setLimit, setPause, claimBonus, ensure, setAvatar } from './profile.js';
import { shopView, buy, equip, joinClub, avatarAllowed, leaguesView, leagueJoin } from './shop.js';

export function handle(env, u, m, reply) {
  const { mgr, store } = env;
  switch (m.t) {
    case 'join': return mgr.join(u, String(m.roomId));
    case 'create': return mgr.create(u, m.cfg);
    case 'code': return mgr.joinCode(u, m.code);
    case 'again': return mgr.again(u);
    case 'leave': return mgr.leave(u);
    case 'practice': return mgr.practice(u, String(m.game));
    case 'act': return mgr.action(u, m.a);
    case 'name': u.name = store.cleanName(m.name); store.save(); reply({ t: 'name', name: u.name }); return { ok: true };
    case 'avatar': { const r = setAvatar(u, m.e ?? null, m.c, m.e != null && avatarAllowed(u, m.e)); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); } return r; }
    case 'adstart': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = adStart(u, store.house.settings.ad); if (!r.ok) return r;
      reply({ t: 'ad', ad: r.ad, ads: adInfo(u, store.house.settings.ad) }); return { ok: true };
    }
    case 'adclaim': {
      const r = adClaim(u, store.house.settings.ad, store); if (!r.ok) return r;
      store.save(); env.lobbyChanged();
      reply({ t: 'adok', reward: r.reward, ads: adInfo(u, store.house.settings.ad) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'shop': reply({ t: 'shop', shop: shopView(u, store.house.settings.shop) }); return null;
    case 'buy': case 'equip': case 'club': {
      const S = store.house.settings.shop;
      const r = m.t === 'buy' ? buy(u, String(m.id), S) : m.t === 'equip' ? equip(u, String(m.slot), m.id == null ? null : String(m.id)) : joinClub(u, String(m.plan), S);
      if (!r.ok) return r;
      if (m.t !== 'equip') store.house.shopPreviewActs = (store.house.shopPreviewActs ?? 0) + 1;
      store.save(); reply({ t: 'shop', shop: shopView(u, S) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'leagues': reply({ t: 'leagues', list: leaguesView(store.house, u) }); return null;
    case 'leagueJoin': { const r = leagueJoin(store.house, u, String(m.id)); if (!r.ok) return r; store.save(); reply({ t: 'leagues', list: leaguesView(store.house, u) }); return { ok: true }; }
    case 'house': reply({ t: 'house', house: store.house, rake: mgr.rakePct() / 100 }); return null;
    case 'profile': reply({ t: 'profile', profile: publicProfile(ensure(u)), board: mgr.board(), ads: adInfo(u, store.house.settings.ad) }); return null;
    case 'bonus': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = claimBonus(u); if (r.ok) { store.save(); env.lobbyChanged(); reply({ t: 'profile', profile: publicProfile(u) }); } return r;
    }
    case 'limit': { const r = setLimit(u, m.v == null ? null : Number(m.v)); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(u) }); } return r; }
    case 'pause': { const r = setPause(u, Number(m.h)); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(u) }); } return r; }
    case 'proof': { const h = ensure(u).history[Number(m.i)]; if (h?.proof) reply({ t: 'proof', i: Number(m.i), proof: h.proof }); return null; }
    default: return null;
  }
}
