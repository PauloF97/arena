// Mensagens do cliente (iguais no servidor Node e na versao que corre no browser).
import { adInfo, adStart, adClaim } from './ads.js';
import { pubProfile, publicProfile, setPriv, setLimit, setPause, claimBonus, claimRefill, ensure, setAvatar } from './profile.js';
import { clubCfg } from './clubcfg.js';
import { walletView, claimDaily, claimMonthly, claimMission, statsView, addReport, addTicket, tickLeagues } from './club.js';
import { packsView, redeemGift, addLead } from './packs.js';
import { logError, touch } from './ops.js';
import { passView, claimPass, claimCollection, setShowcase } from './pass.js';
import { merchView, placeOrder } from './merch.js';
import { view as boxView, open as boxOpen } from './boxes.js';
import * as mkt from './market.js';
import * as duelo from './duelo.js';
import { markSeen } from './prizes.js';
import { effShop, shopView, buy, equip, joinClub, avatarAllowed, leaguesView, leagueJoin, ownedItems } from './shop.js';
import { CARD_IDS, unlockAt } from '../public/duelo-engine.js';

export function handle(env, u, m, reply) {
  const { mgr, store } = env;
  touch(store, u);
  if (['dstart', 'dq', 'dmk', 'dcode'].includes(m.t) && store.house.settings.off.includes('duelo')) return { ok: false, error: 'E_GAME_OFF' };   // Duelo desligado pelo admin
  switch (m.t) {
    case 'packs': reply({ t: 'packs', p: packsView(u, store.house) }); return null;
    case 'redeem': {
      const r = redeemGift(u, store, m.code); if (!r.ok) { store.save(); return r; }
      store.save(); env.lobbyChanged(); reply({ t: 'redeemed', days: r.days }); reply({ t: 'shop', shop: shopView(u, effShop(store.house.settings.shop), Date.now(), clubCfg(store.house)) }); reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'lead': { const r = addLead(store, u, m); if (!r.ok) return r; store.save(); reply({ t: 'leadok' }); return { ok: true }; }
    case 'pubprofile': {
      const x = store.users.get(String(m.uid)); if (!x || x.banned) return { ok: false, error: 'E_NO_USER' };
      const reg = !!(u.email && x.email), rel = reg ? env.fr.status(u, x.id) : null, p = { ...pubProfile(x), tr: x.duelo?.tr ?? 0 };
      if (reg) { p.rel = rel; p.on = env.fr.isOnline(x.id); p.blocked = env.fr.fr(u).blk.includes(x.id); }
      const vis = x.priv?.inv ?? 'public', me = x.id === u.id, hidden = env.fr.blockedBy(x, u);
      const allowed = me || (!hidden && (vis === 'public' || (vis === 'friends' && rel === 'friend')));
      p.invVis = vis; p.team = env.soc.tagOf(x);
      if (allowed) { const ids = ownedItems(x); p.inv = ids; p.dc = CARD_IDS.filter((c) => unlockAt(c) <= (x.duelo?.best ?? 0)).length; p.dcTotal = CARD_IDS.length; p.spare = Object.values(x.stash ?? {}).reduce((a, b) => a + b, 0); }
      reply({ t: 'pubprofile', p }); return null;
    }
    case 'replay': { const h = m.p ? (u.replays ?? [])[Number(m.i)] : ensure(u).history[Number(m.i)]; if (h?.log) reply({ t: 'replay', i: Number(m.i), r: { game: h.game, names: h.names ?? [], seat: h.seat ?? 0, moves: h.log, at: h.at, net: h.net } }); return null; }
    case 'clienterr': { const b = (env.errBucket ??= new Map()), k = u.id, now = Date.now(), e = b.get(k) ?? { n: 0, at: now }; if (now - e.at > 60000) { e.n = 0; e.at = now; } if (++e.n <= 5) logError(store, 'client', m.msg, m.stack, String(m.src ?? '')); b.set(k, e); return null; }
    case 'join': return mgr.join(u, String(m.roomId));
    case 'create': return mgr.create(u, m.cfg);
    case 'code': return mgr.joinCode(u, m.code);
    case 'friends': return mgr.friends(u, m);
    case 'sit': return mgr.sit(u, Number(m.seat));
    case 'fstart': return mgr.fstart(u);
    case 'again': return mgr.again(u);
    case 'leave': return mgr.leave(u);
    case 'practice': return mgr.practice(u, String(m.game), m.level);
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
    case 'shop': reply({ t: 'shop', shop: shopView(u, effShop(store.house.settings.shop), Date.now(), clubCfg(store.house)) }); return null;
    case 'buy': case 'equip': case 'club': {
      const S = effShop(store.house.settings.shop);
      const r = m.t === 'buy' ? buy(u, String(m.id), S, Date.now(), store) : m.t === 'equip' ? equip(u, String(m.slot), m.id == null ? null : String(m.id)) : joinClub(u, String(m.plan), S, Date.now(), clubCfg(store.house));
      if (!r.ok) return r;
      if (m.t === 'club') store.house.shopPreviewActs = (store.house.shopPreviewActs ?? 0) + 1;
      store.save(); env.lobbyChanged(); reply({ t: 'shop', shop: shopView(u, S, Date.now(), clubCfg(store.house)) }); reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'leagues': tickLeagues(store.house, store); reply({ t: 'leagues', list: leaguesView(store.house, u) }); return null;
    case 'wallet': reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u) }); return null;
    case 'daily': case 'monthly': case 'mission': {
      const r = m.t === 'daily' ? claimDaily(u, store) : m.t === 'monthly' ? claimMonthly(u, clubCfg(store.house)) : claimMission(u, String(m.id), clubCfg(store.house));
      if (!r.ok) return r;
      store.save(); env.lobbyChanged(); reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u), got: { coins: r.coins, balance: r.balance ?? 0 } }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'duelo': reply({ t: 'duelo', d: duelo.view(u) }); return null;
    case 'dstart': { const seed = duelo.start(u); reply({ t: 'dstarted', seed }); return null; }
    case 'dresult': {
      const r = duelo.submit(u, m); if (!r.ok) return r;
      store.save();
      reply({ t: 'dres', ...r, d: duelo.view(u) });
      if (r.boxes?.length) reply({ t: 'boxnew', tiers: r.boxes });
      return null;
    }
    case 'fl': reply({ t: 'fl', fl: env.fr.view(u) }); return null;
    case 'fsearch': { const r = env.fr.search(u, m.q); if (r.ok) reply({ t: 'fsr', q: String(m.q ?? '').slice(0, 24), res: r.res }); return r.ok ? null : r; }
    case 'fadd': { const r = env.fr.add(u, String(m.uid)); if (r.ok) { reply({ t: 'fl', fl: env.fr.view(u) }); } return r; }
    case 'facc': return env.fr.accept(u, String(m.uid));
    case 'frem': return env.fr.remove(u, m.uid);
    case 'pmopen': { const r = env.soc.pmView(u, String(m.uid)); if (r.ok) reply({ t: 'pm', ...r }); return r.ok ? null : r; }
    case 'pmsend': return env.soc.pmSend(u, String(m.uid), m.text);
    case 'pmread': return env.soc.pmRead(u, String(m.uid));
    case 'team': reply({ t: 'team', ...env.soc.view(u) }); return null;
    case 'teams': reply({ t: 'teams', q: String(m.q ?? '').slice(0, 20), res: env.soc.list(u, m.q) }); return null;
    case 'tcreate': return env.soc.create(u, m);
    case 'tjoin': return env.soc.join(u, m.id);
    case 'tleave': return env.soc.leave(u);
    case 'tkick': return env.soc.kick(u, m.uid);
    case 'txfer': return env.soc.transfer(u, m.uid);
    case 'tdisband': return env.soc.disband(u);
    case 'tedit': return env.soc.edit(u, m);
    case 'tinvite': return env.soc.invite(u, String(m.uid));
    case 'tsay': return env.soc.say(u, m.text);
    case 'trview': reply({ t: 'tr', ...env.trd.view(u) }); return null;
    case 'trpeek': { const r = env.trd.peek(u, String(m.uid)); if (r.ok) reply({ t: 'trp', ...r, mine: env.trd.mineItems(u) }); return r.ok ? null : r; }
    case 'trnew': return env.trd.propose(u, m);
    case 'tracc': return env.trd.accept(u, m.id);
    case 'trdec': return env.trd.decline(u, m.id);
    case 'prizeseen': { markSeen(u); store.save(); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return null; }
    case 'fblock': return env.fr.block(u, String(m.uid));
    case 'funblock': return env.fr.unblock(u, m.uid);
    case 'fpriv': { const r = setPriv(u, m); if (r.ok && m.hide != null) env.fr.hide(u, !!m.hide); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); } return r; }
    case 'fhide': return env.fr.hide(u, m.on);
    case 'finv': return env.fr.invite(u, String(m.uid), m.kind);
    case 'dq': return env.pvp ? env.pvp.enqueue(u, m.deck) : { ok: false, error: 'E_CANT_PLAY' };
    case 'dqx': return env.pvp ? env.pvp.dequeue(u) : { ok: true };
    case 'dmk': return env.pvp ? env.pvp.makeRoom(u, m.deck) : { ok: false, error: 'E_CANT_PLAY' };
    case 'dcode': return env.pvp ? env.pvp.joinRoom(u, m.code, m.deck) : { ok: false, error: 'E_CANT_PLAY' };
    case 'dplay': return env.pvp ? env.pvp.play(u, m.a) : { ok: false, error: 'E_CANT_PLAY' };
    case 'dleave': return env.pvp ? env.pvp.leave(u) : { ok: true };
    case 'dsync': return env.pvp ? env.pvp.sync(u) : { ok: true };
    case 'boxes': reply({ t: 'boxes', b: boxView(u) }); return null;
    case 'openbox': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = boxOpen(u, String(m.tier)); if (!r.ok) return r;
      store.save(); env.lobbyChanged();
      reply({ t: 'boxopen', res: { id: r.id, r: r.r, tier: r.tier, dup: r.dup } }); reply({ t: 'boxes', b: boxView(u) });
      reply({ t: 'shop', shop: shopView(u, effShop(store.house.settings.shop), Date.now(), clubCfg(store.house)) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'market': reply({ t: 'market', m: mkt.view(u, store) }); return null;
    case 'mlist': case 'mbuy': case 'mcancel': case 'contract': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = m.t === 'mlist' ? mkt.list(u, store, String(m.item), m.price, Date.now(), !!m.boost) : m.t === 'mbuy' ? mkt.buy(u, store, String(m.id)) : m.t === 'mcancel' ? mkt.cancel(u, store, String(m.id)) : mkt.contract(u, String(m.r));
      if (!r.ok) return r;
      store.save(); env.lobbyChanged();
      reply({ t: 'market', m: mkt.view(u, store), did: m.t, got: m.t === 'contract' ? { id: r.id, r: r.r, dup: r.dup } : m.t === 'mbuy' ? { id: r.item, price: r.price } : null });
      reply({ t: 'boxes', b: boxView(u) }); reply({ t: 'shop', shop: shopView(u, effShop(store.house.settings.shop), Date.now(), clubCfg(store.house)) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'pass': reply({ t: 'pass', pass: passView(u) }); return null;
    case 'passclaim': case 'colclaim': case 'showcase': {
      const r = m.t === 'passclaim' ? claimPass(u, String(m.lane), Number(m.lv)) : m.t === 'colclaim' ? claimCollection(u, String(m.id)) : setShowcase(u, m.ids);
      if (!r.ok) return r;
      store.save(); env.lobbyChanged(); reply({ t: 'pass', pass: passView(u), got: r.got ?? null }); reply({ t: 'shop', shop: shopView(u, effShop(store.house.settings.shop), Date.now(), clubCfg(store.house)) }); reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true };
    }
    case 'merch': reply({ t: 'merch', m: merchView(store.house, u) }); return null;
    case 'order': { const r = placeOrder(store.house, u, m); if (!r.ok) return r; store.save(); reply({ t: 'merch', m: merchView(store.house, u), ordered: true }); reply({ t: 'wallet', w: walletView(u, clubCfg(store.house)), stats: statsView(u) }); reply({ t: 'profile', profile: publicProfile(ensure(u)) }); return { ok: true }; }
    case 'chat': return mgr.chat(u, m.text, m.emote);
    case 'report': { const r = addReport(store.house, u, m); store.save(); return r; }
    case 'support': { const r = addTicket(store.house, u, m.text); if (!r.ok) return r; store.save(); reply({ t: 'supported' }); return { ok: true }; }
    case 'leagueJoin': { const r = leagueJoin(store.house, u, String(m.id)); if (!r.ok) return r; store.save(); reply({ t: 'leagues', list: leaguesView(store.house, u) }); return { ok: true }; }
    case 'house': { if (!u.admin) return { ok: false, error: 'E_FORBIDDEN' }; const h = store.house; reply({ t: 'house', house: { rake: h.rake, roomsPlayed: h.roomsPlayed, byGame: h.byGame, botFunded: h.botFunded, botWon: h.botWon }, rake: mgr.rakePct() / 100 }); return null; }
    case 'profile': reply({ t: 'profile', profile: publicProfile(ensure(u)), board: mgr.board(), ads: adInfo(u, store.house.settings.ad) }); return null;
    case 'bonus': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = claimBonus(u); if (r.ok) { store.save(); env.lobbyChanged(); reply({ t: 'profile', profile: publicProfile(u) }); } return r;
    }
    case 'refill': {
      if (mgr.userRoom.has(u.id)) return { ok: false, error: 'E_LEAVE_FIRST' };
      const r = claimRefill(u); if (r.ok) { store.save(); env.lobbyChanged(); reply({ t: 'profile', profile: publicProfile(u) }); } return r;
    }
    case 'limit': { const r = setLimit(u, m.v == null ? null : Number(m.v)); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(u) }); } return r; }
    case 'pause': { const r = setPause(u, Number(m.h)); if (r.ok) { store.save(); reply({ t: 'profile', profile: publicProfile(u) }); } return r; }
    case 'proof': { const h = ensure(u).history[Number(m.i)]; if (h?.proof) reply({ t: 'proof', i: Number(m.i), proof: h.proof }); return null; }
    default: return null;
  }
}
