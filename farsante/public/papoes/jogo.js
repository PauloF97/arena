// Papões: protótipo para uma pessoa, contra papões controlados pelo jogo. Só o administrador o vê.
import { API, CABECALHOS } from '../config.js';

const $ = (s) => document.querySelector(s);
const tela = $('#tela'), g = tela.getContext('2d'), janela = $('#janela'), turbo = $('#turbo');
const LADO = 2600, DOCES = 900, BOTS = 20;
const CORES = [['#ff8f8f', '#e5384f'], ['#7cc6ff', '#2a74e0'], ['#86eba9', '#1fa05c'], ['#ffe37a', '#f0a30a'], ['#c9a0ff', '#7a3fd6'], ['#ffb0da', '#e0489a'], ['#ffc07a', '#ee6c14'], ['#8df0e8', '#129e9a']];
const NOMES = ['Zé Gordo', 'Marta', 'Pipo', 'Rita', 'Bia', 'Nuno', 'Tiago', 'Inês', 'Mimi', 'Gui', 'Lara', 'Rafa', 'Duda', 'Xico', 'Nina', 'Beto', 'Sara', 'Joca', 'Leo', 'Carol', 'Fred', 'Tita'];
const GULOSEIMAS = ['🍩', '🍭', '🧁', '🍓'];
const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const sorte = (a, b) => a + Math.random() * (b - a);
const um = (l) => l[Math.floor(Math.random() * l.length)];
const raio = (m) => 5 + Math.sqrt(m) * 3.4;

let doces = [], papoes = [], eu = null, aJogar = false, recorde = 0, comidos = 0, maximo = 0, melhorLugar = 99, larg = 0, alt = 0, cam = { x: LADO / 2, y: LADO / 2, z: 1 };
const dedo = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
const teclas = new Set();
let aTurbo = false;

function novoDoce() {
  const grande = Math.random() < .05;
  return { x: sorte(20, LADO - 20), y: sorte(20, LADO - 20), m: grande ? 6 : 1, cor: um(CORES)[1], g: grande ? um(GULOSEIMAS) : null, a: sorte(0, 3.14) };
}
// longe do jogador, para ninguém aparecer em cima dele
function sitio() {
  for (let i = 0; i < 30; i++) {
    const p = { x: sorte(100, LADO - 100), y: sorte(100, LADO - 100) };
    if (!eu || Math.hypot(p.x - eu.x, p.y - eu.y) > 600) return p;
  }
  return { x: 100, y: 100 };
}
function novoBot(grande) {
  const usados = new Set(papoes.map((p) => p.nome));
  return { ...sitio(), m: grande ? sorte(60, 260) : sorte(12, 55), vx: 0, vy: 0, cor: um(CORES), nome: um(NOMES.filter((n) => !usados.has(n))) ?? 'Papão', pensa: 0, ax: 0, ay: 0, boca: 0, medo: sorte(.6, 1) };
}

function comecar() {
  doces = Array.from({ length: DOCES }, novoDoce);
  papoes = [];
  eu = { x: LADO / 2, y: LADO / 2, m: 32, vx: 0, vy: 0, cor: CORES[3], nome: 'Tu', boca: 0, escudo: 3 };
  for (let i = 0; i < BOTS; i++) papoes.push(novoBot(i < 4));
  comidos = 0; maximo = 32; melhorLugar = 99; aJogar = true; eraMaior = false;
  cam = { x: eu.x, y: eu.y, z: escala() };
  janela.hidden = true; turbo.hidden = $('#peso').hidden = $('#maiores').hidden = false;
}

const escala = () => Math.min(larg, alt) / 390 * Math.max(.38, Math.pow(24 / raio(eu?.m ?? 20), .42)) * .95;

