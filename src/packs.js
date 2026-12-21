// Pacotes de cosmeticos (pagos com dinheiro real via Stripe), codigos-presente do Clube e pedidos de empresas.
// So aparencia e tempo de Clube: nada aqui da vantagem nos jogos nem converte euros em saldo de jogo.
import { BY_ID, usable, isClub } from './shop.js';
import { note } from './ops.js';
import { randomBytes } from 'node:crypto';

export const PACKS = [
  { id: 'starter', price: 99, items: ['fr-rose', 'ti-night', 'wn-hearts', 'fx-hearts', 'em-fun'] },
  { id: 'neon', price: 199, items: ['fr-neon', 'pc-neon', 'wn-neon', 'fx-neon'] },
  { id: 'avatars', price: 149, items: ['av-trex', 'av-alien', 'av-skull', 'av-vamp', 'av-genie'] },
  { id: 'gold', price: 249, items: ['fr-gold', 'dk-gold', 'pc-gold', 'wn-gold', 'fx-gold'] },
  { id: 'fire', price: 249, items: ['fr-flame', 'wn-fire', 'fx-flame', 'em-party'] },
  { id: 'royal', price: 299, items: ['dk-royal', 'wn-royal', 'ti-legend', 'pc-marble'] },
];
export const GIFTS = { m1: { days: 30, price: 299 }, m3: { days: 90, price: 799 }, m12: { days: 365, price: 2499 } };
export const WAIVER = 'Ao concluir a compra pedes o fornecimento imediato do conteúdo digital e reconheces que, depois de ele ser disponibilizado, perdes o direito de livre resolução de 14 dias.';
export const packsOn = (S) => S?.packs?.on !== false;

export function packsView(u, house, now = Date.now()) {
  return {
    on: packsOn(house.settings),
    packs: PACKS.map((p) => ({ id: p.id, price: p.price, items: p.items.map((id) => ({ id, own: usable(u, id, now) })) })),
    gifts: Object.entries(GIFTS).map(([id, g]) => ({ id, ...g })),
    mine: (house.gifts ?? []).filter((g) => g.by === u.id).slice(-20).reverse().map((g) => ({ code: g.code, days: g.days, at: g.at, used: !!g.usedBy })),
  };
}
export function canBuyPack(u, id, house, now = Date.now()) {
  const p = PACKS.find((x) => x.id === id);
  if (!p) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!packsOn(house.settings)) return { ok: false, error: 'E_PACKS_OFF' };
  if (p.items.every((i) => usable(u, i, now))) return { ok: false, error: 'E_OWNED' };
  return { ok: true, pack: p };
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { const b = randomBytes(8); return 'ARENA-' + Array.from(b, (x) => CODE_CHARS[x % 32]).join('').replace(/(.{4})(.{4})/, '$1-$2'); };

// pagamento unico concluido na Stripe (checkout.session.completed, mode=payment). Devolve true se alterou algo.
export function applyPayment(o, store, now = Date.now()) {
  if (o.payment_status !== 'paid') return false;
  const h = store.house, uid = o.client_reference_id || o.metadata?.userId, u = store.users.get(uid), kind = o.metadata?.kind;
  if (!u || !['pack', 'gift'].includes(kind)) return false;
  const seen = (h.paidSessions ??= []); if (seen.includes(o.id)) return false;
  seen.push(o.id); if (seen.length > 300) seen.splice(0, seen.length - 300);
  const amount = Number(o.amount_total) || 0;
  (u.purchases ??= []).unshift({ at: now, kind, id: o.metadata?.pack || o.metadata?.gift, amount }); u.purchases.length = Math.min(u.purchases.length, 50);
  if (kind === 'pack') {
    const p = PACKS.find((x) => x.id === o.metadata?.pack); if (!p) return true;
    for (const id of p.items) if (BY_ID[id] && !usable(u, id, now)) (u.inv ??= []).push(id);
  } else {
    const g = GIFTS[o.metadata?.gift]; if (!g) return true;
    (h.gifts ??= []).push({ code: newCode(), days: g.days, by: u.id, at: now, sess: o.id });
  }
  note(h, 'shop', amount, now); return true;
}

// resgatar um codigo-presente: acrescenta dias de Clube
export function redeemGift(u, store, raw, now = Date.now()) {
  const lim = (u.redeemFail ??= { n: 0, at: now });
  if (now - lim.at > 600000) { lim.n = 0; lim.at = now; }
  if (lim.n >= 5) return { ok: false, error: 'E_TRY_LATER' };
  const code = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ARENA/, '');
  const g = (store.house.gifts ?? []).find((x) => x.code.replace(/[^A-Z0-9]/g, '').replace(/^ARENA/, '') === code);
  if (!g || code.length !== 8) { lim.n++; return { ok: false, error: 'E_BAD_CODE' }; }
  if (g.usedBy) return { ok: false, error: 'E_CODE_USED' };
  g.usedBy = u.id; g.usedAt = now;
  u.club = { ...(u.club ?? {}), until: Math.max(now, u.club?.until ?? 0) + g.days * 86400000, plan: u.club?.plan ?? 'gift' };
  return { ok: true, days: g.days };
}

/* ---------- pedidos de empresas e eventos ---------- */
export const LEAD_KINDS = ['company', 'school', 'event', 'other'];
export function addLead(store, u, m, now = Date.now()) {
  const h = store.house, L = (h.leads ??= []);
  const s = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const lead = { id: 'l' + randomBytes(4).toString('hex'), at: now, name: s(m.name, 80), company: s(m.company, 80), email: s(m.email, 120).toLowerCase(), phone: s(m.phone, 30), kind: LEAD_KINDS.includes(m.kind) ? m.kind : 'other', people: Math.max(0, Math.min(100000, Math.floor(Number(m.people)) || 0)), msg: s(m.msg, 1200), status: 'new' };
  if (m.website) return { ok: true };                                                          // isco para robots: finge que correu bem
  if (lead.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email) || lead.msg.length < 10) return { ok: false, error: 'E_BAD_CONFIG' };
  const mine = (u.leadAt ??= []).filter((t) => now - t < 3600000);
  if (mine.length >= 3 || L.filter((x) => now - x.at < 86400000).length >= 40) return { ok: false, error: 'E_TRY_LATER' };
  mine.push(now); u.leadAt = mine;
  L.unshift(lead); L.length = Math.min(L.length, 200);
  return { ok: true };
}
