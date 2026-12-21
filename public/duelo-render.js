// Duelo: desenho da arena em canvas (60 fps, interpolado entre os passos de 20 Hz) e todos os efeitos.
import { W, H, RIVER_Y, BRIDGES, CARDS, TICK, DEPLOY_SECS, rng } from './duelo-engine.js';

const TEAM = [{ main: '#3a6fe0', light: '#8fb3ff', dark: '#1d3f91' }, { main: '#d8344a', light: '#ff8f9d', dark: '#8f1c2c' }];
export const RC = { com: '#b0c3d9', rar: '#4b69ff', epi: '#a05bff', len: '#ff5a5a', myt: '#ffd700' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.parts = []; this.floats = []; this.rings = []; this.bolts = []; this.falls = []; this.pops = []; this.confetti = [];
    this.shake = 0; this.flash = 0; this.t0 = performance.now(); this.landed = new Set(); this.sfx = null;
    this.drag = null; this.lastHit = 0;
  }
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = this.cv.parentElement.getBoundingClientRect();
    this.cw = r.width; this.ch = r.height; this.dpr = dpr;
    this.cv.width = Math.round(this.cw * dpr); this.cv.height = Math.round(this.ch * dpr);
    const top = 2.5, bot = 1.0;                         // margens para as barras de vida das torres de cima
    this.s = Math.min(this.cw / W, this.ch / (H + top + bot));
    this.ox = (this.cw - W * this.s) / 2; this.oy = (this.ch - (H + top + bot) * this.s) / 2 + top * this.s;
    this.bg = null;
  }
  X(x) { return this.ox + x * this.s; }
  Y(y) { return this.oy + y * this.s; }
  toWorld(px, py) { return { x: (px - this.ox) / this.s, y: (py - this.oy) / this.s }; }

  // ---------- fundo estatico (relva, caminhos, decoracao) guardado em cache ----------
  buildBg() {
    const c = document.createElement('canvas'), dpr = this.dpr; c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const s = this.s, ox = this.ox, oy = this.oy;
    const gr = g.createLinearGradient(0, 0, 0, this.ch);
    gr.addColorStop(0, '#2d7a45'); gr.addColorStop(0.5, '#3a9b55'); gr.addColorStop(1, '#2d7a45');
    g.fillStyle = gr; g.fillRect(0, 0, this.cw, this.ch);
    const nx = Math.ceil(ox / s) + 1, ny = Math.ceil(oy / s) + 1;
    for (let y = -ny; y < H + ny + 1; y++) for (let x = -nx; x < W + nx; x++) if ((x + y) % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(ox + x * s, oy + y * s, s, s); }
    // caminhos de terra das duas faixas
    const path = (bx) => {
      for (const [y0, y1] of [[RIVER_Y + 1.7, 26.5], [5.5, RIVER_Y - 1.7]]) {
        const grd = g.createLinearGradient(0, oy + y0 * s, 0, oy + y1 * s);
        grd.addColorStop(0, '#c9a56a'); grd.addColorStop(1, '#b08a50');
        g.fillStyle = grd; rr(g, ox + (bx - 1.4) * s, oy + y0 * s, 2.8 * s, (y1 - y0) * s, 0.5 * s); g.fill();
        g.strokeStyle = 'rgba(90,60,20,.35)'; g.lineWidth = 2; g.stroke();
      }
    };
    BRIDGES.forEach(path);
    const r = rng(42);
    // relva alta, flores e pedras
    for (let i = 0; i < 220; i++) {
      const x = -nx + r() * (W + 2 * nx), y = -ny + r() * (H + 2 * ny); if (Math.abs(y - RIVER_Y) < 1.6) continue;
      const k = r(); g.save(); g.translate(ox + x * s, oy + y * s);
      if (k < 0.5) { g.strokeStyle = 'rgba(20,70,30,.55)'; g.lineWidth = 1.5; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(j * 3, 0); g.lineTo(j * 4, -s * 0.22); g.stroke(); } }
      else if (k < 0.8) { g.fillStyle = ['#ffe27a', '#ff9fc2', '#ffffff'][Math.floor(r() * 3)]; g.beginPath(); g.arc(0, 0, s * 0.07, 0, 6.3); g.fill(); }
      else { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, 2, s * 0.16, s * 0.08, 0, 0, 6.3); g.fill(); g.fillStyle = '#9aa39d'; g.beginPath(); g.ellipse(0, 0, s * 0.15, s * 0.1, 0, 0, 6.3); g.fill(); }
      g.restore();
    }
    // arvores nas margens
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cols = [0.2, W - 0.2]; for (let k = 1; k <= Math.min(nx, 2); k++) cols.push(0.2 - k * 1.7, W - 0.2 + k * 1.7);
    for (let y = -ny + 0.7; y < H + ny; y += 2.7) for (const x of cols) {
      if (Math.abs(y - RIVER_Y) < 1.8 || y < -ny + 0.5 || r() < 0.3) continue;
      g.font = `${s * 1.05}px serif`; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(ox + x * s, oy + (y + 0.35) * s, s * 0.45, s * 0.16, 0, 0, 6.3); g.fill();
      g.fillStyle = '#000'; g.fillText(r() < 0.5 ? '🌲' : '🌳', ox + x * s, oy + y * s);
    }
    // metade do jogador e do inimigo: marca subtil junto das bordas
    const vg = g.createLinearGradient(0, oy, 0, oy + H * s);
    vg.addColorStop(0, 'rgba(216,52,74,.12)'); vg.addColorStop(0.45, 'rgba(0,0,0,0)'); vg.addColorStop(0.55, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(58,111,224,.12)');
    g.fillStyle = vg; g.fillRect(ox, oy, W * s, H * s);
    g.fillStyle = 'rgba(0,10,5,.22)'; g.fillRect(0, 0, ox, this.ch); g.fillRect(ox + W * s, 0, this.cw - ox - W * s, this.ch);
    this.bg = c;
  }

  // ---------- eventos do motor -> efeitos ----------
  onEvents(evs, game) {
    for (const e of evs) {
      const sf = this.sfx;
      switch (e.k) {
        case 'deploy': this.ring(e.x, e.y, 1.3, TEAM[e.team].light, 0.5); this.burst(e.x, e.y, 10, '#e9d9b0', 2.2, 0.5, true); sf?.drop(); break;
        case 'swing': { this.slash(e.tx, e.ty); break; }
        case 'shoot':
          if (e.shot === 'bolt') this.burst(e.x, e.y - 1, 4, TEAM[e.team].light, 2, 0.25); else sf?.tick();
          break;
        case 'hit': {
          this.floats.push({ x: e.x + (Math.random() - 0.5) * 0.6, y: e.y - 0.8, text: String(e.dmg), life: 0.9, max: 0.9, color: e.tower ? '#ffe27a' : (e.team === 0 ? '#ffb0b0' : '#ffffff'), size: e.dmg >= 300 ? 1.1 : e.tower ? 0.85 : 0.7 });
          this.burst(e.x, e.y - 0.3, e.dmg >= 300 ? 12 : 4, e.team === 0 ? '#ff9a9a' : '#ffffff', e.dmg >= 300 ? 4 : 2.4, 0.35);
          if (e.dmg >= 400) this.shake = Math.max(this.shake, 6);
          const now = performance.now(); if (now - this.lastHit > 70) { sf?.hit(); this.lastHit = now; }
          break;
        }
        case 'death': this.burst(e.x, e.y, e.fly ? 14 : 12, e.team === 0 ? '#7aa8ff' : '#ff8d8d', 3.4, 0.6); this.burst(e.x, e.y, 8, '#e8e8e8', 2, 0.7, true); this.pops.push({ x: e.x, y: e.y, text: '💨', life: 0.6, max: 0.6 }); break;
        case 'tower': this.towerBlast(e, game); break;
        case 'spell': this.spellFx(e); break;
        case 'boom': this.boom(e); break;
        case 'splash': this.ring(e.x, e.y, e.rad, e.shot === 'fire' ? '#ffb347' : '#d9a8ff', 0.35); break;
        case 'over': this.flash = 0.6; break;
      }
    }
  }
  ring(x, y, rad, color, life) { this.rings.push({ x, y, rad, color, life, max: life }); }
  burst(x, y, n, color, speed, life, dust) {
    if (this.parts.length > 420) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (0.35 + Math.random()) * speed;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (dust ? 0.5 : 1) - (dust ? 0 : 1.2), life: life * (0.6 + Math.random() * 0.6), max: life, size: (dust ? 0.2 : 0.11) + Math.random() * 0.1, color, grav: dust ? 0 : 6 });
    }
  }
  slash(x, y) { this.bolts.push({ kind: 'slash', x, y, life: 0.18, max: 0.18, a: Math.random() * 3 }); }
  spellFx(e) {
    if (e.card === 'raio') { this.bolts.push({ kind: 'bolt', x: e.x, y: e.y, life: 0.5, max: 0.5, seed: Math.floor(Math.random() * 1e6) }); this.sfx?.zap(); }
    else { this.falls.push({ x: e.x, y: e.y, life: 0.45, max: 0.45, em: CARDS[e.card].em }); this.sfx?.whoosh(); }
    this.ring(e.x, e.y, e.rad, 'rgba(255,255,255,.7)', 0.45);
  }
  boom(e) {
    const bolt = e.card === 'raio', col = bolt ? '#9fd4ff' : '#ff9a3a';
    this.ring(e.x, e.y, e.rad * 1.1, col, 0.5); this.ring(e.x, e.y, e.rad * 0.6, '#ffffff', 0.3);
    this.burst(e.x, e.y, bolt ? 26 : 40, col, bolt ? 7 : 6, 0.8); this.burst(e.x, e.y, 14, '#444', 3, 1, true);
    this.shake = Math.max(this.shake, bolt ? 8 : 13); this.flash = Math.max(this.flash, 0.25); this.sfx?.boom();
  }
  towerBlast(e) {
    this.burst(e.x, e.y, 60, '#ff8a2a', 9, 1.1); this.burst(e.x, e.y, 30, '#ffe27a', 7, 0.9); this.burst(e.x, e.y, 24, '#333', 4, 1.6, true);
    this.ring(e.x, e.y, 3.4, '#ffb347', 0.8); this.ring(e.x, e.y, 2, '#fff', 0.45);
    this.shake = 18; this.flash = 0.5; this.sfx?.boom();
    this.pops.push({ x: e.x, y: e.y - 1, text: '👑', life: 1.8, max: 1.8, big: true, team: e.team });
    this.sfx?.crown();
  }
  confettiBurst(n = 140) {
    const cols = ['#ffd35a', '#ff5a7a', '#5ac8ff', '#7dff9a', '#c58bff', '#ffffff'];
    for (let i = 0; i < n; i++) this.confetti.push({ x: Math.random() * this.cw, y: -20 - Math.random() * this.ch * 0.6, vx: (Math.random() - 0.5) * 80, vy: 90 + Math.random() * 180, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, w: 6 + Math.random() * 6, h: 10 + Math.random() * 6, c: cols[i % 6] });
  }

  // ---------- desenho de cada frame ----------
  frame(game, dtReal, alpha) {
    const g = this.ctx, now = (performance.now() - this.t0) / 1000;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.bg) this.buildBg();
    g.clearRect(0, 0, this.cw, this.ch);
    g.save();
    if (this.shake > 0.3) { g.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); this.shake *= Math.pow(0.0009, dtReal); } else this.shake = 0;
    g.drawImage(this.bg, 0, 0, this.cw, this.ch);
    this.drawRiver(g, now);
    this.drawZone(g, game, now);
    // objetos ordenados por profundidade (y); voadores por cima de tudo
    const list = [];
    for (const t of game.towers) list.push({ y: t.y + (t.dead ? -3 : 0), d: () => this.drawTower(g, t, now, game) });
    const fly = [];
    for (const u of game.units) { const o = { y: this.iy(u, alpha), d: () => this.drawUnit(g, u, now, alpha, game) }; (u.fly ? fly : list).push(o); }
    list.sort((a, b) => a.y - b.y); fly.sort((a, b) => a.y - b.y);
    for (const o of list) o.d(); for (const o of fly) o.d();
    this.drawProjs(g, game, alpha, now);
    this.drawFx(g, dtReal, now);
    this.drawDrag(g, game, now);
    g.restore();
    if (this.flash > 0.01) { g.fillStyle = `rgba(255,255,255,${this.flash * 0.6})`; g.fillRect(0, 0, this.cw, this.ch); this.flash *= Math.pow(0.002, dtReal); }
    if (this.confetti.length) this.drawConfetti(g, dtReal);
  }
  ix(u, a) { return u.px + (u.x - u.px) * a; }
  iy(u, a) { return u.py + (u.y - u.py) * a; }

  drawRiver(g, now) {
    const s = this.s, x0 = 0, w = this.cw, y0 = this.Y(RIVER_Y - 1.05), h = 2.1 * s;
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, '#3aa0e6'); gr.addColorStop(0.5, '#2a86d0'); gr.addColorStop(1, '#2272b8');
    g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.lineWidth = Math.max(1.5, s * 0.07);
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = `rgba(255,255,255,${0.16 + k * 0.03})`; g.beginPath();
      for (let i = 0; i <= 36; i++) { const x = x0 + w * i / 36, y = y0 + h * (0.18 + k * 0.22) + Math.sin(i * 0.7 + now * 1.6 + k * 1.9) * s * 0.07; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0, y0 - 2, w, 3); g.fillRect(x0, y0 + h - 1, w, 3);
    for (const bx of BRIDGES) this.drawBridge(g, bx);
  }
  drawBridge(g, bx) {
    const s = this.s, x = this.X(bx - 1.15), y = this.Y(RIVER_Y - 1.35), w = 2.3 * s, h = 2.7 * s;
    g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, x + 3, y + 5, w, h, 5); g.fill();
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#9a6a36'); gr.addColorStop(0.5, '#c08a4c'); gr.addColorStop(1, '#9a6a36');
    g.fillStyle = gr; rr(g, x, y, w, h, 5); g.fill();
    g.strokeStyle = 'rgba(60,35,10,.6)'; g.lineWidth = 1.5;
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x, y + h * i / 8); g.lineTo(x + w, y + h * i / 8); g.stroke(); }
    g.fillStyle = '#5b3a18'; g.fillRect(x - 3, y, 6, h); g.fillRect(x + w - 3, y, 6, h);
    for (const yy of [0.1, 0.5, 0.9]) { g.fillStyle = '#7a4f24'; g.beginPath(); g.arc(x, y + h * yy, 5, 0, 6.3); g.arc(x + w, y + h * yy, 5, 0, 6.3); g.fill(); }
  }

  // zona de largada (so quando se arrasta uma carta de tropa)
  drawZone(g, game, now) {
    const d = this.drag; if (!d || !d.card) return;
    const c = CARDS[d.card]; if (!c || c.k === 'spell') return;
    const s = this.s, pulse = 0.12 + 0.06 * Math.sin(now * 6);
    g.fillStyle = `rgba(120,200,255,${pulse})`; g.fillRect(this.ox, this.Y(RIVER_Y + 1.6), W * s, (H - RIVER_Y - 1.6) * s);
    for (let l = 0; l < 2; l++) if (game.towers[3 + l].dead) { g.fillStyle = `rgba(255,220,120,${pulse})`; g.fillRect(this.X(l * W / 2), this.Y(11), W / 2 * s, (RIVER_Y - 1 - 11) * s); }
    g.strokeStyle = 'rgba(160,220,255,.7)'; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(this.ox, this.Y(RIVER_Y + 1.6)); g.lineTo(this.ox + W * s, this.Y(RIVER_Y + 1.6)); g.stroke(); g.setLineDash([]);
  }
  drawDrag(g, game, now) {
    const d = this.drag; if (!d || !d.card) return;
    const c = CARDS[d.card], s = this.s, X = this.X(d.x), Y = this.Y(d.y);
    if (c.k === 'spell') {
      g.fillStyle = d.ok ? 'rgba(255,120,60,.22)' : 'rgba(150,150,150,.15)'; g.strokeStyle = d.ok ? '#ff9a3a' : '#888'; g.lineWidth = 3; g.setLineDash([10, 6]);
      g.beginPath(); g.arc(X, Y, c.rad * s, 0, 6.3); g.fill(); g.stroke(); g.setLineDash([]);
      g.font = `${s * 1.3}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.em, X, Y);
    } else {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(X, Y + 0.25 * s, 0.55 * s, 0.22 * s, 0, 0, 6.3); g.fill();
      g.globalAlpha = d.ok ? 0.85 : 0.4; g.font = `${s * 1.45}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.em, X, Y - 0.1 * s + Math.sin(now * 8) * 2); g.globalAlpha = 1;
      g.strokeStyle = d.ok ? '#8fe0ff' : '#ff6b6b'; g.lineWidth = 3; g.beginPath(); g.ellipse(X, Y + 0.25 * s, 0.7 * s, 0.3 * s, 0, 0, 6.3); g.stroke();
    }
  }

  // ---------- torres ----------
  drawTower(g, t, now, game) {
    const s = this.s, cx = this.X(t.x), cy = this.Y(t.y), K = t.kind === 'king', tm = TEAM[t.team], w = (K ? 1.25 : 1.0) * s;
    if (t.dead) {                                  // escombros e terra queimada
      g.fillStyle = 'rgba(30,20,10,.45)'; g.beginPath(); g.ellipse(cx, cy + 0.2 * s, w * 1.25, w * 0.7, 0, 0, 6.3); g.fill();
      const r = rng(t.id * 7); for (let i = 0; i < 9; i++) { g.fillStyle = ['#8d867a', '#6d675d', '#a39c8f'][i % 3]; g.beginPath(); g.ellipse(cx + (r() - 0.5) * w * 1.6, cy + (r() - 0.3) * w * 0.8, s * (0.14 + r() * 0.16), s * 0.12, r() * 3, 0, 6.3); g.fill(); }
      if (Math.random() < 0.15) this.parts.push({ x: t.x + (Math.random() - 0.5), y: t.y - 0.3, vx: 0, vy: -0.7, life: 1.2, max: 1.2, size: 0.3, color: '#555', grav: 0 });
      return;
    }
    const hurt = t.hp / t.maxhp, sh = t.hurt > 0 ? (Math.random() - 0.5) * 3 : 0, bodyH = (K ? 2.5 : 2.1) * s, baseY = cy + 0.55 * w, top = baseY - bodyH;
    g.save(); g.translate(sh, 0);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(cx + 0.2 * s, baseY + 2, w * 1.15, w * 0.42, 0, 0, 6.3); g.fill();
    // base de pedra
    g.fillStyle = tm.dark; g.beginPath(); g.ellipse(cx, baseY, w * 1.05, w * 0.4, 0, 0, 6.3); g.fill();
    const gr = g.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, '#a49d8f'); gr.addColorStop(0.45, '#d8d2c4'); gr.addColorStop(1, '#8a8376');
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx - w * 0.92, baseY); g.lineTo(cx - w * 0.78, top + 0.5 * s); g.lineTo(cx + w * 0.78, top + 0.5 * s); g.lineTo(cx + w * 0.92, baseY); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,60,45,.45)'; g.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) { const y = top + 0.5 * s + (baseY - top - 0.5 * s) * i / 5; g.beginPath(); g.moveTo(cx - w * 0.9, y); g.lineTo(cx + w * 0.9, y); g.stroke(); for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(cx + j * w * 0.5 + (i % 2) * w * 0.25, y); g.lineTo(cx + j * w * 0.5 + (i % 2) * w * 0.25, y + (baseY - top - 0.5 * s) / 5); g.stroke(); } }
    // fenda/porta
    g.fillStyle = '#3a2a18'; rr(g, cx - w * 0.2, baseY - 0.75 * s, w * 0.4, 0.75 * s, 6); g.fill();
    // rachas quando danificada
    if (hurt < 0.66) { g.strokeStyle = 'rgba(30,20,10,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w * 0.3, top + 0.8 * s); g.lineTo(cx - w * 0.1, top + 1.3 * s); g.lineTo(cx - w * 0.35, top + 1.8 * s); g.stroke(); }
    if (hurt < 0.33) { g.beginPath(); g.moveTo(cx + w * 0.4, top + 0.7 * s); g.lineTo(cx + w * 0.15, top + 1.2 * s); g.lineTo(cx + w * 0.45, top + 1.7 * s); g.stroke(); if (Math.random() < 0.25) this.parts.push({ x: t.x + (Math.random() - 0.5) * 0.8, y: t.y - 1.6, vx: 0, vy: -0.9, life: 1, max: 1, size: 0.26, color: '#444', grav: 0 }); }
    // ameias
    g.fillStyle = '#cfc8b8';
    for (let i = -2; i <= 2; i++) { g.fillRect(cx + i * w * 0.36 - w * 0.12, top + 0.15 * s, w * 0.24, 0.45 * s); }
    g.fillStyle = tm.main; g.beginPath(); g.moveTo(cx - w * 0.95, top + 0.2 * s); g.lineTo(cx, top - (K ? 1.15 : 0.85) * s); g.lineTo(cx + w * 0.95, top + 0.2 * s); g.closePath(); g.fill();
    g.fillStyle = tm.light; g.beginPath(); g.moveTo(cx - w * 0.95, top + 0.2 * s); g.lineTo(cx, top - (K ? 1.15 : 0.85) * s); g.lineTo(cx - w * 0.1, top + 0.2 * s); g.closePath(); g.fill();
    // bandeira
    const fy = top - (K ? 1.15 : 0.85) * s; g.strokeStyle = '#3a2a18'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, fy); g.lineTo(cx, fy - 0.7 * s); g.stroke();
    g.fillStyle = tm.light; g.beginPath(); g.moveTo(cx, fy - 0.7 * s); g.lineTo(cx + 0.55 * s + Math.sin(now * 5 + t.id) * 3, fy - 0.52 * s); g.lineTo(cx, fy - 0.3 * s); g.closePath(); g.fill();
    if (K) { g.font = `${0.85 * s}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👑', cx, fy + 0.1 * s); }
    if (t.hurt > 0) { g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(cx - w * 0.92, baseY); g.lineTo(cx - w * 0.78, top + 0.5 * s); g.lineTo(cx + w * 0.78, top + 0.5 * s); g.lineTo(cx + w * 0.92, baseY); g.fill(); }
    g.restore();
    this.hpBar(g, cx, top - (K ? 1.6 : 1.3) * s, w * 1.7, t.hp, t.maxhp, t.team, true);
  }
  hpBar(g, cx, y, w, hp, max, team, num) {
    const h = Math.max(6, this.s * 0.3), x = cx - w / 2, p = clamp(hp / max, 0, 1);
    g.fillStyle = 'rgba(0,0,0,.65)'; rr(g, x - 1.5, y - 1.5, w + 3, h + 3, h / 2 + 1); g.fill();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, TEAM[team].light); gr.addColorStop(1, TEAM[team].main);
    g.fillStyle = gr; rr(g, x, y, Math.max(h, w * p), h, h / 2); g.fill();
    if (num) { g.font = `800 ${Math.max(8, h * 0.95)}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2.5; g.strokeText(Math.ceil(hp), cx, y + h / 2 + 0.5); g.fillText(Math.ceil(hp), cx, y + h / 2 + 0.5); }
  }

  // ---------- tropas ----------
  drawUnit(g, u, now, a, game) {
    const s = this.s, c = CARDS[u.card], x = this.ix(u, a), y = this.iy(u, a), cx = this.X(x), cy = this.Y(y), tm = TEAM[u.team];
    const size = (c.r * 2.9 + 0.5) * s;
    let lift = u.fly ? 0.8 * s : 0, drop = 0, alpha = 1;
    if (u.dep > 0) {                                    // cai do ceu e aterra com um tremor
      const p = clamp(u.dep / DEPLOY_SECS, 0, 1); drop = p * p * 5 * s; alpha = 1 - p * 0.6;
    } else if (!this.landed.has(u.id)) { this.landed.add(u.id); this.ring(u.x, u.y, 0.9 + c.r, '#fff', 0.35); this.burst(u.x, u.y, 6, '#d9c7a0', 2, 0.4, true); this.shake = Math.max(this.shake, c.cost >= 5 ? 5 : 1.5); }
    const moving = Math.abs(u.x - u.px) + Math.abs(u.y - u.py) > 0.004;
    const bob = u.dep > 0 ? 0 : (moving ? -Math.abs(Math.sin(now * 11 + u.id)) * 0.2 * s : Math.sin(now * 3 + u.id) * 0.04 * s);
    let lx = 0, ly = 0;
    if (u.atk > 0) { const tg = game.byId(u.tgt); if (tg) { const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.sin((1 - u.atk / 0.22) * Math.PI) * 0.45 * s; lx = dx / d * k; ly = dy / d * k; } }
    // sombra e anel da equipa
    const sy = cy + 0.25 * s;
    g.globalAlpha = 0.28 * alpha; g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx, sy + (u.fly ? 0.1 * s : 0), size * 0.36, size * 0.14, 0, 0, 6.3); g.fill();
    g.globalAlpha = 0.32 * alpha; g.fillStyle = tm.main; g.beginPath(); g.ellipse(cx, sy, size * 0.42, size * 0.17, 0, 0, 6.3); g.fill();
    g.globalAlpha = alpha; g.strokeStyle = tm.main; g.lineWidth = Math.max(2, s * 0.1); g.beginPath(); g.ellipse(cx, sy, size * 0.42, size * 0.17, 0, 0, 6.3); g.stroke();
    g.strokeStyle = tm.light; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, sy, size * 0.42 + 2, size * 0.17 + 1, 0, 0, 6.3); g.stroke();
    if (u.rng > 3) { g.strokeStyle = 'rgba(255,255,255,.07)'; }
    // sprite
    g.save(); g.translate(cx + lx, cy - lift + bob - drop + ly - size * 0.12); g.rotate(moving ? Math.sin(now * 11 + u.id) * 0.07 : 0);
    if (u.face > 0) g.scale(-1, 1);
    const sq = u.atk > 0 ? 1 + Math.sin((1 - u.atk / 0.22) * Math.PI) * 0.18 : 1;
    g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.scale(sq, 1 / Math.sqrt(sq)); g.fillText(c.em, 0, 0);
    if (u.hurt > 0) { g.globalAlpha = 0.55 * (u.hurt / 0.18); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, size * 0.42, 0, 6.3); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    if (u.hp < u.maxhp && u.dep <= 0) this.hpBar(g, cx, cy - lift - size * 0.75 - drop, Math.max(0.9 * s, c.r * 2.2 * s), u.hp, u.maxhp, u.team, false);
    if (u.dep > 0) { g.globalAlpha = 0.35; g.strokeStyle = tm.light; g.lineWidth = 2; g.beginPath(); g.arc(cx, sy, size * (0.3 + 0.6 * clamp(u.dep / DEPLOY_SECS, 0, 1)), 0, 6.3); g.stroke(); g.globalAlpha = 1; }
  }

  drawProjs(g, game, a, now) {
    const s = this.s;
    for (const p of game.projs) {
      if (p.spell) continue;
      const x = this.X(p.px + (p.x - p.px) * a), y = this.Y(p.py + (p.y - p.py) * a), tm = TEAM[p.team];
      if (p.shot === 'arrow') {
        const dx = p.ang ?? 0, dy = p.angy ?? 1; g.strokeStyle = '#f1e2b8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - dx * 0.55 * s, y - dy * 0.55 * s); g.lineTo(x, y); g.stroke();
        g.fillStyle = '#d9d9d9'; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill();
      } else if (p.shot === 'orb') {
        const gr = g.createRadialGradient(x, y, 1, x, y, s * 0.5); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, '#d9a8ff'); gr.addColorStop(1, 'rgba(160,90,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 0.5, 0, 6.3); g.fill();
      } else if (p.shot === 'fire') {
        const gr = g.createRadialGradient(x, y, 1, x, y, s * 0.6); gr.addColorStop(0, '#fff6c9'); gr.addColorStop(0.35, '#ffb347'); gr.addColorStop(1, 'rgba(255,90,20,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 0.6, 0, 6.3); g.fill();
        if (Math.random() < 0.7) this.parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5), vy: (Math.random() - 0.5), life: 0.4, max: 0.4, size: 0.2, color: '#ff8a2a', grav: 0 });
      } else {
        g.fillStyle = tm.light; g.shadowColor = tm.main; g.shadowBlur = 10; g.beginPath(); g.arc(x, y - 0.8 * s * 0, s * 0.16, 0, 6.3); g.fill(); g.shadowBlur = 0;
      }
    }
  }

  drawFx(g, dt, now) {
    const s = this.s;
    // aneis
    for (const r of this.rings) { r.life -= dt; const p = 1 - r.life / r.max; if (p >= 1) continue; g.globalAlpha = (1 - p) * 0.8; g.strokeStyle = r.color; g.lineWidth = Math.max(2, s * 0.14 * (1 - p)); g.beginPath(); g.ellipse(this.X(r.x), this.Y(r.y), r.rad * s * (0.25 + 0.85 * p), r.rad * s * (0.25 + 0.85 * p) * 0.6, 0, 0, 6.3); g.stroke(); }
    g.globalAlpha = 1; this.rings = this.rings.filter((r) => r.life > 0);
    // feitico a cair
    for (const f of this.falls) {
      f.life -= dt; const p = clamp(1 - f.life / f.max, 0, 1), X = this.X(f.x), Y = this.Y(f.y) - (1 - p) * s * 14;
      g.font = `${s * 1.5}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(X + (1 - p) * s * 3, Y); g.rotate(0.9); g.fillText(f.em, 0, 0); g.restore();
      if (Math.random() < 0.9) this.parts.push({ x: f.x + (1 - p) * 3 + (Math.random() - 0.5) * 0.4, y: f.y - (1 - p) * 14, vx: 0, vy: 1, life: 0.35, max: 0.35, size: 0.28, color: '#ff8a2a', grav: 0 });
    }
    this.falls = this.falls.filter((f) => f.life > 0);
    // raios e golpes
    for (const b of this.bolts) {
      b.life -= dt; const p = 1 - b.life / b.max; if (p >= 1) continue;
      if (b.kind === 'bolt') {
        const X = this.X(b.x), Y = this.Y(b.y), r = rng(b.seed + Math.floor(p * 6)); g.strokeStyle = `rgba(190,230,255,${1 - p})`; g.lineWidth = 4; g.shadowColor = '#7ec8ff'; g.shadowBlur = 16;
        for (let k = 0; k < 3; k++) { g.beginPath(); let x = X + (k - 1) * 14, y = -10; g.moveTo(x, y); while (y < Y) { y += s * 0.9; x += (r() - 0.5) * s * 1.1; g.lineTo(k === 1 ? X + (x - X) * (y / Y) : x, Math.min(y, Y)); } g.lineTo(X, Y); g.stroke(); }
        g.shadowBlur = 0;
      } else {
        const X = this.X(b.x), Y = this.Y(b.y); g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, s * 0.55, b.a, b.a + 1.3 + p); g.stroke();
      }
    }
    g.globalAlpha = 1; this.bolts = this.bolts.filter((b) => b.life > 0);
    // particulas
    for (const q of this.parts) {
      q.life -= dt; if (q.life <= 0) continue; q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      g.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.9; g.fillStyle = q.color; g.beginPath(); g.arc(this.X(q.x), this.Y(q.y), q.size * s * (0.6 + 0.6 * (q.life / q.max)), 0, 6.3); g.fill();
    }
    g.globalAlpha = 1; this.parts = this.parts.filter((q) => q.life > 0);
    // nuvens/emojis flutuantes e coroas
    for (const p of this.pops) {
      p.life -= dt; const k = 1 - p.life / p.max; if (k >= 1) continue;
      const sc = p.big ? (k < 0.2 ? k / 0.2 * 1.5 : 1.5 - 0.3 * Math.min(1, (k - 0.2) / 0.3)) : 1 + k, X = this.X(p.x), Y = this.Y(p.y) - k * s * (p.big ? 2.2 : 0.8);
      g.globalAlpha = p.big ? (k > 0.8 ? (1 - k) / 0.2 : 1) : 1 - k; g.font = `${s * 1.4 * sc}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (p.big) { g.shadowColor = '#ffd35a'; g.shadowBlur = 24; } g.fillText(p.text, X, Y); g.shadowBlur = 0;
    }
    g.globalAlpha = 1; this.pops = this.pops.filter((p) => p.life > 0);
    // numeros de dano
    for (const f of this.floats) {
      f.life -= dt; const k = 1 - f.life / f.max; if (k >= 1) continue;
      g.globalAlpha = 1 - k * k; g.font = `800 ${s * f.size * (1 + (k < 0.15 ? k * 2 : 0.3 - k * 0.3))}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 3.5; g.fillStyle = f.color; const X = this.X(f.x), Y = this.Y(f.y) - k * s * 1.4; g.strokeText(f.text, X, Y); g.fillText(f.text, X, Y);
    }
    g.globalAlpha = 1; this.floats = this.floats.filter((f) => f.life > 0);
  }
  drawConfetti(g, dt) {
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.fillStyle = c.c; g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.rot * 2)) + 2); g.restore(); }
    this.confetti = this.confetti.filter((c) => c.y < this.ch + 30);
  }
}

function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