function pensar(b) {
  let foge = null, caca = null, fd = 330 * b.medo, cd = 300;
  for (const o of eu && aJogar ? [eu, ...papoes] : papoes) {
    if (o === b) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y) - raio(o.m);
    if (o.m > b.m * 1.15 && d < fd) { fd = d; foge = o; }
    else if (b.m > o.m * 1.15 && d < cd && !(o.escudo > 0)) { cd = d; caca = o; }
  }
  let x = 0, y = 0;
  if (foge) { x = b.x - foge.x; y = b.y - foge.y; }
  else if (caca) { x = caca.x - b.x; y = caca.y - b.y; }
  else {
    let perto = Infinity;
    for (const d of doces) { const q = (d.x - b.x) ** 2 + (d.y - b.y) ** 2; if (q < perto) { perto = q; x = d.x - b.x; y = d.y - b.y; } }
  }
  const n = Math.hypot(x, y) || 1; x /= n; y /= n;
  // encostado à parede, vira para dentro
  if (b.x < 120) x += .9; else if (b.x > LADO - 120) x -= .9;
  if (b.y < 120) y += .9; else if (b.y > LADO - 120) y -= .9;
  const t = Math.hypot(x, y) || 1;
  b.ax = x / t * (caca || foge ? .92 : .7); b.ay = y / t * (caca || foge ? .92 : .7);
}

function mover(p, ax, ay, dt, impulso = 1) {
  const v = 215 * Math.pow(raio(p.m) / 20, -.38) * impulso, k = Math.min(1, dt * 7);
  p.vx += (ax * v - p.vx) * k; p.vy += (ay * v - p.vy) * k;
  const r = raio(p.m) * .6;
  p.x = Math.max(r, Math.min(LADO - r, p.x + p.vx * dt));
  p.y = Math.max(r, Math.min(LADO - r, p.y + p.vy * dt));
  p.boca = Math.max(0, p.boca - dt);
  if (p.escudo > 0) p.escudo -= dt;
  // os grandes vão perdendo um bocadinho, para a partida não parar
  if (p.m > 90) p.m -= (p.m - 90) * .006 * dt;
}

function comerDoces(p) {
  const r = raio(p.m);
  for (let i = 0; i < doces.length; i++) {
    const d = doces[i];
    if (Math.abs(d.x - p.x) < r && Math.abs(d.y - p.y) < r && Math.hypot(d.x - p.x, d.y - p.y) < r) { p.m += d.m; doces[i] = novoDoce(); }
  }
}

let gritoAte = 0;
function gritar(t) { const el = $('#grito'); el.textContent = t; el.classList.add('on'); gritoAte = performance.now() + 1500; }
let eraMaior = false;

function passo(dt) {
  if (aJogar) {
    let ax = dedo.dx, ay = dedo.dy;
    const tx = (teclas.has('ArrowRight') || teclas.has('d') ? 1 : 0) - (teclas.has('ArrowLeft') || teclas.has('a') ? 1 : 0);
    const ty = (teclas.has('ArrowDown') || teclas.has('s') ? 1 : 0) - (teclas.has('ArrowUp') || teclas.has('w') ? 1 : 0);
    if (tx || ty) { const n = Math.hypot(tx, ty); ax = tx / n; ay = ty / n; }
    const liga = (aTurbo || teclas.has(' ')) && eu.m > 25 && (ax || ay);
    if (liga) eu.m = Math.max(25, eu.m - eu.m * .06 * dt - dt);
    mover(eu, ax, ay, dt, liga ? 1.75 : 1);
    turbo.classList.toggle('sem', eu.m <= 25);
    comerDoces(eu);
  }
  for (const b of papoes) {
    if ((b.pensa -= dt) <= 0) { b.pensa = sorte(.2, .4); pensar(b); }
    mover(b, b.ax, b.ay, dt);
    comerDoces(b);
  }
  // quem é maior papa quem apanha
  const todos = (aJogar ? [eu, ...papoes] : [...papoes]).sort((a, b) => b.m - a.m), foi = new Set();
  for (const a of todos) {
    if (foi.has(a)) continue;
    for (const o of todos) {
      if (o === a || foi.has(o) || o.escudo > 0 || a.m < o.m * 1.15) continue;
      if (Math.hypot(a.x - o.x, a.y - o.y) > raio(a.m) - raio(o.m) * .35) continue;
      foi.add(o); a.m += o.m * .8; a.boca = .6;
      if (a === eu) { comidos++; gritar(`Papaste ${o.nome}!`); navigator.vibrate?.(40); }
      if (o === eu) acabou(a);
    }
  }
  papoes = papoes.filter((p) => !foi.has(p));
  while (papoes.length < BOTS) papoes.push(novoBot(Math.random() < .12));
  if (aJogar) maximo = Math.max(maximo, eu.m);
}

