// Contas com email + palavra-passe (so no servidor Node). A palavra-passe guarda-se como hash scrypt com sal.
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scryptP = promisify(scrypt);

const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,255}\.[^\s@<>"']{2,}$/;
export const normEmail = (e) => String(e ?? '').trim().toLowerCase();
export const validEmail = (e) => e.length <= 120 && EMAIL_RE.test(e);
export const validPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72;

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = await scryptP(pw, salt, 32);
  return `s1$${salt.toString('hex')}$${h.toString('hex')}`;
}
export async function checkPassword(pw, stored) {
  const [v, s, h] = String(stored || '').split('$');
  if (v !== 's1' || !s || !h) return false;
  const got = await scryptP(String(pw), Buffer.from(s, 'hex'), 32);
  const want = Buffer.from(h, 'hex');
  return got.length === want.length && timingSafeEqual(got, want);
}

// tentativas falhadas: 5 por 15 min por (ip+email)
const fails = new Map();
export function tooMany(key, now = Date.now()) {
  const f = (fails.get(key) || []).filter((t) => now - t < 15 * 60e3);
  fails.set(key, f);
  return f.length >= 5;
}
export function globalFails(key, now = Date.now()) { const f = (fails.get(key) || []).filter((t) => now - t < 15 * 60e3); fails.set(key, f); return f.length >= 25; }
export const noteFail = (key, now = Date.now()) => fails.set(key, [...(fails.get(key) || []), now]);
export const clearFails = (key) => fails.delete(key);

// Devolve { ok, error } ou { ok, session: token, email }
export async function register(store, user, email, password, opts = {}) {
  email = normEmail(email);
  if (opts.consent !== true) return { ok: false, error: 'E_CONSENT' };
  if (!validEmail(email)) return { ok: false, error: 'E_BAD_EMAIL' };
  if (!validPassword(password)) return { ok: false, error: 'E_WEAK_PASSWORD' };
  if (user.email) return { ok: false, error: 'E_HAVE_ACCOUNT' };
  if (store.byEmail.has(email)) return { ok: false, error: 'E_EMAIL_TAKEN' };
  user.email = email; user.pw = await hashPassword(password);
  user.consent = Date.now();
  if (opts.name) user.name = store.cleanName(opts.name);
  store.byEmail.set(email, user); store.save();
  return { ok: true, email };
}
export async function login(store, ip, email, password) {
  email = normEmail(email);
  const key = ip + '|' + email;
  if (tooMany(key)) return { ok: false, error: 'E_TOO_MANY' };
  const gkey = 'email|' + email; // limite global por email, independente do IP (impede ataques distribuidos)
  if (globalFails(gkey)) return { ok: false, error: 'E_TOO_MANY' };
  noteFail(gkey);
  noteFail(key); // conta ja a tentativa (mesmo as simultaneas); se acertar, e apagada
  const u = store.byEmail.get(email);
  // faz sempre o calculo (mesmo sem conta) para nao revelar se o email existe pelo tempo de resposta
  const good = await checkPassword(password, u?.pw ?? 's1$00$00');
  if (!u || !good) { return { ok: false, error: 'E_BAD_LOGIN' }; }
  clearFails(key); clearFails(gkey);
  return { ok: true, user: u };
}

export async function changePassword(user, oldPw, newPw) {
  if (!validPassword(newPw)) return { ok: false, error: 'E_WEAK_PASSWORD' };
  if (!user.pw || !(await checkPassword(oldPw, user.pw))) return { ok: false, error: 'E_BAD_LOGIN' };
  user.pw = await hashPassword(newPw);
  return { ok: true };
}
export async function verifyPassword(user, pw) { return !!user.pw && (await checkPassword(pw, user.pw)); }
