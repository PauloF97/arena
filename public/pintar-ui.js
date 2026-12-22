// Pintar: desenhos em ecrã inteiro para pintar (balde + pincel + borracha), com zoom e descarga em PNG para imprimir.
import { getLang } from './i18n.js';
import { DRAWINGS } from './pintar-art.js';

const TX = {
  pt: { title: 'Pintar', pick: 'Escolhe um desenho', fill: 'Balde', brush: 'Pincel', erase: 'Borracha', hand: 'Mover', undo: 'Desfazer', dl: 'Guardar PNG', pr: 'Imprimir', clear: 'Limpar tudo?', size: 'Tamanho', custom: 'Cor', done: 'Em curso', hint: 'Toca numa zona para pintar. Dois dedos para fazer zoom.', back: 'Desenhos', saved: 'Guardado! Já podes imprimir.', print: 'Imprimir' },
  en: { title: 'Coloring', pick: 'Pick a drawing', fill: 'Fill', brush: 'Brush', erase: 'Eraser', hand: 'Move', undo: 'Undo', dl: 'Save PNG', pr: 'Print', clear: 'Clear everything?', size: 'Size', custom: 'Color', done: 'In progress', hint: 'Tap an area to paint. Pinch with two fingers to zoom.', back: 'Drawings', saved: 'Saved! Ready to print.', print: 'Print' },
  es: { title: 'Pintar', pick: 'Elige un dibujo', fill: 'Bote', brush: 'Pincel', erase: 'Goma', hand: 'Mover', undo: 'Deshacer', dl: 'Guardar PNG', pr: 'Imprimir', clear: '¿Borrar todo?', size: 'Tamaño', custom: 'Color', done: 'En curso', hint: 'Toca una zona para pintar. Dos dedos para hacer zoom.', back: 'Dibujos', saved: '¡Guardado! Listo para imprimir.', print: 'Imprimir' },
};
const T = () => TX[getLang()] ?? TX.pt;
const W = 800, H = 1100, CS = 1.25;
const COLORS = ['#e53935', '#f4511e', '#fb8c00', '#fdd835', '#c0ca33', '#7cb342', '#43a047', '#00897b', '#00acc1', '#039be5', '#1e88e5', '#3949ab', '#5e35b1', '#8e24aa', '#d81b60', '#f06292', '#ffab91', '#ffe0b2', '#fff59d', '#a5d6a7', '#80deea', '#90caf9', '#ce93d8', '#8d6e63', '#5d4037', '#9e9e9e', '#616161', '#212121', '#ffffff', '#ffcc80'];
const STYLE = '.r{fill:#fff;stroke:#222;stroke-width:5;stroke-linejoin:round;stroke-linecap:round}.ln{fill:none;stroke:#222;stroke-width:5;stroke-linecap:round;pointer-events:none}';
const CSS = `#pt{position:fixed;inset:0;z-index:9000;background:#1b1f2a;color:#fff;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none}
#pt .pt-top{display:flex;align-items:center;gap:6px;padding:max(8px,env(safe-area-inset-top)) 10px 8px;background:#11151d}
#pt .pt-top b{flex:1;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pt button{font:inherit;color:#fff;cursor:pointer}
#pt .pt-b{background:#2a3142;border:1px solid #fff2;border-radius:12px;padding:8px 12px;font-size:15px;min-width:42px}
#pt .pt-b.on{background:#f0a820;color:#201400;border-color:#f0a820}#pt .pt-b[disabled]{opacity:.4}
#pt .pt-stage{flex:1;position:relative;overflow:hidden;background:#3a4052}
#pt .pt-paper{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;background:#fff;box-shadow:0 8px 30px #000a}
#pt .pt-paper svg{position:absolute;inset:0;width:100%;height:100%;display:block}
#pt .pt-paper canvas{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;pointer-events:none}
${STYLE.replace(/\.r\{/, '#pt .r{').replace(/\.ln\{/, '#pt .ln{')}
#pt .r{cursor:pointer}
#pt .pt-bot{background:#11151d;padding:8px 8px max(10px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px}
#pt .pt-tools{display:flex;gap:6px;align-items:center;overflow-x:auto}#pt .pt-tools input[type=range]{flex:1;min-width:80px;max-width:180px}
#pt .pt-pal{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none}
#pt .pt-sw{flex:0 0 auto;width:36px;height:36px;border-radius:50%;border:3px solid #fff3}#pt .pt-sw.on{border-color:#fff;box-shadow:0 0 0 3px #f0a820}
#pt .pt-sw.cu{position:relative;overflow:hidden;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}#pt .pt-sw.cu input{position:absolute;inset:-10px;opacity:0;width:60px;height:60px}
#pt .pt-gal{flex:1;overflow:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;align-content:start}
#pt .pt-th{background:#fff;border-radius:14px;padding:6px;position:relative;border:0;color:#222;text-align:center}#pt .pt-th svg{width:100%;height:auto;display:block;aspect-ratio:${W}/${H}}
#pt .pt-th span{display:block;font-weight:700;padding:4px 0 2px;font-size:14px}#pt .pt-th i{position:absolute;top:8px;right:8px;background:#f0a820;color:#201400;border-radius:8px;font-size:11px;font-style:normal;font-weight:800;padding:2px 6px}
#pt .pt-toast{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:#1f8a4c;padding:8px 14px;border-radius:12px;font-size:14px;z-index:3}
#pt .pt-hint{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-size:12px;opacity:.75;pointer-events:none;text-shadow:0 1px 2px #000}`;

