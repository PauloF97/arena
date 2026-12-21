// Efeitos: confetes e contador animado de numeros.
export function countUp(el, from, to, fmt, ms = 700) {
  if (!el || from === to) { if (el) el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = fmt(to);
  };
  requestAnimationFrame(step);
}
let running = false;
const VAR = { 'wn-season': { e: ['🏆', '🥇', '🎖️'], cols: ['#f4c04a', '#fff'] }, 'wn-hearts': { e: ['💖', '💗', '💕'] }, 'wn-stars': { e: ['⭐', '✨', '🌟'] }, 'wn-snow': { e: ['❄️', '❅', '❆'] }, 'wn-gold': { e: ['🪙', '💰'], cols: ['#f4c04a', '#ffe08a', '#c98a1b'] }, 'wn-fire': { e: ['🔥', '🧨'] }, 'wn-neon': { cols: ['#ff2bd6', '#2bf0ff', '#a6ff2b', '#fff'] }, 'wn-royal': { e: ['👑', '💎'], cols: ['#b57bff', '#f4c04a', '#fff'] }, 'wn-meteor': { mode: 'fall', e: ['☄️', '✨', '🌠'], cols: ['#ffb347', '#fff', '#ff6a3a'] }, 'wn-fireworks': { mode: 'fw', cols: ['#ff4d6d', '#ffd24d', '#4dffb0', '#4da6ff', '#c04dff', '#fff'] }, 'wn-cosmos': { mode: 'fw', big: true, e: ['🪐', '⭐', '✨'], cols: ['#7a3cff', '#00e5ff', '#ff4dc4', '#fff', '#ffd24d'] }, 'wn-supernova': { mode: 'nova', cols: ['#fff6b8', '#ffd700', '#ffffff', '#ffae00', '#ff7a1a'] }, 'wn-jackpot': { mode: 'fountain', e: ['🪙', '💰', '💎', '🪙'], cols: ['#f4c04a', '#ffe08a', '#fff'] } };
export function confetti(ms = 2800, variant = null) {
  const V = VAR[variant] ?? {}; if (V.mode) ms = Math.max(ms, 4200);
  if (running) return; running = true;
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:200';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = V.cols ?? ['#f4c04a', '#ffe08a', '#3ecf8e', '#5aa9ff', '#ff6b81', '#fff'];
  const W = c.width, H = c.height, mode = V.mode ?? 'burst', ps = [];
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const mk = (o) => ps.push({ w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: pick(cols), em: V.e && Math.random() < 0.7 ? pick(V.e) : null, delay: 0, g: 0.45, spark: false, ...o });
  if (mode === 'fall') for (let n = 0; n < 70; n++) mk({ x: Math.random() * W * 1.3 - W * 0.1, y: -30 - Math.random() * H * 0.5, vx: -3 - Math.random() * 4, vy: 6 + Math.random() * 7, g: 0.05, delay: Math.random() * 900, trail: true });
  else if (mode === 'fountain') for (let n = 0; n < 150; n++) mk({ x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.95, vx: (Math.random() - 0.5) * 11, vy: -(18 + Math.random() * 12), g: 0.55, delay: Math.random() * 1100 });
  else if (mode === 'fw') for (let b = 0; b < (V.big ? 7 : 5); b++) { const cx = W * (0.15 + Math.random() * 0.7), cy = H * (0.18 + Math.random() * 0.3), d = b * 420, cc = cols[b % cols.length]; for (let n = 0; n < 46; n++) { const a = Math.random() * 6.283, sp = 2 + Math.random() * (V.big ? 8 : 6); mk({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.07, col: Math.random() < 0.8 ? cc : pick(cols), spark: true, delay: d, w: 3, h: 3, em: V.e && n % 9 === 0 ? pick(V.e) : null }); } }
  else if (mode === 'nova') for (let n = 0; n < 260; n++) { const a = Math.random() * 6.283, sp = 3 + Math.random() * 15; mk({ x: W / 2, y: H * 0.4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.04, spark: true, life: 2200 + Math.random() * 1800, delay: Math.random() * 120, w: 3, h: 3, trail: Math.random() < 0.35 }); }
  else for (let n = 0; n < 160; n++) mk({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.38, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4 });
  const t0 = performance.now();
  (function frame(now) {
    const el = now - t0, k = el / ms; g.clearRect(0, 0, W, H);
    if (mode === 'nova') {
      const cx = W / 2, cy = H * 0.4;
      if (el < 700) { const fl = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7); fl.addColorStop(0, `rgba(255,246,184,${(1 - el / 700) * 0.95})`); fl.addColorStop(1, 'rgba(255,215,0,0)'); g.fillStyle = fl; g.fillRect(0, 0, W, H); }
      for (const d of [0, 260, 540]) { const e2 = el - d; if (e2 > 0 && e2 < 1800) { g.globalAlpha = 1 - e2 / 1800; g.strokeStyle = '#ffd700'; g.shadowColor = '#fff6b8'; g.shadowBlur = 24; g.lineWidth = 8 * (1 - e2 / 1800) + 1; g.beginPath(); g.arc(cx, cy, e2 * 0.75, 0, 6.283); g.stroke(); g.shadowBlur = 0; } }
    }
    for (const p of ps) {
      if (el < p.delay) continue;
      if (p.trail) { g.globalAlpha = 0.25; g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); g.stroke(); }
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= p.spark ? 0.985 : 0.995; if (p.spark) p.vy *= 0.985;
      const life = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = p.spark ? Math.max(0, 1 - (el - p.delay) / (p.life ?? 1500)) : life;
      if (p.spark) { g.shadowColor = p.col; g.shadowBlur = 10; }
      if (p.em) { g.font = '22px serif'; g.textAlign = 'center'; g.fillText(p.em, 0, 0); } else { g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } g.restore();
    }
    if (k < 1) requestAnimationFrame(frame); else { c.remove(); running = false; }
  })(t0);
}
