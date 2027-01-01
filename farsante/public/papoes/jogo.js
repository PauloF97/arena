// Papões: protótipo para uma pessoa, contra papões controlados pelo jogo. Só o administrador o vê.
import { API, CABECALHOS } from '../config.js';
import { fotografar, CORES, MARGEM } from './personagens.js';
import { criarMenu } from './menu.js';

const $ = (s) => document.querySelector(s);
const tela = $('#tela'), g = tela.getContext('2d'), janela = $('#janela'), botoes = $('#botoes');
const LADO = 3600, DOCES = 1300, BOTS = 24, VIRUS = 16, MASSA_VIRUS = 100, MAX_PEDACOS = 16;
const NOMES = ['Zé Gordo', 'Marta', 'Pipo', 'Rita', 'Bia', 'Nuno', 'Tiago', 'Inês', 'Mimi', 'Gui', 'Lara', 'Rafa', 'Duda', 'Xico', 'Nina', 'Beto', 'Sara', 'Joca', 'Leo', 'Carol', 'Fred', 'Tita', 'Manel', 'Kika', 'Vasco', 'Dani', 'Pedrocas', 'Mel'];
const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const sorte = (a, b) => a + Math.random() * (b - a);
const um = (l) => l[Math.floor(Math.random() * l.length)];
const raio = (m) => Math.sqrt(m) * 6;
let imagens = null, menu = null;
const qual = () => Math.floor(Math.random() * CORES.length);

// um jogador (tu ou o computador) pode ter várias bolas
let doces = [], virus = [], tiros = [], donos = [], eu = null, aJogar = false, relogio = 0, comidos = 0, maximo = 0, melhorLugar = 99, larg = 0, alt = 0, cam = { x: LADO / 2, y: LADO / 2, z: 1 };
const dedo = { id: null, x: 0, y: 0 };
const rumo = { x: 0, y: 0 };

const massa = (d) => d.bolas.reduce((s, b) => s + b.m, 0);
const centro = (d) => { const t = massa(d) || 1; return { x: d.bolas.reduce((s, b) => s + b.x * b.m, 0) / t, y: d.bolas.reduce((s, b) => s + b.y * b.m, 0) / t }; };
const bola = (x, y, m) => ({ x, y, m, vx: 0, vy: 0, ix: 0, iy: 0, junta: 0, fora: false });

const novoDoce = () => ({ x: sorte(15, LADO - 15), y: sorte(15, LADO - 15), cor: qual() });
// longe de ti, para ninguém aparecer em cima
function sitio() {
  const meu = eu?.bolas.length ? centro(eu) : null;
  for (let i = 0; i < 30; i++) {
    const p = { x: sorte(150, LADO - 150), y: sorte(150, LADO - 150) };
    if (!meu || Math.hypot(p.x - meu.x, p.y - meu.y) > 800) return p;
  }
  return { x: 150, y: 150 };
}
function novoBot(grande) {
  const usados = new Set(donos.map((d) => d.nome)), p = sitio();
  return { nome: um(NOMES.filter((n) => !usados.has(n))) ?? 'Papão', cor: qual(), bolas: [bola(p.x, p.y, grande ? sorte(80, 400) : sorte(10, 60))], ax: 0, ay: 0, pensa: 0, medo: sorte(.6, 1) };
}

// no telemóvel e no tablet tira as barras do navegador e deita o ecrã; no computador só enche o monitor
async function ecraCheio() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    if (matchMedia('(pointer: coarse)').matches) await screen.orientation?.lock?.('landscape');
  } catch { /* o navegador não deixa (iPhone): joga-se na mesma */ }
}

function comecar() {
  ecraCheio();
  doces = Array.from({ length: DOCES }, novoDoce);
  virus = Array.from({ length: VIRUS }, () => ({ ...sitio(), m: MASSA_VIRUS, vx: 0, vy: 0, cheio: 0 }));
  tiros = []; donos = []; relogio = 0;
  eu = { nome: menu.nome(), cor: 0, bolas: [bola(LADO / 2, LADO / 2, 20)], escudo: 3 };
  for (let i = 0; i < BOTS; i++) donos.push(novoBot(i < 6));
  comidos = 0; maximo = 20; melhorLugar = 99; aJogar = true; eraMaior = false; rumo.x = rumo.y = 0;
  cam = { x: LADO / 2, y: LADO / 2, z: escala() };
  menu.fechar(); janela.hidden = true; botoes.hidden = $('#peso').hidden = $('#maiores').hidden = false;
}

