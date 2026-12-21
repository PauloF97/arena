// Duelo: personagens desenhados por codigo (guerreiros, catapultas, aretes...). Cada pose e desenhada UMA vez
// para uma imagem em cache; durante o jogo so se cola imagens (rapido, sem lag).
export const TEAM = [{ main: '#3a6fe0', light: '#8fb3ff', dark: '#1d3f91' }, { main: '#d8344a', light: '#ff8f9d', dark: '#8f1c2c' }];
const SKIN = '#f0c9a0', STEEL = '#c9d2de', STEEL_D = '#8b97a8', WOOD = '#8a5a2b', WOOD_D = '#5b3a18', GOLD = '#f0c04a';
const TAU = Math.PI * 2;
const ease = (p) => p * p * (3 - 2 * p);

function ell(g, x, y, rx, ry, fill, stroke) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); } }
function rect(g, x, y, w, h, fill, r = 2) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); }
function poly(g, pts, fill, stroke) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); } }
function line(g, x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

// ---------- guerreiro generico: o resto sao variantes ----------
// o: { team, back, phase, atk (0..1 ou -1), weapon, shield, helm, scale, armor, robe, cape }
function human(g, o) {
  const T = TEAM[o.team], back = o.back, sgn = back ? 1 : -1;        // de costas (a avancar para cima) ou de frente
  const sw = Math.sin(o.phase * TAU), bob = -Math.abs(sw) * 2.2, a = o.atk;
  const ap = a >= 0 ? ease(Math.min(1, a)) : 0;
  const armor = o.armor ?? STEEL, SKN = o.skin ?? SKIN;
  g.save(); g.scale(o.scale || 1, o.scale || 1);
  // pernas
  const lyo = sw * 4.5;
  rect(g, -8, -17 + Math.max(0, lyo), 6.5, 17 - Math.max(0, lyo), o.robe ? T.dark : '#4a4a58', 2.5);
  rect(g, 1.5, -17 + Math.max(0, -lyo), 6.5, 17 + Math.min(0, -lyo) * 0 - Math.max(0, -lyo), o.robe ? T.dark : '#4a4a58', 2.5);
  ell(g, -4.8, -1 + Math.max(0, lyo) * 0.3, 4.6, 2.6, '#2b2b36'); ell(g, 4.8, -1 + Math.max(0, -lyo) * 0.3, 4.6, 2.6, '#2b2b36');
  // capa (so se ve de costas)
  if (o.cape && back) poly(g, [[-10, -38 + bob], [10, -38 + bob], [14, -9], [-14, -9]], T.dark);
  // tronco
  const body = o.robe ? T.main : armor;
  poly(g, [[-11, -16 + bob], [11, -16 + bob], [9.5, -39 + bob], [-9.5, -39 + bob]], body, 'rgba(0,0,0,.35)');
  if (!o.robe) { poly(g, [[-9, -22 + bob], [9, -22 + bob], [8.5, -36 + bob], [-8.5, -36 + bob]], T.main); line(g, -10, -26 + bob, 10, -26 + bob, 'rgba(0,0,0,.25)', 1); }
  else { poly(g, [[-12, -14 + bob], [12, -14 + bob], [14, -2], [-14, -2]], T.main, 'rgba(0,0,0,.3)'); }
  line(g, -10, -23 + bob, 10, -23 + bob, '#5a3b1d', 2.4);
  // cabeca
  const hy = -47 + bob;
  ell(g, 0, hy, 8.6, 9, SKN, 'rgba(0,0,0,.35)');
  if (!back) { ell(g, -3, hy + 0.5, 1.2, 1.5, '#222'); ell(g, 3, hy + 0.5, 1.2, 1.5, '#222'); line(g, -3, hy + 5, 3, hy + 5, 'rgba(120,50,40,.7)', 1); }
  else ell(g, 0, hy - 1, 8.6, 8, '#6b4a2a');                         // cabelo atras
  const hm = o.helm;
  if (hm === 'helm' || hm === 'plume') { g.beginPath(); g.arc(0, hy - 1, 9.6, Math.PI, 0); g.lineTo(9.6, hy + 2); g.lineTo(-9.6, hy + 2); g.closePath(); g.fillStyle = armor; g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.2; g.stroke();
    if (!back) { rect(g, -1.2, hy - 4, 2.4, 9, STEEL_D, 1); }
    if (hm === 'plume') { poly(g, [[-2, hy - 10], [6, hy - 20 + sw * 2], [8, hy - 12], [2, hy - 9]], T.main); } }
  if (hm === 'cap') { g.beginPath(); g.arc(0, hy - 2, 9.2, Math.PI, 0); g.closePath(); g.fillStyle = T.main; g.fill(); rect(g, -9.5, hy - 3, 19, 3, T.dark, 1.5); }
  if (hm === 'hood') { g.beginPath(); g.arc(0, hy - 1, 10.4, Math.PI * 0.95, Math.PI * 0.05, false); g.lineTo(6, hy + 6); g.lineTo(-6, hy + 6); g.closePath(); g.fillStyle = '#3d6b3a'; g.fill(); if (!back) ell(g, 0, hy + 1, 6, 6.5, SKIN); if (!back) { ell(g, -2.8, hy + 0.5, 1.1, 1.4, '#222'); ell(g, 2.8, hy + 0.5, 1.1, 1.4, '#222'); } }
  if (hm === 'hat') { poly(g, [[-12, hy - 5], [12, hy - 5], [4, hy - 8], [0, hy - 30], [-4, hy - 8]], T.dark, 'rgba(0,0,0,.4)'); rect(g, -12, hy - 6.5, 24, 3.5, T.main, 1.5); ell(g, 0, hy - 30, 2.2, 2.2, GOLD); }
  // bracos + armas
  const lift = a >= 0 ? -1.2 + ap * 2.3 : sw * 0.35;                // angulo do braco que ataca
  const hx = sgn * 12, sx = -sgn * 12;
  const wx = hx, wy = -31 + bob;
  const W = o.weapon;
  g.save(); g.translate(wx, wy);
  // braco
  line(g, 0, 0, sgn * 3, 9, armor, 5.2);
  if (W === 'sword' || W === 'greatsword') {
    const big = W === 'greatsword' ? 1.45 : 1, ang = a >= 0 ? (-1.9 + ap * 2.9) * (back ? 1 : -1) + (back ? 0 : 0) : 0.35 * sgn + sw * 0.15;
    g.save(); g.translate(sgn * 3, 9); g.rotate(a >= 0 ? ang : sgn * (0.5 + sw * 0.1)); line(g, 0, 0, 0, -22 * big, STEEL, 4.2 * big); line(g, 0, -4, 0, -21 * big, '#eef3fa', 1.6); rect(g, -5, 0, 10, 2.6, GOLD, 1); line(g, 0, 2, 0, 6, WOOD_D, 3); g.restore();
  } else if (W === 'spear') {
    const th = a >= 0 ? Math.sin(Math.min(1, a) * Math.PI) * 14 : 0, dir = back ? -1 : 1;
    g.save(); g.translate(sgn * 3, 8 + dir * th * (back ? 1 : -1) * -1); line(g, 0, 18, 0, -26, WOOD, 2.6); poly(g, [[0, -34], [3.4, -24], [-3.4, -24]], STEEL, 'rgba(0,0,0,.4)'); g.restore();
  } else if (W === 'bow') {
    const draw = a >= 0 ? Math.sin(Math.min(1, a) * Math.PI) : 0;
    g.save(); g.translate(sgn * 4, 2); g.strokeStyle = WOOD; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 15, -1.1, 1.1); g.stroke();
    g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(-1.1) * 15, Math.sin(-1.1) * 15); g.lineTo(-draw * 8, 0); g.lineTo(Math.cos(1.1) * 15, Math.sin(1.1) * 15); g.stroke(); g.restore();
  } else if (W === 'staff') {
    g.save(); g.translate(sgn * 4, 8); line(g, 0, 16, 0, -28, WOOD, 3); const glow = 0.6 + (a >= 0 ? Math.sin(a * Math.PI) : 0.25 * Math.sin(o.phase * TAU * 2)); const gr = g.createRadialGradient(0, -31, 1, 0, -31, 10 * glow + 3); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, '#d9a8ff'); gr.addColorStop(1, 'rgba(160,90,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -31, 10 * glow + 3, 0, TAU); g.fill(); g.restore();
  }
  g.restore();
  // escudo
  if (o.shield) {
    const s = o.shield; g.save(); g.translate(sx, -27 + bob);
    if (s === 'round') { ell(g, 0, 0, 10, 10, T.main, STEEL_D); ell(g, 0, 0, 4, 4, GOLD); g.lineWidth = 2; g.strokeStyle = STEEL; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); }
    else poly(g, [[-10, -12], [10, -12], [10, 4], [0, 16], [-10, 4]], T.main, STEEL_D), poly(g, [[-2, -10], [2, -10], [2, 8], [-2, 8]], T.light);
    g.restore();
  } else line(g, sx, -31 + bob, sx - sgn * 3, -20 + bob + sw * 3, armor, 5.2);
  g.restore();
}