function placar() {
  const l = [eu, ...papoes].sort((a, b) => b.m - a.m), lugar = l.indexOf(eu) + 1;
  melhorLugar = Math.min(melhorLugar, lugar);
  const linhas = l.slice(0, 4).map((p, i) => [i + 1, p]);
  if (lugar > 4) linhas[3] = [lugar, eu];
  $('#maiores').replaceChildren(...[[null, 'OS MAIORES'], ...linhas].map(([n, p]) => {
    const li = document.createElement('li');
    li.textContent = n ? `${n}. ${p.nome}` : p;
    if (p === eu) li.className = 'eu';
    return li;
  }));
  $('#peso').textContent = `⚖️ ${Math.round(eu.m)}`;
  if (lugar === 1 && !eraMaior) gritar('És o maior! 👑');
  eraMaior = lugar === 1;
}

function acabou(quem) {
  aJogar = false;
  const m = Math.round(maximo), novo = m > recorde;
  if (novo) { recorde = m; try { localStorage.setItem('jogatana.papoes.recorde', m); } catch { /* sem espaço */ } }
  navigator.vibrate?.([80, 50, 120]);
  turbo.hidden = $('#peso').hidden = $('#maiores').hidden = true; aTurbo = false; dedo.id = null; dedo.dx = dedo.dy = 0;
  mostrar('Foste papado!', `Pelo ${quem.nome} 😅`, `<div class="numeros"><div><b>${m}</b><small>Maior tamanho</small></div><div><b>${melhorLugar}.º</b><small>Melhor lugar</small></div><div><b>${comidos}</b><small>Papados</small></div></div><p>${novo ? '🎉 Novo recorde!' : `O teu recorde: ${recorde}`}</p>`, 'Jogar outra vez ▶');
}

function mostrar(titulo, texto, extra, botao) {
  janela.innerHTML = `<div class="cartao"><h1></h1><p class="frase"></p>${extra}<button class="btn" type="button">${botao}</button></div>`;
  janela.querySelector('h1').textContent = titulo;
  janela.querySelector('.frase').textContent = texto;
  janela.hidden = false;
  // espera um instante, para um toque de quem estava a jogar não saltar este ecrã
  const b = janela.querySelector('.btn'); b.disabled = true; setTimeout(() => (b.disabled = false), 600);
  b.onclick = comecar;
}