const sv = (d, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${extra}>${d.svg}</svg>`;
let P = null;
const key = (id) => 'arena_pt_' + id;
const saved = (id) => { try { return !!localStorage.getItem(key(id)); } catch { return false; } };
export const pintarOpen = () => !!P;

export function openPintar({ onExit } = {}) {
  if (P) return;
  if (!document.getElementById('pt-css')) { const s = document.createElement('style'); s.id = 'pt-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.id = 'pt'; document.body.appendChild(root);
  P = { root, onExit, tool: 'fill', color: COLORS[10], size: 14, hist: [], view: { s: 1, x: 0, y: 0 }, ptrs: new Map(), d: null };
  P.onKey = (e) => { if (e.key === 'Escape') { if (P.d) gallery(); else closePintar(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); } };
  window.addEventListener('keydown', P.onKey);
  P.onResize = () => { if (P?.d) fit(); }; window.addEventListener('resize', P.onResize);
  gallery();
}
export function closePintar() { if (!P) return; const p = P; P = null; window.removeEventListener('keydown', p.onKey); window.removeEventListener('resize', p.onResize); p.root.remove(); p.onExit?.(); }

function gallery() {
  const tx = T(); P.d = null; P.hist = [];
  P.root.innerHTML = `<div class="pt-top"><button class="pt-b" data-a="exit" aria-label="x">✕</button><b>🎨 ${tx.title} · ${tx.pick}</b></div>
    <div class="pt-gal">${DRAWINGS.map((d) => `<button class="pt-th" data-a="open" data-id="${d.id}">${saved(d.id) ? `<i>${tx.done}</i>` : ''}${sv(d, 'class="th"')}<span>${d.e} ${d.n[getLang()] ?? d.n.pt}</span></button>`).join('')}</div>`;
  P.root.querySelectorAll('.pt-th svg').forEach((s) => { const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = STYLE; s.prepend(st); });
  P.root.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'exit') closePintar(); else if (b.dataset.a === 'open') edit(DRAWINGS.find((d) => d.id === b.dataset.id)); };
  P.root.onpointerdown = P.root.onpointermove = P.root.onpointerup = P.root.onpointercancel = P.root.onwheel = null;
}

function edit(d) {
  const tx = T(); P.d = d; P.hist = []; P.dirty = false;
  P.root.innerHTML = `<div class="pt-top"><button class="pt-b" data-a="back">‹ ${tx.back}</button><b>${d.e} ${d.n[getLang()] ?? d.n.pt}</b><button class="pt-b" data-a="undo" id="ptU" disabled title="${tx.undo}">↶</button><button class="pt-b" data-a="dl" title="${tx.dl}">📥</button><button class="pt-b" data-a="print" title="${tx.pr}">🖨️</button></div>
    <div class="pt-stage" id="ptS"><div class="pt-paper" id="ptP">${sv(d, 'id="ptV"')}<canvas id="ptC" width="${Math.round(W * CS)}" height="${Math.round(H * CS)}"></canvas></div><div class="pt-hint">${tx.hint}</div></div>
    <div class="pt-bot"><div class="pt-tools">${[['fill', '🪣', tx.fill], ['brush', '🖌️', tx.brush], ['erase', '🧽', tx.erase], ['hand', '✋', tx.hand]].map(([k, i, l]) => `<button class="pt-b ${P.tool === k ? 'on' : ''}" data-a="tool" data-k="${k}" title="${l}">${i} <small>${l}</small></button>`).join('')}<input type="range" id="ptZ" min="4" max="60" value="${P.size}" aria-label="${tx.size}"><button class="pt-b" data-a="clear" title="${tx.clear}">🗑️</button></div>
      <div class="pt-pal" id="ptL">${COLORS.map((c) => `<button class="pt-sw ${c === P.color ? 'on' : ''}" style="background:${c}" data-a="col" data-c="${c}" aria-label="${c}"></button>`).join('')}<label class="pt-sw cu" title="${tx.custom}"><input type="color" id="ptK" value="${P.color}"></label></div></div>`;
  const svg = P.root.querySelector('#ptV'); const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = STYLE; svg.prepend(st);
  svg.querySelectorAll('.r').forEach((el, i) => { el.dataset.i = i; });
  P.svg = svg; P.cv = P.root.querySelector('#ptC'); P.ctx = P.cv.getContext('2d'); P.stage = P.root.querySelector('#ptS'); P.paper = P.root.querySelector('#ptP');
  restore(d);
  P.root.onclick = onClick;
  P.root.querySelector('#ptZ').oninput = (e) => { P.size = Number(e.target.value); };
  P.root.querySelector('#ptK').oninput = (e) => setColor(e.target.value, true);
  P.stage.onpointerdown = pDown; P.stage.onpointermove = pMove; P.stage.onpointerup = P.stage.onpointercancel = pUp;
  P.stage.onwheel = (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12); };
  requestAnimationFrame(fit);
}

function setColor(c, custom) {
  P.color = c; P.root.querySelectorAll('.pt-sw[data-c]').forEach((b) => b.classList.toggle('on', !custom && b.dataset.c === c));
  if (P.tool === 'erase' || P.tool === 'hand') setTool('fill');
}
function setTool(k) { P.tool = k; P.root.querySelectorAll('[data-a=tool]').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); }
function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'back') gallery(); else if (a === 'tool') setTool(b.dataset.k); else if (a === 'col') setColor(b.dataset.c);
  else if (a === 'undo') undo(); else if (a === 'dl') download(); else if (a === 'print') printIt();
  else if (a === 'clear') { if (confirm(T().clear)) { P.svg.querySelectorAll('.r').forEach((el) => el.style.removeProperty('fill')); P.ctx.clearRect(0, 0, P.cv.width, P.cv.height); P.hist = []; P.dirty = false; upU(); persist(); } }
}

/* ---------- zoom e movimento ---------- */
function apply() { const v = P.view; P.paper.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.s})`; }
function fit() {
  if (!P?.stage) return; const r = P.stage.getBoundingClientRect(), s = Math.min((r.width - 16) / W, (r.height - 16) / H);
  P.view = { s, x: (r.width - W * s) / 2, y: (r.height - H * s) / 2 }; P.fitS = s; apply();
}
function zoomAt(cx, cy, k) {
  const r = P.stage.getBoundingClientRect(), v = P.view, ns = Math.min(P.fitS * 8, Math.max(P.fitS * 0.8, v.s * k)), f = ns / v.s, px = cx - r.left, py = cy - r.top;
  v.x = px - (px - v.x) * f; v.y = py - (py - v.y) * f; v.s = ns; apply();
}