// ---------- maquinas e criaturas ----------
function wheel(g, x, y, r, phase) { ell(g, x, y, r, r, '#4a2f14', '#2a1a0a'); g.strokeStyle = '#8a5a2b'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const a = phase * TAU + (i * Math.PI) / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.stroke(); } ell(g, x, y, 2.2, 2.2, '#2a1a0a'); }
function catapult(g, o) {
  const T = TEAM[o.team], up = o.back ? -1 : 1, a = o.atk, p = a >= 0 ? a : 0;
  const ang = a >= 0 ? (p < 0.35 ? -0.9 * (p / 0.35) : -0.9 + 2.7 * ease((p - 0.35) / 0.65)) : -0.1;   // braco puxa atras e lanca
  g.save(); g.scale(1.25, 1.25);
  rect(g, -24, -20, 48, 8, WOOD_D, 3); rect(g, -20, -26, 40, 7, WOOD, 3);
  wheel(g, -24, -9, 9, o.phase); wheel(g, 24, -9, 9, o.phase);
  rect(g, -3, -44, 6, 26, WOOD_D, 2); poly(g, [[-16, -22], [0, -46], [16, -22]], 'rgba(0,0,0,0)', WOOD_D);
  g.save(); g.translate(0, -38); g.rotate(ang * -up); line(g, 0, 6, 0, -34 * up * -1 * -1, WOOD, 5); ell(g, 0, -33, 8, 6, '#6b4a2a', WOOD_D); if (a < 0 || p < 0.45) ell(g, 0, -37, 5.5, 5.5, '#8d867a', '#4a4a4a'); g.restore();
  rect(g, 12, -42, 3, 14, WOOD_D, 1); poly(g, [[15, -42], [26, -38], [15, -33]], T.main);
  g.restore();
}
function ram(g, o) {
  const T = TEAM[o.team], a = o.atk, p = a >= 0 ? Math.sin(Math.min(1, a) * Math.PI) : 0, up = o.back ? -1 : 1, push = -p * 9 * up;
  g.save(); g.scale(1.2, 1.2);
  poly(g, [[-24, -16], [-18, -38], [18, -38], [24, -16]], T.main, 'rgba(0,0,0,.45)'); poly(g, [[-24, -16], [-18, -38], [0, -38], [0, -16]], T.light, null);
  rect(g, -26, -17, 52, 5, WOOD_D, 2); wheel(g, -20, -7, 7.5, o.phase); wheel(g, 20, -7, 7.5, o.phase);
  g.save(); g.translate(0, push);
  rect(g, -6, up > 0 ? -2 : -44, 12, 44, WOOD, 5); const hy = up > 0 ? 40 : -44; rect(g, -9, hy - (up > 0 ? 2 : 0), 18, 9, STEEL, 3); line(g, -9, hy + 4, 9, hy + 4, STEEL_D, 1.4);
  g.restore(); g.restore();
}
function balloon(g, o) {
  const T = TEAM[o.team], a = o.atk, p = a >= 0 ? a : 0;
  g.save(); g.scale(1.2, 1.2); const sway = Math.sin(o.phase * TAU) * 2;
  g.translate(sway, 0);
  ell(g, 0, -66, 27, 31, T.main, 'rgba(0,0,0,.4)'); for (let i = -2; i <= 2; i++) { g.save(); g.beginPath(); g.ellipse(0, -66, 27, 31, 0, 0, TAU); g.clip(); ell(g, i * 11, -66, 5.5, 34, i % 2 ? T.light : T.dark); g.restore(); }
  ell(g, -9, -78, 6, 9, 'rgba(255,255,255,.22)');
  line(g, -14, -38, -8, -18, WOOD_D, 1.6); line(g, 14, -38, 8, -18, WOOD_D, 1.6);
  rect(g, -10, -19, 20, 13, WOOD, 3); rect(g, -10, -19, 20, 3, WOOD_D, 1.5);
  ell(g, 0, -26, 3.4, 3.4, SKIN); poly(g, [[-3.6, -28], [3.6, -28], [0, -33]], T.dark);
  const f = 1 + Math.sin(o.phase * TAU * 3) * 0.2; poly(g, [[-3, -38], [3, -38], [0, -44 * f]], '#ffb347');
  if (a >= 0 && p < 0.6) { ell(g, 0, -6 + p * 10, 5, 5, '#2a2a30', '#000'); line(g, 0, -11 + p * 10, 2, -15 + p * 10, '#ffb347', 1.6); }
  g.restore();
}
function dragon(g, o) {
  const T = TEAM[o.team], flap = Math.sin(o.phase * TAU), a = o.atk, up = o.back ? -1 : 1;
  g.save(); g.scale(1.3, 1.3);
  const wing = (s) => { g.save(); g.scale(s, 1); poly(g, [[6, -36], [34, -52 - flap * 10], [44, -40 - flap * 6], [38, -34], [30, -30], [24, -26]], T.dark, 'rgba(0,0,0,.45)'); poly(g, [[6, -36], [26, -44 - flap * 8], [30, -34], [14, -30]], T.main); g.restore(); };
  wing(1); wing(-1);
  poly(g, [[-5, -26], [5, -26], [3, -4], [-3, -4]], T.main, 'rgba(0,0,0,.4)'); line(g, 0, -4, 3, 6, T.dark, 4);
  ell(g, 0, -34, 12, 17, T.main, 'rgba(0,0,0,.45)'); ell(g, 0, -30, 8, 11, '#f3d8a4');
  ell(g, 0, up > 0 ? -16 : -50, 8.5, 8.5, T.main, 'rgba(0,0,0,.45)');
  const hy = up > 0 ? -16 : -50; poly(g, [[-6, hy - 4], [-9, hy - 13], [-3, hy - 6]], '#f3d8a4'); poly(g, [[6, hy - 4], [9, hy - 13], [3, hy - 6]], '#f3d8a4');
  if (up > 0) { ell(g, -3, hy - 1, 1.6, 2.2, '#fff6a0'); ell(g, 3, hy - 1, 1.6, 2.2, '#fff6a0'); }
  if (a >= 0 && a < 0.7) { const gr = g.createRadialGradient(0, hy + up * 8, 1, 0, hy + up * 8, 12); gr.addColorStop(0, '#fff6c9'); gr.addColorStop(0.5, '#ff9a3a'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, hy + up * 8, 12, 0, TAU); g.fill(); }
  g.restore();
}
function golem(g, o) {
  const T = TEAM[o.team], sw = Math.sin(o.phase * TAU), a = o.atk, p = a >= 0 ? Math.sin(Math.min(1, a) * Math.PI) : 0, back = o.back;
  g.save(); g.scale(1.5, 1.5);
  rect(g, -13, -16 + Math.max(0, sw * 3), 11, 16, '#7a766d', 3); rect(g, 2, -16 + Math.max(0, -sw * 3), 11, 16, '#7a766d', 3);
  poly(g, [[-18, -14], [18, -14], [15, -46], [-15, -46]], '#9a958a', 'rgba(0,0,0,.45)'); poly(g, [[-14, -20], [14, -20], [12, -40], [-12, -40]], '#b3aea2');
  line(g, -8, -34, 8, -24, '#6d675d', 1.4); line(g, 6, -40, -4, -28, '#6d675d', 1.4);
  poly(g, [[-18, -46], [18, -46], [18, -52], [-18, -52]], T.main);
  const lift = p * 12; rect(g, -27, -44 - lift * (back ? 1 : -0.4), 11, 22, '#8a857a', 4); rect(g, 16, -44 - lift * (back ? 1 : -0.4), 11, 22, '#8a857a', 4); ell(g, -21, -22 - lift * (back ? 1 : -0.4), 7, 6, '#767168'); ell(g, 21, -22 - lift * (back ? 1 : -0.4), 7, 6, '#767168');
  rect(g, -9, -62, 18, 15, '#a39e92', 5);
  if (!back) { ell(g, -3.5, -55, 2.2, 1.8, '#7dff9a'); ell(g, 3.5, -55, 2.2, 1.8, '#7dff9a'); }
  g.restore();
}