// ---------- desenho ----------
function desenharPapao(p, coroa) {
  const r = raio(p.m), [claro, escuro] = p.cor, t = performance.now() / 260;
  g.save(); g.translate(p.x, p.y);
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(r * .1, r * .22, r, r * .96, 0, 0, 7); g.fill();
  g.fillStyle = escuro;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .65, -r * .6); g.lineTo(s * r * .74, -r * 1.22); g.lineTo(s * r * .2, -r * .9); g.fill(); }
  const grad = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.15);
  grad.addColorStop(0, claro); grad.addColorStop(1, escuro);
  g.fillStyle = grad; g.strokeStyle = escuro; g.lineWidth = Math.max(2, r * .07);
  g.beginPath();
  for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, q = r * (1 + .03 * Math.sin(a * 5 + t + p.nome.length)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  g.fill(); g.stroke();
  const n = Math.hypot(p.vx, p.vy) || 1, ox = p.vx / n, oy = p.vy / n, er = r * .27;
  for (const s of [-1, 1]) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * r * .34, -r * .2, er, 0, 7); g.fill();
    g.fillStyle = '#1b1240'; g.beginPath(); g.arc(s * r * .34 + ox * er * .4, -r * .2 + oy * er * .4, er * .55, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * r * .34 + ox * er * .4 - er * .18, -r * .2 + oy * er * .4 - er * .2, er * .18, 0, 7); g.fill();
  }
  if (p.boca > 0) {
    g.fillStyle = '#4a1030'; g.beginPath(); g.moveTo(-r * .55, r * .17); g.quadraticCurveTo(0, r * .07, r * .55, r * .17); g.quadraticCurveTo(r * .42, r * .82, 0, r * .82); g.quadraticCurveTo(-r * .42, r * .82, -r * .55, r * .17); g.fill();
    g.fillStyle = '#fff'; for (const x of [-.4, .14]) { g.beginPath(); g.moveTo(r * x, r * .13); g.lineTo(r * (x + .13), r * .32); g.lineTo(r * (x + .26), r * .12); g.fill(); }
  } else {
    g.strokeStyle = '#4a1030'; g.lineWidth = Math.max(2, r * .09); g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r * .34, r * .3); g.quadraticCurveTo(0, r * .62, r * .34, r * .3); g.stroke();
  }
  if (p.escudo > 0) { g.strokeStyle = '#fff'; g.globalAlpha = .4 + .3 * Math.sin(t * 2); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r * 1.3, 0, 7); g.stroke(); g.globalAlpha = 1; }
  if (coroa) { g.font = `${r * .7}px Fredoka`; g.textAlign = 'center'; g.fillText('👑', 0, -r * .95); }
  const tam = Math.max(13 / cam.z, r * .3);
  g.font = `700 ${tam}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = tam * .25; g.strokeStyle = '#1b1240'; g.strokeText(p.nome, 0, r + tam * 1.05); g.fillStyle = '#fff'; g.fillText(p.nome, 0, r + tam * 1.05);
  g.restore();
}

function desenhar(dt) {
  const d = window.devicePixelRatio > 1 ? Math.min(2, window.devicePixelRatio) : 1;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.fillStyle = '#1a1445'; g.fillRect(0, 0, larg, alt);
  if (!eu) return;
  const k = Math.min(1, dt * 4);
  if (aJogar) { cam.x = eu.x; cam.y = eu.y; cam.z += (escala() - cam.z) * k; }
  g.translate(larg / 2, alt / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  g.fillStyle = '#2b2368'; g.fillRect(0, 0, LADO, LADO);
  const meiaL = larg / 2 / cam.z + 40, meiaA = alt / 2 / cam.z + 40;
  g.strokeStyle = '#ffffff14'; g.lineWidth = 2; g.beginPath();
  for (let x = Math.max(0, Math.floor((cam.x - meiaL) / 60) * 60); x <= Math.min(LADO, cam.x + meiaL); x += 60) { g.moveTo(x, 0); g.lineTo(x, LADO); }
  for (let y = Math.max(0, Math.floor((cam.y - meiaA) / 60) * 60); y <= Math.min(LADO, cam.y + meiaA); y += 60) { g.moveTo(0, y); g.lineTo(LADO, y); }
  g.stroke();
  g.strokeStyle = '#ff5d8f'; g.lineWidth = 10; g.strokeRect(0, 0, LADO, LADO);
  const visto = (x, y, r) => Math.abs(x - cam.x) < meiaL + r && Math.abs(y - cam.y) < meiaA + r;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (const c of doces) {
    if (!visto(c.x, c.y, 20)) continue;
    if (c.g) { g.font = '24px sans-serif'; g.fillStyle = '#fff'; g.fillText(c.g, c.x, c.y + 8); continue; }
    g.fillStyle = c.cor; g.beginPath(); g.ellipse(c.x, c.y, 8, 5, c.a, 0, 7); g.fill();
  }
  const todos = (aJogar ? [eu, ...papoes] : [...papoes]).sort((a, b) => a.m - b.m);
  for (const p of todos) if (visto(p.x, p.y, raio(p.m) * 2)) desenharPapao(p, p === todos.at(-1));
  g.setTransform(d, 0, 0, d, 0, 0);
  if (aJogar && dedo.id !== null) {
    g.fillStyle = '#ffffff1f'; g.strokeStyle = '#ffffff66'; g.lineWidth = 3; g.beginPath(); g.arc(dedo.x, dedo.y, 54, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ffffffd0'; g.beginPath(); g.arc(dedo.x + dedo.dx * 40, dedo.y + dedo.dy * 40, 25, 0, 7); g.fill();
  }
}

// ---------- comandos ----------
// o comando aparece onde se pousa o dedo
tela.addEventListener('pointerdown', (e) => { if (!aJogar || dedo.id !== null) return; dedo.id = e.pointerId; dedo.x = e.clientX; dedo.y = e.clientY; dedo.dx = dedo.dy = 0; tela.setPointerCapture(e.pointerId); });
tela.addEventListener('pointermove', (e) => {
  if (e.pointerId !== dedo.id) return;
  let x = e.clientX - dedo.x, y = e.clientY - dedo.y; const n = Math.hypot(x, y);
  // se o dedo foge muito, o comando vai atrás
  if (n > 60) { dedo.x += x * (1 - 60 / n); dedo.y += y * (1 - 60 / n); x *= 60 / n; y *= 60 / n; }
  dedo.dx = x / 60; dedo.dy = y / 60;
});
for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, (e) => { if (e.pointerId === dedo.id) { dedo.id = null; dedo.dx = dedo.dy = 0; } });
turbo.addEventListener('pointerdown', (e) => { e.preventDefault(); aTurbo = true; turbo.classList.add('on'); turbo.setPointerCapture(e.pointerId); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) turbo.addEventListener(t, () => { aTurbo = false; turbo.classList.remove('on'); });
addEventListener('keydown', (e) => { teclas.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (e.key.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', (e) => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => teclas.clear());
addEventListener('contextmenu', (e) => e.preventDefault());

function medir() {
  const d = Math.min(2, window.devicePixelRatio || 1);
  larg = innerWidth; alt = innerHeight; tela.width = larg * d; tela.height = alt * d;
}
addEventListener('resize', medir); medir();

let antes = performance.now(), contagem = 0;
function volta(agora) {
  const dt = Math.min(.05, (agora - antes) / 1000); antes = agora;
  if (eu) passo(dt);
  desenhar(dt);
  if (aJogar && (contagem += dt) > .25) { contagem = 0; placar(); }
  if (gritoAte && agora > gritoAte) { gritoAte = 0; $('#grito').classList.remove('on'); }
  requestAnimationFrame(volta);
}

// só entra o administrador
async function entrar() {
  let conta = null;
  try {
    const r = await fetch(`${API}/eu`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao: ler('sessao') }), signal: AbortSignal.timeout(15000) });
    conta = (await r.json()).conta;
  } catch { /* sem rede */ }
  if (!conta?.admin) {
    janela.innerHTML = '<div class="cartao"><h1>Papões</h1><p>Este jogo ainda está em testes.</p><p><small>É a tua conta de administrador? Volta a entrar nela na Jogatana.</small></p><a class="btn" href="../">Voltar à Jogatana</a></div>';
    return;
  }
  recorde = Number(ler('papoes.recorde')) || 0;
  mostrar('Papões', 'Come doces para crescer. Papa os mais pequenos e foge dos maiores.', `<p>Arrasta o dedo para andar.</p>${recorde ? `<p>O teu recorde: ${recorde}</p>` : ''}`, 'Jogar ▶');
  requestAnimationFrame(volta);
}
entrar();
