// Peças visuais: cartas com pips reais, avatares, fichas e bolas de bingo.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

const PATH = {
  H: 'M12 21.5C5 15.5 2 12 2 8.2 2 5.3 4.3 3 7.2 3c1.8 0 3.5.9 4.8 2.6C13.3 3.9 15 3 16.8 3 19.7 3 22 5.3 22 8.2c0 3.8-3 7.3-10 13.3z',
  S: 'M12 2C8 7 3 10.2 3 14.2c0 2.5 2 4.3 4.4 4.3 1.6 0 2.9-.7 3.7-1.9-.2 2.3-1.1 4-2.6 5.4h7c-1.5-1.4-2.4-3.1-2.6-5.4.8 1.2 2.1 1.9 3.7 1.9 2.4 0 4.4-1.8 4.4-4.3C21 10.2 16 7 12 2z',
  D: 'M12 1.5l8.5 10.5L12 22.5 3.5 12z',
  C: 'M12 2.2a4.3 4.3 0 0 0-3.9 6.1A4.5 4.5 0 1 0 10.8 15c-.2 2.6-1 4.5-2.6 6.3h7.6c-1.6-1.8-2.4-3.7-2.6-6.3a4.5 4.5 0 1 0 2.7-6.7A4.3 4.3 0 0 0 12 2.2z',
};
export const suitSvg = (s, cls = '') => `<svg class="pip ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${s}"/></svg>`;

// posicoes dos pips (coluna 0=esq 1=centro 2=dir, linha 0..4)
const PIPS = {
  2: [[1, 0], [1, 4]], 3: [[1, 0], [1, 2], [1, 4]], 4: [[0, 0], [2, 0], [0, 4], [2, 4]],
  5: [[0, 0], [2, 0], [1, 2], [0, 4], [2, 4]], 6: [[0, 0], [2, 0], [0, 2], [2, 2], [0, 4], [2, 4]],
  7: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [0, 4], [2, 4]],
};
// figuras de valete, dama e rei (meia figura, repetida espelhada como num baralho real)
function courtInner(r, red) {
  const A = red ? '#c4262e' : '#1f4aa8', B = red ? '#1f4aa8' : '#c4262e', G = '#f2c230', SK = '#f3d0a6', K = '#2a1d10';
  const crown = r === 'J'
    ? `<path d="M14.2 6 Q20 -1.2 25.8 6 Z" fill="${B}" stroke="${K}" stroke-width=".4"/><path d="M24 2.5 q5 -3 6 -1 q-3 1 -4 4" fill="none" stroke="${G}" stroke-width="1"/>`
    : `<path d="M14 5 L14 .8 L17 3.4 L20 0 L23 3.4 L26 .8 L26 5 Z" fill="${G}" stroke="#9a6a00" stroke-width=".5"/><circle cx="20" cy="1.4" r=".7" fill="${A}"/>`;
  const hair = r === 'Q' ? `<path d="M14.2 6 Q13 14 15.5 18 L16.5 9 Z M25.8 6 Q27 14 24.5 18 L23.5 9 Z" fill="#b9791f"/>`
    : r === 'J' ? `<path d="M14.6 8 Q13.5 12 15 14 L16 8 Z M25.4 8 Q26.5 12 25 14 L24 8 Z" fill="#e0a82e"/>` : '';
  const beard = r === 'K' ? `<path d="M15.2 10 Q20 21 24.8 10 Q20 14.5 15.2 10 Z" fill="#e9e6df" stroke="#9a9a9a" stroke-width=".3"/>` : '';
  const hold = r === 'K' ? `<path d="M31 1 L31 24" stroke="${G}" stroke-width="1.3"/><path d="M29 6 H33" stroke="${G}" stroke-width="1.1"/>`
    : r === 'Q' ? `<path d="M31 9 L31 24" stroke="#3f8f3a" stroke-width=".9"/><circle cx="31" cy="7.5" r="2.4" fill="${A}" stroke="${G}" stroke-width=".6"/>`
    : `<path d="M31 3 L31 24" stroke="#8b6b3a" stroke-width="1"/><path d="M31 3 L34.5 6.5 L31 9 Z" fill="#c8ccd2" stroke="#6a6e75" stroke-width=".3"/>`;
  const half = `<g>
    <path d="M4 28 L6.5 17.5 Q9 14 15 13.5 L25 13.5 Q31 14 33.5 17.5 L36 28 Z" fill="${A}" stroke="${K}" stroke-width=".4"/>
    <path d="M16.5 13.5 L23.5 13.5 L25.5 28 L14.5 28 Z" fill="${B}"/>
    <path d="M6 22.5 L34 22.5" stroke="${G}" stroke-width="1.4"/><path d="M4.6 26 L35.4 26" stroke="${G}" stroke-width=".7"/>
    <rect x="17.6" y="11.6" width="4.8" height="3.2" fill="${SK}"/>
    ${hair}<ellipse cx="20" cy="8.6" rx="5.1" ry="5.9" fill="${SK}" stroke="#8a5a2b" stroke-width=".4"/>
    ${beard}${crown}
    <circle cx="17.8" cy="8.4" r=".55" fill="${K}"/><circle cx="22.2" cy="8.4" r=".55" fill="${K}"/><path d="M18.6 11 Q20 11.9 21.4 11" fill="none" stroke="#8a3b2b" stroke-width=".4"/>
    ${hold}</g>`;
  return `<symbol id="c-${r}${red ? 'r' : 'b'}" viewBox="0 0 40 56" preserveAspectRatio="none"><rect x=".4" y=".4" width="39.2" height="55.2" rx="1.2" fill="#fbf4de" stroke="${K}" stroke-opacity=".55" stroke-width=".5"/>
    <path d="M0 28 L40 28" stroke="${K}" stroke-opacity=".25" stroke-width=".4"/>${half}<g transform="rotate(180 20 28)">${half}</g></symbol>`;
}