// quanto maior, mais longe se vê
const escala = () => Math.pow(Math.min(larg, alt) / 390, .7) * Math.max(.28, Math.pow(27 / raio(eu ? massa(eu) || 20 : 20), .45));

// divide cada bola em duas, e a metade nova salta para a frente
function dividir(d, dx, dy) {
  const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; if (!dx && !dy) dx = 1;
  for (const b of [...d.bolas].sort((a, c) => c.m - a.m)) {
    if (d.bolas.length >= MAX_PEDACOS || b.m < 36) continue;
    b.m /= 2;
    const f = bola(b.x + dx * raio(b.m), b.y + dy * raio(b.m), b.m);
    f.ix = dx * 620; f.iy = dy * 620;
    b.junta = f.junta = relogio + 12 + b.m * .02;
    d.bolas.push(f);
  }
}
function atirar() {
  for (const b of eu.bolas) {
    if (b.m < 35) continue;
    const dx = rumo.x || (rumo.y ? 0 : 1), dy = rumo.y, n = Math.hypot(dx, dy), r = raio(b.m);
    b.m -= 16;
    tiros.push({ x: b.x + dx / n * (r + 14), y: b.y + dy / n * (r + 14), vx: dx / n * 620, vy: dy / n * 620, m: 13, cor: eu.cor });
  }
}
// bater num espinhoso parte uma bola grande em muitos pedaços
function rebentar(d, b) {
  b.m += MASSA_VIRUS;
  const livres = MAX_PEDACOS - d.bolas.length, n = Math.min(livres, 7);
  if (n <= 0) return;
  const parte = b.m / (n + 1.6);
  b.m -= parte * n; b.junta = relogio + 12 + b.m * .02;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.2832 + Math.random(), f = bola(b.x, b.y, parte);
    f.ix = Math.cos(a) * 480; f.iy = Math.sin(a) * 480; f.junta = relogio + 12 + parte * .02;
    d.bolas.push(f);
  }
}

function pensar(d) {
  const grande = d.bolas.reduce((a, b) => (b.m > a.m ? b : a));
  let foge = null, caca = null, fd = 320 * d.medo, cd = 380;
  for (const o of eu.bolas.length && aJogar ? [eu, ...donos] : donos) {
    if (o === d) continue;
    for (const b of o.bolas) {
      const q = Math.hypot(b.x - grande.x, b.y - grande.y) - raio(b.m);
      if (b.m > grande.m * 1.15 && q < fd) { fd = q; foge = b; }
      else if (grande.m > b.m * 1.15 && q < cd && !(o.escudo > 0)) { cd = q; caca = b; }
    }
  }
  let x = 0, y = 0;
  if (foge) { x = grande.x - foge.x; y = grande.y - foge.y; }
  else if (caca) {
    x = caca.x - grande.x; y = caca.y - grande.y;
    // de vez em quando salta para cima da presa
    if (d.bolas.length === 1 && grande.m > caca.m * 2.7 && cd < 220 && Math.random() < .08) dividir(d, x, y);
  } else {
    let perto = Infinity;
    for (const c of doces) { const q = (c.x - grande.x) ** 2 + (c.y - grande.y) ** 2; if (q < perto) { perto = q; x = c.x - grande.x; y = c.y - grande.y; } }
  }
  let n = Math.hypot(x, y) || 1; x /= n; y /= n;
  // os grandes desviam-se dos espinhosos
  if (grande.m > MASSA_VIRUS * 1.15) for (const v of virus) { const dx = grande.x - v.x, dy = grande.y - v.y, q = Math.hypot(dx, dy); if (q < raio(grande.m) + 110) { x += dx / q * 1.3; y += dy / q * 1.3; } }
  if (grande.x < 160) x += .9; else if (grande.x > LADO - 160) x -= .9;
  if (grande.y < 160) y += .9; else if (grande.y > LADO - 160) y -= .9;
  n = Math.hypot(x, y) || 1;
  d.ax = x / n * (caca || foge ? .92 : .72); d.ay = y / n * (caca || foge ? .92 : .72);
}

