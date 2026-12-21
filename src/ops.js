// Operacao: estatisticas diarias (graficos do admin), registo de erros e copias de seguranca.
import fs from 'node:fs';
import path from 'node:path';

export const dayKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
const DAYS = 90;

export function daily(house, now = Date.now()) {
  const d = (house.daily ??= {}), k = dayKey(now);
  if (!d[k]) {
    d[k] = { dau: 0, games: 0, rake: 0, club: 0, shop: 0, errs: 0 };
    const keys = Object.keys(d).sort(); while (keys.length > DAYS) delete d[keys.shift()];
  }
  return d[k];
}
export const note = (house, field, n = 1, now = Date.now()) => { const x = daily(house, now); x[field] = (x[field] ?? 0) + n; };
export function touch(store, u, now = Date.now()) {          // conta cada jogador uma vez por dia
  const k = dayKey(now);
  if (u.seenDay !== k) { u.seenDay = k; note(store.house, 'dau', 1, now); }
}
// ultimos N dias (do mais antigo ao mais recente); inscricoes calculadas a partir das contas
export function series(store, n = 30, now = Date.now()) {
  const signups = {};
  for (const u of store.users.values()) if (u.email && u.created) { const k = dayKey(u.created); signups[k] = (signups[k] ?? 0) + 1; }
  return Array.from({ length: n }, (_, i) => {
    const k = dayKey(now - (n - 1 - i) * 86400000), x = store.house.daily?.[k] ?? {};
    return { d: k, dau: x.dau ?? 0, games: x.games ?? 0, rake: x.rake ?? 0, club: x.club ?? 0, shop: x.shop ?? 0, errs: x.errs ?? 0, signups: signups[k] ?? 0 };
  });
}

/* ---------- erros ---------- */
export function logError(store, src, msg, stack = '', extra = '') {
  const h = store.house, L = (h.errors ??= []), m = String(msg ?? '').slice(0, 300), at = Date.now();
  const same = L[0] && L[0].msg === m && L[0].src === src;
  if (same) { L[0].n = (L[0].n ?? 1) + 1; L[0].at = at; }
  else { L.unshift({ at, src, msg: m, stack: String(stack ?? '').split('\n').slice(0, 4).join('\n').slice(0, 500), extra: String(extra ?? '').slice(0, 120), n: 1 }); L.length = Math.min(L.length, 100); }
  note(h, 'errs'); store.save();
}

/* ---------- copias de seguranca ---------- */
const SECRET = new Set(['token', 'pw', 'resetToken', 'resetAt']);
export function exportData(store, now = Date.now()) {
  const users = [...store.users.values()].map((u) => Object.fromEntries(Object.entries(u).filter(([k]) => !SECRET.has(k))));
  return { app: 'arena', version: 1, at: now, note: 'Sem palavras-passe nem tokens de sessao.', users, house: { ...store.house, errors: undefined } };
}
// copia diaria em disco (quando nao ha base de dados remota; no Render o disco e efemero, por isso a copia que conta e a descarregada)
export function localSnapshot(store, dir, now = Date.now()) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, `arena-${dayKey(now)}.json`);
    if (!fs.existsSync(f)) {
      fs.writeFileSync(f, JSON.stringify({ users: [...store.users.values()], house: store.house }));
      const all = fs.readdirSync(dir).filter((x) => /^arena-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort();
      for (const old of all.slice(0, Math.max(0, all.length - 7))) fs.unlinkSync(path.join(dir, old));
      return true;
    }
  } catch (e) { console.error('snapshot failed', e.message); }
  return false;
}
