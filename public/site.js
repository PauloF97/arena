// Paginas publicas: pagina inicial, autenticacao e textos legais.
import { t, eur, getLang, LANGS } from './i18n.js';
import { esc, cardFace, ballHtml } from './cards-ui.js';
import { LEGAL } from './legal.js';

export const legalPage = () => { const m = /^#\/([a-z-]+)/.exec(location.hash); return m && LEGAL[m[1]] ? m[1] : null; };

export function footerHtml() {
  const l = (h, k) => `<a href="#/${h}">${t(k)}</a>`;
  return `<footer class="foot"><nav>${l('termos', 'lg.terms')}${l('privacidade', 'lg.privacy')}${l('cookies', 'lg.cookies')}${l('jogo-responsavel', 'lg.resp')}<a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener noreferrer">${t('lg.complaints')}</a></nav><p>${t('lp.foot')}</p></footer>`;
}

const langSel = () => `<select class="lang" data-lang aria-label="Language">${Object.entries(LANGS).map(([k, l]) => `<option value="${k}" ${k === getLang() ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select>`;
const logo = `<a class="logo" href="#/"><span class="gem"></span><span class="wm">ARENA</span></a>`;

export function legalView() {
  const p = LEGAL[legalPage()];
  return `<div class="pubtop"><div class="bar">${logo}<div class="sp"></div>${langSel()}</div></div>
    <article class="legal panel"><a class="back" href="#/">${t('lg.back')}</a><h1>${p.title}</h1>${getLang() !== 'pt' ? `<p class="tag">${t('lg.ptonly')}</p>` : ''}${p.html}</article>${footerHtml()}`;
}

export function authCard(S) {
  const login = S.acctMode === 'login';
  return `<div class="authcard" id="auth"><div class="tabs"><button class="${login ? '' : 'on'}" data-act="authmode" data-m="register">${t('au.reg')}</button><button class="${login ? 'on' : ''}" data-act="authmode" data-m="login">${t('au.login')}</button></div>
    <form data-form="acct-${login ? 'login' : 'register'}" class="acctform" autocomplete="on">
      ${login ? '' : `<input name="name" required minlength="2" maxlength="16" autocomplete="nickname" placeholder="${t('au.name')}">`}
      <input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="${t('acct.email')}" maxlength="120">
      <input type="password" name="password" required minlength="8" maxlength="72" autocomplete="${login ? 'current-password' : 'new-password'}" placeholder="${t('acct.pw')}">
      ${login ? '' : `<label class="chk"><input type="checkbox" name="age" required><span>${t('au.age')}</span></label><label class="chk"><input type="checkbox" name="terms" required><span>${t('au.terms')}</span></label>`}
      <button class="btn" type="submit">${t(login ? 'au.go.login' : 'au.go.reg')}</button></form>
    <p class="tag center">${login ? `<a href="#" data-act="authmode" data-m="register">${t('au.new')}</a>` : `${t('au.gift')} <a href="#" data-act="authmode" data-m="login">${t('au.have')}</a>`}</p></div>`;
}

export function landingView(S, ctx) {
  const fee = 100, pool = fee * 4, pct = S.config ? Math.round(S.config.rake * 100) : 10, rake = Math.floor(pool * pct / 100);
  const games = Object.keys(S.config?.games ?? { sueca: 1, subedesce: 1, bingo: 1 }).map((g) => `<div class="lp-game">${ctx.gameArt(g)}<h3>${esc(ctx.gameLabel(g))}</h3><p>${t('blurb.' + g)}</p></div>`).join('');
  const steps = [1, 2, 3, 4].map((n) => `<li><b>${n}</b><h3>${t('lp.s' + n)}</h3><p>${t('lp.s' + n + 't')}</p></li>`).join('');
  const faq = [1, 2, 3, 4, 5].map((n) => `<details><summary>${t('lp.q' + n)}</summary><p>${t('lp.a' + n)}</p></details>`).join('');
  return `<div class="pubtop"><div class="bar">${logo}<div class="sp"></div>${langSel()}
      <button class="btn sm ghost" data-act="authmode" data-m="login" data-go="1">${t('lp.login')}</button><button class="btn sm" data-act="authmode" data-m="register" data-go="1">${t('au.reg')}</button></div></div>
    <section class="lp-hero"><div class="lp-txt"><h1>${t('lp.h1')}</h1><p>${t('lp.sub')}</p>
      <div class="lp-badges">${[1, 2, 3].map((n) => `<span>${t('lp.b' + n)}</span>`).join('')}</div>
      <div class="hero-cards lp-cards" aria-hidden="true"><div class="fc c1 card3d">${cardFace('AS')}</div><div class="fc c2 card3d">${cardFace('KH')}</div><div class="fc c3 card3d">${cardFace('7D')}</div><div class="fc b1">${ballHtml(7, 'lg')}</div></div></div>
      ${authCard(S)}</section>
    <section class="lp-sec"><h2>${t('lp.how')}</h2><ol class="lp-steps">${steps}</ol></section>
    <section class="lp-sec"><h2>${t('lp.games')}</h2><div class="lp-games">${games}</div></section>
    <section class="lp-sec lp-two"><div class="panel"><h2>💶 ${t('lp.money')}</h2><p>${t('lp.money.t')}</p><p class="lp-ex">${t('lp.money.ex', { fee: eur(fee), pool: eur(pool), pct, rake: eur(rake), prize: eur(pool - rake) })}</p></div>
      <div class="panel"><h2>🔒 ${t('lp.fair')}</h2><p>${t('lp.fair.t')}</p></div>
      <div class="panel"><h2>🤖 ${t('lp.train')}</h2><p>${t('lp.train.t')}</p></div>
      <div class="panel"><h2>🛡️ ${t('lp.resp')}</h2><p>${t('lp.resp.t')} <a href="#/jogo-responsavel">${t('lg.resp')}</a></p></div></section>
    <section class="lp-sec"><h2>${t('lp.faq')}</h2><div class="lp-faq">${faq}</div></section>${footerHtml()}`;
}