function mover(d, ax, ay, dt) {
  const c = d.bolas.length > 1 ? centro(d) : null, k = Math.min(1, dt * 7);
  for (const b of d.bolas) {
    const r = raio(b.m), v = 520 * Math.pow(r, -.32);
    let tx = ax * v, ty = ay * v;
    // os pedaços procuram-se, para andarem juntos e se voltarem a unir
    if (c) { const dx = c.x - b.x, dy = c.y - b.y, q = Math.hypot(dx, dy), puxa = relogio > b.junta ? 110 : 45; if (q > 1) { tx += dx / q * puxa; ty += dy / q * puxa; } }
    b.vx += (tx - b.vx) * k; b.vy += (ty - b.vy) * k;
    b.x = Math.max(r * .6, Math.min(LADO - r * .6, b.x + (b.vx + b.ix) * dt));
    b.y = Math.max(r * .6, Math.min(LADO - r * .6, b.y + (b.vy + b.iy) * dt));
    const trava = Math.exp(-dt * 3.5); b.ix *= trava; b.iy *= trava;
    if (b.m > 60) b.m -= (b.m - 60) * .0025 * dt;
  }
  // pedaços do mesmo jogador: juntam-se quando chega a hora, antes disso empurram-se
  for (let i = 0; i < d.bolas.length; i++) for (let j = i + 1; j < d.bolas.length; j++) {
    const a = d.bolas[i], b = d.bolas[j];
    if (a.fora || b.fora) continue;
    const dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || .01, ra = raio(a.m), rb = raio(b.m);
    if (relogio > a.junta && relogio > b.junta) {
      if (q < Math.max(ra, rb)) { const [fica, vai] = a.m >= b.m ? [a, b] : [b, a]; fica.m += vai.m; vai.fora = true; }
    } else if (q < ra + rb && Math.hypot(a.ix, a.iy) < 150 && Math.hypot(b.ix, b.iy) < 150) {
      const e = (ra + rb - q) / 2; a.x -= dx / q * e; a.y -= dy / q * e; b.x += dx / q * e; b.y += dy / q * e;
    }
  }
  d.bolas = d.bolas.filter((b) => !b.fora);
  if (d.escudo > 0) d.escudo -= dt;
}

function comerDoces(d) {
  for (const b of d.bolas) {
    const r = raio(b.m);
    for (let i = 0; i < doces.length; i++) {
      const c = doces[i];
      if (Math.abs(c.x - b.x) < r && Math.abs(c.y - b.y) < r && Math.hypot(c.x - b.x, c.y - b.y) < r) { b.m += 1; doces[i] = novoDoce(); }
    }
    for (let i = tiros.length - 1; i >= 0; i--) {
      const t = tiros[i];
      if (b.m > 16 && Math.hypot(t.x - b.x, t.y - b.y) < r - 6) { b.m += t.m; tiros.splice(i, 1); }
    }
  }
}

let gritoAte = 0;
function gritar(t) { const el = $('#grito'); el.textContent = t; el.classList.add('on'); gritoAte = performance.now() + 1500; }
let eraMaior = false;

