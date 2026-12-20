// Saldo gratis por ver um anuncio patrocinado (o saldo e virtual). O servidor controla tempo, limite diario e intervalo.
import { dayKey, ensure } from './profile.js';
import { isClub } from './shop.js';
import { noteAd } from './club.js';

export const AD_DEFAULT = { on: true, reward: 50, seconds: 15, perDay: 10, cooldown: 30, title: 'Espaço patrocinado', text: 'O teu anúncio pode aparecer aqui.', url: '', cta: 'Saber mais' };

const day = (u, now) => { const k = dayKey(now); if (!u.adDay || u.adDay.d !== k) u.adDay = { d: k, n: 0 }; return u.adDay; };

export function adInfo(u, ad, now = Date.now()) {
  ensure(u); const d = day(u, now);
  return { on: ad.on, reward: ad.reward, seconds: ad.seconds, perDay: ad.perDay, left: Math.max(0, ad.perDay - d.n), nextIn: Math.max(0, (u.adAt ?? 0) + ad.cooldown * 1000 - now) };
}

export function adStart(u, ad, now = Date.now()) {
  if (!ad.on) return { ok: false, error: 'E_AD_OFF' };
  const i = adInfo(u, ad, now);
  if (i.left <= 0) return { ok: false, error: 'E_AD_LIMIT' };
  if (i.nextIn > 0) return { ok: false, error: 'E_AD_WAIT' };
  u.adPending = now;
  const club = isClub(u, now);        // membros do Clube recebem sem ver o anuncio
  return { ok: true, ad: club ? { title: '', text: '', url: '', cta: '', seconds: 0, reward: ad.reward, club: true } : { title: ad.title, text: ad.text, url: ad.url, cta: ad.cta, seconds: ad.seconds, reward: ad.reward } };
}

export function adClaim(u, ad, store, now = Date.now()) {
  if (!u.adPending || !ad.on) return { ok: false, error: 'E_AD_OFF' };
  if (!isClub(u, now) && now - u.adPending < ad.seconds * 1000 - 400) return { ok: false, error: 'E_AD_WAIT' };
  const d = day(u, now);
  if (d.n >= ad.perDay) return { ok: false, error: 'E_AD_LIMIT' };
  d.n++; u.adAt = now; u.adPending = null; noteAd(u, now);
  store.adjust(u, ad.reward);
  store.house.adViews = (store.house.adViews ?? 0) + 1; store.house.adPaid = (store.house.adPaid ?? 0) + ad.reward;
  return { ok: true, reward: ad.reward };
}

// Validacao das definicoes do admin
export function cleanAd(cur, m) {
  const n = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };
  const s = (v, max, d) => String(v ?? d).replace(/[<>]/g, '').trim().slice(0, max);
  let url = s(m.url, 300, cur.url);
  if (url && !/^https:\/\//i.test(url)) url = '';
  return { on: m.on === undefined ? cur.on : !!m.on, reward: n(m.reward, 0, 1000, cur.reward), seconds: n(m.seconds, 5, 60, cur.seconds), perDay: n(m.perDay, 0, 100, cur.perDay), cooldown: n(m.cooldown, 0, 3600, cur.cooldown), title: s(m.title, 60, cur.title) || cur.title, text: s(m.text, 200, cur.text), url, cta: s(m.cta, 24, cur.cta) || cur.cta };
}
