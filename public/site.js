// Paginas publicas: pagina inicial, autenticacao e textos legais.
import { t, eur, getLang, LANGS } from './i18n.js';
import { esc, cardFace, ballHtml } from './cards-ui.js';
import { LEGAL } from './legal.js';

export const legalPage = () => { const m = /^#\/([a-z-]+)/.exec(location.hash); return m && LEGAL[m[1]] ? m[1] : null; };

export function footerHtml() {
  const l = (h, k) => `<a href="#/${h}">${t(k)}</a>`;
  return `<footer class="foot"><nav>${l('termos', 'lg.terms')}${l('privacidade', 'lg.privacy')}${l('cookies', 'lg.cookies')}${l('jogo-responsavel', 'lg.resp')}<a href="#/empresas">${t('lg.biz')}</a><a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener noreferrer">${t('lg.complaints')}</a></nav><p>${t('lp.foot')}</p></footer>`;
}

const langSel = () => `<select class="lang" data-lang aria-label="Language">${Object.entries(LANGS).map(([k, l]) => `<option value="${k}" ${k === getLang() ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select>`;
const logo = `<a class="logo" href="#/"><svg class="chiplogo" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#d9951a"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="#c8102e"/><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="7.5" stroke-dasharray="14 14.05"/><circle cx="50" cy="50" r="33" fill="#0b1020" stroke="url(#lg2)" stroke-width="4"/><path d="M50 30 66 68H56.5L53.6 60.5H46.4L43.5 68H34Z" fill="url(#lg2)"/></svg><span class="wm">ARENA<small>PLAY</small></span></a>`;

export function legalView() {
  const p = LEGAL[legalPage()];
  return `<div class="pubtop"><div class="pbar">${logo}<div class="sp"></div>${langSel()}</div></div>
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
  return `<div class="pubtop"><div class="pbar">${logo}<div class="sp"></div>${langSel()}
      <button class="btn sm ghost" data-act="authmode" data-m="login" data-go="1">${t('lp.login')}</button><button class="btn sm" data-act="authmode" data-m="register" data-go="1">${t('au.reg')}</button></div></div>
    <section class="lp-hero"><div class="lp-txt"><span class="lp-eye"><i></i>${t('lp.eyebrow')}</span><h1>${t('lp.h1')}</h1><p>${t('lp.sub')}</p>
      <div class="lp-cta"><button class="btn" data-act="authmode" data-m="register" data-go="1">${t('lp.cta1')}</button><button class="btn ghost" data-act="authmode" data-m="login" data-go="1">${t('lp.cta2')}</button></div>
      <div class="lp-badges">${[1, 2, 3].map((n) => `<span>${t('lp.b' + n)}</span>`).join('')}</div>
      <div class="lp-scene" aria-hidden="true"><div class="lps-glow"></div><div class="lps-felt"></div><div class="lps-card" style="left:70px;top:10px;transform:rotate(-16deg)"><span class="red">A</span><b class="red">♥</b><span class="red fl">A</span></div><div class="lps-card" style="left:128px;top:0;transform:rotate(-4deg)"><span class="blk">K</span><b class="blk">♠</b><span class="blk fl">K</span></div><div class="lps-card" style="left:186px;top:8px;transform:rotate(9deg)"><span class="red">7</span><b class="red">♦</b><span class="red fl">7</span></div><div class="lps-dom" style="left:18px;top:150px;transform:rotate(-14deg)"><span class="h"><i style="left:30%;top:30%"></i><i style="left:70%;top:30%"></i><i style="left:30%;top:70%"></i><i style="left:70%;top:70%"></i></span><span class="h"><i style="left:30%;top:30%"></i><i style="left:50%;top:50%"></i><i style="left:70%;top:70%"></i></span></div><div class="lps-dom" style="left:56px;top:196px;transform:rotate(8deg)"><span class="h"><i style="left:50%;top:50%"></i></span><span class="h"><i style="left:30%;top:30%"></i><i style="left:70%;top:30%"></i><i style="left:30%;top:50%"></i><i style="left:70%;top:50%"></i><i style="left:30%;top:70%"></i><i style="left:70%;top:70%"></i></span></div><div class="lps-pc r" style="left:150px;top:176px"></div><div class="lps-pc w" style="left:204px;top:196px"></div><div class="lps-chip" style="--c:#b8321f;left:278px;top:196px"></div><div class="lps-chip" style="--c:#1f4fb8;left:292px;top:178px"></div><div class="lps-ball" style="right:6px;top:34px"><span>47</span></div><span class="lps-sp" style="left:30px;top:70px">✦</span><span class="lps-sp" style="right:70px;top:120px;font-size:12px">✦</span></div></div>
      ${authCard(S)}</section>
    <section class="lp-sec"><h2>${t('lp.how')}</h2><ol class="lp-steps">${steps}</ol></section>
    <section class="lp-sec"><h2>${t('lp.games')}</h2><div class="lp-games">${games}</div></section>
    <section class="lp-sec lp-two"><div class="panel"><h2>🔷 ${t('lp.money')}</h2><p>${t('lp.money.t')}</p><p class="lp-ex">${t('lp.money.ex', { fee: eur(fee), pool: eur(pool), pct, rake: eur(rake), prize: eur(pool - rake) })}</p></div>
      <div class="panel"><h2>🔒 ${t('lp.fair')}</h2><p>${t('lp.fair.t')}</p></div>
      <div class="panel"><h2>🤖 ${t('lp.train')}</h2><p>${t('lp.train.t')}</p></div>
      <div class="panel"><h2>🛡️ ${t('lp.resp')}</h2><p>${t('lp.resp.t')} <a href="#/jogo-responsavel">${t('lg.resp')}</a></p></div></section>
    <section class="lp-sec"><h2>${t('lp.faq')}</h2><div class="lp-faq">${faq}</div></section>${footerHtml()}`;
}

export function bizView(S) {
  const sent = S.leadSent;
  const kinds = ['company', 'school', 'event', 'other'].map((k) => `<option value="${k}">${t('biz.k.' + k)}</option>`).join('');
  return `<div class="pubtop"><div class="pbar">${logo}<div class="sp"></div>${langSel()}</div></div>
    <article class="legal panel biz"><a class="back" href="#/">${t('lg.back')}</a><h1>${t('biz.title')}</h1><p>${t('biz.lead')}</p>
      <ul class="biz-list">${[1, 2, 3, 4].map((n) => `<li><b>${t('biz.f' + n)}</b><span>${t('biz.f' + n + 'd')}</span></li>`).join('')}</ul>
      <p class="tag">${t('biz.note')}</p>
      ${sent ? `<p class="pvnote ok">✓ ${t('biz.sent')}</p>` : `<form data-form="lead" class="acctform biz-form" autocomplete="on">
        <input name="name" required minlength="2" maxlength="80" autocomplete="name" placeholder="${t('biz.name')}">
        <input name="company" maxlength="80" autocomplete="organization" placeholder="${t('biz.company')}">
        <input type="email" name="email" required maxlength="120" autocomplete="email" inputmode="email" placeholder="${t('acct.email')}">
        <input name="phone" maxlength="30" autocomplete="tel" inputmode="tel" placeholder="${t('biz.phone')}">
        <select name="kind">${kinds}</select>
        <input type="number" name="people" min="0" max="100000" inputmode="numeric" placeholder="${t('biz.people')}">
        <textarea name="msg" required minlength="10" maxlength="1200" rows="4" placeholder="${t('biz.msg')}"></textarea>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0">
        <p class="tag">${t('biz.priv')}</p><button class="btn" type="submit">${t('biz.send')}</button></form>`}
    </article>${footerHtml()}`;
}