function passo(dt) {
  relogio += dt;
  if (aJogar) { mover(eu, rumo.x, rumo.y, dt); comerDoces(eu); }
  for (const d of donos) {
    if ((d.pensa -= dt) <= 0) { d.pensa = sorte(.2, .4); pensar(d); }
    mover(d, d.ax, d.ay, dt);
    comerDoces(d);
  }
  // os tiros abrandam; um espinhoso alimentado sete vezes lança outro
  for (let i = tiros.length - 1; i >= 0; i--) {
    const t = tiros[i], trava = Math.exp(-dt * 3);
    t.x = Math.max(8, Math.min(LADO - 8, t.x + t.vx * dt)); t.y = Math.max(8, Math.min(LADO - 8, t.y + t.vy * dt));
    const v = virus.find((v) => Math.hypot(v.x - t.x, v.y - t.y) < raio(v.m));
    if (v) {
      tiros.splice(i, 1);
      if (++v.cheio >= 7) { v.cheio = 0; const n = Math.hypot(t.vx, t.vy) || 1; if (virus.length < VIRUS * 2) virus.push({ x: v.x, y: v.y, m: MASSA_VIRUS, vx: t.vx / n * 560, vy: t.vy / n * 560, cheio: 0 }); }
      continue;
    }
    t.vx *= trava; t.vy *= trava;
  }
  for (const v of virus) { const trava = Math.exp(-dt * 3); v.x = Math.max(60, Math.min(LADO - 60, v.x + v.vx * dt)); v.y = Math.max(60, Math.min(LADO - 60, v.y + v.vy * dt)); v.vx *= trava; v.vy *= trava; }
  const vivos = aJogar ? [eu, ...donos] : [...donos];
  // espinhosos
  for (const d of vivos) for (const b of [...d.bolas]) {
    if (b.m < MASSA_VIRUS * 1.15) continue;
    const i = virus.findIndex((v) => Math.hypot(v.x - b.x, v.y - b.y) < raio(b.m) - raio(v.m) * .4);
    if (i < 0) continue;
    virus.splice(i, 1); rebentar(d, b);
    if (d === eu) navigator.vibrate?.(60);
  }
  while (virus.length < VIRUS) virus.push({ ...sitio(), m: MASSA_VIRUS, vx: 0, vy: 0, cheio: 0 });
  // quem é maior papa quem apanha
  const todas = vivos.flatMap((d) => d.bolas.map((b) => [b, d])).sort((a, c) => c[0].m - a[0].m);
  for (const [a, da] of todas) {
    if (a.fora) continue;
    for (const [o, od] of todas) {
      if (od === da || o.fora || od.escudo > 0 || a.m < o.m * 1.15) continue;
      if (Math.hypot(a.x - o.x, a.y - o.y) > raio(a.m) - raio(o.m) * .35) continue;
      o.fora = true; a.m += o.m; a.boca = relogio + .6;
      if (da === eu) { navigator.vibrate?.(30); if (od.bolas.every((b) => b.fora)) { comidos++; gritar(`Papaste ${od.nome}!`); } }
      if (od === eu && eu.bolas.every((b) => b.fora)) acabou(da);
    }
  }
  for (const d of vivos) d.bolas = d.bolas.filter((b) => !b.fora);
  donos = donos.filter((d) => d.bolas.length);
  while (donos.length < BOTS) donos.push(novoBot(Math.random() < .15));
  if (aJogar) maximo = Math.max(maximo, massa(eu));
}

function placar() {
  const l = [eu, ...donos].sort((a, b) => massa(b) - massa(a)), lugar = l.indexOf(eu) + 1;
  melhorLugar = Math.min(melhorLugar, lugar);
  const linhas = l.slice(0, 10).map((d, i) => [i + 1, d]);
  if (lugar > 10) linhas[9] = [lugar, eu];
  $('#maiores').replaceChildren(...[[null, 'OS MAIORES'], ...linhas].map(([n, d]) => {
    const li = document.createElement('li');
    li.textContent = n ? `${n}. ${d.nome}` : d;
    if (d === eu) li.className = 'eu';
    return li;
  }));
  $('#peso').textContent = `⚖️ ${Math.round(massa(eu))}`;
  for (const id of ['#atirar', '#dividir']) $(id).classList.toggle('sem', !eu.bolas.some((b) => b.m >= 36));
  if (lugar === 1 && !eraMaior) gritar('És o maior! 👑');
  eraMaior = lugar === 1;
}

function acabou(quem) {
  aJogar = false;
  const m = Math.round(maximo), novo = m > menu.recorde();
  if (novo) menu.bateu(m);
  navigator.vibrate?.([80, 50, 120]);
  botoes.hidden = $('#peso').hidden = $('#maiores').hidden = true; dedo.id = null;
  mostrar('Foste papado!', `Pelo ${quem.nome} 😅`, `<div class="numeros"><div><b>${m}</b><small>Maior tamanho</small></div><div><b>${melhorLugar}.º</b><small>Melhor lugar</small></div><div><b>${comidos}</b><small>Papados</small></div></div><p>${novo ? '🎉 Novo recorde!' : `O teu recorde: ${menu.recorde()}`}</p>`, 'Jogar outra vez ▶');
}