/* ---------- ponteiro ---------- */
const toC = (e) => { const r = P.cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * P.cv.width, ((e.clientY - r.top) / r.height) * P.cv.height]; };
function pDown(e) {
  P.stage.setPointerCapture?.(e.pointerId); P.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  if (P.ptrs.size === 2) { P.gest = { d: dist(), c: mid(), v: { ...P.view } }; P.stroke = null; if (P.undoSnap) { P.ctx.putImageData(P.undoSnap, 0, 0); P.undoSnap = null; } return; }
  if (P.ptrs.size > 1) return;
  if (P.tool === 'brush' || P.tool === 'erase') {
    P.undoSnap = P.ctx.getImageData(0, 0, P.cv.width, P.cv.height); const [x, y] = toC(e); P.stroke = { last: [x, y], mid: [x, y] };
    P.ctx.globalCompositeOperation = P.tool === 'erase' ? 'destination-out' : 'source-over'; P.ctx.fillStyle = P.ctx.strokeStyle = P.color; P.ctx.lineCap = P.ctx.lineJoin = 'round'; P.ctx.lineWidth = P.size * CS * (P.tool === 'erase' ? 1.6 : 1);
    P.ctx.beginPath(); P.ctx.arc(x, y, P.ctx.lineWidth / 2, 0, 7); P.ctx.fill();
  }
}
const dist = () => { const [a, b] = [...P.ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const mid = () => { const [a, b] = [...P.ptrs.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
function pMove(e) {
  const p = P.ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (P.ptrs.size === 2 && P.gest) {
    const g = P.gest, d = dist(), c = mid(), r = P.stage.getBoundingClientRect(), ns = Math.min(P.fitS * 8, Math.max(P.fitS * 0.8, g.v.s * d / g.d)), f = ns / g.v.s;
    P.view = { s: ns, x: (c[0] - r.left) - ((g.c[0] - r.left) - g.v.x) * f, y: (c[1] - r.top) - ((g.c[1] - r.top) - g.v.y) * f }; apply(); return;
  }
  if (P.ptrs.size !== 1) return;
  if (P.tool === 'hand') { P.view.x += dx; P.view.y += dy; apply(); return; }
  if (P.stroke) {
    const [x, y] = toC(e), s = P.stroke, mx = (s.last[0] + x) / 2, my = (s.last[1] + y) / 2;
    P.ctx.beginPath(); P.ctx.moveTo(s.mid[0], s.mid[1]); P.ctx.quadraticCurveTo(s.last[0], s.last[1], mx, my); P.ctx.stroke(); s.last = [x, y]; s.mid = [mx, my];
  }
}
function pUp(e) {
  const p = P.ptrs.get(e.pointerId); P.ptrs.delete(e.pointerId); if (!p) return;
  if (P.gest) { if (P.ptrs.size < 2) P.gest = null; P.stroke = null; return; }
  if (P.stroke) { P.stroke = null; P.ctx.globalCompositeOperation = 'source-over'; push({ t: 'c', data: P.undoSnap }); P.undoSnap = null; P.dirty = true; persist(); return; }
  if (P.tool === 'fill' && e.type === 'pointerup' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) {
    const el = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList?.contains('r') && P.svg.contains(n));
    if (el) { const prev = el.style.fill || ''; if (prev !== P.color) { el.style.fill = P.color; push({ t: 'f', i: el.dataset.i, prev }); persist(); } }
  }
}

/* ---------- historico e gravacao ---------- */
function push(h) { P.hist.push(h); if (P.hist.length > 40) P.hist.shift(); let n = 0; for (let i = P.hist.length - 1; i >= 0; i--) if (P.hist[i].t === 'c' && ++n > 6) P.hist[i].data = null; upU(); }
function upU() { const b = P.root.querySelector('#ptU'); if (b) b.disabled = !P.hist.length; }
function undo() {
  const h = P.hist.pop(); if (!h) return;
  if (h.t === 'f') { const el = P.svg.querySelector(`.r[data-i="${h.i}"]`); if (el) { if (h.prev) el.style.fill = h.prev; else el.style.removeProperty('fill'); } }
  else if (h.data) P.ctx.putImageData(h.data, 0, 0);
  upU(); persist();
}
let pt = 0;
function persist() {
  clearTimeout(pt); pt = setTimeout(() => {
    if (!P?.d) return; const fills = {}; P.svg.querySelectorAll('.r').forEach((el) => { if (el.style.fill) fills[el.dataset.i] = el.style.fill; });
    try { localStorage.setItem(key(P.d.id), JSON.stringify({ fills, png: P.dirty ? P.cv.toDataURL('image/png') : null })); } catch {}
  }, 700);
}
function restore(d) {
  try {
    const s = JSON.parse(localStorage.getItem(key(d.id)) || 'null'); if (!s) return;
    for (const [i, c] of Object.entries(s.fills ?? {})) { const el = P.svg.querySelector(`.r[data-i="${i}"]`); if (el) el.style.fill = c; }
    if (s.png) { const im = new Image(); im.onload = () => { P?.ctx.drawImage(im, 0, 0); if (P) P.dirty = true; }; im.src = s.png; }
  } catch {}
}

/* ---------- exportar / imprimir ---------- */
function compose(scale = 3) {
  return new Promise((res) => {
    const out = document.createElement('canvas'); out.width = W * scale; out.height = H * scale; const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
    const clone = P.svg.cloneNode(true); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', W * scale); clone.setAttribute('height', H * scale);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' })), im = new Image();
    im.onload = () => { c.drawImage(im, 0, 0, out.width, out.height); URL.revokeObjectURL(url); c.globalCompositeOperation = 'multiply'; c.drawImage(P.cv, 0, 0, out.width, out.height); c.globalCompositeOperation = 'source-over'; res(out); };
    im.onerror = () => { URL.revokeObjectURL(url); res(out); }; im.src = url;
  });
}
async function download() {
  const cv = await compose(3), a = document.createElement('a'); a.download = `arena-play-${P.d.id}.png`;
  cv.toBlob((b) => { a.href = URL.createObjectURL(b); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(T().saved); }, 'image/png');
}
async function printIt() {
  const cv = await compose(3), f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(f); const d = f.contentDocument; d.open(); d.write(`<!doctype html><title>${T().print}</title><style>@page{margin:8mm}html,body{margin:0}img{display:block;max-width:100%;max-height:277mm;margin:0 auto}</style><img id="i">`); d.close();
  const im = d.getElementById('i'); im.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }; im.src = cv.toDataURL('image/png');
}
function toast(t) { const n = document.createElement('div'); n.className = 'pt-toast'; n.textContent = t; P?.stage?.appendChild(n); setTimeout(() => n.remove(), 2400); }