// sprite unico no documento: as cartas so referenciam (<use>), em vez de recriarem dezenas de paths a cada ecra
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(PATH).map(([k, d]) => `<symbol id="s-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('')}${['J', 'Q', 'K'].flatMap((r) => [courtInner(r, true), courtInner(r, false)]).join('')}</defs></svg>`;
if (typeof document !== 'undefined' && !document.getElementById('cardsprite')) { const d = document.createElement('div'); d.id = 'cardsprite'; d.innerHTML = SPRITE; document.body.prepend(d); }
const courtSvg = (r, red) => `<svg class="figure" viewBox="0 0 40 56" preserveAspectRatio="none" aria-hidden="true"><use href="#c-${r}${red ? 'r' : 'b'}"/></svg>`;

export function cardFace(c) {
  const r = c[0], s = c[1], red = s === 'H' || s === 'D';
  const ROWS = [29, 39.5, 50, 60.5, 71];
  let mid;
  if (r === 'A') mid = `<div class="ace">${suitSvg(s, 'huge')}</div>`;
  else if (PIPS[r]) mid = `<div class="pips">${PIPS[r].map(([x, y]) => `<span class="p ${y > 2 ? 'flip' : ''}" style="left:${[33, 50, 67][x]}%;top:${ROWS[y]}%">${suitSvg(s)}</span>`).join('')}</div>`;
  else mid = `<div class="court">${courtSvg(r, red)}</div>`;
  return `<div class="face ${red ? 'red' : 'black'}"><div class="corner tl"><b>${r}</b>${suitSvg(s)}</div>${mid}<div class="corner br"><b>${r}</b>${suitSvg(s)}</div><i class="shine"></i></div>`;
}
export const cardBack = () => '<div class="face back"><span class="lat"></span><span class="mono">A</span></div>';

export function avatar(name, { bot = false, size = '', av = null, fx = null } = {}) {
  const hue = av && !bot ? av.c * 30 : hash(name) % 360;
  const ini = String(name).replace(/🤖/g, '').trim().slice(0, 2).toUpperCase();
  const fr = fx?.f && !bot ? ' fr-' + String(fx.f).slice(3) : '', club = fx?.c && !bot ? ' club' : '';
  const ex = fr === ' fr-sovereign' ? '<i class="mr r1"></i><i class="mr r2"></i>' : '';
  return `<span class="av ${size} ${bot ? 'bot' : ''}${fr}${club}" style="--h:${hue}">${bot ? '🤖' : av?.e ? av.e : esc(ini)}${ex}</span>`;
}
export const chipHtml = (label, tier) => `<div class="pchip t${tier}"><b>${label}</b></div>`;
export const ballHtml = (n, cls = '') => `<span class="ball3d ${cls}" style="--bh:${Math.floor((n - 1) / 10) * 40}"><i>${n}</i></span>`;