function mostrar(titulo, texto, extra, botao) {
  janela.innerHTML = `<div class="cartao"><h1></h1><p class="frase"></p>${extra}<button class="btn" type="button">${botao}</button><button class="liga" type="button">Voltar ao menu</button></div>`;
  janela.querySelector('h1').textContent = titulo;
  janela.querySelector('.frase').textContent = texto;
  janela.hidden = false;
  // espera um instante, para um toque de quem estava a jogar não saltar este ecrã
  const b = janela.querySelector('.btn'), volta = janela.querySelector('.liga');
  b.disabled = volta.disabled = true; setTimeout(() => (b.disabled = volta.disabled = false), 600);
  b.onclick = comecar;
  volta.onclick = () => { janela.hidden = true; menu.abrir(); };
}

// ---------- desenho ----------
function desenharBola(b, d) {
  const r = raio(b.m), t = performance.now() / 260;
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(b.x + r * .14, b.y + r * .22, r, r * .98, 0, 0, 7); g.fill();
  // inclina-se para onde vai e respira
  const v = Math.hypot(b.vx, b.vy), incl = v ? b.vx / v * .13 : 0, mole = .006 * Math.sin(t + b.x / 60);
  const img = (d === eu ? menu.meu() : imagens.papoes[d.cor])[b.boca > relogio ? 1 : 0], L = r * 2 * MARGEM;
  g.save(); g.translate(b.x, b.y); g.rotate(incl); g.scale(1 + mole, 1 - mole); g.drawImage(img, -L / 2, -L / 2, L, L); g.restore();
  if (d.escudo > 0) { g.strokeStyle = '#fff'; g.globalAlpha = .35 + .25 * Math.sin(t * 2); g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, r * 1.18, 0, 7); g.stroke(); g.globalAlpha = 1; }
  const tam = Math.max(12 / cam.z, r * .3), escreve = (txt, y, s, cor) => {
    g.font = `700 ${s}px Fredoka, sans-serif`; g.lineWidth = s * .24; g.strokeStyle = '#1b1240'; g.strokeText(txt, b.x, y); g.fillStyle = cor; g.fillText(txt, b.x, y);
  };
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  escreve(String(Math.round(b.m)), b.y + r * .64, Math.max(11 / cam.z, r * .34), '#fff');
  escreve(d.nome, b.y + r * 1.04 + tam * .6, tam, d === eu ? '#ffd23f' : '#fff');
}
function desenharVirus(v) {
  const L = raio(v.m) * 2 * MARGEM;
  g.save(); g.translate(v.x, v.y); g.rotate(performance.now() / 5000 + v.x); g.drawImage(imagens.espinhoso, -L / 2, -L / 2, L, L); g.restore();
}

