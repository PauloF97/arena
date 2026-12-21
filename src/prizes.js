// Prémios (caixas, itens, dias de Clube): dados por administradores ou por torneios oficiais.
// Nunca dinheiro nem fichas: so aparencia e Clube. Os limites protegem de erros de digitacao.
import { TIERS, state as boxState } from './boxes.js';
import { BY_ID } from './shop.js';
import { takeItem, giveItem, copies } from './market.js';

const MAX_BOX = 50, MAX_CLUB = 3650, KEEP = 20;
// valida e normaliza: { box?: { tier, n }, item?: id, club?: dias }  (null se vazio ou invalido)
export function normPrize(p) {
  if (!p || typeof p !== 'object') return null;
  const out = {};
  const b = p.box; if (b && TIERS.includes(b.tier)) { const n = Math.min(MAX_BOX, Math.floor(Number(b.n) || 0)); if (n > 0) out.box = { tier: b.tier, n }; }
  if (p.boxes && typeof p.boxes === 'object') { const bx = {}; const arr = Array.isArray(p.boxes) ? p.boxes : Object.entries(p.boxes).map(([tier, n]) => ({ tier, n })); for (const x of arr) if (x && TIERS.includes(x.tier)) { const n = Math.min(MAX_BOX, Math.floor(Number(x.n) || 0)); if (n > 0) bx[x.tier] = Math.min(MAX_BOX, (bx[x.tier] ?? 0) + n); } if (Object.keys(bx).length) out.boxes = bx; }
  if (p.item) { const it = BY_ID[String(p.item)]; if (it && !it.def && !it.club && it.type !== 'emote') out.item = it.id; }
  const c = Math.min(MAX_CLUB, Math.floor(Number(p.club) || 0)); if (c > 0) out.club = c;
  return Object.keys(out).length ? out : null;
}
export function describe(p) {
  const n = [];
  if (p.boxes) for (const [t, k] of Object.entries(p.boxes)) n.push(`${k}x caixa ${t}`);
  if (p.box) n.push(`${p.box.n}x caixa ${p.box.tier}`);
  if (p.item) n.push(BY_ID[p.item]?.n?.pt ?? p.item);
  if (p.club) n.push(`${p.club} dias de Clube`);
  return n.join(', ') || '—';
}
// aplica o premio e guarda um aviso por ler (a pessoa ve-o ao entrar, mesmo que esteja offline)
export function awardPrize(store, ctx, u, p, why, note = '', now = Date.now()) {
  p = normPrize(p); if (!p) return false;
  const b = boxState(u, now);
  if (p.box) b.n[p.box.tier] += p.box.n;
  if (p.boxes) for (const [t, k] of Object.entries(p.boxes)) b.n[t] += k;
  let dup = false;
  if (p.item) { const inv = (u.inv ??= []); if (inv.includes(p.item)) { u.stash ??= {}; u.stash[p.item] = (u.stash[p.item] ?? 0) + 1; dup = true; } else inv.push(p.item); }
  if (p.club) u.club = { ...(u.club ?? {}), until: Math.max(now, u.club?.until ?? 0) + p.club * 86400000, plan: u.club?.plan ?? 'grant' };
  const l = (u.prizes ??= []); l.unshift({ at: now, why, note: String(note ?? '').slice(0, 80), p, dup, seen: false });
  if (l.length > KEEP) l.length = KEEP;
  return true;
}
export const unseen = (u) => (u.prizes ?? []).filter((x) => !x.seen).slice(0, 10);
export function markSeen(u) { for (const x of u.prizes ?? []) x.seen = true; }

/* ---------- premios oferecidos por jogadores (saem do inventario de quem cria; ficam em custodia ate ao fim) ---------- */
// so caixas (ate 10 por premio) ou um item de caixa; nunca Clube nem fichas
export function normUserPrize(p) {
  if (!p || typeof p !== 'object') return null;
  const out = {};
  if (p.box && TIERS.includes(p.box.tier)) { const n = Math.min(10, Math.floor(Number(p.box.n) || 0)); if (n > 0) out.box = { tier: p.box.tier, n }; }
  if (p.item) { const it = BY_ID[String(p.item)]; if (it?.box && !it.def && !it.club) out.item = it.id; }
  return Object.keys(out).length ? out : null;
}
// retira dos bens de u tudo o que os premios pedem (ou nada, se faltar alguma coisa)
export function takePrizes(u, prizes, now = Date.now()) {
  const b = boxState(u, now), need = {}, items = {};
  for (const p of prizes) if (p) { if (p.box) need[p.box.tier] = (need[p.box.tier] ?? 0) + p.box.n; if (p.item) items[p.item] = (items[p.item] ?? 0) + 1; }
  for (const [t, n] of Object.entries(need)) if ((b.n[t] ?? 0) < n) return false;
  for (const [id, n] of Object.entries(items)) if (copies(u, id) < n) return false;
  for (const [t, n] of Object.entries(need)) b.n[t] -= n;
  for (const [id, n] of Object.entries(items)) for (let i = 0; i < n; i++) takeItem(u, id);
  return true;
}
export function returnPrize(u, p, now = Date.now()) {
  if (!p) return;
  if (p.box) boxState(u, now).n[p.box.tier] += p.box.n;
  if (p.item) giveItem(u, p.item);
}