// ---------- tabela de personagens ----------
const KINDS = {
  lanceiros: (g, o) => human(g, { ...o, weapon: 'spear', shield: 'round', helm: 'cap', scale: 0.8, armor: '#a8b2c0' }),
  espadachim: (g, o) => human(g, { ...o, weapon: 'sword', shield: null, helm: 'helm', scale: 0.95, cape: true }),
  arqueiros: (g, o) => human(g, { ...o, weapon: 'bow', shield: null, helm: 'hood', scale: 0.85, armor: '#7a8f5a' }),
  cavaleiro: (g, o) => human(g, { ...o, weapon: 'greatsword', shield: 'kite', helm: 'plume', scale: 1.22, cape: true, armor: '#aab4c4' }),
  mago: (g, o) => human(g, { ...o, weapon: 'staff', shield: null, helm: 'hat', robe: true, scale: 0.95 }),
  esqueletos: (g, o) => human(g, { ...o, weapon: 'sword', shield: null, scale: 0.8, armor: '#e6e0c8', skin: '#e6e0c8' }),
  berserkers: (g, o) => human(g, { ...o, weapon: 'sword', shield: null, helm: 'helm', scale: 1.0, armor: '#8a5a2b' }),
  besteiro: (g, o) => human(g, { ...o, weapon: 'bow', shield: null, helm: 'cap', scale: 0.9, armor: '#6b7a8f' }),
  canhao: (g, o) => { const T = TEAM[o.team]; rect(g, -22, -16, 44, 8, WOOD_D, 3); wheel(g, -14, -10, 9, 0); wheel(g, 14, -10, 9, 0); g.save(); g.translate(0, -30); g.rotate(-0.15); rect(g, -9, -10, 28, 20, '#2e3340', 8); rect(g, 15, -12, 6, 24, GOLD, 2); g.restore(); rect(g, -24, -34, 3, 20, WOOD_D, 1); poly(g, [[-21, -34], [-8, -30], [-21, -25]], T.main); },
  besta: (g, o) => { const T = TEAM[o.team]; rect(g, -16, -40, 32, 40, '#cfc8b8', 4); rect(g, -19, -46, 38, 8, T.main, 3); for (let i = -2; i <= 2; i++) rect(g, i * 7 - 2.5, -54, 5, 8, '#cfc8b8', 1); line(g, -22, -62, 22, -62, WOOD_D, 4); line(g, -22, -62, 0, -70, '#eee', 1.5); line(g, 22, -62, 0, -70, '#eee', 1.5); line(g, 0, -56, 0, -76, WOOD, 4); },
  ariete: ram, catapulta: catapult, balao: balloon, dragao: dragon, golem,
};
export const SPELL_ART = { bolafogo: '🔥', raio: '⚡', flechas: '🏹' };

