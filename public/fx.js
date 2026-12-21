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
const VAR = { 'wn-season': { e: ['🏆', '🥇', '🎖️'], cols: ['#f4c04a', '#fff'] }, 'wn-hearts': { e: ['💖', '💗', '💕'] }, 'wn-stars': { e: ['⭐', '✨', '🌟'] }, 'wn-snow': { e: ['❄️', '❅', '❆'] }, 'wn-gold': { e: ['🪙', '💰'], cols: ['#f4c04a', '#ffe08a', '#c98a1b'] }, 'wn-fire': { e: ['🔥', '🧨'] }, 'wn-neon': { cols: ['#ff2bd6', '#2bf0ff', '#a6ff2b', '#fff'] }, 'wn-royal': { e: ['👑', '💎'], cols: ['#b57bff', '#f4c04a', '#fff'] } };
export function confetti(ms = 2800, variant = null) {
  const V = VAR[variant] ?? {};
  if (running) return; running = true;
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:200';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = V.cols ?? ['#f4c04a', '#ffe08a', '#3ecf8e', '#5aa9ff', '#ff6b81', '#fff'];
  const ps = Array.from({ length: 160 }, () => ({
    x: c.width / 2 + (Math.random() - 0.5) * 120, y: c.height * 0.38, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
    w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: cols[(Math.random() * cols.length) | 0], em: V.e && Math.random() < 0.7 ? V.e[(Math.random() * V.e.length) | 0] : null,
  }));
  const t0 = performance.now();
  (function frame(now) {
    const k = (now - t0) / ms; g.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.995;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      if (p.em) { g.font = '22px serif'; g.textAlign = 'center'; g.fillText(p.em, 0, 0); } else { g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } g.restore();
    }
    if (k < 1) requestAnimationFrame(frame); else { c.remove(); running = false; }
  })(t0);
}