function desenhar(dt) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#0b0824'; g.fillRect(0, 0, larg, alt);
  if (!eu) return;
  if (aJogar) { const c = centro(eu); cam.x = c.x; cam.y = c.y; cam.z += (escala() - cam.z) * Math.min(1, dt * 3); }
  g.translate(larg / 2, alt / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  g.fillStyle = '#1d1650'; g.fillRect(0, 0, LADO, LADO);
  const meiaL = larg / 2 / cam.z + 40, meiaA = alt / 2 / cam.z + 40;
  g.strokeStyle = '#ffffff10'; g.lineWidth = 2; g.beginPath();
  for (let x = Math.max(0, Math.floor((cam.x - meiaL) / 70) * 70); x <= Math.min(LADO, cam.x + meiaL); x += 70) { g.moveTo(x, 0); g.lineTo(x, LADO); }
  for (let y = Math.max(0, Math.floor((cam.y - meiaA) / 70) * 70); y <= Math.min(LADO, cam.y + meiaA); y += 70) { g.moveTo(0, y); g.lineTo(LADO, y); }
  g.stroke();
  g.strokeStyle = '#ff5d8f'; g.lineWidth = 10; g.strokeRect(0, 0, LADO, LADO);
  const visto = (x, y, r) => Math.abs(x - cam.x) < meiaL + r && Math.abs(y - cam.y) < meiaA + r;
  for (const c of doces) {
    if (!visto(c.x, c.y, 12)) continue;
    g.globalAlpha = .18; g.drawImage(imagens.doces[c.cor], c.x - 15, c.y - 15, 30, 30);
    g.globalAlpha = 1; g.drawImage(imagens.doces[c.cor], c.x - 9, c.y - 9, 18, 18);
  }
  for (const t of tiros) g.drawImage(imagens.doces[t.cor], t.x - 14, t.y - 14, 28, 28);
  // os espinhosos tapam as bolas pequenas e ficam por baixo das grandes
  const coisas = (aJogar ? [eu, ...donos] : donos).flatMap((d) => d.bolas.map((b) => ({ m: b.m, x: b.x, y: b.y, pinta: () => desenharBola(b, d) })))
    .concat(virus.map((v) => ({ m: v.m, x: v.x, y: v.y, pinta: () => desenharVirus(v) }))).sort((a, b) => a.m - b.m);
  for (const c of coisas) if (visto(c.x, c.y, raio(c.m) * 2)) c.pinta();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // o fundo escurece nas bordas
  const sombra = g.createRadialGradient(larg / 2, alt / 2, Math.min(larg, alt) * .35, larg / 2, alt / 2, Math.max(larg, alt) * .75);
  sombra.addColorStop(0, '#0000'); sombra.addColorStop(1, '#0007'); g.fillStyle = sombra; g.fillRect(0, 0, larg, alt);
  if (aJogar && dedo.id !== null) {
    g.fillStyle = '#ffffff1a'; g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.beginPath(); g.arc(dedo.x, dedo.y, 54, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ffffffc0'; g.beginPath(); g.arc(dedo.x + rumo.x * 40, dedo.y + rumo.y * 40, 24, 0, 7); g.fill();
  }
}

// ---------- comandos ----------
// arrasta para escolher a direção; ao largar, continua a andar para lá
function apontar(x, y, cheio) {
  const n = Math.hypot(x, y);
  if (n < 8) return;
  const f = Math.min(1, n / cheio);
  rumo.x = x / n * f; rumo.y = y / n * f;
}
tela.addEventListener('pointerdown', (e) => { if (!aJogar || e.pointerType === 'mouse' || dedo.id !== null) return; dedo.id = e.pointerId; dedo.x = e.clientX; dedo.y = e.clientY; tela.setPointerCapture(e.pointerId); });
tela.addEventListener('pointermove', (e) => {
  // com rato, basta mexer: anda na direção do ponteiro
  if (e.pointerType === 'mouse') return apontar(e.clientX - larg / 2, e.clientY - alt / 2, 100);
  if (e.pointerId !== dedo.id) return;
  let x = e.clientX - dedo.x, y = e.clientY - dedo.y; const n = Math.hypot(x, y);
  if (n > 40) { dedo.x += x * (1 - 40 / n); dedo.y += y * (1 - 40 / n); x *= 40 / n; y *= 40 / n; }
  apontar(x, y, 32);
});
for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, (e) => { if (e.pointerId === dedo.id) dedo.id = null; });
for (const [id, faz] of [['#dividir', () => dividir(eu, rumo.x, rumo.y)], ['#atirar', atirar]]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); if (aJogar) faz(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('on'));
}
addEventListener('keydown', (e) => { if (!aJogar) return; if (e.key === ' ') { e.preventDefault(); if (!e.repeat) dividir(eu, rumo.x, rumo.y); } else if (e.key.toLowerCase() === 'w') atirar(); });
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

// só entra o administrador: é o servidor que o diz
async function pedir(corpo = {}) {
  try {
    const r = await fetch(`${API}/papoes`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao: ler('sessao'), ...corpo }), signal: AbortSignal.timeout(15000) });
    return await r.json();
  } catch { return null; }
}
const recado = (html) => { janela.innerHTML = `<div class="cartao"><h1>Papões</h1>${html}<a class="btn" href="../">Voltar à Jogatana</a></div>`; };

async function entrar() {
  const dados = await pedir();
  if (!dados) return recado('<p>Sem ligação à internet. Tenta outra vez.</p>');
  if (dados.fechado) return recado('<p>Este jogo ainda está em testes.</p><p><small>É a tua conta de administrador? Volta a entrar nela na Jogatana.</small></p>');
  if (dados.erro) return recado(`<p>${dados.erro.replace(/[<>&]/g, '')}</p>`);
  try { await document.fonts.load('700 20px Fredoka'); imagens = fotografar(); }
  catch (e) { console.error(e); return recado('<p>Este telemóvel não conseguiu desenhar o jogo em 3D.</p>'); }
  menu = criarMenu({ imagens, dados, pedir, jogar: () => { comecar(); }, avisar: gritar });
  janela.hidden = true;
  await menu.pronto;
  menu.abrir();
  requestAnimationFrame(volta);
}
entrar();