// ---------- cache de poses ----------
const cache = new Map();
export const WALK_FRAMES = 8, ATK_FRAMES = 6;
export function sprite(kind, team, back, frame, atk, px) {
  const key = `${kind}|${team}|${back ? 1 : 0}|${atk ? 'a' : 'w'}${frame}|${px}`;
  let c = cache.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d'), k = px / 150;
  g.translate(px / 2, px * 0.8); g.scale(k, k);
  KINDS[kind](g, { team, back, phase: atk ? 0 : frame / WALK_FRAMES, atk: atk ? (frame + 0.5) / ATK_FRAMES : -1 });
  cache.set(key, c); return c;
}
export function clearSprites() { cache.clear(); }
export const hasKind = (k) => !!KINDS[k];

// miniatura para as cartas (imagem em memoria)
const thumbs = new Map();
export function thumb(id, team = 0) {
  if (SPELL_ART[id]) return null;
  const key = id + team; if (thumbs.has(key)) return thumbs.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 384; const g = c.getContext('2d'), k = 384 / 150;
  g.translate(192, 384 * 0.9); g.scale(k * 1.4, k * 1.4);
  KINDS[id](g, { team, back: true, phase: 0.1, atk: -1 });
  const url = c.toDataURL('image/png'); thumbs.set(key, url); return url;
}
