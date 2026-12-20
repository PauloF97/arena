// Mensagens do cliente (iguais no servidor Node e na versao que corre no browser).
import { publicProfile, setLimit, setPause, claimBonus, ensure } from './profile.js';

export function handle(env, u, m, reply) {
  const { mgr, store } = env;
  switch (m.t) {
    case 'join': return mgr.join(u, String(m.roomId));
    case 'create': return mgr.create(u, m.cfg);
    case 'code': return mgr.joinCode(u, m.code);
    case 'again': return mgr.again(u);
    case 'leave': return mgr.leave(u);
    case 'bots': return mgr.fillBots(u);
    case 'act': return mgr.action(u, m.a);
    case 'name': u.name = store.cleanName(m.name); store.save(); reply({ t: 'name', name: u.name }); return { ok: true };
    case 'topup':
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      store.adjust(u, env.startBalance); env.lobbyChanged(); return { ok: true };
    case 'house': reply({ t: 'house', house: store.house, rake: env.rake }); return null;
    case 'profile': reply({ t: 'profile', profile: publicProfile(ensure(u)), board: mgr.board() }); return null;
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
