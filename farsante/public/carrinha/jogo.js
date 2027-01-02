// Carrinha Cheia: o jogo. A conta e o progresso vêm de ligar.js, em window.CARRINHA.
'use strict';
const CORES = ['#e8283c', '#1673e6', '#17a34a', '#f5b301', '#8b3fe0', '#f26a0f', '#ec4899', '#0fb5ae'];
const COLS = 9, LINS = 11, LUGARES = 4, CEL = .66; // CEL = tamanho de cada casa do parque
const DIRS = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0], Q: [-1, -1], E: [1, -1], Z: [-1, 1], C: [1, 1] }; // Q E Z C = diagonais
const $ = (s) => document.querySelector(s);
let nivel = 1, S = null, som = !window.CARRINHA.mudo, audio = null, rapidez = 2;
try { rapidez = localStorage.getItem('jogatana.carrinha-vel') === '1' ? 1 : 2; } catch {}
nivel = window.CARRINHA.dados.nivel || window.CARRINHA.dados.max || 1;

// ---------- gerar um nível (sempre com solução) ----------
function sorte(semente) { let a = semente * 2654435761 >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// na diagonal, o veículo ocupa o quadrado de 2×2; x,y = cabeça, a primeira casa; a cauda é a última
const celulas = (v) => { const [dx, dy] = DIRS[v.dir]; return dx && dy ? [[v.x, v.y], [v.x - dx, v.y], [v.x, v.y - dy], [v.x - dx, v.y - dy]] : Array.from({ length: v.len }, (_, i) => [v.x - dx * i, v.y - dy * i]); };
const caminho = (v) => { const [dx, dy] = DIRS[v.dir], c = [], dentro = (x, y) => x >= 0 && y >= 0 && x < COLS && y < LINS;
  for (let x = v.x, y = v.y; dentro(x + dx, y) || dentro(x, y + dy); x += dx, y += dy) { if (dx && dy) { if (dentro(x + dx, y)) c.push([x + dx, y]); if (dentro(x, y + dy)) c.push([x, y + dy]); } if (!dentro(x + dx, y + dy)) break; c.push([x + dx, y + dy]); }
  return c; };
const FORMAS = [
  ['#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########'], // cheio,
  ['....#....', '...###...', '..#####..', '.#######.', '.#######.', '#########', '#########', '.#######.', '..#####..', '....#....', '...###...'], // árvore,
  ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'], // losango,
  ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '.#######.', '..#####..', '..#####..', '...###...', '....#....'], // coração,
  ['..#####..', '..#####..', '..#####..', '#########', '#########', '#########', '#########', '#########', '..#####..', '..#####..', '..#####..'], // cruz,
  ['###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########', '###...###', '###...###', '###...###', '###...###'], // letra H,
  ['..#####..', '.#######.', '.#######.', '#########', '#########', '#########', '#########', '#########', '.#######.', '.#######.', '..#####..'], // hexágono,
  ['#########', '#########', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########'], // anel,
  ['#########', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '...###...', '..#####..', '.#######.', '.#######.'], // taça,
  ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '..#####..', '..#####..', '..#####..', '..#####..', '..#####..'], // seta,
  ['##.....##', '###...###', '####.####', '#########', '#########', '..#####..', '#########', '#########', '####.####', '###...###', '##.....##'], // borboleta,
  ['##..#..##', '##..#..##', '#########', '#########', '#########', '.#######.', '.#######.', '.#######.', '#########', '#########', '###...###'], // castelo,
  ['#########', '#########', '.#######.', '..#####..', '...###...', '...###...', '...###...', '..#####..', '.#######.', '#########', '#########'], // ampulheta,
  ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.#######.', '.#######.', '.##...##.', '##.....##'], // estrela
  ['...###...', '.#######.', '.#######.', '#########', '#########', '#########', '#########', '#########', '.#######.', '.#######.', '...###...'], // círculo
  ['..#####..', '.#######.', '#########', '###...###', '##.....##', '##.....##', '##.....##', '###...###', '#########', '.#######.', '..#####..'], // rosca
  ['####.####', '####.####', '####.####', '##.....##', '...###...', '.#######.', '...###...', '##.....##', '####.####', '####.####', '####.####'], // quatro cantos
];
// confirma que a ordem de saída resolve mesmo o nível, com as regras todas
function resolve({ veiculos, fila, ordem, garagens }) {
  const f = fila.slice(), lug = [], saiu = new Set();
  const obstaculos = (menos) => {
    const s = new Set(garagens.map((g) => String(g.casa))), atual = garagens.map((g) => g.ids.find((id) => !saiu.has(id)));
    for (const v of veiculos) if (!saiu.has(v.id) && !menos.includes(v.id) && (v.garagem === undefined || v.id === atual[v.casa])) celulas(v).forEach((c) => s.add(String(c)));
    return s;
  };
  for (let i = 0; f.length;) {
    const l = lug.find((x) => x.cor === f[0]);
    if (l) { f.shift(); if (!--l.falta) lug.splice(lug.indexOf(l), 1); continue; }
    if (i >= ordem.length) return false;
    const v = veiculos[ordem[i]], juntos = v.par === undefined ? [v] : [v, veiculos[v.par]];
    if (lug.length + juntos.length > LUGARES) return false;
    for (const o of juntos) {
      if (o.chave !== undefined && !saiu.has(o.chave)) return false;
      if (o.garagem !== undefined && garagens[o.casa].ids.find((id) => !saiu.has(id)) !== o.id) return false;
      const oc = obstaculos(juntos.map((j) => j.id));
      if (caminho(o).some((c) => oc.has(String(c)))) return false;
    }
    for (const o of juntos) { saiu.add(o.id); lug.push({ cor: o.cor, falta: o.lot }); }
    i += juntos.length;
  }
  return true;
}
// n dá o tamanho do nível; grau é o nível de quem joga e decide que obstáculos já aparecem
function gerar(n, semente = n, forma = n < 3 ? 0 : (n - 3) % FORMAS.length, grau = n) {
  for (let t = 0; t < 80; t++) { const nv = tentar(n, sorte(semente + t * 1009), forma, grau); if (nv.veiculos.length >= 6 && resolve(nv)) return nv; }
  return tentar(1, sorte(1));
}
function tentar(n, r, f = 0, grau = n) {
  const forma = FORMAS[f];
  const um = (l) => l[Math.floor(r() * l.length)], dentro = ([x, y]) => x >= 0 && y >= 0 && x < COLS && y < LINS;
  const quantos = Math.min(10 + 3 * n, 40, Math.floor(forma.join('').split('#').length * .42)), ncores = Math.min(3 + Math.floor((n - 1) / 3), CORES.length), abertos = n < 3 ? 2 : n < 12 ? 3 : 4;
  const ocup = new Set(), reservado = new Set(), veiculos = [], k = (c) => String(c);
  // o tipo decide os lugares: carro 4, carrinha 6, autocarro 10; polícia, ambulância e bombeiros são raros
  const raros = {};
  const tipoDe = (len) => {
    if (len === 3) return n >= 9 && !raros.bombeiros && r() < .25 ? (raros.bombeiros = 'bombeiros') : 'autocarro';
    if (n >= 4 && !raros.policia && r() < .14) return (raros.policia = 'policia');
    if (n >= 6 && !raros.ambulancia && r() < .09) return (raros.ambulancia = 'ambulancia');
    return n >= 2 && r() < .42 ? 'carro' : 'carrinha';
  };
  const LOT = { carro: 4, policia: 4, carrinha: 6, ambulancia: 6, autocarro: 10, bombeiros: 10 };
  const junta = (v) => { v.id = veiculos.length; v.cor = v.id < ncores ? v.id : Math.floor(r() * ncores); v.tipo = tipoDe(v.len); v.lot = LOT[v.tipo]; veiculos.push(v); return v; };
  // a figura faz sentido: o lado direito é o espelho do esquerdo, ou a metade de baixo é a de cima a rodar
  const meio = (COLS - 1) / 2, centroY = (LINS - 1) / 2;
  const rodaveis = forma.every((l, y) => l === [...forma[LINS - 1 - y]].reverse().join(''));
  const estilo = rodaveis && n % 3 === 0 ? 'roda' : n % 3 === 1 ? 'linhas' : 'fora';
  const OPOSTO = { U: 'D', D: 'U', L: 'R', R: 'L', Q: 'C', C: 'Q', E: 'Z', Z: 'E' };
  const ESPELHO = { U: 'U', D: 'D', L: 'R', R: 'L', Q: 'E', E: 'Q', Z: 'C', C: 'Z' };
  const gemeo = (v) => (estilo === 'roda' ? { ...v, x: COLS - 1 - v.x, y: LINS - 1 - v.y, dir: OPOSTO[v.dir] } : { ...v, x: COLS - 1 - v.x, dir: ESPELHO[v.dir] });
  const lado = (x, y) => (Math.abs(x - meio) * 1.2 >= Math.abs(y - centroY) ? (x < meio ? 'L' : x > meio ? 'R' : y < centroY ? 'U' : 'D') : y < centroY ? 'U' : 'D');
  const preferida = (x, y) => (estilo === 'linhas' ? (x < meio ? 'L' : x > meio ? 'R' : y < centroY ? 'U' : 'D') : estilo === 'roda' ? { L: 'U', U: 'R', R: 'D', D: 'L' }[lado(x, y)] : lado(x, y));
  // (na diagonal só a cabeça e a cauda têm de estar dentro da figura)
  const cabe = (c) => c.every((p, i) => dentro(p) && (forma[p[1]][p[0]] === '#' || (c.length === 4 && (i === 1 || i === 2))) && !ocup.has(k(p)));
  const fora = (x, y) => forma[y]?.[x] !== '#';
  const cruza = (a, b) => { const c = new Set(celulas(b).map(k)); return caminho(a).some((p) => c.has(k(p))); };
  const juntos = (a, b) => { const c = new Set(celulas(b).map(k)); return celulas(a).some((p) => c.has(k(p))); };
  // garagens: uma na coluna do meio, ou duas em espelho; não se sabe o que lá está
  const garagens = [], querG = grau >= 25 && n % 3 !== 0 ? (grau >= 90 && n % 2 === 1 ? 2 : 1) : 0;
  const reservas = () => { reservado.clear(); garagens.filter((g) => !g.cheia).forEach((g) => g.reserva.forEach((p) => reservado.add(p))); };
  const casaDe = (v) => { const [dx, dy] = DIRS[v.dir]; return [v.x - 2 * dx, v.y - 2 * dy]; };
  const serveGaragem = (v) => { const casa = casaDe(v), c = [...celulas(v), casa]; return cabe(c) && !c.some((p) => reservado.has(k(p))) && caminho(v).length >= 2 && !caminho(v).some((p) => ocup.has(k(p))); };
  const poeGaragem = (v, dentroDela) => {
    [...celulas(v), casaDe(v)].forEach((p) => ocup.add(k(p)));
    const g = { casa: casaDe(v), dir: v.dir, molde: v, escondidos: dentroDela, reserva: caminho(v).map(k), cheia: false };
    g.ids = [junta({ ...v, garagem: dentroDela, casa: garagens.length }).id];
    garagens.push(g); reservas();
  };
  for (let t = 0; t < 900 && garagens.length < querG; t++) {
    const x = querG === 1 ? meio : Math.floor(r() * meio), y = Math.floor(r() * LINS);
    const v = { x, y, dir: querG === 1 ? um(['U', 'D']) : um(['U', 'R', 'D', 'L']), len: 2 };
    if (!serveGaragem(v)) continue;
    const dentroDela = 2 + Math.floor(r() * (grau < 60 ? 2 : 4));
    if (querG === 1) { poeGaragem(v, dentroDela); continue; }
    const m = gemeo(v), cm = [...celulas(m), casaDe(m)], cv = new Set([...celulas(v), casaDe(v)].map(k));
    if (cm.some((p) => cv.has(k(p))) || caminho(v).some((p) => cm.some((q) => k(q) === k(p)))) continue;
    poeGaragem(v, dentroDela);
    if (serveGaragem(m)) poeGaragem(m, dentroDela);
  }
  const livreNovo = (v) => cabe(celulas(v)) && !celulas(v).some((p) => reservado.has(k(p))) && !caminho(v).some((p) => ocup.has(k(p)));
  const ocupar = (v) => celulas(v).forEach((p) => ocup.add(k(p)));
  for (let t = 0; t < 9000 && (veiculos.length < quantos || garagens.some((g) => !g.cheia)); t++) {
    const gi = garagens.findIndex((g, i) => !g.cheia && (veiculos.length >= 8 + i * 4 || t > 4000 + i * 500));
    if (gi >= 0) {
      const g = garagens[gi];
      for (let i = g.escondidos - 1; i >= 0; i--) g.ids.unshift(junta({ ...g.molde, garagem: i, casa: gi }).id);
      g.cheia = true; reservas(); continue;
    }
    if (veiculos.length >= quantos) continue;
    const x = Math.floor(r() * (estilo === 'roda' ? COLS : meio + 1)), y = Math.floor(r() * LINS);
    const dir = t < 6000 && r() < .9 ? preferida(x, y) : um(['U', 'R', 'D', 'L']);
    let v = { x, y, dir, len: n > 2 && r() < .3 ? 3 : 2 };
    // nos cantos da figura o veículo fica na diagonal, a apontar para fora
    const sx = x < meio ? -1 : 1, sy = y < centroY ? -1 : 1;
    if (n >= 3 && estilo !== 'linhas' && x !== meio && fora(x + sx, y) && fora(x, y + sy) && r() < .9) v = { x, y, len: 2, dir: sx < 0 ? (sy < 0 ? 'Q' : 'Z') : sy < 0 ? 'E' : 'C' };
    if (!livreNovo(v)) continue;
    const m = gemeo(v), sozinho = estilo !== 'roda' && x === meio && (v.dir === 'U' || v.dir === 'D');
    if (!sozinho && (juntos(v, m) || cruza(v, m) || !livreNovo(m))) continue;
    ocupar(v); junta(v);
    if (!sozinho && !caminho(m).some((p) => ocup.has(k(p)))) { ocupar(m); junta(m); const w = veiculos[veiculos.length - 1]; if (LOT[v.tipo] !== LOT[w.tipo] && ['carro', 'carrinha', 'autocarro'].includes(v.tipo)) { w.tipo = v.tipo; w.lot = v.lot; } }
  }
  const ordem = veiculos.map((v) => v.id).reverse(), semGaragem = (v) => v.garagem === undefined;
  // carrinhas ligadas: duas encostadas que saem uma a seguir à outra
  if (grau >= 150) {
    let ligadas = 0;
    for (let i = 0; i + 1 < ordem.length && ligadas < (grau >= 220 ? 2 : 1); i++) {
      const a = veiculos[ordem[i]], b = veiculos[ordem[i + 1]];
      if (!semGaragem(a) || !semGaragem(b) || a.par !== undefined || b.par !== undefined) continue;
      if (!celulas(a).some(([x, y]) => celulas(b).some(([u, w]) => Math.abs(x - u) + Math.abs(y - w) === 1))) continue;
      a.par = b.id; b.par = a.id; ligadas++; i++;
    }
  }
  // cadeados: a carrinha só sai depois da que leva a chave
  if (grau >= 125) {
    let feitos = 0;
    for (let t = 0; t < 60 && feitos < (grau >= 170 ? 2 : 1); t++) {
      const j = 3 + Math.floor(r() * Math.max(1, ordem.length - 3)), i = Math.floor(r() * (j - 1));
      const a = veiculos[ordem[j]], b = veiculos[ordem[i]];
      if (!a || !b || [a, b].some((v) => !semGaragem(v) || v.par !== undefined || v.chave !== undefined || v.abre !== undefined)) continue;
      a.chave = b.id; b.abre = a.id; a.cadeado = b.cadeado = feitos++;
    }
  }
  // a fila nasce de uma solução: com poucos veículos parados de cada vez
  const fila = [], parados = [];
  let i = 0;
  while (i < ordem.length || parados.length) {
    while (i < ordem.length) {
      const v = veiculos[ordem[i]], juntos = v.par === undefined ? [v] : [v, veiculos[v.par]];
      if (parados.length + juntos.length > Math.max(abertos, juntos.length)) break;
      juntos.forEach((o) => parados.push({ cor: o.cor, falta: o.lot })); i += juntos.length;
    }
    const p = um(parados), grupo = Math.min(p.falta, 2 + Math.floor(r() * 5));
    for (let g = 0; g < grupo; g++) fila.push(p.cor);
    p.falta -= grupo;
    if (!p.falta) parados.splice(parados.indexOf(p), 1);
  }
  // surpresas visuais
  if (grau >= 50) veiculos.forEach((v) => { const tapado = caminho(v).some((c) => veiculos.some((o) => o !== v && celulas(o).some((d) => k(d) === k(c)))); if (tapado && v.abre === undefined && v.par === undefined && r() < .28) v.misterio = true; });
  const oculto = fila.map((_, j) => grau >= 75 && j > 10 && r() < .16);
  return { veiculos, fila, ordem, garagens: garagens.map(({ casa, dir, ids }) => ({ casa, dir, ids })), oculto, forma: f };
}

// ---------- som ----------
function ctxAudio() { audio ??= new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function tom(freq, dur = .09, quando = 0, tipo = 'triangle', vol = .08, fim = 0) {
  if (!som) return;
  try {
    const c = ctxAudio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quando;
    o.type = tipo; o.frequency.setValueAtTime(freq, t); if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
// os telemóveis só deixam o som começar depois de um toque completo
addEventListener('pointerup', () => { if (som) try { ctxAudio().resume(); } catch {} });
const motor = () => { tom(55, .35, 0, 'sawtooth', .09, 130); tom(90, .7, .3, 'sawtooth', .05, 190); };
let vibra = (() => { try { return localStorage.getItem('jogatana.carrinha-vibrar') !== 'false'; } catch { return true; } })();
const vibrar = (p) => { if (vibra) try { navigator.vibrate?.(p); } catch {} };
const buzina = () => { vibrar(60); tom(415, .16, 0, 'square', .05); tom(330, .16, 0, 'square', .05); };

const lerMusica = () => { try { return localStorage.getItem('jogatana.carrinha-musica') !== 'false'; } catch { return true; } };
let musica = lerMusica(), batida = 0, proxima = 0, saidaMusica = null;
setInterval(() => {
  if (!som || !musica || document.hidden || audio?.state !== 'running') return;
  saidaMusica ??= audio.destination;
  if (proxima < audio.currentTime) proxima = audio.currentTime + .05;
  while (proxima < audio.currentTime + .4) proxima += window.MUSICA.colcheia(audio, saidaMusica, Math.max(0, temaFeito), batida++ % 128, proxima);
}, 100);

// ---------- cena ----------
const jogo = $('#jogo');
const render = new THREE.WebGLRenderer({ antialias: true, alpha: true });
render.setPixelRatio(Math.min(devicePixelRatio, 1.6));
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; render.shadowMap.autoUpdate = false;
render.outputEncoding = THREE.sRGBEncoding;
render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = .82;
jogo.prepend(render.domElement);
const foto = jogo.insertBefore(document.createElement('canvas'), render.domElement); foto.id = 'fundoC';
let ratio = Math.min(devicePixelRatio, 1.6), sujo = true, fundoVelho = true;
const cena = new THREE.Scene();
const cenaFundo = new THREE.Scene();
cenaFundo.background = new THREE.Color('#9ed8a0').convertSRGBToLinear();
const camara = new THREE.PerspectiveCamera(28, 1, 1, 200);
const cor = (h) => new THREE.Color(h).convertSRGBToLinear();
const mat = (h, extra = {}) => new THREE.MeshStandardMaterial({ color: cor(h), roughness: .85, metalness: 0, envMapIntensity: .35, ...extra });

// reflexos para a pintura e os vidros parecerem a sério
{
  const e = new THREE.Scene(); e.background = new THREE.Color(.32, .45, .68);
  const painelLuz = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  painelLuz(16, 4, 0, 12, -8, 4); painelLuz(3, 18, -6, 11, 0, 2.6); painelLuz(40, 3, 0, .5, -18, 1.4); painelLuz(5, 12, -12, 5, 3, 2); painelLuz(5, 12, 12, 4, 6, 1.2); painelLuz(30, 30, 0, -10, 0, .15);
  const g = new THREE.PMREMGenerator(render); cena.environment = g.fromScene(e, .04).texture; cenaFundo.environment = cena.environment; g.dispose();
}
let luzFundo;
const luzes = (onde, sombras) => {
  const ceu = new THREE.HemisphereLight(cor('#cfe6ff'), cor('#5d6b48'), .28); onde.add(ceu);
  const sol = new THREE.DirectionalLight(cor('#ffe9c2'), 1.35); sol.position.set(-6, 14, 5); onde.add(sol);
  if (!sombras) return;
  luzFundo = { ceu, sol };
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 15, bottom: -11, near: 1, far: 40 }); sol.shadow.bias = -.0004; sol.shadow.radius = 3;
};
luzes(cena, false); luzes(cenaFundo, true);

function malha(geo, m, x = 0, y = 0, z = 0, pai = cena, sombra = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; pai.add(o); return o; }
const caixa = (w, h, d, m, x, y, z, pai, s) => malha(new THREE.BoxGeometry(w, h, d), m, x, y, z, pai, s);
function textura(w, h, pintar, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
const granulado = (base, claro, n) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < .5 ? claro : '#00000030'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };

// posições no mundo (1 unidade = 1 casa)
const gx = (c) => (c - (COLS - 1) / 2) * CEL, gz = (l) => (l - (LINS - 1) / 2) * CEL;
const RUA_X = 3.55, RUA_CIMA = -4.45, RUA_BAIXO = 4.45, Z_LUGAR = -6.25, Z_SAIDA = -7.85, LX = (i) => (i - 3) * .96, MAX_LUGARES = 7;

// ---------- formas orgânicas ----------
function arredondada(w, h, raio, x = 0, y = 0, f = new THREE.Shape()) {
  const r = Math.min(raio, w / 2, h / 2), a = x - w / 2, b = y - h / 2, c = x + w / 2, d = y + h / 2;
  f.moveTo(a + r, b); f.lineTo(c - r, b); f.quadraticCurveTo(c, b, c, b + r); f.lineTo(c, d - r); f.quadraticCurveTo(c, d, c - r, d);
  f.lineTo(a + r, d); f.quadraticCurveTo(a, d, a, d - r); f.lineTo(a, b + r); f.quadraticCurveTo(a, b, a + r, b);
  return f;
}
// bloco deitado de cantos redondos (largura x, altura y, comprimento z)
function almofada(w, h, d, raio, bisel = .02, buraco = 0) {
  const f = arredondada(w - 2 * bisel, d - 2 * bisel, raio);
  if (buraco) f.holes.push(arredondada(w - 2 * buraco, d - 2 * buraco, Math.max(.01, raio - buraco), 0, 0, new THREE.Path()));
  const g = new THREE.ExtrudeGeometry(f, { depth: Math.max(.001, h - 2 * bisel), bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, bisel, 0);
  return g;
}
function bolha(raio, rugas, semente) {
  const g = new THREE.SphereGeometry(raio, 18, 12), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = 1 + rugas * (Math.sin(v.x * 5 + semente) * Math.sin(v.y * 6 + semente * 2) + Math.sin(v.z * 7 + semente * 3) * Math.sin(v.x * 4 + v.y * 3));
    p.setXYZ(i, v.x * raio * k, v.y * raio * k, v.z * raio * k);
  }
  g.computeVertexNormals();
  return g;
}
const tubo = (pts, r, m, fechado = false, seg = 120) => malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), fechado, 'centripetal'), Math.ceil(seg * .5), r, 6, fechado), m);

// caminho sinuoso da fila: a frente está junto à estrada
// uma fila só, que se lê: à frente está quem entra a seguir
const FILA_PTS = [[3.3, -8.75], [1.4, -8.75], [-1.2, -8.75], [-2.15, -8.85], [-2.5, -9.4], [-2.1, -9.92], [-1.1, -10], [-.5, -10.05], [-.05, -10.35], [0, -10.95]];
const FILA = new THREE.CatmullRomCurve3(FILA_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const FILA_C = FILA.getLength();

function arredondadaPts(w, h, r, y) { return arredondada(w, h, r).getSpacedPoints(60).slice(0, -1).map((p) => [p.x, y, p.y]); }
const texFolha = textura(64, 64, (g) => {
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(62, 22, 32, 62); g.quadraticCurveTo(2, 22, 32, 2); g.fill();
  g.strokeStyle = '#b9b9b9'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 60); for (let y = 16; y < 48; y += 10) { g.moveTo(32, y + 8); g.lineTo(46, y); g.moveTo(32, y + 8); g.lineTo(18, y); } g.stroke();
});
const folhagem = [], FOLHAS = ['#2f7d32', '#46a03a', '#6cbb3c', '#94cf4a', '#57ad45'];
let semeada = 7; const acaso = () => (semeada = (semeada * 16807) % 2147483647) / 2147483647;
// uma copa feita de muitas folhas, mais claras em cima
function copaDeFolhas(x, y, z, r, n, tam) {
  for (let i = 0; i < n * .45; i++) {
    const u = acaso() * 2 - 1, a = acaso() * Math.PI * 2, q = Math.sqrt(1 - u * u), d = r * (.82 + acaso() * .3);
    const nivel = Math.max(0, Math.min(4, Math.floor((u + 1) * 2 + acaso() * 1.6 - .5))); const paleta = TEMAS[temaFeito]?.folhas ?? FOLHAS;
    folhagem.push([x + q * Math.cos(a) * d, y + u * d, z + q * Math.sin(a) * d, tam * 1.45 * (.7 + acaso() * .6), acaso() * 6, acaso() * 6, paleta[nivel]]);
  }
}
function plantarFolhas(soFolhas = true) { plantar(soFolhas); }
function plantar(soFolhas = false) {
  const m = new THREE.MeshStandardMaterial({ map: texFolha, alphaTest: .5, side: THREE.DoubleSide, roughness: .6, envMapIntensity: .35 });
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, folhagem.length), o = new THREE.Object3D();
  folhagem.forEach(([x, y, z, t, a, b, c], i) => { o.position.set(x, y, z); o.rotation.set(a, b, a * b); o.scale.setScalar(t); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, cor(c)); });
  inst.castShadow = inst.receiveShadow = true; cena.add(inst);
  if (soFolhas) return;
  // tufos de relva, só onde há relva
  const lamina = new THREE.ConeGeometry(.018, .16, 3); lamina.translate(0, .07, 0);
  const sitios = [[-7, -4.75, -6.9, 8], [4.75, 7, -6.9, 8], [-4.6, 4.6, 5.35, 8], [-7, -4.6, -13, -8.55], [4.6, 7, -13, -8.55], [-4.6, 4.6, -13, -12.45]];
  const relva = new THREE.InstancedMesh(lamina, mat('#ffffff', { roughness: .7 }), 1500);
  for (let i = 0; i < 1500; i++) {
    const [x0, x1, z0, z1] = sitios[i % sitios.length], x = x0 + acaso() * (x1 - x0), z = z0 + acaso() * (z1 - z0);
    o.position.set(x, -.08, z); o.rotation.set((acaso() - .5) * .7, acaso() * 6, (acaso() - .5) * .7); o.scale.setScalar(.8 + acaso() * 1.3); o.updateMatrix(); relva.setMatrixAt(i, o.matrix); relva.setColorAt(i, cor(FOLHAS[1 + (acaso() * 4 | 0)]));
  }
  relva.receiveShadow = true; cena.add(relva);
}
const texNodoa = textura(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const MAT_NODOA = new THREE.MeshBasicMaterial({ map: texNodoa, transparent: true, depthWrite: false });
function nodoa(x, z, w, d = w, y = -.055) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT_NODOA); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); cena.add(o); }
// relevo a partir de um desenho em tons de cinzento
const relevo = (w, h, pintar, rep) => { const t = textura(w, h, pintar, rep); t.encoding = THREE.LinearEncoding; return t; };
const chaveMat = (m) => [m.type, m.color?.getHex(), m.roughness, m.metalness, m.map?.uuid, m.bumpMap?.uuid, m.emissive?.getHex(), m.envMapIntensity, m.transparent, m.opacity, m.side].join();
// junta todas as peças paradas de "raiz" que usam o mesmo material
function compactar(raiz, sombras, fora = [], unico = null) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert(), grupos = new Map(), velhas = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const visita = (o) => {
    if (fora.includes(o)) return;
    o.children.forEach(visita);
    if (!o.isMesh || o.isInstancedMesh) return;
    velhas.push(o);
    const m4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), espelho = m4.determinant() < 0; nm.getNormalMatrix(m4);
    const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    const total = idx ? idx.count : pos.count, partes = Array.isArray(o.material) ? g.groups.map((p) => [o.material[p.materialIndex], p.start, p.count]) : [[o.material, 0, total]];
    for (const [mat_, ini, num] of partes) {
      const k = unico ? 'u' : chaveMat(mat_), c = mat_.color;
      let d = grupos.get(k); if (!d) grupos.set(k, (d = { m: unico ?? mat_, pos: [], nor: [], uv: [], col: [] }));
      for (let t = ini; t < ini + num; t += 3) for (const q of espelho ? [0, 2, 1] : [0, 1, 2]) {
        const i = idx ? idx.getX(t + q) : t + q;
        v.fromBufferAttribute(pos, i).applyMatrix4(m4); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        d.pos.push(v.x, v.y, v.z); d.nor.push(n.x, n.y, n.z); d.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); if (unico) d.col.push(c.r, c.g, c.b);
      }
    }
  };
  [...raiz.children].forEach(visita);
  velhas.forEach((o) => o.parent.remove(o));
  for (const d of grupos.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); if (unico) g.setAttribute('color', new THREE.Float32BufferAttribute(d.col, 3));
    const o = new THREE.Mesh(g, d.m); o.castShadow = o.receiveShadow = sombras; raiz.add(o);
  }
}
const TEMAS = [
  { nome: 'Vila', chao: ['#86c95c', '#bdea8d'], tufos: true },
  { nome: 'Praia', chao: ['#efd08a', '#fbe7b5'], tufos: false },
  { nome: 'Neve', chao: ['#eef4fb', '#ffffff'], tufos: false },
  { nome: 'Noite', chao: ['#4a5478', '#5c678c'], tufos: false, noite: true },
  { nome: 'Deserto', chao: ['#dd9f55', '#f0c480'], tufos: false, sol: '#ffd79a' },
  { nome: 'Montanha', chao: ['#57915a', '#83bd70'], tufos: true },
  { nome: 'Outono', chao: ['#c9a04a', '#e3c072'], tufos: true, sol: '#ffd9a0', folhas: ['#b8431f', '#d9601f', '#ee8a1d', '#f7b32b', '#d9741f'] },
  { nome: 'Cerejeiras', chao: ['#8fcf73', '#c2eba4'], tufos: true, folhas: ['#e86f9e', '#f58bb4', '#ffa9c9', '#ffd0e0', '#f79ac0'] },
  { nome: 'Doces', chao: ['#f7a8c8', '#ffd3e4'], tufos: false, extra: 'doces' },
  { nome: 'Lua', chao: ['#7d8096', '#a2a6bd'], tufos: false, noite: true, extra: 'lua' },
];
function estacao(tema) {
  const praia = tema.nome === 'Praia', neve = tema.nome === 'Neve', noite = !!tema.noite, deserto = tema.nome === 'Deserto', monte_ = tema.nome === 'Montanha', z = -11.65;
  const parede = mat(praia ? '#d99a5b' : neve ? '#b5523b' : noite ? '#8f9ac4' : deserto ? '#e2a96a' : monte_ ? '#a9a49a' : '#fff3da'), barra = noite ? mat('#35d6ff', { emissive: cor('#1fb8e8'), emissiveIntensity: 1 }) : mat(praia ? '#1673e6' : neve ? '#f4f8ff' : deserto ? '#1f9a8a' : monte_ ? '#5b3a26' : '#2f6fb3', { roughness: .35 });
  const telha = mat(praia ? '#e8b04b' : neve ? '#ffffff' : noite ? '#3b3f66' : deserto ? '#b8673a' : monte_ ? '#3f5f4a' : '#c8502f', { roughness: .6 }), escuro = new THREE.MeshBasicMaterial({ color: 0x14151d });
  malha(almofada(4.3, 1.5, 1.1, .18, .05), parede, 0, 0, z); nodoa(0, z + .7, 4.8, 1);
  for (const x of [-1.72, 1.72]) { malha(almofada(.95, 1.9, 1.25, .2, .05), parede, x, 0, z); malha(new THREE.ConeGeometry(.74, .62, 4), telha, x, 2.2, z).rotation.y = Math.PI / 4; }
  malha(almofada(2.6, .22, 1.3, .1, .05), telha, 0, 1.5, z);
  // porta grande em arco, às escuras: é daqui que saem
  const vao = new THREE.Shape(); vao.moveTo(-.68, 0); vao.lineTo(-.68, .55); vao.absarc(0, .55, .68, Math.PI, 0, true); vao.lineTo(.68, 0);
  const porta = new THREE.Mesh(new THREE.ShapeGeometry(vao), escuro); porta.position.set(0, 0, z + .565); cena.add(porta);
  const aro = malha(new THREE.TorusGeometry(.68, .09, 10, 28, Math.PI), barra, 0, .55, z + .57); aro.scale.z = 1.3;
  for (const x of [-.68, .68]) caixa(.18, .55, .2, barra, x, .275, z + .57);
  for (const x of [-1.72, 1.72]) { for (const y of [.55, 1.2]) { malha(new THREE.CircleGeometry(.2, 18), mat('#ffffff'), x, y, z + .63, cena, false); malha(new THREE.CircleGeometry(.14, 18), mat('#2a5d8f', { roughness: .15, metalness: .5 }), x, y, z + .64, cena, false); } }
  const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .42), new THREE.MeshBasicMaterial({ toneMapped: false, map: textura(384, 84, (g) => { g.fillStyle = '#1c2147'; g.fillRect(0, 0, 384, 84); g.strokeStyle = '#ffc531'; g.lineWidth = 6; g.strokeRect(5, 5, 374, 74); g.fillStyle = '#fff'; g.font = '900 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESTAÇÃO', 192, 45, 350); }) }));
  letreiro.position.set(0, 1.52, z + .72); cena.add(letreiro);
  // frontão com relógio, telhado de duas águas, janelas com portadas, toldos e bandeiras
  const frente = new THREE.Shape(); frente.moveTo(-.92, 0); frente.lineTo(0, .7); frente.lineTo(.92, 0);
  malha(new THREE.ExtrudeGeometry(frente, { depth: .7, bevelEnabled: false }), parede, 0, 1.7, z - .2);
  for (const l of [-1, 1]) { const agua = malha(almofada(1.24, .09, .92, .03, .015), telha, l * .48, 2.02, z + .15); agua.rotation.z = -l * .655; }
  malha(new THREE.CircleGeometry(.23, 24), barra, 0, 2.0, z + .515, cena, false); malha(new THREE.CircleGeometry(.18, 24), mat('#ffffff'), 0, 2.0, z + .525, cena, false);
  caixa(.024, .13, .01, mat('#1c2147'), 0, 2.055, z + .535, cena, false); caixa(.1, .024, .01, mat('#1c2147'), .038, 2.0, z + .535, cena, false);
  const lona = mat(neve ? '#2f6fb3' : '#e8383c', { roughness: .6 }), lonaB = mat('#ffffff', { roughness: .6 }), portada = mat('#2f8f6a', { roughness: .6 }), luzJ = noite ? mat('#ffe08a', { emissive: cor('#ffc94a'), emissiveIntensity: .9 }) : mat('#9ed4f5', { roughness: .15, metalness: .4 });
  for (const x of [-1.72, 1.72]) {
    malha(new THREE.PlaneGeometry(.52, .46), mat('#ffffff'), x, .55, z + .652, cena, false); malha(new THREE.PlaneGeometry(.44, .38), luzJ, x, .55, z + .657, cena, false);
    caixa(.025, .38, .012, lonaB, x, .55, z + .664, cena, false); caixa(.44, .025, .012, lonaB, x, .55, z + .664, cena, false);
    for (const l of [-1, 1]) caixa(.13, .46, .03, portada, x + l * .34, .55, z + .655, cena, false);
    for (let i = 0; i < 6; i++) { const t = caixa(.13, .035, .34, i % 2 ? lonaB : lona, x - .325 + i * .13, .9, z + .76, cena); t.rotation.x = .5; }
    malha(new THREE.CylinderGeometry(.014, .014, .42, 6), mat('#c8ced8', { metalness: .7, roughness: .3 }), x, 2.68, z);
    caixa(.28, .17, .012, x < 0 ? lona : barra, x + .15, 2.8, z, cena, false);
  }
  if (neve) for (let i = 0; i < 9; i++) malha(bolha(.16, .15, i), mat('#ffffff'), -1.2 + i * .3, 1.72, z + .5).scale.y = .6;
}
const relvas = new Map();
const relvaParque = (tema) => relvas.get(tema.nome) ?? relvas.set(tema.nome, mat('#ffffff', { map: textura(256, 256, granulado(tema.chao[0], tema.chao[1], 1500), [.45, .45]) })).get(tema.nome);
let parque = null, matParque = null;
// o chão do parque é diferente em cada cenário
const pisos = new Map();
function pisoDe(nome) {
  if (pisos.has(nome)) return pisos.get(nome);
  let k = 31; const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const pintar = (g) => {
    const fundo = (c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); };
    const grao = (claro, escuro, n = 900) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? claro : escuro; g.fillRect(r() * 254, r() * 254, 2, 2); } };
    const pedras = (junta, tom, lado, solto) => { fundo(junta); const p = 256 / lado; for (let y = 0; y < lado; y++) for (let x = -1; x <= lado; x++) { g.fillStyle = tom(r()); const px = (x + (y % 2) * .5) * p + 2, py = y * p + 2, w = p - 4 - r() * solto, h = p - 4 - r() * solto, q = p * .28; g.beginPath(); g.moveTo(px + q, py); g.arcTo(px + w, py, px + w, py + h, q); g.arcTo(px + w, py + h, px, py + h, q); g.arcTo(px, py + h, px, py, q); g.arcTo(px, py, px + w, py, q); g.fill(); } };
    if (nome === 'Praia') { fundo('#b98a52'); for (let y = 0; y < 256; y += 32) { g.fillStyle = `hsl(32,52%,${66 + r() * 8}%)`; g.fillRect(0, y + 2, 256, 29); const x = r() * 220; g.fillStyle = '#a8793f'; g.fillRect(x, y, 3, 32); for (const d of [-8, 9]) { g.beginPath(); g.arc(x + d, y + 16, 2.2, 0, 7); g.fill(); } g.strokeStyle = '#0000001c'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); const yy = y + 8 + i * 8; g.moveTo(0, yy); g.bezierCurveTo(80, yy - 4, 170, yy + 4, 256, yy); g.stroke(); } } }
    else if (nome === 'Neve') { fundo('#dfe8f4'); grao('#ffffff', '#c3d1e8', 1800); g.strokeStyle = '#b9c9e366'; g.lineWidth = 9; g.setLineDash([10, 7]); for (const x of [58, 92, 180, 214]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } }
    else if (nome === 'Deserto') { fundo('#e3b97e'); grao('#f2d3a0', '#c8975c', 1500); g.strokeStyle = '#a8763f88'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x += r() * 40 - 20, y += r() * 40 - 20); g.stroke(); } }
    else if (nome === 'Doces') { fundo('#f6d7a8'); g.strokeStyle = '#d9a86a'; g.lineWidth = 7; for (let i = 0; i <= 256; i += 43) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = ['#ff5d8f', '#35c3f0', '#ffd23f', '#8b5cf6'][i % 4]; g.save(); g.translate(r() * 250, r() * 250); g.rotate(r() * 3); g.fillRect(0, 0, 9, 3); g.restore(); } }
    else if (nome === 'Lua') { fundo('#8f93ab'); grao('#a9adc4', '#73778f', 1600); for (let i = 0; i < 11; i++) { const x = r() * 256, y = r() * 256, t = 6 + r() * 16; g.fillStyle = '#70748c'; g.beginPath(); g.arc(x, y, t, 0, 7); g.fill(); g.fillStyle = '#9da1b9'; g.beginPath(); g.arc(x, y + 3, t * .78, 0, 7); g.fill(); } }
    else if (nome === 'Outono') { pedras('#b98a68', (a) => `hsl(20,38%,${66 + a * 8}%)`, 6, 2); for (let i = 0; i < 26; i++) { g.fillStyle = ['#d9601f', '#f7b32b', '#b8431f'][i % 3]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 7, 3.5, r() * 3, 0, 7); g.fill(); } }
    else if (nome === 'Cerejeiras') { pedras('#b9a9b4', (a) => `hsl(330,18%,${78 + a * 10}%)`, 5, 4); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#ff9ec4' : '#ffc3da'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 5, 3, r() * 3, 0, 7); g.fill(); } }
    else if (nome === 'Montanha') pedras('#6f7a70', (a) => `hsl(90,${6 + a * 6}%,${58 + a * 16}%)`, 4, 12);
    else if (nome === 'Noite') pedras('#59618f', (a) => `hsl(228,24%,${60 + a * 6}%)`, 6, 3);
    else pedras('#8f8b86', (a) => `hsl(38,${10 + a * 10}%,${68 + a * 13}%)`, 8, 4);
  };
  const m = mat('#ffffff', { map: textura(256, 256, pintar, [.62, .62]), roughness: .85 });
  pisos.set(nome, m); return m;
}
function desenharParque() {
  const forma = FORMAS[S.nivelDados.forma], tema = TEMAS[temaFeito];
  if (parque) { cenaFundo.remove(parque); parque.traverse((o) => o.geometry?.dispose()); }
  matParque ??= { borda: mat('#f6f1e6', { roughness: .55 }), piso: mat('#9ba4bd', { roughness: .8 }), risco: mat('#d9deea', { roughness: .7 }),
    verde: mat('#3f9e47'), verde2: mat('#6cc456'), tronco: mat('#8a5a38'), pedra: mat('#a3a7b0'), neve: mat('#ffffff'), pinho: mat('#2d7550'), cacto: mat('#3f9150'), areia: mat('#b9a58c'), vermelho: mat('#e8383c'), azul: mat('#1673e6'), flores: ['#ff5d8f', '#ffd23f', '#ffffff', '#c77dff'].map((c) => mat(c)) };
  const M = { ...matParque, piso: pisoDe(tema.nome) }, havia = new Set(cena.children), tem = (x, y) => forma[y]?.[x] === '#';
  let k = 17 + S.semente; const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const bloco = (x, z, w, d, m, y, h, raio) => malha(almofada(w, h, d, raio, .012), m, x, y, z, cena, false);
  // primeiro o lancil, um pouco maior, depois o piso por cima: fica o contorno da forma
  const passos = (tam, m, y, h, raio) => { const c = CEL, meio = c / 2; for (let y0 = 0; y0 < LINS; y0++) for (let x = 0; x < COLS; x++) if (tem(x, y0)) {
    bloco(gx(x), gz(y0), tam * c, tam * c, m, y, h, raio * c);
    if (tem(x + 1, y0)) bloco(gx(x) + meio, gz(y0), meio, tam * c, m, y, h, .01);
    if (tem(x, y0 + 1)) bloco(gx(x), gz(y0) + meio, tam * c, meio, m, y, h, .01);
    if (tem(x + 1, y0) && tem(x, y0 + 1) && tem(x + 1, y0 + 1)) bloco(gx(x) + meio, gz(y0) + meio, meio, meio, m, y, h, .01);
  } };
  passos(1.16, M.borda, -.02, .045, .2); passos(1.0, M.piso, -.012, .05, .12);
  // espaços vazios: decoração alta só onde nenhuma carrinha passa
  const passam = new Set(); S.nivelDados.veiculos.forEach((v) => caminho(v).forEach((c) => passam.add(String(c))));
  const folhas = TEMAS[temaFeito].folhas; M.verde.color.copy(cor(folhas?.[1] ?? '#3f9e47')); M.verde2.color.copy(cor(folhas?.[2] ?? '#6cc456'));
  const bola = (m, rr, x, y, z, sy = 1) => { const o = malha(new THREE.SphereGeometry(rr, 12, 9), m, x, y, z); o.scale.y = sy; return o; };
  const cone = (m, a, h, x, y, z) => malha(new THREE.ConeGeometry(a, h, 10), m, x, y, z);
  const cil = (m, a, h, x, y, z) => malha(new THREE.CylinderGeometry(a, a * 1.15, h, 8), m, x, y, z);
  const nome = tema.nome;
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) {
    if (tem(x, y)) continue;
    const X = gx(x), Z = gz(y), alto = !passam.has(String([x, y])), j = () => (r() - .5) * .3, antesD = new Set(cena.children);
    if (alto) {
      const qual = (x * 2 + y + S.semente) % 4, cx = X + j(), cz = Z + j(), tam = .85 + r() * .3;
      const pinheiro = (nevado) => { cil(M.tronco, .05, .16, cx, .06, cz); [[.3, .34, .28], [.22, .3, .5], [.14, .26, .7]].forEach(([a, h, yy]) => { cone(M.pinho, a * tam, h, cx, yy, cz); if (nevado) cone(M.neve, a * tam * .55, h * .5, cx, yy + h * .27, cz); }); };
      const rochas = () => { bola(M.pedra, .2 * tam, cx, .08, cz, .7); bola(M.pedra, .12, cx + .24, .05, cz + .12, .7); bola(M.pedra, .08, cx - .2, .04, cz + .2, .7); };
      const arvore = () => { cil(M.tronco, .06, .26, cx, .12, cz); bola(M.verde, .27 * tam, cx, .42, cz); bola(M.verde2, .18, cx + .16, .36, cz + .08); bola(M.verde2, .15, cx - .12, .55, cz + .06); };
      const arbustos = () => { bola(M.verde, .17, cx - .1, .11, cz, .8); bola(M.verde2, .14, cx + .14, .09, cz + .08, .8); bola(M.verde, .11, cx + .05, .07, cz - .18, .8); for (let p = 0; p < 6; p++) bola(M.flores[p % 4], .03, cx - .2 + r() * .4, .24, cz - .1 + r() * .2); };
      const cacto = () => { cil(M.cacto, .09 * tam, .55, cx, .27, cz); bola(M.cacto, .09 * tam, cx, .55, cz); for (const d of [-1, 1]) { const sobe = d > 0 ? .08 : 0; cil(M.cacto, .05, .22, cx + d * .18, .34 + sobe, cz); bola(M.cacto, .05, cx + d * .18, .45 + sobe, cz); cil(M.cacto, .05, .16, cx + d * .1, .24 + sobe, cz).rotation.z = Math.PI / 2; } };
      const guardaSol = () => { cil(M.neve, .02, .55, cx, .27, cz); const c2 = r() < .5 ? M.vermelho : M.azul; for (let i = 0; i < 8; i++) malha(new THREE.ConeGeometry(.36, .16, 3, 1, false, i * .785, .785), i % 2 ? c2 : M.neve, cx, .58, cz); malha(new THREE.BoxGeometry(.18, .02, .4), M.azul, cx + .26, .02, cz + .08); };
      const palmeira = () => { for (let i = 0; i < 4; i++) cil(M.tronco, .055, .16, cx + i * i * .012, .08 + i * .15, cz); const folha = new THREE.ConeGeometry(.09, .5, 5); folha.translate(0, .25, 0); for (let i = 0; i < 7; i++) { const f = malha(folha, i % 2 ? M.verde : M.verde2, cx + .1, .66, cz); f.rotation.set(0, i * .9, 1.8, 'YXZ'); f.scale.z = .3; } };
      const castelo = () => { malha(new THREE.BoxGeometry(.4, .16, .4), M.areia, cx, .08, cz); for (const [dx, dz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18], [0, 0]]) { cil(M.areia, .07, dx ? .24 : .36, cx + dx, dx ? .12 : .18, cz + dz); cone(M.areia, .1, .12, cx + dx, dx ? .3 : .42, cz + dz); } };
      const bolaPraia = () => { bola(M.neve, .17, cx, .17, cz); bola(M.vermelho, .11, cx - .09, .22, cz + .05); bola(M.azul, .11, cx + .09, .2, cz + .06); };
      const boneco = () => { bola(M.neve, .2, cx, .17, cz); bola(M.neve, .14, cx, .43, cz); bola(M.neve, .1, cx, .62, cz); cone(M.vermelho, .03, .13, cx, .62, cz + .13).rotation.x = Math.PI / 2; cil(M.azul, .08, .1, cx, .74, cz); };
      const monte = () => { bola(M.neve, .3, cx, .02, cz, .55); bola(M.neve, .2, cx + .2, .02, cz + .12, .55); };
      const chupaP = () => { cil(M.neve, .025, .45, cx, .22, cz); bola(M.flores[r() * 4 | 0], .2 * tam, cx, .55, cz); const a = malha(new THREE.TorusGeometry(.11, .025, 6, 18), M.neve, cx, .55, cz + .18); };
      const gomaP = () => { for (const [dx, i] of [[-.16, 0], [.14, 1], [0, 3]]) bola(M.flores[i], .13, cx + dx, .06, cz + dx * .5, 1.1); };
      const foguetaoP = () => { cil(M.neve, .09, .34, cx, .24, cz); cone(M.vermelho, .09, .18, cx, .5, cz); cone(M.vermelho, .17, .14, cx, .1, cz); bola(M.azul, .045, cx, .3, cz + .09); };
      const crateraP = () => { const a = malha(new THREE.TorusGeometry(.2, .06, 8, 18), M.pedra, cx, .01, cz); a.rotation.x = -Math.PI / 2; };
      const lanterna = () => { cil(M.pedra, .025, .6, cx, .3, cz); bola(M.flores[1], .1, cx, .64, cz); };
      ({ Vila: [arvore, arbustos, arvore, rochas], Praia: [guardaSol, palmeira, castelo, bolaPraia], Neve: [() => pinheiro(true), boneco, () => pinheiro(true), monte],
        Noite: [arvore, lanterna, arbustos, lanterna], Outono: [arvore, arbustos, arvore, rochas], Cerejeiras: [arvore, arbustos, arvore, rochas], Doces: [chupaP, gomaP, chupaP, gomaP], Lua: [foguetaoP, rochas, crateraP, rochas], Deserto: [cacto, rochas, cacto, rochas], Montanha: [() => pinheiro(false), rochas, () => pinheiro(false), arbustos] })[nome][qual]();
    }
    for (let i = 0; i < (alto ? 2 : 3); i++) {
      const a = X + (r() - .5) * .8, b = Z + (r() - .5) * .8;
      if (nome === 'Neve') bola(M.neve, .09, a, .01, b, .45);
      else if (nome === 'Deserto' || nome === 'Montanha') bola(M.pedra, .05 + r() * .04, a, .02, b, .6);
      else if (nome === 'Praia') bola(M.areia, .05, a, .02, b, .6);
      else if (nome === 'Lua') bola(M.pedra, .05 + r() * .04, a, .02, b, .6);
      else if (nome === 'Outono') bola(M.verde2, .07, a, .01, b, .2);
      else { const m = M.flores[r() * 4 | 0]; for (let p = 0; p < 4; p++) bola(m, .035, a + Math.cos(p * 1.57) * .05, .03, b + Math.sin(p * 1.57) * .05); }
    }
    cena.children.filter((o) => !antesD.has(o)).forEach((o) => { o.position.x = X + (o.position.x - X) * CEL; o.position.z = Z + (o.position.z - Z) * CEL; o.position.y *= CEL; o.scale.multiplyScalar(CEL); });
  }
  parque = new THREE.Group(); cena.children.filter((o) => !havia.has(o)).forEach((o) => parque.add(o));
  compactar(parque, true); cenaFundo.add(parque); fundoVelho = true;
}

function cenario(tema) {
  const praia = tema.nome === 'Praia', neve = tema.nome === 'Neve', noite = !!tema.noite, deserto = tema.nome === 'Deserto', serra = tema.nome === 'Montanha';
  cenaFundo.background.set(tema.chao[0]).convertSRGBToLinear();
  const relva = mat('#ffffff', { map: textura(256, 256, granulado(tema.chao[0], tema.chao[1], 2600), [14, 14]) });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 70), relva); chao.rotation.x = -Math.PI / 2; chao.position.y = -.08; chao.receiveShadow = true; cena.add(chao);
  // calçada portuguesa com ondas
  const pedrinhas = (cinza) => (g) => {
    g.fillStyle = cinza ? '#555' : '#c9bea6'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) {
      const escura = ((y + Math.sin(x / 512 * Math.PI * 4) * 32 + 512) % 128) < 48, l = Math.random() * 18 - 9;
      const tabua = `hsl(28,${45}%,${(y / 32 | 0) % 2 ? 52 + l / 2 : 60 + l / 2}%)`;
      g.fillStyle = cinza ? `hsl(0,0%,${82 + l}%)` : praia ? tabua : escura ? `hsl(${deserto ? 26 : 220},${neve ? 30 : noite ? 25 : deserto ? 45 : 14}%,${(neve ? 70 : noite ? 40 : deserto ? 56 : 52) + l}%)` : `hsl(${neve ? 210 : noite ? 225 : deserto ? 34 : 40},${deserto ? 55 : 36}%,${(noite ? 62 : deserto ? 76 : 87) + l / 2}%)`;
      g.beginPath(); const j = () => Math.random() * 3; g.moveTo(x + 2 + j(), y + 1 + j()); g.lineTo(x + 15 - j(), y + 2 + j()); g.lineTo(x + 14 - j(), y + 15 - j()); g.lineTo(x + 1 + j(), y + 14 - j()); g.fill();
    }
  };
  const ondas = textura(512, 512, pedrinhas(false), [.3, .3]), ondasRel = relevo(512, 512, pedrinhas(true), [.3, .3]);
  const praca = new THREE.Mesh(new THREE.ShapeGeometry(arredondada(8.3, 3.3, .9)), mat('#ffffff', { map: ondas, bumpMap: ondasRel, bumpScale: .03 })); praca.rotation.x = -Math.PI / 2; praca.position.set(0, -.03, -9.75); praca.receiveShadow = true; cena.add(praca);
  // passadeira da fila: fita curva com lancil redondo
  const lancil = mat(noite ? '#c3cbe6' : '#fbf7ee', { roughness: .5 }), piso = mat('#cfc3ae');
  const lados = [[], []], meio = [];
  for (let i = 0; i <= 160; i++) {
    const u = i / 160, p = FILA.getPointAt(u), t = FILA.getTangentAt(u), n = new THREE.Vector3(t.z, 0, -t.x);
    lados.forEach((l, k) => l.push([p.x + n.x * (k ? .3 : -.3), .045, p.z + n.z * (k ? .3 : -.3)]));
    meio.push(p);
  }
  const pos = []; for (let i = 0; i < 160; i++) { const [a, b, c, d] = [lados[0][i], lados[1][i], lados[0][i + 1], lados[1][i + 1]]; pos.push(...a, ...c, ...b, ...b, ...c, ...d); }
  const fita = new THREE.BufferGeometry(); fita.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? .012 : v)), 3)); fita.computeVertexNormals();
  piso.side = THREE.DoubleSide; const f = new THREE.Mesh(fita, piso); f.receiveShadow = true; cena.add(f);
  const poste = mat('#d4a63a', { metalness: .7, roughness: .3 }), corda = mat('#b3202f', { roughness: .6 });
  for (const l of lados) {
    const pts = l.filter((_, i) => i % 13 === 0 || i === l.length - 1);
    pts.forEach(([x, , z], i) => {
      malha(new THREE.CylinderGeometry(.028, .045, .36, 8), poste, x, .18, z); malha(new THREE.SphereGeometry(.05, 8, 6), poste, x, .39, z, cena, false);
      const q = pts[i + 1]; if (q) tubo([[x, .34, z], [(x + q[0]) / 2, .26, (z + q[2]) / 2], [q[0], .34, q[2]]], .018, corda, false, 12);
    });
  }
  estacao(tema);
  // ruas a toda a volta do parque e saída para os dois lados
  const asfalto = mat('#ffffff', { map: textura(512, 512, granulado('#565d70', '#7d859a', 14000), [2, 2]), bumpMap: relevo(512, 512, granulado('#777', '#ddd', 9000), [2, 2]), bumpScale: .015, roughness: .9 });
  const bloco = (w, d, x, z, m, y = -.1, h = .1, r = .45) => malha(almofada(w, h, d, r, .02), m, x, y, z, cena, false);
  const borda = mat('#f6f1e6', { roughness: .55 }), branco = mat('#f7f7f7', { roughness: .6 }), amarelo = mat('#ffd23f');
  bloco(LARGO.matches ? 70 : 30, 1.24, 0, Z_SAIDA, asfalto, -.098, .1, .05);                 // rua de saída, de ponta a ponta
  bloco(9.0, 10.15, 0, .05, asfalto);                                   // rua em anel
  bloco(6.2, 7.2, 0, 0, relvaParque(tema), -.085, .1, .35);              // terreno do parque
  bloco(8.3, 2.5, 0, -6.22, mat('#aeb9d2'), -.09, .1, .3);              // paragens
  tubo(arredondadaPts(6.2, 7.2, .35, .03), .05, borda, true, 200);
  tubo([[-4.55, .05, -4.95], [-4.55, .05, 0], [-4.5, .05, 4.5], [-3.9, .05, 5.14], [0, .05, 5.16], [3.9, .05, 5.14], [4.5, .05, 4.5], [4.55, .05, 0], [4.55, .05, -4.95]], .1, borda, false, 260);
  const traco = (x, z, w, d, m = branco) => caixa(w, .012, d, m, x, .012, z, cena, false);
  const pintado = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .78), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: textura(384, 128, (g) => { g.fillStyle = '#ffffff'; g.font = '900 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SAÍDA ➜', 192, 68, 372); }) }));
  pintado.rotation.x = -Math.PI / 2; pintado.position.set(2.35, .022, Z_SAIDA); cena.add(pintado);
  caixa(LARGO.matches ? 68 : 28, .09, .1, borda, 0, .02, Z_SAIDA - .66);
  for (let z = -8.3; z <= -7.4; z += .22) traco(-3.55, z, .5, .11);       // passadeira ao fundo, fora do caminho
  const setaSaida = new THREE.MeshBasicMaterial({ map: textura(128, 64, (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); [[8, 22], [72, 22], [72, 6], [122, 32], [72, 58], [72, 42], [8, 42]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }), transparent: true, depthWrite: false });
  for (const x of [-2.4, -1.18, .04]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.66, .34), setaSaida); o.rotation.x = -Math.PI / 2; o.position.set(x, .02, Z_SAIDA); cena.add(o); }
  for (let x = -3.2; x <= 3.2; x += .7) { traco(x, RUA_CIMA, .36, .05, amarelo); traco(x, RUA_BAIXO, .36, .05, amarelo); }
  for (let z = -3.4; z <= 3.4; z += .7) for (const x of [-RUA_X, RUA_X]) traco(x, z, .05, .36, amarelo);
  // setas pintadas a indicar o sentido da saída
  const chaoSeta = new THREE.MeshBasicMaterial({ map: textura(64, 128, (g) => { g.fillStyle = '#ffffffcc'; g.beginPath(); [[32, 6], [58, 46], [42, 46], [42, 120], [22, 120], [22, 46], [6, 46]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }), transparent: true, depthWrite: false });
  for (const [x, z, a] of [[-RUA_X - .02, 1.2, 0], [RUA_X + .02, 1.2, 0], [-RUA_X - .02, -2.2, 0], [RUA_X + .02, -2.2, 0], [-2, RUA_BAIXO, Math.PI / 2], [2, RUA_BAIXO, -Math.PI / 2]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(.26, .52), chaoSeta); o.rotation.set(-Math.PI / 2, 0, a); o.position.set(x, .022, z); cena.add(o);
  }
  // paragens: marcas arredondadas
  const marca = new THREE.MeshBasicMaterial({ color: cor('#ffffff'), transparent: true, opacity: .85 });
  for (let i = 0; i < 7; i++) { const fm = arredondada(.9, 2.4, .24); fm.holes.push(arredondada(.82, 2.3, .2, 0, 0, new THREE.Path())); const o = new THREE.Mesh(new THREE.ShapeGeometry(fm), marca); o.rotation.x = -Math.PI / 2; o.position.set(LX(i), .016, Z_LUGAR); cena.add(o); }

  // árvores, arbustos e flores
  const verdes = (tema.folhas ?? ['#3fa34d', '#63bd4f', '#2c8c52', '#8cc84b']).slice(0, 4).map((c) => mat(c, { roughness: .75 })), tronco = mat('#8a5a38');
  const copas = [bolha(.62, .09, 1), bolha(.45, .11, 4), bolha(.34, .12, 7)];
  const branco2 = mat('#ffffff', { roughness: .6 });
  const palmeira = (x, z, t) => {
    const topo = [x + .3 * t, 1.9 * t, z];
    tubo([[x, 0, z], [x + .02, .8 * t, z], [x + .12 * t, 1.4 * t, z], topo], .09 * t, mat('#a9763f'), false, 20);
    const folha = new THREE.ConeGeometry(.17, 1.15, 4); folha.translate(0, .57, 0);
    for (let i = 0; i < 8; i++) { const f = malha(folha, verdes[i % 2 ? 0 : 1], ...topo); f.rotation.set(0, i * .785, 1.75, 'YXZ'); f.scale.set(t, t, .22 * t); }
    for (const d of [-.1, .1]) malha(new THREE.SphereGeometry(.11 * t, 10, 8), mat('#7a4a22'), topo[0] + d, topo[1] - .12, z + .05);
    nodoa(x + .4, z, 1.5 * t);
  };
  const pinheiro = (x, z, t) => {
    malha(new THREE.CylinderGeometry(.09, .13, .4, 8), tronco, x, .2, z);
    [[.72, .8, .6], [.56, .72, 1.05], [.4, .66, 1.48]].forEach(([r, h, y]) => { malha(new THREE.ConeGeometry(r * t, h * t, 12), mat('#2f7a55'), x, y * t, z); malha(new THREE.ConeGeometry(r * .52 * t, h * .5 * t, 12), branco2, x, (y + h * .27) * t, z); });
    nodoa(x + .25, z, 1.5 * t);
  };
  const verdeC = mat('#3f8f4a', { roughness: .7 }), rocha = mat(deserto ? '#b97a4c' : '#8d9096', { roughness: .95 });
  const cacto = (x, z, t) => {
    malha(new THREE.CylinderGeometry(.17 * t, .2 * t, 1.3 * t, 10), verdeC, x, .65 * t, z); malha(new THREE.SphereGeometry(.17 * t, 10, 8), verdeC, x, 1.3 * t, z);
    for (const [d, y, a] of [[-1, .55, .5], [1, .8, .38]]) { tubo([[x, y * t, z], [x + d * .36 * t, y * t, z], [x + d * .38 * t, (y + a) * t, z]], .09 * t, verdeC, false, 16); malha(new THREE.SphereGeometry(.09 * t, 8, 6), verdeC, x + d * .38 * t, (y + a) * t, z); }
    nodoa(x + .3, z, 1.2 * t);
  };
  const abeto = (x, z, t) => {
    malha(new THREE.CylinderGeometry(.09, .13, .4, 8), tronco, x, .2, z);
    [[.72, .8, .6, '#245c3c'], [.56, .72, 1.05, '#2d7048'], [.4, .66, 1.48, '#3a8656']].forEach(([r, h, y, c]) => malha(new THREE.ConeGeometry(r * t, h * t, 12), mat(c), x, y * t, z));
    nodoa(x + .25, z, 1.5 * t);
  };
  const pedregulho = (x, z, t) => { const o = malha(bolha(.34 * t, .22, x + z), rocha, x, .08, z); o.scale.y = .6; malha(bolha(.18 * t, .25, z), rocha, x + .34 * t, .04, z + .12); nodoa(x + .15, z, t); };
  const doce = (h) => mat(h, { roughness: .25 });
  const chupa = (x, z, t, c = 0) => {
    const h = ['#ff4f8b', '#35c3f0', '#ffd23f', '#8b5cf6'][Math.abs(c) % 4];
    malha(new THREE.CylinderGeometry(.06, .06, 1.2, 8), branco2, x, .6 * t, z);
    malha(new THREE.SphereGeometry(.55 * t, 24, 16), doce(h), x, 1.45 * t, z).scale.z = .45;
    for (const r of [.38, .2]) malha(new THREE.TorusGeometry(r * t, .055 * t, 8, 28), branco2, x, 1.45 * t, z + .24 * t);
    nodoa(x + .2, z, 1.2 * t);
  };
  const goma = (x, z, t) => { for (const [dx, h, r] of [[0, '#ff4f8b', .3], [.34, '#7ddc5a', .22], [-.3, '#ffb020', .2]]) { const o = malha(new THREE.SphereGeometry(r * t, 16, 12, 0, 7, 0, Math.PI / 2), doce(h), x + dx * t, 0, z + dx * .2); o.scale.y = 1.25; } };
  const cratera = (x, z, t) => { const o = malha(new THREE.TorusGeometry(.34 * t, .09 * t, 8, 22), mat('#8d90a6', { roughness: .95 }), x, 0, z); o.rotation.x = -Math.PI / 2; const r = malha(bolha(.14 * t, .25, x + z), mat('#c3c6d8', { roughness: .9 }), x + .5 * t, .06, z + .2); r.scale.y = .7; };
  const foguetao = (x, z, t) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(t); cena.add(g);
    malha(new THREE.CylinderGeometry(.24, .3, .9, 18), mat('#f2f4fb'), 0, .75, 0, g);
    malha(new THREE.ConeGeometry(.24, .5, 18), mat('#e8383c'), 0, 1.45, 0, g);
    for (let i = 0; i < 3; i++) { const a = i * 2.09, f = malha(new THREE.ConeGeometry(.16, .5, 3), mat('#e8383c'), Math.sin(a) * .3, .4, Math.cos(a) * .3, g); f.scale.z = .5; }
    malha(new THREE.CircleGeometry(.11, 18), mat('#35c3f0', { emissive: cor('#1a8fc0'), emissiveIntensity: .7 }), 0, .92, .28, g, false);
    nodoa(x + .2, z, 1.2 * t);
  };
  const arvore = (x, z, t = 1, c = 0) => {
    if (tema.extra === 'doces') return chupa(x, z, t, c);
    if (tema.extra === 'lua') return Math.abs(c) % 2 ? foguetao(x, z, t) : cratera(x, z, t * 1.5);
    if (deserto) return cacto(x, z, t);
    if (serra) return abeto(x, z, t);
    if (praia) return palmeira(x, z, t);
    if (neve) return pinheiro(x, z, t);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(t); cena.add(g);
    malha(new THREE.CylinderGeometry(.08, .17, .85, 12), tronco, 0, .4, 0, g);
    for (const [dx, dz, r] of [[.22, 0, .34], [-.2, .08, -.38], [0, -.18, 1.2]]) { const ramo = malha(new THREE.CylinderGeometry(.03, .06, .5, 8), tronco, dx * .6, .85, dz * .6, g); ramo.rotation.z = -r * .9; }
    for (const [dx, dy, dz, r, n] of [[0, 1.12, 0, .55, 420], [.34, 1.48, .1, .38, 220], [-.32, 1.5, .14, .32, 180]]) {
      malha(bolha(r * .7 * t, .12, x + dx), verdes[2], dx, dy, dz, g).scale.setScalar(1 / t);
      copaDeFolhas(x + dx * t, dy * t, z + dz * t, r * t, n, .17 * t);
    }
    nodoa(x + .25, z, 1.7 * t);
  };
  const chapeu = (x, z, t) => {
    malha(new THREE.CylinderGeometry(.025, .025, 1, 8), branco2, x, .5, z);
    for (let i = 0; i < 8; i++) malha(new THREE.ConeGeometry(.55 * t, .28, 3, 1, false, i * .785, .785), mat(i % 2 ? '#ff5a5f' : '#ffffff'), x, 1.05, z);
    caixa(.34, .03, .62, mat('#2f9bff'), x + .45 * t, .0, z + .15); nodoa(x + .2, z, 1.2 * t);
  };
  const monte = (x, z, t) => { const o = malha(bolha(.36 * t, .08, x), branco2, x, .02, z); o.scale.y = .55; const p = malha(bolha(.22 * t, .08, z), branco2, x + .32 * t, 0, z + .1); p.scale.y = .6; };
  const moita = (x, z, t = 1) => {
    if (tema.extra === 'doces') return goma(x, z, t);
    if (tema.extra === 'lua') return cratera(x, z, t);
    if (praia) return x * z > 0 ? chapeu(x, z, t) : void malha(bolha(.24 * t, .2, x), mat('#b9a58c'), x, .08, z);
    if (neve) return monte(x, z, t);
    if (deserto || serra) return pedregulho(x, z, t);
    for (const [dx, dz, r, n] of [[0, 0, .3, 170], [.3, .08, .21, 90]]) { malha(bolha(r * .75 * t, .13, x * 7), verdes[2], x + dx * t, r * .6 * t, z + dz); copaDeFolhas(x + dx * t, r * .6 * t, z + dz, r * t, n, .11); } nodoa(x + .15, z, t * .95); };
  const petala = new THREE.SphereGeometry(.07, 6, 5), tintas = ['#ff5d8f', '#ffd23f', '#ffffff', '#ff8a2a', '#c77dff'].map((c) => mat(c, { roughness: .5 }));
  const canteiro = (x, z, rx, rz) => {
    if (tema.extra === 'doces') return goma(x, z, 1.6);
    if (tema.extra === 'lua') return cratera(x, z, 1.7);
    if (deserto) return pedregulho(x, z, 1.5);
    if (praia) { for (let i = 0; i < 3; i++) { const e = malha(new THREE.ConeGeometry(.3 - i * .04, .34, 10), mat('#dcb567'), x - .35 + i * .35, .17 + (i === 1 ? .1 : 0), z); e.scale.y = i === 1 ? 1.6 : 1; } return; }
    if (neve) { for (const [y, r] of [[.26, .3], [.68, .22], [1, .16]]) malha(new THREE.SphereGeometry(r, 18, 14), branco2, x, y, z); malha(new THREE.ConeGeometry(.04, .2, 8), mat('#ff8a2a'), x, 1.0, z + .2).rotation.x = Math.PI / 2; malha(new THREE.CylinderGeometry(.11, .11, .18, 12), mat('#222838'), x, 1.22, z); for (const d of [-.06, .06]) malha(new THREE.SphereGeometry(.022, 6, 5), mat('#222838'), x + d, 1.05, z + .145); return; }
    const terra = malha(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), verdes[2], x, -.05, z); terra.scale.set(rx, .2, rz);
    for (let i = 0; i < 26; i++) { const a = i * 2.399, r = Math.sqrt((i + .5) / 26) * .85; malha(petala, tintas[i % 5], x + Math.cos(a) * r * rx, .16 * (1 - r * r * .6), z + Math.sin(a) * r * rz, cena, false); }
  };
  // manjericos em vasos de barro, com cravo de papel
  const vaso = new THREE.LatheGeometry([[0, 0], [.16, 0], [.2, .08], [.27, .28], [.3, .31], [.3, .36], [.25, .37], [0, .37]].map((p) => new THREE.Vector2(...p)), 24);
  const manjerico = (x, z) => {
    if (tema.extra === 'doces') return chupa(x, z, .55, Math.round(x));
    if (tema.extra === 'lua') return cratera(x, z, .7);
    if (deserto) { malha(vaso, mat('#b8673a', { roughness: .6 }), x, 0, z); cacto(x, z, .5); return; }
    if (serra) { for (const [dz, y] of [[-.14, .1], [.14, .1], [0, .27]]) { const l = malha(new THREE.CylinderGeometry(.11, .11, .7, 10), tronco, x, y, z + dz); l.rotation.z = Math.PI / 2; } return; }
    if (praia) { const b = malha(new THREE.SphereGeometry(.24, 18, 14), mat('#ffffff'), x, .24, z); malha(new THREE.SphereGeometry(.245, 18, 14, 0, 1.3), mat('#e8283c'), x, .24, z); malha(new THREE.SphereGeometry(.245, 18, 14, 3.14, 1.3), mat('#1673e6'), x, .24, z); return; }
    if (neve) { caixa(.36, .3, .36, mat(x > 0 ? '#e8283c' : '#17a34a'), x, .15, z); caixa(.38, .06, .08, mat('#ffd23f'), x, .29, z); caixa(.08, .06, .38, mat('#ffd23f'), x, .29, z); return; }
    malha(vaso, mat('#d0673f', { roughness: .6 }), x, 0, z); malha(bolha(.29, .07, x + z), verdes[1], x, .55, z); malha(new THREE.CylinderGeometry(.012, .012, .34, 6), tronco, x, .93, z); malha(bolha(.09, .25, 3), tintas[0], x, 1.12, z); };
  // chafariz
  const fonte = (x, z) => {
    const pedra = mat('#e8dfcb', { roughness: .6 });
    malha(new THREE.LatheGeometry([[0, 0], [.85, 0], [.95, .1], [.9, .3], [1, .34], [.98, .42], [.82, .4], [.78, .2], [0, .2]].map((p) => new THREE.Vector2(...p)), 40), pedra, x, 0, z);
    const agua = new THREE.MeshPhysicalMaterial({ color: cor('#46c4ee'), roughness: .05, metalness: .2, transparent: true, opacity: .85, envMapIntensity: 1.4 });
    malha(new THREE.CircleGeometry(.8, 40), agua, x, .32, z, cena, false).rotation.x = -Math.PI / 2;
    malha(new THREE.LatheGeometry([[0, .2], [.16, .22], [.1, .5], [.09, .75], [.36, .86], [.38, .94], [.1, .9], [0, 1.05]].map((p) => new THREE.Vector2(...p)), 28), pedra, x, 0, z);
    for (let a = 0; a < 6; a++) { const c = Math.cos(a * 1.047), s = Math.sin(a * 1.047); tubo([[x + c * .08, 1.05, z + s * .08], [x + c * .34, 1.2, z + s * .34], [x + c * .58, .34, z + s * .58]], .022, agua, false, 24); }
  };
  for (const [x, z, t, c] of [[-5.1, -9.6, 1, 0], [-5.1, -11.6, 1.15, 1], [5.1, -9.5, .95, 2], [5.1, -11.6, 1.1, 0], [-5.4, -5.4, .9, 3], [5.4, -4.4, 1, 1], [-5.2, -1, 1.05, 2], [5.3, .6, .9, 0], [-5.3, 3, .95, 1], [5.2, 4.2, 1.05, 3], [-3.8, 6.9, 1.1, 0], [3.9, 6.7, 1, 2]]) arvore(x, z, t, c);
  for (const [x, z, t, c] of [[-4.4, -12.4, 1.1, 1], [-2.9, -12.7, .9, 0], [2.8, -12.6, 1.2, 3], [4.3, -12.3, 1, 1], [-4.9, -6.2, .9, 2], [4.8, -5.9, .8, 0], [-4.9, 1.2, .8, 1], [4.9, -2.2, .85, 3], [-1.9, 5.6, .9, 1], [2, 5.55, .8, 0]]) moita(x, z, t, c);
  canteiro(-2.9, 5.85, 1.05, .55); canteiro(2.95, 5.9, 1.1, .55); canteiro(-5, -3, .55, 1); canteiro(5, 2.4, .55, 1.1);
  if (tema.extra === 'lua') foguetao(0, 6.45, 1.15); else if (tema.extra === 'doces') chupa(0, 6.45, .9, 1); else fonte(0, 6.45);
  manjerico(-1.45, 6.35); manjerico(1.45, 6.35); manjerico(-4.55, 5.75); manjerico(4.55, 5.7); manjerico(-4.5, -9.9); manjerico(4.5, -9.8);
  // aos lados (só no computador): arvoredo, moitas e canteiros espalhados, sem tapar a rua
  if (LARGO.matches) for (let z = -15, f = 0; z <= 9; z += 2.6, f++) for (let x = 7.4, c = 0; x <= 23; x += 3.1, c++) for (const lado of [-1, 1]) {
    const px = lado * (x + acaso() * 1.6 - .8), pz = z + acaso() * 1.4 - .7, qual = acaso();
    if (Math.abs(pz - Z_SAIDA) < 2) continue;
    if (qual < .5) arvore(px, pz, .8 + acaso() * .4, c + f); else if (qual < .7) moita(px, pz, .9 + acaso() * .4); else if (qual < .76) canteiro(px, pz, .9, .55);
  }
  // casas caiadas, de telhado de barro e portas em arco
  const perfil = new THREE.Shape(); perfil.moveTo(-1.02, 0); perfil.quadraticCurveTo(-.55, .2, 0, .72); perfil.quadraticCurveTo(.55, .2, 1.02, 0);
  const gTelhado = new THREE.ExtrudeGeometry(perfil, { depth: 1.5, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 3 });
  const arcoP = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); };
  const telhas = (cinza) => (g) => {
    g.fillStyle = cinza ? '#333' : '#9a3a24'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0), l = Math.random() * 10 - 5;
      gr.addColorStop(0, cinza ? '#555' : `hsl(12,58%,${36 + l}%)`); gr.addColorStop(.5, cinza ? '#fff' : `hsl(16,66%,${58 + l}%)`); gr.addColorStop(1, cinza ? '#555' : `hsl(12,58%,${36 + l}%)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 15, y); g.lineTo(x + 15, y + 11); g.quadraticCurveTo(x + 8, y + 18, x + 1, y + 11); g.fill();
    }
  };
  const texTelha = textura(128, 128, telhas(false), [1.6, 1.6]), relTelha = relevo(128, 128, telhas(true), [1.6, 1.6]);
  const reboco = relevo(128, 128, granulado('#888', '#fff', 2500), [2, 2]);
  const paredes = ['#fff4dc', '#ffcf4d', '#f59a9a', '#96cbf2', '#c5e8b4'], azul = mat('#2f6fb3', { roughness: .2, metalness: .4 }), branca = mat('#ffffff');
  [-3.9, -1.95, 0, 1.95, 3.9].forEach((x, i) => {
    if (Math.abs(x) < 3) return;
    const h = 1.05 + (i * 7 % 3) * .28, z = -13.4;
    if (tema.extra === 'doces') { // casas de gengibre
      malha(almofada(1.7, h, 1.4, .2, .05), mat('#b9773f'), x, 0, z); malha(gTelhado, mat(['#ff4f8b', '#35c3f0', '#8b5cf6'][i % 3]), x, h - .02, z - .75);
      malha(arcoP(.46, .7), mat('#ffffff'), x, 0, z + .7); for (const s of [-.52, .52]) malha(new THREE.SphereGeometry(.16, 16, 12), mat(s > 0 ? '#ffd23f' : '#7ddc5a'), x + s, h * .55, z + .7);
      for (let j = -5; j <= 5; j++) malha(new THREE.SphereGeometry(.07, 10, 8), mat('#ffffff'), x + j * .165, h, z + .76); return;
    }
    if (tema.extra === 'lua') { // cúpulas da base lunar
      malha(new THREE.SphereGeometry(.85, 28, 16, 0, 7, 0, Math.PI / 2), mat('#dfe3f2', { metalness: .4, roughness: .25 }), x, 0, z);
      malha(arcoP(.46, .66), mat('#35c3f0', { emissive: cor('#1a8fc0'), emissiveIntensity: .8 }), x, 0, z + .82);
      malha(new THREE.CylinderGeometry(.015, .015, .5, 6), mat('#dfe3f2'), x, 1.05, z); malha(new THREE.SphereGeometry(.07, 10, 8), mat('#ff5a5f', { emissive: cor('#ff2a2a'), emissiveIntensity: 1 }), x, 1.32, z); return;
    }
    if (praia) { // barracas às riscas
      for (let j = 0; j < 6; j++) caixa(.25, h, 1.1, mat(j % 2 ? '#ffffff' : ['#1673e6', '#e8283c', '#17a34a', '#f26a0f', '#8b3fe0'][i]), x - .63 + j * .25, h / 2, z);
      malha(gTelhado, mat('#8a5a38'), x, h - .02, z - .75).scale.set(.85, .7, 1); caixa(.42, .66, .04, mat('#5b3a26'), x, .33, z + .57); return;
    }
    if (noite) { // prédios com as janelas acesas
      const alto = 1.9 + (i * 7 % 3) * .45, zz = z - .2;
      malha(almofada(1.6, alto, 1.3, .08, .03), mat(['#3f4a78', '#54477c', '#2f5670', '#4b4f70', '#5a456b'][i]), x, 0, zz);
      const acesa = mat('#ffd873', { emissive: cor('#ffc23d'), emissiveIntensity: 1 }), apagada = mat('#232844', { roughness: .2, metalness: .5 });
      for (let l = 0; l < 5 && .3 + l * .42 < alto - .2; l++) for (let c = -1; c <= 1; c++) caixa(.24, .24, .04, (l * 3 + c + i * 2 + 9) % 4 ? acesa : apagada, x + c * .42, .34 + l * .42, zz + .67);
      return;
    }
    if (deserto) { // casas de adobe, de terraço
      const cor1 = mat(['#d8955a', '#e8b074', '#c67c4a', '#e0a262', '#d18a55'][i]);
      malha(almofada(1.7, h, 1.35, .22, .06), cor1, x, 0, z); malha(almofada(1.0, .5, .9, .16, .05), cor1, x - .25, h, z - .15);
      for (let j = -2; j <= 2; j++) { const v = malha(new THREE.CylinderGeometry(.05, .05, .3, 8), tronco, x + j * .3, h - .16, z + .72); v.rotation.x = Math.PI / 2; }
      malha(arcoP(.46, .7), mat('#6b3f22'), x, 0, z + .68); for (const s of [-.52, .52]) malha(arcoP(.26, .34), mat('#3a2417'), x + s, h * .36, z + .68);
      nodoa(x, z + .75, 2.1, .8); return;
    }
    if (serra) { // chalés de madeira
      for (let j = 0; j < 5; j++) { const t = malha(new THREE.CylinderGeometry(.13, .13, 1.66, 10), mat(j % 2 ? '#8a5a38' : '#9c6a44'), x, .13 + j * .23, z + .55); t.rotation.z = Math.PI / 2; }
      caixa(1.5, 1.1, 1.05, mat('#7a4d30'), x, .55, z); malha(gTelhado, mat('#3f5f4a', { roughness: .6 }), x, 1.1, z - .75).scale.set(1, 1.35, 1);
      caixa(.42, .6, .05, mat('#3f2718'), x, .3, z + .7); for (const s of [-.48, .48]) caixa(.3, .3, .05, mat('#ffd873', { emissive: cor('#ffc23d'), emissiveIntensity: .5 }), x + s, .65, z + .7);
      nodoa(x, z + .75, 2.1, .8); return;
    }
    malha(almofada(1.72, h, 1.4, .2, .05), mat(paredes[i], { bumpMap: reboco, bumpScale: .02 }), x, 0, z); nodoa(x, z + .75, 2.1, .8);
    malha(gTelhado, mat(i % 2 ? '#e8d5cc' : '#ffffff', { map: neve ? null : texTelha, bumpMap: neve ? null : relTelha, bumpScale: .06, roughness: .55 }), x, h - .02, z - .75);
    malha(almofada(.2, .5, .2, .04, .02), mat('#f3e8d4', { bumpMap: reboco, bumpScale: .02 }), x + .5, h + .2, z - .1);
    malha(arcoP(.42, .66), mat('#7a4a2b'), x, 0, z + .7);
    for (const s of [-.52, .52]) {
      malha(arcoP(.4, .52), branca, x + s, h * .34, z + .69); malha(arcoP(.28, .4), azul, x + s, h * .34 + .06, z + .72);
      caixa(.02, .36, .02, branca, x + s, h * .34 + .25, z + .775); caixa(.26, .02, .02, branca, x + s, h * .34 + .22, z + .775);
      caixa(.46, .1, .14, mat('#8a4b2c'), x + s, h * .34, z + .78);
      for (let j = -2; j <= 2; j++) { malha(bolha(.065, .2, j), verdes[1], x + s + j * .085, h * .34 + .07, z + .8); malha(petala, tintas[(i + j + 5) % 5], x + s + j * .085, h * .34 + .12, z + .84, cena, false); }
    }
  });
  if (tema.tufos) plantar(); else plantarFolhas();
  if (praia) { // o mar
    bloco(LARGO.matches ? 70 : 30, 3.4, 0, -16.1, new THREE.MeshStandardMaterial({ color: cor('#27b4dc'), roughness: .08, metalness: .25, envMapIntensity: 1.3 }), -.07, .08, .1);
    for (let i = LARGO.matches ? -60 : 0; i < (LARGO.matches ? 86 : 26); i++) malha(bolha(.16, .2, i), branco2, -6 + i * .48, -.04, -14.4 + Math.sin(i * 1.7) * .12).scale.set(1.8, .35, .8);
  }
  // candeeiros curvos e bandeirinhas
  const ferro = mat('#2c3242', { metalness: .65, roughness: .35 }), luz = mat('#fff3bf', { emissive: cor('#ffdf80'), emissiveIntensity: .9 });
  for (const [x, z] of [[-4.85, 2.2], [4.85, -.4]]) {
    const s = -Math.sign(x);
    tubo([[x, 0, z], [x, 1.2, z], [x + s * .08, 1.75, z], [x + s * .35, 1.9, z], [x + s * .55, 1.72, z]], .045, ferro, false, 30);
    malha(new THREE.SphereGeometry(.14, 18, 14), luz, x + s * .55, 1.58, z, cena, false);
  }
  for (const [z, y] of [[-12.3, 2.1]]) {
    tubo(Array.from({ length: 11 }, (_, i) => [-4.55 + i * .91, y - Math.sin(i / 10 * Math.PI) * .35, z]), .008, ferro, false, 60);
    for (let i = 1; i < 30; i++) { const b = malha(new THREE.ConeGeometry(.11, .24, 3), mat(CORES[i % CORES.length]), -4.55 + i * .303, y - Math.sin(i / 30 * Math.PI) * .35 - .12, z, cena, false); b.rotation.x = Math.PI; b.scale.z = .15; }
  }
}

// ---------- veículos ----------
const PNEU = mat('#15161a', { roughness: .85 }), JANTE = mat('#e4e8ee', { metalness: 1, roughness: .22, envMapIntensity: 1.2 }), PRETO = mat('#14161c', { roughness: .45 });
const VIDRO = new THREE.MeshStandardMaterial({ color: cor('#22384d'), metalness: .75, roughness: .05, envMapIntensity: 1.6 });
const FAROL = new THREE.MeshStandardMaterial({ color: cor('#ffffff'), emissive: cor('#fff0b8'), emissiveIntensity: .35, metalness: .6, roughness: .08 });
const STOPS = new THREE.MeshStandardMaterial({ color: cor('#d10f14'), emissive: cor('#7a0000'), emissiveIntensity: .6, roughness: .12 });
const BANCO = mat('#eef1f7', { roughness: .45 }), PISO = mat('#3a4156', { roughness: .8 });
const RAIO = .175;
const torno = (pts) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 18); g.rotateZ(Math.PI / 2); return g; };
const geoPneu = torno([[.108, -.066], [.155, -.07], [RAIO, -.045], [RAIO, .045], [.155, .07], [.108, .066]]);
const geoAro = torno([[.112, -.04], [.108, .062], [.092, .066], [.09, .04], [.001, .04]]);
const geoBola = new THREE.SphereGeometry(1, 12, 8);
const geoArco = new THREE.TorusGeometry(.215, .019, 5, 16, Math.PI); geoArco.rotateY(Math.PI / 2);
const geoAssento = almofada(.23, .07, .2, .06, .025), geoCosto = almofada(.23, .22, .07, .03, .025);
const bola = (m, x, y, z, ex, ey, ez, pai) => { const o = malha(geoBola, m, x, y, z, pai, false); o.scale.set(ex, ey, ez); return o; };
// pele lisa feita de "fatias" de frente (-z) para trás; material() escolhe o material de cada quadrado
function pele({ z0, z1, secao, materiais, material, n = 48, voltas = 36 }) {
  const pos = [], grupos = materiais.map(() => []);
  for (let i = 0; i <= n; i++) {
    const f = .55 * (i / n) + .45 * (.5 - .5 * Math.cos(Math.PI * i / n)), s = secao(f), z = z0 + (z1 - z0) * f, meio = (s.topo + s.base) / 2, meia = Math.max(.001, (s.topo - s.base) / 2);
    for (let j = 0; j < voltas; j++) {
      const t = j / voltas * Math.PI * 2, c = Math.cos(t), se = Math.sin(t), y = meio + meia * Math.sign(se) * Math.abs(se) ** (2 / s.n);
      pos.push(s.largura * Math.sign(c) * Math.abs(c) ** (2 / s.n) * (1 - s.fecho * Math.max(0, (y - meio) / meia)), y, z);
    }
  }
  const id = (i, j) => i * voltas + (j % voltas);
  for (let i = 0; i < n; i++) for (let j = 0; j < voltas; j++) {
    const q = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)], md = (k) => q.reduce((t, v) => t + pos[v * 3 + k], 0) / 4;
    grupos[material ? material(md(0), md(1), (md(2) - z0) / (z1 - z0)) : 0].push(q[0], q[1], q[3], q[1], q[2], q[3]);
  }
  for (const [i, inv] of [[0, true], [n, false]]) {
    const centro = pos.length / 3; let y = 0; for (let j = 0; j < voltas; j++) y += pos[id(i, j) * 3 + 1] / voltas;
    pos.push(0, y, i ? z1 : z0);
    for (let j = 0; j < voltas; j++) grupos[0].push(...(inv ? [centro, id(i, j + 1), id(i, j)] : [centro, id(i, j), id(i, j + 1)]));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  let ini = 0; const idx = [];
  grupos.forEach((l, k) => { g.addGroup(ini, l.length, k); ini += l.length; idx.push(...l); });
  g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, materiais); o.castShadow = o.receiveShadow = true; return o;
}
const boleado = (f, d) => { const a = Math.min(f, 1 - f) / d; return a >= 1 ? 1 : Math.sqrt(1 - (1 - a) ** 2); };
const texSombra = textura(64, 128, (g) => { g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.fillRect(13, 13, 38, 102); });
const MAT_SOMBRA = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, opacity: .45, depthWrite: false });
const texSeta = textura(128, 128, (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#0006'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); [[64, 10], [112, 62], [82, 62], [82, 116], [46, 116], [46, 62], [16, 62]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.fill(); });
const MAT_SETA = new THREE.MeshBasicMaterial({ map: texSeta, transparent: true, depthWrite: false, toneMapped: false });
function roda(g, rodas, x, z, lado) {
  const r = new THREE.Group(); r.position.set(x, RAIO, z); g.add(r);
  const aro = new THREE.Group(); aro.scale.x = -lado; r.add(aro);
  malha(geoPneu, PNEU, 0, 0, 0, r); malha(geoAro, JANTE, 0, 0, 0, aro, false);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4, raio = caixa(.022, .032, .092, JANTE, -.05, -Math.sin(a) * .045, Math.cos(a) * .045, aro, false); raio.rotation.x = a; }
  bola(PNEU, -.064, 0, 0, .014, .027, .027, aro);
  rodas.push(r);
}
const cache = new Map(), guardada = (k, f) => cache.get(k) ?? cache.set(k, f()).get(k);
const MAT_CARRO = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .32, roughness: .24, envMapIntensity: 1 });
const CREME = mat('#fbf3df', { roughness: .3 });
// quatro feitios: 0 moderna, 1 pão de forma, 2 elétrico, 3 safari
const LUZ_V = new THREE.MeshStandardMaterial({ color: cor('#ff2a2a'), emissive: cor('#ff0000'), emissiveIntensity: .9, roughness: .15 });
const LUZ_A = new THREE.MeshStandardMaterial({ color: cor('#2a7bff'), emissive: cor('#0050ff'), emissiveIntensity: .9, roughness: .15 });
const BRANCO_V = mat('#ffffff', { roughness: .3, metalness: .2 }), CRUZ = mat('#e0101c');
function veiculo3d(hex, len, tipo = 0, classe = 'carrinha') {
  const ligeiro = classe === 'carro' || classe === 'policia', luzes = [];
  const g = new THREE.Group(), modelo = new THREE.Group(), vibra = new THREE.Group(), corpo = new THREE.Group(), rodas = [], teto = new THREE.Group(); g.add(modelo); modelo.add(vibra); vibra.add(corpo); corpo.add(teto);
  const pintura = guardada('pintura' + hex, () => new THREE.MeshStandardMaterial({ color: cor(hex), metalness: .38, roughness: .22, envMapIntensity: 1 }));
  const L = len - .1 - (ligeiro ? .08 : 0), m = L / 2, W = ligeiro ? .76 : .8, eixos = L > 2 ? [.16, .8] : [.21, .79];
  const arco = (f) => Math.max(.17, ...eixos.map((e) => { const d = (f - e) * L; return Math.abs(d) < .212 ? RAIO + Math.sqrt(.212 ** 2 - d * d) : 0; }));
  const perfil = (base, alto, n, fecho, marg = 0) => (f) => { const k = boleado(f, [.09, .2, .17, .05, .11, .06, .09, .08, .12, .05][tipo]); return { base: base(f) + (1 - k) * .08, topo: (typeof alto === 'function' ? alto(f) : alto) - (1 - k) * .05, largura: (W / 2 - marg) * (.78 + .22 * k), n, fecho }; };
  corpo.add(pele({ z0: -m, z1: m, materiais: [pintura, PRETO], secao: perfil(arco, .43, ligeiro ? 3.4 : [5, 2.6, 3, 8, 3.4, 6, 5, 6, 4, 8][tipo], 0), material: (x, y) => (y < .2 ? 1 : 0) }));
  if (ligeiro) malha(almofada(W - .1, .05, L * .27, .16, .02), pintura, 0, .43, -m + L * .17, corpo, false); // capô
  // caixa aberta: rebordo redondo, chão e bancos
  malha(almofada(W, .16, ligeiro ? L * .66 : L - .06, .26, .035, .085), pintura, 0, .39, ligeiro ? L * .13 : 0, corpo);
  malha(almofada(W - .15, .025, ligeiro ? L * .57 : L - .22, .18, .008), PISO, 0, .425, ligeiro ? L * .13 : 0, corpo, false);
  const filas = len === 3 ? 5 : ligeiro ? 2 : 3, passo = len === 3 ? .46 : ligeiro ? .42 : .44, bancos = [];
  for (let i = 0; i < filas; i++) for (const x of [-.155, .155]) {
    const z = (i - (filas - 1) / 2) * passo + (ligeiro ? .2 : .08);
    malha(geoAssento, BANCO, x, .43, z, corpo, false); malha(geoCosto, BANCO, x, .45, z + .12, corpo, false);
    bancos.push(new THREE.Vector3(x, .43, z - .01));
  }
  // tejadilho com janelas, que salta quando chega à paragem
  const passoJ = len === 3 ? .15 : .22, janela = (f) => Math.abs(((f - .05) / passoJ) % 1) < .1;
  const [n, fecho] = [[6, .12], [2.6, .24], [3, .18], [11, .03], [3.4, .2], [9, .05], [4.5, .16], [7, .1], [4, .18], [10, .04]][tipo];
  // onde começa e acaba o tejadilho de cada feitio (o táxi e o escolar têm capô)
  const zIni = -m + (ligeiro ? L * .36 : [.05, .02, .03, .1, L * .27, .05, .1, .05, .05, L * .24][tipo]);
  const zFim = m - (ligeiro ? L * .17 : [.03, .02, .03, .03, L * .2, .03, L * .3, .03, .03, .03][tipo]);
  const altoT = ligeiro ? .76 : tipo === 2 ? (f) => .72 + .2 * Math.min(1, f * 2.2) : [.9, .95, 0, .9, .82, .95, .9, .9, .9, .92][tipo];
  if (tipo !== 8) teto.add(pele({ z0: zIni, z1: zFim, materiais: [pintura, VIDRO, CREME, PRETO], secao: perfil(() => .46, altoT, n, fecho, .012),
    material: (x, y, f) => {
      if (tipo === 1) { if (y > .76) return y < .88 ? 2 : 0; return y > .54 && y < .74 ? (janela(f) ? 0 : 1) : 0; }          // duas cores
      if (tipo === 2) { const alt = (y - .46) / (altoT(f) - .46); return alt > .14 && alt < .8 && f > .04 && f < .96 ? 1 : 0; } // cúpula de vidro
      if (tipo === 4) { return y > .53 && y < .72 ? (Math.abs(f - .5) < .05 ? 0 : 1) : 0; }
      if (tipo === 5) return y > .5 && y < .88 ? (y > .58 && y < .8 && f < .2 ? 1 : 2) : 0;                                 // caixa branca
      if (tipo === 6) { if (y > .8) return y < .86 ? 2 : 0; return y > .55 && y < .76 ? (janela(f) ? 3 : 1) : 0; }
      const vidro = ligeiro ? y > .52 && y < .69 : y > .56 && y < .78;
      if (!vidro && (classe === 'policia' || classe === 'ambulancia') && y > .68) return 2; // tejadilho branco
      return vidro ? (janela(f) ? (tipo === 3 ? 3 : 0) : 1) : 0;
    } }));
  const lados = (f) => { for (const x of [-1, 1]) f(x, x * (W / 2 + .012)); };
  const toldo = (cores, z0, z1, y) => lados((x) => { const k = Math.round((z1 - z0) / .09); for (let i = 0; i < k; i++) { const r = caixa(.12, .028, (z1 - z0) / k, mat(cores[i % cores.length]), x * (W / 2 + .035), y, z0 + (i + .5) * (z1 - z0) / k, teto, false); r.rotation.z = -x * .42; } });
  if (tipo === 1) { // pão de forma: frente creme em V, faróis redondos grandes, pneu à frente
    for (const x of [-1, 1]) { const r = caixa(.42, .1, .035, CREME, x * .16, .43, -m - .012, corpo, false); r.rotation.z = x * .62; }
    bola(CREME, 0, .34, -m - .02, .15, .15, .05, corpo); bola(PNEU, 0, .34, -m - .05, .11, .11, .045, corpo); bola(JANTE, 0, .34, -m - .09, .055, .055, .02, corpo);
    lados((x, xx) => { caixa(.02, .075, L * .92, CREME, xx, .42, 0, corpo, false); bola(FAROL, x * .26, .3, -m - .005, .082, .082, .045, corpo); });
  }
  if (tipo === 2) { // elétrico: rodas tapadas, fita de luz e painel solar
    const fita = mat('#5ef2ff', { emissive: cor('#22d3ee'), emissiveIntensity: 1 });
    lados((x, xx) => { caixa(.022, .045, L * .9, fita, xx, .4, 0, corpo, false); for (const e of eixos) bola(CREME, x * (W / 2 + .004), RAIO, -m + e * L, .03, .14, .14, corpo); });
    caixa(.6, .05, .045, fita, 0, .36, -m - .012, corpo, false);
    caixa(.52, .02, L * .24, mat('#12306b', { roughness: .15, metalness: .6 }), 0, .925, m * .56, teto, false);
    for (const x of [-.13, .13]) caixa(.012, .024, L * .24, CREME, x, .928, m * .56, teto, false);
  }
  if (tipo === 3) { // safari: rodas grandes, para-choques de ferro, malas, snorkel e pneu atrás
    const verde = mat('#4d5a2a'), mala = mat('#a5673a');
    lados((x, xx) => { for (const e of eixos) caixa(.11, .06, .42, PRETO, x * (W / 2 + .01), .36, -m + e * L, corpo, false); caixa(.09, .03, L * .5, PRETO, x * (W / 2 + .03), .15, 0, corpo, false); });
    caixa(.72, .045, .045, PRETO, 0, .2, -m - .045, corpo, false); caixa(.72, .045, .045, PRETO, 0, .39, -m - .03, corpo, false);
    for (const x of [-.3, -.1, .1, .3]) caixa(.035, .23, .035, PRETO, x, .29, -m - .037, corpo, false);
    caixa(.045, .55, .045, PRETO, W / 2 + .03, .68, -m + .3, corpo, false); bola(PRETO, W / 2 + .03, .97, -m + .28, .05, .05, .07, corpo);
    caixa(.66, .03, L * .28, PRETO, 0, .945, m * .66, teto, false);
    caixa(.26, .13, .22, mala, -.14, 1.02, m * .6, teto, false); caixa(.2, .09, .2, mat('#d9b26a'), .15, 1.0, m * .62, teto, false);
    const rolo = malha(new THREE.CylinderGeometry(.08, .08, .62, 12), verde, 0, 1.02, m * .84, teto, false); rolo.rotation.z = Math.PI / 2;
    const s2 = malha(geoPneu, PNEU, 0, .45, m + .01, corpo, false); s2.rotation.y = Math.PI / 2; s2.scale.setScalar(1.12); bola(mala, 0, .45, m + .06, .08, .08, .03, corpo);
  }
  if (tipo === 4) { // táxi: capô e mala, faixa aos quadrados e letreiro grande
    malha(almofada(W - .1, .08, L * .23, .1, .025), pintura, 0, .45, -m + L * .14, corpo, false);
    malha(almofada(W - .1, .08, L * .2, .1, .025), pintura, 0, .45, m - L * .11, corpo, false);
    lados((x, xx) => { for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) caixa(.022, .05, L * .058, (i + k) % 2 ? PRETO : CREME, xx, .385 - k * .05, -L * .4 + i * L * .058, corpo, false); });
    caixa(.46, .15, .17, mat('#ffd23f', { emissive: cor('#ffb000'), emissiveIntensity: .35 }), 0, .9, m * .34, teto, false);
    caixa(.34, .07, .185, PRETO, 0, .9, m * .34, teto, false); caixa(.4, .03, .2, PRETO, 0, .82, m * .34, teto, false);
  }
  if (tipo === 5) { // gelados: balcão com toldo às riscas e um gelado enorme
    lados((x, xx) => { caixa(.03, .2, L * .34, VIDRO, x * (W / 2 - .01), .66, L * .12, teto, false); caixa(.09, .03, L * .4, CREME, x * (W / 2 + .03), .46, L * .12, corpo, false); });
    toldo(['#ff6fa5', '#ffffff'], -L * .1, L * .34, .8);
    const cone = malha(new THREE.ConeGeometry(.19, .4, 14), mat('#d9a05b'), 0, 1.08, m * .74, teto, false); cone.rotation.x = Math.PI;
    bola(mat('#ff9ec4'), 0, 1.3, m * .74, .19, .15, .19, teto); bola(mat('#fff1c2'), 0, 1.46, m * .74, .13, .11, .13, teto); bola(mat('#c8102e'), 0, 1.59, m * .74, .055, .055, .055, teto);
  }
  if (tipo === 6) { // surf: lados de madeira, caixa aberta atrás e pranchas em pé
    const madeira = mat('#c98a4b', { roughness: .55 }), ripa = mat('#7a4a22');
    lados((x, xx) => { caixa(.024, .17, L * .62, madeira, xx, .32, .02, corpo, false); for (const y of [.235, .32, .405]) caixa(.03, .018, L * .62, ripa, xx, y, .02, corpo, false); for (let z = -L * .29; z <= L * .33; z += L * .155) caixa(.032, .17, .02, ripa, xx, .32, z, corpo, false); });
    for (const [x, h] of [[-.2, '#ffd23f'], [.04, '#22d3ee'], [.26, '#ff4f8b']]) { const pr = new THREE.Group(); pr.position.set(x, .72, m - .12); pr.rotation.x = -.22; corpo.add(pr); bola(mat(h), 0, 0, 0, .1, .46, .035, pr); bola(CREME, 0, 0, .03, .022, .38, .012, pr); }
  }
  if (tipo === 7) { // pizzaria: toldo italiano, pizza gigante e caixas atrás
    toldo(['#1f9d55', '#ffffff', '#d62828'], -L * .2, L * .36, .78);
    const pz = new THREE.Group(); pz.position.set(0, 1.14, m * .78); pz.rotation.x = -.35; pz.scale.setScalar(.82); teto.add(pz);
    const disco = (r, h, c, z) => { const d = malha(new THREE.CylinderGeometry(r, r, h, 24), mat(c), 0, 0, z, pz, false); d.rotation.x = Math.PI / 2; };
    disco(.36, .07, '#d9943c', 0); disco(.3, .085, '#ffd35a', 0);
    for (const [x, y] of [[-.13, .1], [.12, .12], [0, -.06], [-.15, -.12], [.15, -.11], [0, .2]]) bola(mat('#c8102e'), x, y, .05, .055, .055, .02, pz);
    caixa(.05, .18, .05, PRETO, 0, .93, m * .78, teto, false);
    for (let k = 0; k < 3; k++) { caixa(.44, .065, .11, CREME, 0, .47 + k * .072, m - .01, corpo, false); caixa(.18, .014, .115, mat('#d62828'), 0, .47 + k * .072, m - .008, corpo, false); }
  }
  if (tipo === 8) { // festa: descapotável, bola de espelhos, colunas, luzes e balões
    const arcoF = mat('#20232b'), cores = ['#ff4f8b', '#ffd23f', '#35c3f0', '#7ddc5a', '#b277ff'];
    for (const z of [-m + .2, m - .14]) { lados((x) => caixa(.035, .48, .035, arcoF, x * (W / 2 - .05), .7, z, teto, false)); caixa(W - .06, .035, .035, arcoF, 0, .94, z, teto, false); for (let i = 0; i < 6; i++) bola(mat(cores[i % 5], { emissive: cor(cores[i % 5]), emissiveIntensity: .7 }), -.3 + i * .12, .9, z, .038, .045, .038, teto); }
    malha(almofada(.56, .04, L * .36, .12, .012), pintura, 0, .86, 0, teto, false); lados((x) => caixa(.03, .035, L - .3, arcoF, x * (W / 2 - .05), .9, 0, teto, false)); bola(mat('#e8eef7', { metalness: 1, roughness: .12 }), 0, 1.16, m * .58, .17, .17, .17, teto); caixa(.02, .14, .02, arcoF, 0, .99, m * .58, teto, false);
    lados((x) => { caixa(.2, .3, .16, arcoF, x * .22, .6, m - .04, corpo, false); bola(JANTE, x * .22, .56, m + .045, .07, .07, .02, corpo); bola(JANTE, x * .22, .69, m + .045, .035, .035, .02, corpo); });
    for (const [x, y, z, h] of [[-.34, 1.38, -.55, 0], [-.22, 1.56, -.5, 1], [.3, 1.42, -.55, 2], [.36, 1.3, .9, 4]]) { bola(mat(cores[h], { roughness: .15 }), x, y, m * z, .14, .17, .14, teto); caixa(.008, y - .95, .008, CREME, x, (y + .9) / 2, m * z, teto, false); }
    lados((x, xx) => { for (let i = 0; i < 9; i++) bola(mat(cores[i % 5]), xx, .28 + (i % 3) * .055, -L * .38 + i * L * .095, .008, .04, .04, corpo); });
  }
  if (tipo === 9) { // escolar: focinho, grelha, riscas, sinal de parar e luzes
    caixa(W - .14, .17, L * .22, pintura, 0, .5, -m + L * .13, corpo, false); caixa(.4, .12, .03, PRETO, 0, .48, -m + L * .018, corpo, false);
    for (let i = 0; i < 4; i++) caixa(.36, .012, .035, JANTE, 0, .44 + i * .028, -m + L * .016, corpo, false);
    lados((x, xx) => { for (const y of [.28, .39]) caixa(.022, .035, L * .9, PRETO, xx, y, .02, corpo, false); });
    const stop = malha(new THREE.CylinderGeometry(.12, .12, .025, 8), mat('#d62828'), -W / 2 - .03, .44, -L * .1, corpo, false); stop.rotation.z = Math.PI / 2; caixa(.03, .035, .15, CREME, -W / 2 - .035, .44, -L * .1, corpo, false);
    caixa(.56, .07, .07, PRETO, 0, .955, zIni + .1, teto, false); caixa(.4, .04, .076, CREME, 0, .955, zIni + .1, teto, false);
    lados((x) => bola(x < 0 ? LUZ_V : LUZ_A, x * .33, .97, zIni + .08, .06, .06, .06, teto));
  }
  const luz = (x, y, z, pai, w = .25) => { luzes.push(malha(almofada(w, .1, .16, .045, .02), x < 0 ? LUZ_V : LUZ_A, x, y, z, pai, false)); };
  if (classe === 'policia' || classe === 'ambulancia' || classe === 'bombeiros') {
    const alto = classe === 'bombeiros' ? .9 : ligeiro ? .76 : .9, zt = m - L * (ligeiro ? .26 : .17);
    caixa(.6, .03, .2, PRETO, 0, alto + .005, zt, teto, false);
    luz(-.15, alto + .02, zt, teto); luz(.15, alto + .02, zt, teto);
    luz(-.13, .56, ligeiro ? -m + L * .37 : -m + .17, corpo, .2); luz(.13, .56, ligeiro ? -m + L * .37 : -m + .17, corpo, .2);
    for (const x of [-1, 1]) caixa(.025, .2, L * .4, BRANCO_V, x * (W / 2 + .006), .33, .06, corpo, false); // portas brancas
  }
  if (classe === 'ambulancia') { const zc = -m + L * .17; caixa(.4, .02, .36, BRANCO_V, 0, .9, zc + .1, teto, false); caixa(.34, .03, .11, CRUZ, 0, .912, zc + .1, teto, false); caixa(.11, .03, .34, CRUZ, 0, .912, zc + .1, teto, false); }
  if (classe === 'bombeiros') { for (const x of [-.29, .29]) caixa(.05, .05, L * .74, JANTE, x, .94, .02, teto, false); for (let z = -m * .6; z < m * .7; z += .17) caixa(.58, .025, .04, JANTE, 0, .93, z, teto, false); }
  const seta = new THREE.Mesh(new THREE.PlaneGeometry(.4, len === 3 ? .66 : ligeiro ? .42 : classe === 'ambulancia' ? .44 : .54), MAT_SETA); seta.rotation.x = -Math.PI / 2; seta.position.y = ligeiro ? .775 : .912;
  if (classe === 'carrinha') seta.position.y = [.912, .962, .935, .912, .835, .962, .912, .912, .912, .932][tipo];
  if (classe === 'bombeiros') seta.position.y = .975; if (ligeiro) seta.position.z = -m * .02; if (classe === 'ambulancia') seta.position.z = m * .12; seta.renderOrder = 2; teto.add(seta);
  const parabrisas = malha(almofada(W - .2, .2, .05, .02, .02), VIDRO, 0, .52, -m + .13, corpo, false); parabrisas.rotation.x = ligeiro ? .55 : .3; if (ligeiro) parabrisas.position.z = -m + L * .33;
  // nos que têm capô o vidro encosta ao tejadilho; no descapotável é baixinho
  if (tipo === 4 || tipo === 9) parabrisas.position.z = zIni + .02; if (tipo === 8) { parabrisas.scale.y = .5; parabrisas.position.y = .47; }
  for (const s of [-1, 1]) {
    bola(JANTE, s * .21, .33, -m + .03, .08, .062, .042, corpo); bola(FAROL, s * .21, .33, -m + .015, .064, .048, .042, corpo);
    bola(STOPS, s * .23, .36, m - .02, .065, .048, .035, corpo);
    caixa(.08, .018, .025, PRETO, s * (W / 2 + .01), .5, -m + .26, corpo, false);
    bola(pintura, s * (W / 2 + .07), .52, -m + .26, .042, .05, .032, corpo);
    for (const e of eixos) { const a = malha(geoArco, PRETO, s * (W / 2 - .008), RAIO, -m + e * L, corpo, false); a.scale.x = 1.4; }
  }
  for (const s of [-1, 1]) {
    caixa(.012, .022, L - .42, JANTE, s * (W / 2 + .001), .385, 0, corpo, false);          // friso cromado
    for (let i = 0; i <= (len === 3 ? 3 : 2); i++) {
      const zz = -m + L * (.34 + i * (len === 3 ? .13 : .17));
      caixa(.008, .2, .009, PRETO, s * (W / 2), .33, zz, corpo, false);                     // juntas das portas
      if (i) caixa(.014, .018, .07, JANTE, s * (W / 2 + .004), .345, zz - .07, corpo, false); // puxadores
    }
    if (!ligeiro && [0, 3].includes(tipo)) { const calha = malha(new THREE.CylinderGeometry(.012, .012, L - .55, 8), JANTE, s * .25, .9, .02, teto, false); calha.rotation.x = Math.PI / 2; }
  }
  for (let i = 0; i < 3; i++) caixa(.17, .008, .012, JANTE, 0, .285 + i * .022, -m - .013, corpo, false); // grelha
  bola(PRETO, 0, .3, -m + .015, .1, .042, .03, corpo);
  bola(PRETO, 0, .2, -m + .03, .32, .048, .05, corpo); bola(PRETO, 0, .2, m - .03, .32, .048, .05, corpo);
  caixa(.045, .045, .12, JANTE, .2, .15, m, corpo, false);
  for (const e of eixos) for (const s of [-1, 1]) roda(modelo, rodas, s * (W / 2 - .062), -m + e * L, s);
  if (tipo === 3) { rodas.forEach((r) => { r.scale.setScalar(1.3); r.position.y *= 1.3; }); corpo.position.y = .07; }
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.15, L + .34), MAT_SOMBRA); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .018; modelo.add(sombra);
  const dentro = new THREE.Group(); corpo.children.filter((o) => o.material === BANCO || o.material === PISO).forEach((o) => dentro.add(o)); corpo.add(dentro); dentro.visible = false;
  compactar(corpo, false, [teto, dentro, ...luzes], MAT_CARRO); compactar(dentro, false, [], MAT_CARRO); compactar(teto, false, [seta, ...luzes], MAT_CARRO); rodas.forEach((r) => compactar(r, false, [], MAT_CARRO));
  return { g, eletrico: tipo === 2, modelo, vibra, corpo, rodas, teto, dentro, bancos, traseira: m + .1, eixoTras: -m + eixos[1] * L };
}

// ---------- bonecos: uma só peça lisa, da cor da carrinha que apanham ----------
function fundir(partes) {
  const pos = [], nor = [];
  for (const [geo, x, y, z, ex = 1, ey = 1, ez = 1, rz = 0] of partes) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(ex, ey, ez)));
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return r;
}
const bolinha = new THREE.SphereGeometry(1, 9, 7), bolinhaP = new THREE.SphereGeometry(1, 5, 4);
const torso = new THREE.LatheGeometry([[0, .14], [.085, .145], [.11, .19], [.105, .27], [.075, .32], [0, .34]].map((p) => new THREE.Vector2(...p)), 9);
const bone = new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const pinta = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = cor(hex), n = g.attributes.position.count, a = []; for (let i = 0; i < n; i++) a.push(c.r, c.g, c.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };
function juntar(lista) {
  const pos = [], nor = [], col = [];
  for (const [geo, hex, x, y, z, ex = 1, ey = ex, ez = ex, rz = 0, rx = 0] of lista) {
    const g = pinta(geo, hex);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(ex, ey, ez)));
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array);
  }
  const r = new THREE.BufferGeometry();
  for (const [nome, a] of [['position', pos], ['normal', nor], ['color', col]]) r.setAttribute(nome, new THREE.Float32BufferAttribute(a, 3));
  return r;
}
const MAT_BONECO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, envMapIntensity: .55 });
const PELES = ['#f6c9a0', '#d99b6c', '#a86f4a', '#ffdcbc'], CABELOS = ['#3a2317', '#17120f', '#8a5a2b', '#d9a441'];
const gemeo = new THREE.CylinderGeometry(1, .85, 1, 6);
const pecaPerna = (x) => [[gemeo, '#2f3b5c', x, .1, 0, .043, .11, .043], [bolinha, '#20222b', x, .035, .022, .052, .036, .078]];
const pecaBraco = (s, c, pele) => [[gemeo, c, s * .128, .24, 0, .032, .13, .032, s * .28], [bolinhaP, pele, s * .152, .165, 0, .036]];
const pecaTronco = (c, pele, cab) => [
  [torso, c, 0, 0, 0], [bolinha, pele, 0, .435, 0, .112, .108, .104], [bolinha, cab, 0, .445, -.022, .112, .105, .1],
  [bone, c, 0, .475, -.006, .118, .082, .112, 0, -.12], [bolinha, c, 0, .48, .1, .07, .014, .055],
  [bolinhaP, '#ffffff', -.039, .44, .093, .022, .026, .014], [bolinhaP, '#ffffff', .039, .44, .093, .022, .026, .014],
  [bolinhaP, '#111111', -.037, .44, .108, .011, .015, .007], [bolinhaP, '#111111', .037, .44, .108, .011, .015, .007],
  [bolinhaP, '#a8423a', 0, .39, .096, .026, .008, .008], [bolinhaP, pele, 0, .415, .106, .016]];
function pessoa3d(c, i) {
  const h = CORES[c] ?? '#9aa0ae', pele = PELES[(i * 7 >> 1) % 4], cab = CABELOS[(i * 3) % 4];
  const g = guardada(`p${c}${pele}${cab}`, () => juntar([...pecaTronco(h, pele, cab), ...pecaPerna(-.052), ...pecaPerna(.052), ...pecaBraco(-1, h, pele), ...pecaBraco(1, h, pele)]));
  const p = new THREE.Mesh(g, MAT_BONECO); p.userData = { pessoa: true, h, pele, cab }; p.scale.setScalar(1.1); cena.add(p); return p;
}
// ao embarcar ganha braços e pernas que mexem
function articular(p) {
  const { h, pele, cab } = p.userData;
  p.geometry = guardada(`t${h}${pele}${cab}`, () => juntar(pecaTronco(h, pele, cab)));
  const membro = (chave, pecas, x, y) => { const g = guardada(chave, () => { const b = juntar(pecas); b.translate(-x, -y, 0); return b; }); const m = new THREE.Mesh(g, MAT_BONECO); m.position.set(x, y, 0); p.add(m); return m; };
  p.userData.pernas = [-1, 1].map((s) => membro(`l${s}`, pecaPerna(s * .052), s * .052, .15));
  p.userData.bracos = [-1, 1].map((s) => membro(`b${s}${h}${pele}`, pecaBraco(s, h, pele), s * .11, .3));
}
const mexer = (p, passo, bracos) => { p.userData.pernas?.forEach((m, j) => (m.rotation.x = passo * (j ? -1 : 1))); p.userData.bracos?.forEach((m, j) => { m.rotation.x = -passo * (j ? -1 : 1); m.rotation.z = bracos * (j ? 1 : -1); }); };
const PASSO = .34;
// lugar na fila: um atrás do outro ao longo do caminho
function lugarFila(i) {
  const u = Math.min(1, (i * PASSO + .05) / FILA_C), p = FILA.getPointAt(u), t = FILA.getTangentAt(u), k = 0;
  p.x += t.z * k; p.z -= t.x * k; p.y = .02;
  p.olhar = Math.atan2(-t.x, -t.z);
  return p;
}
const MAX_FILA = Math.floor(FILA_C / PASSO);

// liberta a memória gráfica do que sai do parque
function largar(o) {
  if (!o) return;
  cena.remove(o);
  o.traverse((x) => { if (x.isMesh) x.geometry.dispose(); else if (x.isSprite) x.material.dispose(); });
}

// ---------- fumo ----------
const texFumo = textura(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.55, 'rgba(225,228,232,.55)'); r.addColorStop(1, 'rgba(210,214,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const fumos = [];
function fumo(x, y, z, vx = 0, vz = 0, tam = .28, claro = true) {
  if (fumos.length > 90) return;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFumo, transparent: true, depthWrite: false, color: cor(claro ? '#ffffff' : '#7d828c'), rotation: Math.random() * 6 }));
  s.position.set(x + (Math.random() - .5) * .1, y, z + (Math.random() - .5) * .1); s.scale.setScalar(tam); cena.add(s);
  fumos.push({ s, t: 0, vida: .9 + Math.random() * .5, tam, vx: vx + (Math.random() - .5) * .25, vy: .35 + Math.random() * .3, vz: vz + (Math.random() - .5) * .25, giro: (Math.random() - .5) * 1.5 });
}
const escape = (v, forte = 1, claro) => {
  if (v.obj.eletrico) return;
  const o = v.obj, a = o.g.rotation.y, s = o.g.scale.x, tz = [Math.sin(a), Math.cos(a)], lado = [Math.cos(a), -Math.sin(a)];
  fumo(o.g.position.x + (tz[0] * o.traseira + lado[0] * .2) * s, .2, o.g.position.z + (tz[1] * o.traseira + lado[1] * .2) * s, tz[0] * .5 * forte, tz[1] * .5 * forte, .24 * forte, claro);
};

// ---------- animações ----------
const anims = new Set();
function animar(dur, passo, s = S) { return new Promise((ok) => anims.add({ t: 0, dur, passo, ok, s })); }
const suave = (k) => (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
// caminho por pontos [x,z] com as esquinas arredondadas
function trajeto(pts, raio = .55) {
  const p = pts.map(([x, z]) => new THREE.Vector3(x, 0, z)).filter((v, i, l) => !i || v.distanceTo(l[i - 1]) > .05), c = new THREE.CurvePath();
  let de = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i].clone().sub(p[i - 1]), b = p[i + 1].clone().sub(p[i]), r = Math.min(raio, a.length() / 2, b.length() / 2);
    const antes = p[i].clone().sub(a.normalize().multiplyScalar(r)), depois = p[i].clone().add(b.normalize().multiplyScalar(r));
    c.add(new THREE.LineCurve3(de, antes)); c.add(new THREE.QuadraticBezierCurve3(antes, p[i], depois)); de = depois;
  }
  c.add(new THREE.LineCurve3(de, p[p.length - 1]));
  return c;
}
const marcas = [], geoMarca = new THREE.PlaneGeometry(.11, .2);
function marcaPneu(p, angulo) {
  if (marcas.length > 160) return;
  const o = new THREE.Mesh(geoMarca, new THREE.MeshBasicMaterial({ color: 0x111318, transparent: true, opacity: .5, depthWrite: false }));
  o.rotation.set(-Math.PI / 2, 0, angulo); o.position.set(p.x, .024, p.z); cena.add(o); marcas.push({ o, t: 0 });
}
function fumoPneus(o, forca, marcar) {
  o.g.updateMatrixWorld(true);
  for (const s of [-.33, .33]) {
    const p = o.modelo.localToWorld(new THREE.Vector3(s, 0, o.eixoTras));
    fumo(p.x, .12, p.z, 0, 0, .34 * forca, true);
    if (marcar) marcaPneu(p, o.g.rotation.y);
  }
}
const chiar = () => { tom(1150, .22, 0, 'sawtooth', .018, 850); tom(930, .22, .02, 'square', .012, 760); };
function conduzir(v, pts, { velocidade = 6.5, escala = 1, arranca = true } = {}) {
  const c = trajeto(pts, .75), total = c.getLength(), o = v.obj, e0 = o.g.scale.x, dur = Math.max(.35, total / velocidade + .25);
  let antes = 0, conta = 0, contaPneu = 0, deriva = 0, chiou = false;
  return animar(dur, (k, dt) => {
    const u = Math.min(1, arranca ? suave(k) : k * k), pos = c.getPointAt(u), tg = c.getTangentAt(Math.min(.999, u));
    o.g.position.x = pos.x; o.g.position.z = pos.z;
    const alvo = Math.atan2(-tg.x, -tg.z); let d = alvo - o.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    o.g.rotation.y += d * Math.min(1, dt * 16);
    o.g.scale.setScalar(e0 + (escala - e0) * suave(Math.min(1, Math.max(0, (u - .6) / .4))));
    o.rodas.forEach((r) => (r.rotation.x -= (u - antes) * total / RAIO));
    // na curva a traseira foge e a carroçaria inclina
    const curvar = Math.abs(d) > .12;
    deriva += ((curvar ? Math.max(-.32, Math.min(.32, d * .8)) : 0) - deriva) * Math.min(1, dt * 10);
    o.modelo.rotation.y = deriva; o.corpo.rotation.z = -deriva * .1; o.corpo.rotation.x = Math.sin(k * Math.PI * 2) * .016;
    if (curvar && (contaPneu += dt) > .05) { contaPneu = 0; fumoPneus(o, 1, true); if (!chiou) { chiou = true; chiar(); } }
    if (!curvar && Math.abs(d) < .03) chiou = false;
    if ((conta += dt) > .06) { conta = 0; escape(v, k < .35 ? 1.6 : 1); }
    antes = u;
    if (k === 1) { o.g.rotation.y = alvo; o.corpo.rotation.set(0, 0, 0); o.modelo.rotation.y = 0; }
  });
}

// ---------- jogar ----------
const centro = (v) => { const c = celulas(v); return [gx((c[0][0] + c[c.length - 1][0]) / 2), gz((c[0][1] + c[c.length - 1][1]) / 2)]; };
const escalaLugar = (v) => Math.min(1, 2.3 / (v.len - .1));
function percurso(v, i) {
  const [x, z] = centro(v), lx = LX(i), fim = [[lx, RUA_CIMA], [lx, Z_LUGAR]];
  const [dx, dz] = DIRS[v.dir];
  if (dx && dz) { // em diagonal até à rua, e depois pela rua
    const tx = RUA_X - dx * x, tz = dz < 0 ? z - RUA_CIMA : RUA_BAIXO - z;
    if (tz <= tx) return dz < 0 ? [[x, z], [x + dx * tz, RUA_CIMA], ...fim] : [[x, z], [x + dx * tz, RUA_BAIXO], [dx * RUA_X, RUA_BAIXO], [dx * RUA_X, RUA_CIMA], ...fim];
    return [[x, z], [dx * RUA_X, z + dz * tx], [dx * RUA_X, RUA_CIMA], ...fim];
  }
  if (v.dir === 'U') return [[x, z], [x, RUA_CIMA], ...fim];
  if (v.dir === 'L') return [[x, z], [-RUA_X, z], [-RUA_X, RUA_CIMA], ...fim];
  if (v.dir === 'R') return [[x, z], [RUA_X, z], [RUA_X, RUA_CIMA], ...fim];
  const lado = x < 0 ? -RUA_X : RUA_X;
  return [[x, z], [x, RUA_BAIXO], [lado, RUA_BAIXO], [lado, RUA_CIMA], ...fim];
}
// primeira casa do caminho que está tapada (-1 = livre)
function livre(v, menos = []) {
  const oc = new Set(S.garagens.map((g) => String(g.casa)));
  for (const o of S.veiculos) if (o.estado === 'praca' && o !== v && !menos.includes(o)) celulas(o).forEach((c) => oc.add(String(c)));
  return caminho(v).findIndex((c) => oc.has(String(c)));
}
const porSair = (v) => v.estado === 'praca' || v.estado === 'garagem';
const trancada = (v) => v.chave !== undefined && porSair(S.veiculos[v.chave]);
let tAviso;
function aviso(t, ms = 1500) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), ms); }
async function nao(v, avanco) {
  if (v.aBater) return; v.aBater = true; buzina();
  const [dx, dz] = DIRS[v.dir], g = v.obj.g, x = g.position.x, z = g.position.z, d = (dx && dz ? Math.floor(avanco / 3) * 1.41 : avanco) * CEL + .08;
  escape(v, 1.4, false); escape(v, 1.4, false);
  await animar(.34, (k) => { const s = Math.sin(k * Math.PI) * d; g.position.x = x + dx * s; g.position.z = z + dz * s; v.obj.corpo.rotation.z = Math.sin(k * 24) * .04 * (1 - k); });
  v.aBater = false;
}
async function abrir(v, s) {
  const t = v.obj.teto; v.obj.dentro.visible = true; tom(300, .2, 0, 'sine', .08, 700);
  await animar(.34, (k) => { t.position.y = k * k * 1.6; t.position.z = k * .5; t.rotation.x = k * .9; t.scale.setScalar(1 - k * k); if (k === 1) t.visible = false; }, s);
}
const abanar = (v) => animar(.34, (k) => { const q = v.obj.vibra; q.position.y = Math.abs(Math.sin(k * 34)) * .03; q.rotation.z = Math.sin(k * 42) * .035; if (k === 1) { q.position.y = 0; q.rotation.z = 0; } });

async function tocar(v) {
  if (S.fim || v.estado !== 'praca' || v.aBater || S.modo.duelo?.espera) return;
  if (S.heli) return levarDeHeli(v);
  if (trancada(v)) { nao(v, 0); return aviso('🔒 Está trancada: tira primeiro a carrinha da chave 🔑'); }
  const juntos = v.par === undefined ? [v] : [v, S.veiculos[v.par]];
  const obra = juntos.find(cortado);
  if (obra) { nao(obra, 0); return aviso(obra.cones - saidas() === 1 ? '🚧 Obras: falta sair 1' : `🚧 Obras: faltam sair ${obra.cones - saidas()}`); }
  if (!S.verde && juntos.some((o) => o.sinal)) { nao(v, 0); return aviso('🚦 Espera pelo verde'); }
  for (const o of juntos) { const b = livre(o, juntos); if (b >= 0) return nao(o, b); }
  const vagas = S.lugares.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  if (vagas.length < juntos.length) { juntos.forEach((o) => nao(o, 0)); return aviso(juntos.length > 1 ? '🔗 Vão juntas: precisas de 2 paragens livres' : 'As paragens estão cheias'); }
  S.antes = tirarFoto(); vibrar(15); S.aponta = null; S.porApontar = []; $('#mao')?.remove();
  juntos.forEach((o, i) => sair(o, vagas[i]));
  contarJogada();
}
// a carrinha sai do parque e vai até à paragem
async function sair(v, i) {
  const s = S;
  s.lugares[i] = v; v.estado = 'a-caminho'; v.dentro = 0; v.chegou = ++s.chegadas;
  if (v.misterio) revelar(v);
  limparMarcas(v); soltarPar(v); depoisDeSair(v);
  if (v.obj.eletrico) tom(260, .7, 0, 'sine', .07, 1200); else { motor(); chiar(); }
  for (let n = 0; n < 4; n++) { escape(v, 1.7); fumoPneus(v.obj, 1.2, true); }
  await abanar(v);
  await conduzir(v, percurso(v, i), { escala: escalaLugar(v) });
  if (S !== s) return;
  await abrir(v, s); if (S !== s) return;
  v.estado = 'parado'; etiqueta(v); embarcar();
}
// o que muda no parque quando uma carrinha sai: garagem, cadeados e surpresas
function depoisDeSair(v) {
  if (v.garagem !== undefined) proximaDaGaragem(v.casa);
  S.veiculos.forEach((o) => { if (o.cones && o !== v && o.estado === 'praca') marcar(o); });
  if (v.urgente) { S.salvo = true; aviso('🚑 A ambulância saiu!'); pintarEspecial(); }
  S.veiculos.filter((o) => o.chave === v.id).forEach((o) => { if (o.estado === 'praca') marcar(o); tom(1200, .1, .1); tom(1500, .14, .18); });
  S.veiculos.forEach((o) => { if (o.misterio && o.estado === 'praca' && livre(o) < 0) revelar(o); });
}

function etiqueta(v) { v.tag ??= $('#etiquetas').appendChild(document.createElement('span')); v.tag.textContent = `${v.dentro}/${v.lot}`; posEtiqueta(v); }
function ecra(x, y, z) { const p = new THREE.Vector3(x, y, z).project(camara); return [(p.x + 1) / 2 * jogo.clientWidth, (1 - p.y) / 2 * jogo.clientHeight]; }
function colar(el, x, y, z) { const [a, b] = ecra(x, y, z); el.style.left = `${a}px`; el.style.top = `${b}px`; }
function posEtiqueta(v) { if (v.tag) colar(v.tag, LX(S.lugares.indexOf(v)), 0, Z_LUGAR + 1.38); }
// onde o dedo aponta quando aparece uma coisa nova
const APONTA = {
  misterio: () => ondeEsta(S.veiculos.find((v) => v.misterio && v.estado === 'praca')),
  garagem: () => S.garagens.length && [gx(S.garagens[0].casa[0]), 1, gz(S.garagens[0].casa[1])],
  ocultos: () => [-3.55, .5, -9.55],
  chave: () => ondeEsta(S.veiculos[S.veiculos.find((v) => v.chave !== undefined && v.estado === 'praca')?.chave]),
  par: () => ondeEsta(S.veiculos.find((v) => v.par !== undefined && v.estado === 'praca')),
  ambulancia: () => ondeEsta(S.veiculos.find((v) => v.urgente && v.estado === 'praca')),
  cones: () => ondeEsta(S.veiculos.find((v) => v.cones && v.estado === 'praca')),
  sinal: () => ondeEsta(S.veiculos.find((v) => v.sinal && v.estado === 'praca')),
};
function ondeEsta(v) { if (!v) return null; const [x, z] = centro(v); return [x, .7, z]; }
// uma coisa de cada vez: quando o dedo sai de uma, passa à seguinte
function apontar() {
  const k = S.porApontar?.shift();
  if (!k) return;
  const onde = APONTA[k]?.();
  if (!onde) return apontar();
  S.aponta = onde; ensinar();
  const s = S; setTimeout(() => { if (S === s && s.aponta === onde) { s.aponta = null; $('#mao')?.remove(); apontar(); } }, 4000);
}
function ensinar() {
  $('#mao')?.remove();
  if (S.aponta) { const m = jogo.appendChild(document.createElement('div')); m.id = 'mao'; m.className = 'novo'; m.textContent = '👆'; return colar(m, ...S.aponta); }
  if (S.modo.n !== 1 || S.antes || S.lugares.some(Boolean)) return;
  const v = S.ordem.map((i) => S.veiculos[i]).find((o) => o.estado === 'praca' && o.cor === S.fila[0] && livre(o) < 0) ?? S.veiculos[S.ordem[0]];
  const m = jogo.appendChild(document.createElement('div')); m.id = 'mao'; m.textContent = '👆';
  const [x, z] = centro(v); colar(m, x, .7, z);
}
function posEtiquetas() { if ($('#mao')) ensinar(); S?.veiculos.forEach(posEtiqueta); colar($('#espera'), -3.55, .9, -9.55); S?.casas?.forEach((c, i) => colar(c.tag, gx(S.garagens[i].casa[0]), .95, gz(S.garagens[i].casa[1]))); }

// ---- fila ----
const CINZA = 8;
function arrumarFila() {
  while (S.pessoas.length < Math.min(MAX_FILA, S.fila.length)) {
    const i = S.pessoas.length, escondido = S.oculto[i] && i > 8, p = pessoa3d(escondido ? CINZA : S.fila[i], S.total - S.fila.length + i);
    p.userData.escondido = escondido; p.scale.setScalar(1.55); p.position.copy(lugarFila(Math.min(MAX_FILA - 1, i + 3))); S.pessoas.push(p);
  }
  S.pessoas.forEach((p, i) => {
    if (p.userData.escondido && i <= 8) { // aproxima-se e mostra a cor
      const q = pessoa3d(S.fila[i], i); q.scale.copy(p.scale); q.position.copy(p.position); q.rotation.copy(p.rotation); cena.remove(p); S.pessoas[i] = p = q;
    }
    p.userData.alvo = lugarFila(i);
  });
  $('#espera').innerHTML = `<b>${S.fila.length}</b>à espera`;
}
function refazerFila() {
  S.pessoas.forEach((p) => cena.remove(p)); S.pessoas = []; arrumarFila();
  S.pessoas.forEach((p) => { p.position.copy(p.userData.alvo); p.rotation.y = p.userData.alvo.olhar; });
  sujo = true;
}
// o boneco corre até à carrinha, salta e senta-se no banco
async function sentar(p, v, banco, s) {
  const o = v.obj, de = p.position.clone(), porta = new THREE.Vector3(o.g.position.x, .02, o.g.position.z - (v.len - .1) / 2 * o.g.scale.x - .12);
  p.userData.alvo = null; p.rotation.set(0, Math.atan2(porta.x - de.x, porta.z - de.z), 0); articular(p);
  await animar(.3, (k) => { p.position.lerpVectors(de, porta, k); p.position.y += Math.abs(Math.sin(k * Math.PI * 3)) * .09; mexer(p, Math.sin(k * Math.PI * 4) * 1.1, .2); }, s);
  o.g.updateMatrixWorld(true); o.corpo.attach(p);
  const a = p.position.clone(), giro = p.rotation.y, tam = p.scale.x;
  await animar(.24, (k) => {
    p.position.lerpVectors(a, banco, k); p.position.y += Math.sin(k * Math.PI) * .55;
    p.rotation.set(0, giro * (1 - k), 0); p.scale.setScalar(tam + (1.22 - tam) * k); mexer(p, -k * 1.3, Math.sin(k * Math.PI) * 2.4);
  }, s);
  tom(500 + v.sentados++ * 45, .07);
  animar(.2, (k) => { p.scale.set(1.22 + Math.sin(k * Math.PI) * .14, 1.22 - Math.sin(k * Math.PI) * .24, 1.22 + Math.sin(k * Math.PI) * .14); o.corpo.position.y = -Math.sin(k * Math.PI) * .035; }, s);
}
async function partir(v, s) {
  await animar(.35, () => {}, s); if (S !== s) return;
  await animar(.45, (k) => { v.obj.corpo.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * .1; v.passageiros.forEach((p) => mexer(p, -1.3, Math.sin(k * Math.PI) * 2.6)); }, s);
  v.tag.remove(); v.tag = null; motor(); combo();
  if (v.tipo === 'policia' || v.tipo === 'ambulancia' || v.tipo === 'bombeiros') for (let i = 0; i < 4; i++) tom(i % 2 ? 660 : 880, .18, i * .2, 'square', .025);
  const x = v.obj.g.position.x;
  conduzir(v, [[x, v.obj.g.position.z], [x, Z_SAIDA], [9, Z_SAIDA]], { velocidade: 7.5, escala: v.obj.g.scale.x, arranca: false }).then(() => largar(v.obj.g));
  await animar(.32, () => {}, s); if (S !== s) return;
  s.lugares[s.lugares.indexOf(v)] = null;
  s.saindo--; embarcar();
}
// várias carrinhas cheias de seguida: festeja-se cada vez mais alto
const COMBOS = ['Boa!', 'Incrível!', 'Espetacular!', 'Lendário!'];
function combo() {
  const agora = performance.now();
  S.combo = agora - (S.ultimaCheia ?? -1e9) < 3000 ? S.combo + 1 : 1; S.ultimaCheia = agora;
  dados.cheias = (dados.cheias ?? 0) + 1; dados.combo = Math.max(dados.combo ?? 0, S.combo);
  avancar('cheias'); if (S.combo === 2) avancar('combos'); if (S.combo === 4) avancar('combo');
  // vai para o servidor no fim do nível, junto com o resto do progresso
  if (S.combo < 2) return;
  const forca = Math.min(S.combo - 2, 3);
  $('#combo')?.remove();
  const c = jogo.appendChild(document.createElement('div')); c.id = 'combo'; c.className = `c${forca}`;
  c.innerHTML = `<b>${COMBOS[forca]}</b><i translate="no">x${S.combo}</i>`;
  setTimeout(() => c.remove(), 1300);
  for (let i = 0; i <= forca + 1; i++) tom(523 * 2 ** ((forca * 2 + i * 4) / 12), .14, i * .08, 'triangle', .06);
  vibrar(20 + forca * 15);
  if (forca >= 2) confetes();
}
async function embarcar() {
  if (S.ocupado) return;
  const s = S; s.ocupado = true;
  while (S === s && s.fila.length) {
    const v = s.lugares.filter((x) => x && x.estado === 'parado' && x.cor === s.fila[0]).sort((a, b) => a.chegou - b.chegou)[0];
    if (!v) break;
    s.fila.shift(); s.oculto.shift();
    const p = s.pessoas.shift(), banco = v.obj.bancos[v.dentro];
    v.dentro++; v.tag.textContent = `${v.dentro}/${v.lot}`; arrumarFila();
    v.passageiros.push(p);
    const entrou = sentar(p, v, banco, s);
    if (v.dentro === v.lot) { v.estado = 'foi'; s.saindo++; entrou.then(() => { if (S === s) partir(v, s); }); }
    await animar(.1, () => {}, s);
    if (S !== s) return;
  }
  s.ocupado = false;
  if (S === s && !s.saindo) avaliar();
}

// ---------- montar o nível (do início ou a partir de uma fotografia, para desfazer) ----------
function tirarFoto() {
  return {
    chegou: S.veiculos.map((v) => v.chegou), chegadas: S.chegadas, inicio: S.inicio,
    jogadas: S.jogadas,
    estados: S.veiculos.map((v) => (v.estado === 'a-caminho' ? 'parado' : v.estado)), dentro: S.veiculos.map((v) => v.dentro),
    lugares: S.lugares.map((v) => (v && v.estado !== 'foi' ? v.id : null)), fila: S.fila.slice(), oculto: S.oculto.slice(), vistas: S.veiculos.map((v) => !v.misterio), ajudas: S.ajudas,
  };
}
function fazerCarrinha(v) {
  const tipo = dados.feitios[(v.id + S.semente) % dados.feitios.length];
  v.obj = veiculo3d(v.misterio ? '#6d7282' : CORES[v.cor], v.len, v.tipo === 'carrinha' ? tipo : 0, v.misterio ? 'carrinha' : v.tipo);
  const [x, z] = centro(v), [dx, dz] = DIRS[v.dir];
  v.obj.g.position.set(x, 0, z); v.obj.g.rotation.y = Math.atan2(-dx, -dz); v.obj.g.scale.setScalar(CEL);
  v.obj.g.userData.v = v; cena.add(v.obj.g);
}
function desmontar() {
  if (!S) return;
  S.veiculos.forEach((v) => { if (v.obj) largar(v.obj.g); largar(v.elo); });
  S.casas.forEach((c) => largar(c.g)); S.helis.forEach(largar);
  anims.clear(); $('#etiquetas').innerHTML = '';
  cena.children.filter((o) => o.userData.pessoa).forEach((o) => cena.remove(o));
}
function montar(modo, foto) {
  const antigo = S?.nivelDados, semente = modo.diario ? modo.diario : modo.semente ?? modo.n;
  const anterior = foto ? S : null;
  desmontar();
  const n = foto && antigo ? antigo : gerar(modo.diario ? 14 : dificil(modo.n) ? modo.n + 7 : modo.n, semente, modo.diario || modo.semente ? semente % FORMAS.length : modo.n < 3 ? 0 : (modo.n - 3) % FORMAS.length, modo.diario ? 50 : modo.n);
  S = {
    modo, semente, nivelDados: n, garagens: n.garagens, casas: [],
    veiculos: n.veiculos.map((v) => ({ ...v, estado: v.garagem > 0 ? 'garagem' : 'praca', dentro: 0, sentados: 0, passageiros: [] })),
    fila: (foto?.fila ?? n.fila).slice(), oculto: (foto?.oculto ?? n.oculto).slice(), total: n.fila.length, ordem: n.ordem,
    lugares: Array(foto ? foto.lugares.length : LUGARES).fill(null), pessoas: [], fim: false, ocupado: false, saindo: 0, ajudas: foto?.ajudas ?? 0, heli: false, chegadas: foto?.chegadas ?? 0, inicio: modo.duelo?.t0 ?? foto?.inicio ?? performance.now(), antes: null, helis: [],
  };
  montarMundo(cenarioDe(S));
  porRegras(anterior, foto);
  for (const v of S.veiculos) {
    if (foto) { v.estado = foto.estados[v.id]; v.dentro = foto.dentro[v.id]; v.sentados = v.dentro; if (foto.vistas[v.id]) v.misterio = false; v.chegou = foto.chegou[v.id]; }
    if (v.estado === 'garagem' || v.estado === 'foi') continue;
    fazerCarrinha(v);
  }
  if (foto) foto.lugares.forEach((id, i) => {
    if (id === null) return;
    const v = S.veiculos[id]; S.lugares[i] = v; v.estado = 'parado';
    v.obj.g.position.set(LX(i), 0, Z_LUGAR); v.obj.g.rotation.y = 0; v.obj.g.scale.setScalar(escalaLugar(v)); v.obj.teto.visible = false; v.obj.dentro.visible = true;
    for (let j = 0; j < v.dentro; j++) { const p = pessoa3d(v.cor, j); delete p.userData.pessoa; articular(p); v.obj.corpo.add(p); p.position.copy(v.obj.bancos[j]); p.scale.setScalar(1.22); p.userData.pessoa = false; v.passageiros.push(p); }
  });
  S.veiculos.forEach((v) => { if (v.estado === 'praca') marcar(v); });
  pintarEspecial();
  desenharParque();
  S.garagens.forEach((_, i) => fazerGaragem(i));
  refazerFila();
  document.body.classList.toggle('duelo', !!modo.duelo);
  $('#nivel').textContent = modo.duelo ? modo.duelo.titulo : modo.diario ? 'Desafio do dia' : S.especial === 'ponta' ? `⏱️ Nível ${modo.n}` : S.especial === 'ambulancia' ? `🚑 Nível ${modo.n}` : dificil(modo.n) ? `💀 Nível ${modo.n}` : `Nível ${modo.n}`;
  $('#painel').classList.remove('on'); mostrarExtras(); sujo = true;
  S.lugares.forEach((v) => v && etiqueta(v)); posEtiquetas(); pintarBarra(); ensinar();
}

// ---- níveis especiais (de 10 em 10) e obstáculos ----
const especialDe = (modo) => (modo.n >= 100 && modo.n % 10 === 0 && !modo.duelo && !modo.diario && !modo.semente ? (modo.n % 20 === 10 ? 'ponta' : 'ambulancia') : null);
const saidas = () => S.veiculos.filter((o) => !porSair(o)).length;
// as obras só tapam enquanto houver outra carrinha que possa sair: assim o nível nunca fica sem saída
function cortado(v) {
  if (!v.cones || saidas() >= v.cones) return false;
  return S.veiculos.some((o) => o !== v && o.estado === 'praca' && !(o.cones > saidas()) && !trancada(o) && livre(o, o.par === undefined ? [o] : [o, S.veiculos[o.par]]) < 0);
}
// escolhe pela ordem que resolve o nível: quem fica com uma regra continua a poder sair a tempo
function porRegras(anterior, foto) {
  const n = S.modo.diario || S.modo.duelo || S.modo.semente ? 0 : S.modo.n;
  S.especial = especialDe(S.modo); S.verde = true; S.jogadas = foto?.jogadas ?? 0;
  if (!n) return;
  const boas = S.ordem.map((id, i) => ({ v: S.veiculos[id], i })).filter(({ v }) => v.garagem === undefined && v.par === undefined && v.chave === undefined && v.abre === undefined && !v.misterio);
  // de preferência as que no início têm o caminho livre, para se notar a regra
  const oc = (v) => { const c = new Set(S.veiculos.filter((o) => o !== v && !(o.garagem > 0)).flatMap(celulas).map(String)); return caminho(v).some((p) => c.has(String(p))); };
  const duas = (min) => { const l = boas.filter((x) => x.i >= min), soltas = l.filter((x) => !oc(x.v)), de = soltas.length >= 2 ? soltas : l; return [...new Set([de[Math.floor(de.length * .2)], de[Math.floor(de.length * .7)]])].filter(Boolean); };
  if (!S.especial && n >= 175 && n % 4 === 2) duas(4).forEach(({ v, i }, k) => (v.cones = Math.min(i, 4 + k * 4)));
  if (!S.especial && n >= 200 && n % 4 === 3) duas(2).forEach(({ v }) => (v.sinal = true));
  if (S.especial === 'ponta') { S.tempo = Math.round(30 + 3.5 * S.veiculos.length); S.resto = anterior?.resto ?? S.tempo; }
  if (S.especial === 'ambulancia') {
    const meio = Math.floor(S.ordem.length * .5), l = boas.filter((x) => x.i >= meio), de = [l.filter((x) => oc(x.v) && x.v.lot === 6), l.filter((x) => x.v.lot === 6), l, boas].find((a) => a.length);
    const { v, i } = de[0];
    v.urgente = true; if (v.lot === 6) v.tipo = 'ambulancia'; S.limite = i + 4;
  }
}
function peca(v, geo, cor, x, y, z, brilho = 0) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: .5, emissive: cor, emissiveIntensity: brilho }));
  m.position.set(x, y, z); v.obj.g.add(m); v.marcas.push(m); return m;
}
const desenhos = new Map();
// um desenho grande por cima da carrinha, que se percebe visto de cima
function cartaz(v, chave, w, h, largura, desenhar) {
  const t = desenhos.get(chave) ?? desenhos.set(chave, textura(w, h, desenhar)).get(chave);
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false }));
  m.scale.set(largura, largura * h / w, 1); m.position.set(0, 1.5, 0); m.renderOrder = 7; v.obj.g.add(m); v.marcas.push(m);
}
const caixaRedonda = (g, x, y, w, h, r, fundo, borda) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fundo; g.fill(); g.strokeStyle = borda; g.lineWidth = 9; g.stroke(); };
function porCones(v) {
  const falta = v.cones - saidas();
  cartaz(v, 'obra' + falta, 256, 160, 1.3, (g) => {
    // dois cones e, no meio, quantas carrinhas faltam
    for (const x of [46, 210]) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 34, 134); g.lineTo(x - 34, 134); g.closePath(); g.fillStyle = '#ff7a12'; g.fill(); g.strokeStyle = '#1c2147'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - 18, 70, 36, 20); caixaRedonda(g, x - 42, 128, 84, 22, 8, '#ff7a12', '#1c2147'); }
    caixaRedonda(g, 82, 34, 92, 96, 22, '#ffd23f', '#1c2147');
    g.fillStyle = '#1c2147'; g.font = '900 68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(falta), 128, 85);
  });
}
function porSemaforo(v) {
  cartaz(v, 'sinal' + S.verde, 120, 216, .62, (g) => {
    caixaRedonda(g, 10, 8, 100, 200, 34, '#232838', '#fff');
    [[62, !S.verde, '#ff3b30', '#4a1c1c'], [154, S.verde, '#2bff6a', '#173d24']].forEach(([y, acesa, sim, nao]) => { g.beginPath(); g.arc(60, y, 36, 0, 7); g.fillStyle = acesa ? sim : nao; g.shadowColor = sim; g.shadowBlur = acesa ? 28 : 0; g.fill(); g.shadowBlur = 0; });
  });
}
function contarJogada() {
  S.jogadas++;
  if (S.especial !== 'ambulancia') return;
  pintarEspecial();
  if (S.jogadas >= S.limite && S.veiculos.some((v) => v.urgente && porSair(v))) perderEspecial('A ambulância ficou presa!', 'Tinha de sair em menos jogadas. Abre-lhe caminho mais cedo.');
}
function perderEspecial(titulo, texto) {
  const s = S;
  s.fim = true; tom(200, .3, 0, 'sawtooth'); tom(150, .4, .2, 'sawtooth');
  if (!s.falhou) { s.falhou = true; (dados.falhas ??= {})[s.modo.n] = Math.min(999, (dados.falhas[s.modo.n] ?? 0) + 1); guardar(); }
  setTimeout(() => { if (S === s) painel(titulo, texto, [['Tentar outra vez', () => montar(s.modo)], ['Ver níveis', irMapa, true]], 'mal'); }, 600);
}
function pintarEspecial() {
  let e = $('#especial');
  if (!S.especial) return e?.remove();
  e ??= $('#nivel').parentNode.appendChild(Object.assign(document.createElement('em'), { id: 'especial' }));
  const falta = S.especial === 'ponta' ? Math.max(0, Math.ceil(S.resto)) : Math.max(0, S.limite - S.jogadas);
  const texto = S.especial === 'ponta' ? `Hora de ponta · ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}` : S.salvo || !S.veiculos.some((v) => v.urgente && porSair(v)) ? '🚑 A ambulância saiu!' : falta === 1 ? '🚨 Ambulância: 1 jogada' : `🚨 Ambulância: ${falta} jogadas`;
  if (e.textContent !== texto) e.textContent = texto;
  e.className = falta <= (S.especial === 'ponta' ? 15 : 3) && !S.salvo ? 'aperta' : '';
}
let relogioEspecial = performance.now(), semaforo = 0;
setInterval(() => {
  const agora = performance.now(), dt = Math.min(.5, (agora - relogioEspecial) / 1000); relogioEspecial = agora;
  // o tempo para com uma janela aberta, no mapa ou com a aplicação escondida
  if (!S || S.fim || document.hidden || $('#painel').classList.contains('on') || tapado()) return;
  if (S.veiculos.some((v) => v.sinal && v.estado === 'praca') && (semaforo += dt) >= 3) { semaforo = 0; S.verde = !S.verde; S.veiculos.forEach((v) => { if (v.sinal && v.estado === 'praca') marcar(v); }); }
  if (S.especial !== 'ponta' || !S.fila.length) return;
  S.resto -= dt; pintarEspecial();
  if (S.resto <= 0) perderEspecial('Acabou o tempo!', 'Era hora de ponta. Tenta ser mais rápido.');
}, 200);

// ---- cadeados, chaves, carrinhas ligadas, surpresas e garagem ----
const OUROS = ['#ffc531', '#c9d2e0'];
const placas = new Map();
function placa(texto, fundo) {
  const t = placas.get(texto + fundo) ?? placas.set(texto + fundo, textura(96, 96, (g) => { g.fillStyle = fundo; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.strokeStyle = '#1c2147'; g.lineWidth = 7; g.stroke(); g.font = '52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1c2147'; g.fillText(texto, 48, 52); })).get(texto + fundo);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.setScalar(.55); s.renderOrder = 6; return s;
}
function marcar(v) {
  limparMarcas(v); v.marcas = [];
  const poe = (texto, fundo, z = 0) => { const p = placa(texto, fundo); p.position.set(0, 1.25, z); v.obj.g.add(p); v.marcas.push(p); };
  if (trancada(v)) poe('🔒', OUROS[v.cadeado]);
  if (v.abre !== undefined && porSair(S.veiculos[v.abre])) poe('🔑', OUROS[v.cadeado]);
  if (v.misterio) poe('?', '#ffffff');
  if (v.par !== undefined && porSair(S.veiculos[v.par])) { poe('🔗', '#ffffff', .35); ligar(v); }
  if (v.cones && !cortado(v)) v.cones = 0;
  if (v.cones) porCones(v);
  if (v.sinal) porSemaforo(v);
  if (v.urgente) poe('🚨', '#ffffff');
  sujo = true;
}
function limparMarcas(v) { v.marcas?.forEach((m) => { v.obj.g.remove(m); m.material.dispose(); }); v.marcas = []; sujo = true; }
function ligar(v) {
  const o = S.veiculos[v.par]; if (v.id > o.id || v.elo) return;
  const [ax, az] = centro(v), [bx, bz] = centro(o), a = new THREE.Vector3(ax, .95, az), b = new THREE.Vector3(bx, .95, bz), d = b.clone().sub(a);
  v.elo = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, d.length(), 8), mat('#3b4154', { metalness: .8, roughness: .3 }));
  v.elo.position.copy(a).add(b).multiplyScalar(.5); v.elo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); cena.add(v.elo);
}
function soltarPar(v) { if (v.par === undefined) return; for (const o of [v, S.veiculos[v.par]]) if (o.elo) { largar(o.elo); o.elo = null; } }
function revelar(v) {
  v.misterio = false;
  const velho = v.obj; fazerCarrinha(v);
  v.obj.g.position.copy(velho.g.position); v.obj.g.rotation.copy(velho.g.rotation); largar(velho.g); v.marcas = [];
  if (v.estado === 'praca') { marcar(v); animar(.35, (k) => v.obj.g.scale.setScalar(CEL * (1 + Math.sin(k * Math.PI) * .18))); }
  tom(880, .1); tom(1320, .16, .08);
}
function fazerGaragem(i) {
  const dg = S.garagens[i], g = new THREE.Group(), [dx, dz] = DIRS[dg.dir];
  malha(almofada(.94, .7, .9, .12, .04), mat('#f4e2c4'), 0, 0, 0, g, false);
  const perfil = new THREE.Shape(); perfil.moveTo(-.54, 0); perfil.lineTo(0, .34); perfil.lineTo(.54, 0);
  malha(new THREE.ExtrudeGeometry(perfil, { depth: .96, bevelEnabled: false }), mat('#c8502f'), 0, .68, -.48, g, false);
  caixa(.68, .52, .06, mat('#39415c'), 0, .26, -.45, g, false);
  for (let i = 0; i < 4; i++) caixa(.66, .02, .03, mat('#8d96b5'), 0, .1 + i * .11, -.485, g, false);
  g.scale.setScalar(CEL); g.position.set(gx(dg.casa[0]), 0, gz(dg.casa[1])); g.rotation.y = Math.atan2(-dx, -dz);
  cena.add(g); S.casas[i] = { g, tag: $('#etiquetas').appendChild(document.createElement('span')) }; contarGaragem(i);
}
function contarGaragem(i) { const n = S.garagens[i].ids.filter((id) => S.veiculos[id].estado === 'garagem').length, t = S.casas[i].tag; t.textContent = n ? `❓ ×${n}` : 'vazia'; t.style.fontSize = '17px'; }
function proximaDaGaragem(i) {
  const dg = S.garagens[i], id = dg.ids.find((x) => S.veiculos[x].estado === 'garagem');
  if (id === undefined) return contarGaragem(i);
  const v = S.veiculos[id]; v.estado = 'praca'; fazerCarrinha(v);
  const g = v.obj.g, [x, z] = centro(v), [ox, oz] = [gx(dg.casa[0]), gz(dg.casa[1])];
  g.position.set(ox, 0, oz); g.scale.setScalar(.4 * CEL);
  animar(.45, (k) => { g.position.x = ox + (x - ox) * suave(k); g.position.z = oz + (z - oz) * suave(k); g.scale.setScalar(CEL * (.4 + .6 * suave(k))); if (k === 1) marcar(v); });
  contarGaragem(i);
}

// ---------- ajudas ----------
// as ganhas gastam-se primeiro; só depois as compradas
const tem = (q) => dados.ajudas[q] + window.CARRINHA.pagas(q);
function gastar(qual) { if (dados.ajudas[qual] > 0) dados.ajudas[qual]--; else window.CARRINHA.usar(qual); S.ajudas++; guardar(); pintarBarra(); }
function pintarBarra() {
  if (!S) return;
  for (const q of ['desfazer', 'ordenar', 'heli', 'remix']) { const b = $(`#${q}`); b.querySelector('i').textContent = tem(q); b.classList.toggle('sem', !tem(q)); }
  $('#heli').classList.toggle('on', S.heli);
  $('#mais').disabled = S.lugares.length >= MAX_LUGARES;
  $('#mais i').textContent = S.lugares.length > LUGARES ? `🚁${tem('heli')}` : ''; $('#mais i').style.display = S.lugares.length > LUGARES && S.lugares.length < MAX_LUGARES ? '' : 'none';
}
const INFO_AJUDA = {
  desfazer: ['Desfazer', 'Volta atrás na última jogada.'],
  ordenar: ['Ordenar a fila', 'Põe à frente da fila as pessoas das carrinhas que estão na paragem.'],
  remix: ['Remix', 'Troca as cores de algumas carrinhas do parque.'],
  heli: ['Levar de helicóptero', 'O helicóptero tira uma carrinha do parque e leva-a para a paragem.'],
};
const desenhoAjuda = (q) => $(`#${q} svg`).outerHTML.replace('<svg ', '<svg class="aj" ');
function fecharAjuda() { $('#painel').classList.remove('on'); if (S?.fim) voltarAoJogo(); else avaliar(); }
function semAjuda(q) {
  const venda = window.CARRINHA.loja(), p = $('#painel'), [nome, faz] = INFO_AJUDA[q], pack = venda?.packs[0];
  fecharEcra();
  p.innerHTML = `<div><h2>${nome}</h2><div class="aj-d">${desenhoAjuda(q)}</div><p><b>Acabaram-se.</b> <span>${faz}</span></p>
    ${pack ? `<div class="kit">${Object.keys(INFO_AJUDA).map((k) => `<span>${desenhoAjuda(k)}<i>+${pack.n}</i></span>`).join('')}</div><button class="pack"><b>Pacote de ajudas</b><span>${preco(pack.preco)}</span></button>` : ''}
    <small>Ganhas +1 de cada de 5 em 5 níveis e no desafio do dia.</small><button class="fraco">${pack ? 'Agora não' : 'Continuar a jogar'}</button></div>`;
  p.classList.add('on');
  p.querySelector('.pack')?.addEventListener('click', lojaAjudas);
  p.querySelector('.fraco').onclick = fecharAjuda;
}
const preco = (c) => (c / 100).toLocaleString({ en: 'en-GB', es: 'es-ES' }[window.CARRINHA.lingua] ?? 'pt-PT', { style: 'currency', currency: 'EUR' });
function lojaAjudas() {
  const venda = window.CARRINHA.loja(), p = $('#painel');
  if (!venda) return;
  fecharEcra();
  p.innerHTML = `<div><h2>Ajudas</h2><p>Ganhas +1 de cada de 5 em 5 níveis e no desafio do dia. Também podes comprar:</p>
    <label class="aceito"><input type="checkbox"> <span>Peço a entrega imediata e sei que perco o direito de livre resolução de 14 dias.</span></label>
    ${venda.packs.map((k) => `<button class="pack" data-pack="${k.id}" disabled>${miniIcone(k === venda.packs[0] ? 'saco' : 'tesouro', '')}<b>+${k.n} de cada ajuda</b><span>${preco(k.preco)}</span></button>`).join('')}
    <small>Desfazer, ordenar, remix e levar. Pagamento seguro pela Stripe.</small>
    <small><a href="../termos/" target="_blank" rel="noopener">Condições de compra</a></small>
    <small class="quem" translate="no">${String(`${venda.vendedor.nome} · ${venda.vendedor.contacto}`).replace(/[<>&"]/g, '')}</small>
    <button class="fraco">Fechar</button></div>`;
  p.classList.add('on');
  const packs = p.querySelectorAll('[data-pack]');
  p.querySelector('input').onchange = (e) => packs.forEach((b) => (b.disabled = !e.target.checked));
  packs.forEach((b) => (b.onclick = async () => {
    packs.forEach((o) => (o.disabled = true));
    const erro = await window.CARRINHA.comprar(b.dataset.pack);
    if (erro) { aviso(erro, 2600); packs.forEach((o) => (o.disabled = false)); }
  }));
  p.querySelector('.fraco').onclick = () => { p.classList.remove('on'); if (S?.fim) voltarAoJogo(); else avaliar(); };
}
function desfazer() {
  if (S.fim && !$('#painel').classList.contains('on')) return;
  if (!S.antes) return aviso('Ainda não há jogada para desfazer');
  if (!tem('desfazer')) return semAjuda('desfazer');
  const foto = S.antes; foto.ajudas = S.ajudas;
  while (foto.lugares.length < S.lugares.length) foto.lugares.push(null); montar(S.modo, foto); gastar('desfazer'); tom(500, .2, 0, 'sine', .08, 250); embarcar();
}
function ordenar() {
  if (S.fim) return;
  const parados = S.lugares.filter((v) => v && v.estado === 'parado' && v.dentro < v.lot);
  if (!parados.length) return aviso('Primeiro leva uma carrinha até à paragem');
  if (!tem('ordenar')) return semAjuda('ordenar');
  const frente = [], resto = S.fila.map((c, i) => [c, S.oculto[i]]);
  for (const v of parados) for (let falta = v.lot - v.dentro, i = 0; falta && i < resto.length;) { if (resto[i][0] === v.cor) { frente.push([v.cor, false]); resto.splice(i, 1); falta--; } else i++; }
  const nova = [...frente, ...resto];
  S.fila = nova.map((x) => x[0]); S.oculto = nova.map((x) => x[1]); S.antes = null;
  gastar('ordenar'); refazerFila(); [523, 659, 784].forEach((f, i) => tom(f, .1, i * .07)); embarcar();
}
// troca as cores entre veículos do mesmo tamanho, para os que estão livres servirem a fila
function remix() {
  if (S.fim) return;
  if (!tem('remix')) return semAjuda('remix');
  const praca = S.veiculos.filter((v) => v.estado === 'praca'), solto = (v) => !trancada(v) && v.par === undefined && livre(v) < 0;
  const vivos = new Set(praca.filter(solto).map((v) => v.cor)), trocados = new Set(), coresFila = [];
  for (const c of S.fila) if (!coresFila.includes(c)) coresFila.push(c);
  let feitas = 0;
  for (const c of coresFila) {
    if (feitas >= 3) break;
    if (vivos.has(c) || S.lugares.some((v) => v && v.cor === c && v.dentro < v.lot)) continue;
    for (const f of praca.filter((v) => solto(v) && !trocados.has(v))) {
      const d = praca.find((v) => v !== f && v.cor === c && v.lot === f.lot && !solto(v) && !trocados.has(v));
      if (!d) continue;
      d.cor = f.cor; f.cor = c; trocados.add(f).add(d); feitas++; break;
    }
  }
  if (!feitas) return aviso('Agora não há nada para misturar');
  trocados.forEach((v) => { v.misterio = false; revelar(v); });
  S.antes = null; gastar('remix'); [392, 523, 659, 784].forEach((f, i) => tom(f, .1, i * .06));
}
function pedirHeli() {
  if (S.fim) return;
  if (S.heli) { S.heli = false; return pintarBarra(); }
  if (!tem('heli')) return semAjuda('heli');
  if (!S.lugares.includes(null)) return aviso('Precisas de uma paragem livre');
  S.heli = true; pintarBarra(); aviso('🚁 Toca na carrinha que queres levar, mesmo tapada', 2200);
}
function helicoptero() {
  const g = new THREE.Group(), m = mat('#e8283c', { roughness: .3, metalness: .3 }), p = mat('#20232b');
  bola(m, 0, 0, 0, .36, .3, .5, g); bola(mat('#bfe8ff', { roughness: .1 }), 0, .03, -.32, .24, .2, .22, g);
  caixa(.09, .09, .72, m, 0, .03, .7, g, false); caixa(.04, .3, .14, m, 0, .18, 1.05, g, false);
  const helice = new THREE.Group(); helice.position.y = .37; g.add(helice);
  caixa(2, .02, .11, p, 0, 0, 0, helice, false); caixa(.11, .02, 2, p, 0, 0, 0, helice, false);
  caixa(.02, .55, .02, p, 0, -.5, 0, g, false);
  return { g, helice };
}
async function levarDeHeli(v) {
  const i = S.lugares.indexOf(null); if (i < 0) return;
  const s = S; S.heli = false; S.antes = tirarFoto(); gastar('heli');
  if (v.par !== undefined) { const o = S.veiculos[v.par]; o.par = undefined; soltarPar(v); v.par = undefined; marcar(o); }
  s.lugares[i] = v; v.estado = 'a-caminho'; v.dentro = 0; v.chegou = ++s.chegadas;
  if (v.misterio) revelar(v);
  limparMarcas(v); depoisDeSair(v); contarJogada();
  if (v.chave !== undefined && S.veiculos[v.chave].estado === 'praca') marcar(S.veiculos[v.chave]);
  const h = helicoptero(), g = v.obj.g, [x, z] = centro(v); cena.add(h.g); s.helis.push(h.g);
  const gira = (dt) => (h.helice.rotation.y += dt * 30), de = g.rotation.y, volta = Math.atan2(Math.sin(-de), Math.cos(-de));
  const barulho = () => { for (let n = 0; n < 16; n++) tom(90, .05, n * .09, 'square', .05); };
  barulho();
  await animar(.45, (k, dt) => { gira(dt); h.g.position.set(x, 6 - 4.3 * suave(k), z); }, s);
  await animar(.3, (k, dt) => { gira(dt); h.g.position.y = 1.7 + suave(k) * 1.4; g.position.y = suave(k) * 1.6; }, s);
  await animar(.65, (k, dt) => { gira(dt); const u = suave(k); g.position.set(x + (LX(i) - x) * u, 1.6, z + (Z_LUGAR - z) * u); g.rotation.y = de + volta * u; g.scale.setScalar(CEL + (escalaLugar(v) - CEL) * u); h.g.position.set(g.position.x, 3.1, g.position.z); }, s);
  await animar(.3, (k, dt) => { gira(dt); g.position.y = 1.6 * (1 - suave(k)); h.g.position.y = 3.1 - 1.4 * suave(k); }, s);
  if (S !== s) return;
  animar(.5, (k, dt) => { gira(dt); h.g.position.y = 1.7 + k * k * 6; if (k === 1) largar(h.g); }, s);
  await abrir(v, s); if (S !== s) return;
  v.estado = 'parado'; etiqueta(v); embarcar();
}
// a primeira paragem a mais é de graça; as outras duas custam um helicóptero cada
function maisUm() {
  if (S.modo.duelo || S.fim || S.lugares.length >= MAX_LUGARES) return;
  if (S.lugares.length > LUGARES) { if (!tem('heli')) return semAjuda('heli'); gastar('heli'); } else S.ajudas++;
  S.lugares.push(null); mostrarExtras(); sujo = true; tom(660, .12); tom(880, .15, .1); pintarBarra();
}
function mostrarExtras() { extras.forEach((e, i) => (e.visible = LUGARES + i >= S.lugares.length)); }

// ---------- fim do nível ----------
function avaliar() {
  if (S.fim) return;
  const s = S;
  if (!s.fila.length) {
    s.fim = true;
    animar(.7, () => {}, s).then(() => { if (S === s) ganhar(); });
    return;
  }
  // preso: ninguém parado serve a frente da fila e não há carrinha no parque que ainda caiba numa paragem
  const vagas = s.lugares.filter((x) => !x).length;
  const podeSair = (v) => { const j = v.par === undefined ? [v] : [v, s.veiculos[v.par]]; return j.length <= vagas && j.every((o) => !trancada(o) && !cortado(o) && livre(o, j) < 0); };
  const preso = s.lugares.every((v) => !v || (v.estado === 'parado' && v.cor !== s.fila[0])) && !s.veiculos.some((v) => v.estado === 'praca' && podeSair(v));
  if (preso) animar(.6, () => {}, s).then(() => {
    if (S !== s || s.fim) return;
    tom(200, .3, 0, 'sawtooth'); tom(150, .4, .2, 'sawtooth');
    // nos duelos não há ajudas: recomeça o mesmo parque e o relógio não para
    if (s.modo.duelo) return painel('Engarrafamento!', 'Recomeça o parque. O relógio continua a contar.', [['Recomeçar o parque', () => montar(s.modo)]], 'mal');
    const botoes = [];
    if (s.lugares.length < MAX_LUGARES && (s.lugares.length === LUGARES || tem('heli'))) botoes.push([s.lugares.length === LUGARES ? '＋1 paragem' : '＋1 paragem (🚁 1)', maisUm]);
    if (tem('ordenar')) botoes.push([`⇅ Ordenar a fila (${tem('ordenar')})`, ordenar]);
    if (tem('desfazer') && s.antes) botoes.push([`↶ Desfazer (${tem('desfazer')})`, desfazer]);
    if (window.CARRINHA.loja() && !tem('ordenar') && !tem('desfazer')) botoes.push(['🛒 Ajudas', lojaAjudas]);
    botoes.push(['Tentar outra vez', () => montar(s.modo), botoes.length > 0]);
    if (s.modo.n && !s.falhou) { s.falhou = true; (dados.falhas ??= {})[s.modo.n] = Math.min(999, (dados.falhas[s.modo.n] ?? 0) + 1); guardar(); }
    painel('Engarrafamento!', 'As paragens encheram e ninguém da frente tem lugar.', botoes, 'mal');
  });
}

// ---------- progresso, mapa de níveis, desafio do dia e garagem de carrinhas ----------
const FEITIOS = [['Moderna', 0], ['Pão de forma', 0], ['Elétrico', 9], ['Safari', 18], ['Táxi', 30], ['Gelados', 45], ['Surf', 60], ['Pizzaria', 75], ['Festa', 90], ['Escolar', 105]];
const dados = { max: 1, estrelas: {}, ajudas: { desfazer: 3, ordenar: 3, heli: 3, remix: 3 }, diario: { dia: 0, serie: 0 }, feitios: [0, 1], vistos: {} };
try {
  const g = window.CARRINHA.dados;
  Object.assign(dados, g, { ajudas: { ...dados.ajudas, ...g.ajudas }, diario: { ...dados.diario, ...g.diario } });
  dados.feitios = (dados.feitios || []).filter((t) => FEITIOS[t]); if (!dados.feitios.length) dados.feitios = [0, 1];
} catch {}
dados.max = Math.max(dados.max, nivel);
function guardar(ganhou) { dados.nivel = nivel; dados.t = Date.now(); window.CARRINHA.guardar(dados, ganhou === true); }
const dificil = (n) => n % 5 === 0;
const totalEstrelas = () => Object.values(dados.estrelas).reduce((a, b) => a + b, 0);
// o dia e o mês dos prémios vêm da hora do servidor (ligar.js)
const agora = () => window.CARRINHA.agora?.() ?? Date.now();
const hoje = () => { const d = new Date(agora()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };

// desafios de todos os dias: três que mudam sozinhos; os prémios são ajudas, nunca moedas
const DESAFIOS = { // ícone, texto, meta, ajuda que dá, quantas
  niveis: ['pino', 'Passa 6 níveis', 6, 'desfazer', 1], cheias: ['van', 'Enche 120 carrinhas', 120, 'desfazer', 1],
  estrelas: ['estrela', '3 estrelas em 4 níveis', 4, 'ordenar', 1], combos: ['relogio', 'Faz 12 combos', 12, 'ordenar', 1],
  combo: ['bandeira', 'Faz um combo de 4', 1, 'remix', 1], diario: ['fogo', 'Faz o desafio do dia', 1, 'heli', 1],
};
const AJUDA_NOME = { desfazer: 'Desfazer', ordenar: 'Ordenar', heli: 'Levar', remix: 'Remix' };
const desafiosDoDia = (dia) => [['niveis', 'cheias'][dia % 2], ['estrelas', 'combos'][(dia >> 1) % 2], ['combo', 'diario'][((dia + 1) >> 1) % 2]];
function desafios() {
  if (dados.desafios?.dia !== hoje()) dados.desafios = { dia: hoje(), p: {}, bau: false, visto: false };
  return dados.desafios;
}
const feitos = () => desafiosDoDia(desafios().dia).filter((k) => (dados.desafios.p[k] ?? 0) >= DESAFIOS[k][2]).length;
const premio = (k) => `+${DESAFIOS[k][4]} <span>${AJUDA_NOME[DESAFIOS[k][3]]}</span>`;
function avancar(k, n = 1) {
  const d = desafios();
  if (S?.modo.duelo || !desafiosDoDia(d.dia).includes(k)) return;
  const [, nome, total, ajuda, quantas] = DESAFIOS[k], antes = d.p[k] ?? 0;
  if (antes >= total) return;
  d.p[k] = Math.min(total, antes + n);
  if (d.p[k] < total) return;
  dados.ajudas[ajuda] += quantas;
  avisoDesafio(nome, premio(k));
  if (!d.bau && feitos() === 3) { d.bau = true; for (const q in dados.ajudas) dados.ajudas[q]++; avisoDesafio('Baú aberto!', '<span>+1 de cada ajuda</span>'); }
  guardar(); pintarBarra();
}
function avisoDesafio(nome, ganho) {
  let pilha = $('#feitos');
  if (!pilha) { pilha = document.body.appendChild(document.createElement('div')); pilha.id = 'feitos'; }
  const a = pilha.appendChild(document.createElement('div'));
  a.innerHTML = `<i>✅</i><b>${nome}</b><em>${ganho}</em>`;
  setTimeout(() => a.remove(), 3200);
  tom(784, .15, 0, 'triangle', .06); tom(1047, .25, .12, 'triangle', .06);
}
function abrirMissoes() {
  const p = $('#painel'), d = desafios(), n = feitos(), falta = new Date(agora()); falta.setHours(24, 0, 0, 0);
  const min = Math.max(1, Math.round((falta - agora()) / 60000));
  const linha = (k) => { const [icone, nome, total] = DESAFIOS[k], feito = Math.min(total, d.p[k] ?? 0);
    return `<li class="${feito >= total ? 'ok' : ''}"><img src="${ICONE(icone)}" alt=""><span><b>${nome}</b><i><i style="width:${feito / total * 100}%"></i></i><small translate="no">${feito}/${total}</small></span><em>${feito >= total ? '✓' : premio(k)}</em></li>`; };
  const diarioFeito = dados.diario.dia === hoje();
  p.innerHTML = `<div class="jan"><h2>Desafios de hoje</h2><button class="x" aria-label="Fechar">✕</button><p class="hora">⏱️ <span>Mudam daqui a</span> <b translate="no">${Math.floor(min / 60)} h ${min % 60} min</b></p><ul class="mis">${desafiosDoDia(d.dia).map(linha).join('')}</ul><div class="bau-m"><img src="${ICONE(d.bau ? 'bau-aberto' : 'bau')}" alt=""><span><b>${d.bau ? 'Baú aberto!' : 'Completa os 3 e abre o baú'}</b><i><i style="width:${n / 3 * 100}%"></i></i></span></div><button class="amarelo">${diarioFeito ? 'Desafio do dia feito ✓' : '🔥 Jogar o desafio do dia ▶'}</button></div>`;
  p.classList.add('on');
  p.querySelector('.x').onclick = () => p.classList.remove('on');
  p.querySelector('.amarelo').onclick = () => { p.classList.remove('on'); if (!diarioFeito) jogarDiario(); };
  if (!d.visto) { d.visto = true; guardar(); }
}

// o boneco de cada janela: as próprias carrinhas do jogo, em desenho animado
function cenaJanela(tipo) {
  const meu = dados.feitios[0] ?? 0, van = (cls, tinta, t = meu) => `<img class="${cls}" src="${miniatura(t, tinta)}" alt="">`;
  const dentro = tipo === 'mal' ? `${van('e', '#e8283c')}${van('d', '#f5b301', dados.feitios[1] ?? meu)}${van('m', '#1673e6')}<i class="bum">💥</i><i class="grito um" translate="no">BIP!</i><i class="grito dois" translate="no">BIIIP!</i>`
    : tipo === 'bom' ? `<i class="raios"></i>${van('m', '#17a34a')}<i class="mala um">🧳</i><i class="mala dois">🎈</i><i class="grito um" translate="no">BIP BIP!</i>`
    : `<i class="raios"></i>${van('m', '#1673e6')}<i class="mala um">${tipo === 'def' ? '🔧' : '✨'}</i><i class="mala dois">${tipo === 'def' ? '⚙️' : '❗'}</i>`;
  return `<span class="cena ${tipo}" aria-hidden="true">${dentro}</span>`;
}
function painel(titulo, texto, botoes, tipo = 'novo') {
  const p = $('#painel');
  p.innerHTML = `<div class="j-${tipo}">${cenaJanela(tipo)}<h2>${titulo}</h2><p>${texto}</p>${botoes.map(([t, , fraco]) => `<button class="${fraco ? 'fraco' : ''}">${t}</button>`).join('')}</div>`;
  p.classList.add('on');
  p.querySelectorAll('button').forEach((b, i) => (b.onclick = () => { p.classList.remove('on'); try { ctxAudio().resume(); } catch {} botoes[i][1](); }));
}
function confetes() {
  for (let i = 0; i < 60; i++) { const c = document.createElement('i'); c.className = 'confete'; c.style.cssText = `left:${Math.random() * 100}%;background:${CORES[i % 8]};animation-delay:${Math.random() * .6}s`; jogo.append(c); setTimeout(() => c.remove(), 2900); }
}
function ganhar() {
  const estrelas = S.ajudas === 0 ? 3 : S.ajudas === 1 ? 2 : 1, seg = Math.round((performance.now() - S.inicio) / 1000), antes = totalEstrelas();
  let premio = '';
  vibrar([40, 60, 40, 60, 120]);
  tom(523, .15); tom(659, .15, .12); tom(784, .3, .24); confetes();
  const texto = () => `<span class="estrelas">${'<i>★</i>'.repeat(estrelas)}<s>${'★'.repeat(3 - estrelas)}</s></span><br>${seg} segundos · ${S.ajudas ? `${S.ajudas} ajuda${S.ajudas > 1 ? 's' : ''}` : 'sem ajudas'}${premio}`;
  if (S.modo.duelo) return S.modo.duelo.acabou(seg);
  if (S.modo.diario) {
    const dia = S.modo.diario - 1000000;
    if (dados.diario.dia !== dia) {
      dados.diario.serie = dados.diario.dia === dia - 1 ? dados.diario.serie + 1 : 1; dados.diario.dia = dia;
      for (const q in dados.ajudas) dados.ajudas[q]++;
      premio = `<br><b>Prémio: +1 de cada ajuda · ${dados.diario.serie} dia${dados.diario.serie > 1 ? 's' : ''} seguido${dados.diario.serie > 1 ? 's' : ''} 🔥</b>`;
    }
    avancar('diario'); pontosEvento(estrelas); guardar(true); return mostrarNoFim(() => painel('Desafio cumprido!', texto(), [['Ver níveis', irMapa]], 'bom'));
  }
  const n = S.modo.n, velhas = dados.estrelas[n] || 0;
  dados.tempos ??= {};
  const melhor = dados.tempos[n];
  if (!melhor || seg < melhor) { dados.tempos[n] = seg; if (melhor) premio += `<br><b>⏱ Novo recorde! Antes: ${melhor} s</b>`; } else premio += `<br>⏱ Melhor tempo: ${melhor} s`;
  if (dificil(n) && !velhas) { for (const q in dados.ajudas) dados.ajudas[q]++; premio += `<br><b>🎁 Chegaste ao nível ${n}: +1 de cada ajuda</b>`; }
  dados.estrelas[n] = Math.max(velhas, estrelas); dados.max = Math.max(dados.max, n + 1);
  const nova = FEITIOS.findIndex(([, e]) => e > antes && e <= totalEstrelas());
  if (nova >= 0) { dados.feitios.push(nova); premio += `<br><b>🎉 Nova carrinha: ${FEITIOS[nova][0]}!</b>`; }
  avancar('niveis'); if (estrelas === 3) avancar('estrelas');
  pontosEvento(estrelas);
  guardar(true);
  const semAjudas = S.ajudas === 0;
  mostrarNoFim(() => painel('Boa viagem!', texto(), [['Próximo nível', () => jogarNivel(n + 1)], ['⚔️ Desafiar um amigo', () => desafiar(n, semAjudas ? seg : 0)], ['Repetir', () => jogarNivel(n), true], ['Mapa de níveis', irMapa, true]], 'bom'));
}
function mostrarNoFim(abrirPainel) {
  const s = S;
  desfile(s).then(() => { if (S === s && !tapado()) abrirPainel(); });
}

// no fim, quatro carrinhas cheias passam na rua a apitar, com toda a gente a acenar
function desfile(s) {
  const carros = [0, 1, 2, 3].map((i) => {
    const o = veiculo3d(CORES[(i * 3 + 1) % 8], 2, dados.feitios[i % dados.feitios.length]);
    o.teto.visible = false; o.dentro.visible = true;
    const gente = o.bancos.slice(0, 4).map((banco, j) => { const p = pessoa3d((i * 3 + 1) % 8, i * 4 + j); articular(p); o.corpo.add(p); p.position.copy(banco); p.scale.setScalar(1.22); return p; });
    o.g.rotation.y = -Math.PI / 2; o.g.scale.setScalar(.82); o.g.position.set(-5.5 - i * 1.9, 0, Z_SAIDA); cena.add(o.g);
    return { o, gente, x: -5.5 - i * 1.9 };
  });
  for (const t of [0, .14, .62, .76]) { tom(440, .12, .25 + t, 'square', .03); tom(554, .12, .25 + t, 'square', .022); }
  animar(3.4, (k) => carros.forEach(({ o, gente, x }, i) => {
    o.g.position.x = x + k * 17; o.rodas.forEach((r) => (r.rotation.x = -(k * 17) / RAIO));
    o.corpo.position.y = Math.abs(Math.sin(k * 30 + i)) * .03;
    gente.forEach((p, j) => mexer(p, -.4, 2.4 + Math.sin(k * 40 + j * 2) * .5));
  }), s).then(() => carros.forEach(({ o }) => largar(o.g)));
  return animar(1.9, () => {}, s);
}

// avisa quando aparece uma novidade pela primeira vez
const NOVIDADES = {
  misterio: ['Carrinha surpresa ❓', 'Só mostra a cor quando o caminho fica livre.', () => S.veiculos.some((v) => v.misterio)],
  garagem: ['Garagem 🏠', 'Sai outro quando tiras o que está à porta. Só sabes quantos faltam.', () => S.garagens.length],
  ocultos: ['Bonecos escondidos', 'Os cinzentos só mostram a cor quando chegam à frente da fila.', () => S.oculto.some(Boolean)],
  chave: ['Cadeado 🔒', 'A carrinha trancada só sai depois de tirares a que tem a chave 🔑.', () => S.veiculos.some((v) => v.chave !== undefined)],
  par: ['Carrinhas ligadas 🔗', 'Saem as duas ao mesmo tempo: precisam do caminho livre e de 2 paragens.', () => S.veiculos.some((v) => v.par !== undefined)],
  ponta: ['Hora de ponta ⏱️', 'Enche todas as carrinhas antes de o tempo acabar.', () => S.especial === 'ponta'],
  ambulancia: ['Ambulância 🚑', 'A carrinha com a sirene tem de sair do parque antes de as jogadas acabarem.', () => S.especial === 'ambulancia'],
  cones: ['Obras na estrada 🚧', 'A carrinha com cones só sai depois de saírem outras. O número diz quantas faltam.', () => S.veiculos.some((v) => v.cones)],
  sinal: ['Semáforo 🚦', 'A carrinha com semáforo só sai com a luz verde. Espera pela tua vez.', () => S.veiculos.some((v) => v.sinal)],
};
function novidades() {
  const k = Object.keys(NOVIDADES).find((q) => !dados.vistos[q] && NOVIDADES[q][2]());
  if (!k) return;
  dados.vistos[k] = true; guardar();
  painel(NOVIDADES[k][0], NOVIDADES[k][1], [['Percebi!', () => { (S.porApontar ??= []).push(k); novidades(); if (!$('#painel').classList.contains('on')) apontar(); }]]);
}
function jogarNivel(n) { nivel = n; dados.max = Math.max(dados.max, n); guardar(); fecharEcra(); montar({ n }); novidades(); }
function jogarDiario() { fecharEcra(); montar({ diario: 1000000 + hoje() }); novidades(); }
const comecar = () => montar(S ? S.modo : { n: nivel });

function fecharEcra() { $('#mapa').classList.remove('on'); $('#inicio')?.classList.remove('on'); }
let deMenu = false; // de onde se abriu a garagem ou a classificação
const sairDoEcra = () => (deMenu ? abrirInicio() : abrirMapa());
const tapado = () => $('#mapa').classList.contains('on') || !!$('#inicio')?.classList.contains('on');
// o nível já foi passado: segue para o próximo em vez de ficar num parque vazio
function voltarAoJogo() { fecharEcra(); if (S) montarMundo(cenarioDe(S)); if (S?.fim && !$('#painel').classList.contains('on')) jogarNivel(S.modo.diario ? nivel : S.modo.n + 1); }
// torres, palmeiras e catos (cenario3d.js): uma geometria por modelo, com a cor de cada triângulo
const modelos3d = {};
function modelo3d(nome) {
  if (modelos3d[nome]) return modelos3d[nome];
  const [p, c] = window.CENARIO3D[nome].map((t) => Uint8Array.from(atob(t), (x) => x.charCodeAt(0)));
  const g = new THREE.BufferGeometry(), linear = (v) => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(new Int16Array(p.buffer), (v) => v / 10000), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from(c, linear), 3));
  g.computeVertexNormals();
  return (modelos3d[nome] = g);
}
// ---------- mapa: uma viagem em 3D, uma fotografia por paisagem ----------
const PASSO_M = 112, DESVIO = [-.04, .22, .19, -.2, -.23], SOBRA = 52, ELEV = 52 * Math.PI / 180;
const CHAOS = [['#7cc653', '#98d86c'], ['#f2d28a', '#fbe4ac'], ['#e6f0fb', '#ffffff'], ['#4a5578', '#59658a'], ['#e6a55c', '#f3bd79'], ['#5f9d62', '#79b574'], ['#d3a84f', '#e5bd68'], ['#8ed072', '#a9e08a'], ['#f9b4d0', '#ffcade'], ['#80849b', '#959ab2']];
const pedacos = {};
// as fotografias ficam guardadas no telemóvel: só se desenham uma vez. Mudar o número quando o desenho mudar.
const VERSAO_FOTOS = 3;
const cofre = new Promise((ok) => { try { const p = indexedDB.open('carrinha-fotos', 1); p.onupgradeneeded = () => p.result.createObjectStore('fotos'); p.onsuccess = () => ok(p.result); p.onerror = () => ok(null); } catch { ok(null); } });
cofre.then((db) => { if (!db) return; const pedido = db.transaction('fotos').objectStore('fotos').openCursor(); pedido.onsuccess = () => { const c = pedido.result; if (!c) return; const [v, chave] = String(c.key).split(':'); if (+v === VERSAO_FOTOS) pedacos[chave] ??= c.value; c.continue(); }; });
const guardarFoto = (chave, foto) => cofre.then((db) => { try { db?.transaction('fotos', 'readwrite').objectStore('fotos').put(foto, `${VERSAO_FOTOS}:${chave}`); } catch { /* sem espaço */ } });
const larguraMapa = () => Math.min(jogo.clientWidth, 520);
// o desenhador é o mesmo do jogo: depois das fotografias repõe o tamanho dele
const reporDesenhador = () => { enquadrar(); render.setPixelRatio(ratio); render.setSize(jogo.clientWidth, jogo.clientHeight, false); fundoVelho = true; sujo = true; };
function pintarRegiao(t, W) {
  const chave = `${t}|${W}`;
  if (pedacos[chave]) return pedacos[chave];
  const H = PASSO_M * 5, k = W / 9, sen = Math.sin(ELEV), coss = Math.cos(ELEV);
  const X = (sx) => (sx - W / 2) / k, Z = (sy) => (sy - H / 2) / (k * sen);
  let semente = 11 + t * 97;
  const r = () => ((semente = (semente * 16807) % 2147483647) / 2147483647), entre = (a, b) => a + r() * (b - a);
  const c = new THREE.Scene(); c.environment = cena.environment;
  const noite = t === 3 || t === 9, ceu = new THREE.HemisphereLight(cor(noite ? '#b9c2f0' : '#d8ebff'), cor('#6b7350'), noite ? .5 : .42), sol = new THREE.DirectionalLight(cor(noite ? '#9fb4ff' : t === 4 ? '#ffd9a0' : '#fff0d0'), noite ? .6 : 1.3);
  sol.position.set(-7, 11, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, near: 1, far: 40 }); sol.shadow.bias = -.0005; sol.shadow.radius = 3;
  c.add(ceu, sol);
  const M = {}, m = (h, extra) => (extra ? mat(h, extra) : (M[h] ??= mat(h)));
  const p = (geo, material, x, y, z, pai = c) => malha(geo, material, x, y, z, pai);
  const bola = (rr, material, x, y, z, pai, sx = 1, sy = 1, sz = 1) => { const o = p(new THREE.SphereGeometry(rr, 16, 12), material, x, y, z, pai); o.scale.set(sx, sy, sz); return o; };
  const cil = (a, b, h, material, x, y, z, pai, n = 14) => p(new THREE.CylinderGeometry(a, b, h, n), material, x, y, z, pai);
  const cone = (a, h, material, x, y, z, pai, n = 14) => p(new THREE.ConeGeometry(a, h, n), material, x, y, z, pai);
  const chato = (forma, material, y) => { const o = p(new THREE.ShapeGeometry(forma, 24), material, 0, y, 0); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
  const disco = (x, z, rx, rz, material, y) => { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, q = 1 + Math.sin(a * 3 + x) * .12 + Math.sin(a * 5 + z) * .07; s[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * q, -(z + Math.sin(a) * rz * q)); } return chato(s, material, y); };
  // chão, com manchas e a transição ondulada para a paisagem anterior
  const chao = p(new THREE.PlaneGeometry(12, Z(H) * 2 + 7), mat('#ffffff', { map: textura(256, 256, granulado(CHAOS[t][0], CHAOS[t][1], 1400), [3, 4]) }), 0, 0, 0); chao.rotation.x = -Math.PI / 2; chao.castShadow = false;
  for (let i = 0; i < 16; i++) disco(entre(-4.5, 4.5), entre(Z(0), Z(H)), entre(.4, 1.3), entre(.3, .8), m(CHAOS[t][1]), .004 + i * .0001);
  // a estrada
  const meio = (i) => [W * (.5 + DESVIO[(i + 10) % 5]), H - PASSO_M * (i + .5)];
  // a mesma estrada em todas as paisagens, para as junções coincidirem ao milímetro
  const pts = Array.from({ length: 11 }, (_, i) => meio(i - 3)).map(([x, y]) => new THREE.Vector3(X(x), 0, Z(y)));
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 460, amostras = curva.getSpacedPoints(N);
  const fita = (largura, y, material) => { const v = []; for (let i = 0; i < N; i++) { const lado = (j) => { const a = amostras[j], tg = curva.getTangentAt(j / N), nx = tg.z * largura / 2, nz = -tg.x * largura / 2; return [[a.x + nx, y, a.z + nz], [a.x - nx, y, a.z - nz]]; }; const [a, b] = lado(i), [d, e] = lado(i + 1); v.push(...a, ...d, ...b, ...b, ...d, ...e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const o = p(g, material, 0, 0, 0); o.castShadow = false; material.side = THREE.DoubleSide; return o; };
  fita(1.22, .03, m(t === 2 ? '#b9c6de' : '#f7efdc')); fita(.92, .045, mat('#ffffff', { map: textura(128, 128, granulado('#6d768e', '#8d96ac', 1200), [2, 2]) }));
  for (let i = 5; i < N; i += 10) { const tg = curva.getTangentAt(i / N), o = p(new THREE.BoxGeometry(.07, .012, .24), m('#ffd23f'), amostras[i].x, .056, amostras[i].z); o.rotation.y = Math.atan2(tg.x, tg.z); o.castShadow = false; }
  for (let i = -1; i < 6; i++) { const [sx, sy] = meio(i), x = X(sx), z = Z(sy); cil(.78, .84, .14, m('#ffffff'), x, .07, z, c, 28); cil(.62, .66, .1, m('#ffd23f'), x, .17, z, c, 28); }
  // ---- peças ----
  const grupo = (x, z, s = 1, giro = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = giro; c.add(g); return g; };
  const de3d = (nomes, x, z, alto, giro, tinta = '#ffffff') => { const g = grupo(x, z, alto, giro); p(modelo3d(nomes[r() * nomes.length | 0]).clone(), m(tinta, { vertexColors: true }), 0, 0, 0, g); };
  const arvore = (x, z, s) => { const g = grupo(x, z, s), verde = m(['#3f9e47', '#55b34c', '#2f8a4e'][r() * 3 | 0]); cil(.09, .14, .5, m('#8a5a38'), 0, .25, 0, g); bola(.42, verde, 0, .82, 0, g); bola(.3, verde, .28, .62, .08, g); bola(.28, m('#6cc456'), -.22, .66, .14, g); bola(.24, m('#6cc456'), .04, 1.12, .06, g); if (r() < .3) for (let i = 0; i < 6; i++) bola(.055, m('#e8383c'), Math.cos(i) * .34, .7 + (i % 3) * .14, .3, g); };
  const palmeira = (x, z, s) => de3d(['palma1', 'palma2', 'palma3'], x, z, 1.9 * s, entre(0, 6));
  const pinheiro = (x, z, s, nevado) => { const g = grupo(x, z, s); cil(.08, .11, .3, m('#7a5234'), 0, .15, 0, g); [[.52, .62, .5, '#23603f'], [.41, .56, .84, '#2d7550'], [.29, .5, 1.16, '#3a8a5e']].forEach(([rr, h, y, h2]) => { cone(rr, h, m(h2), 0, y, 0, g, 12); if (nevado) cone(rr * .58, h * .55, m('#ffffff'), 0, y + h * .24, 0, g, 12); }); };
  const casa = (x, z, s, parede, telha) => { const g = grupo(x, z, s, entre(-.4, .4)); p(almofada(.95, .66, .8, .08, .03), m(parede), 0, 0, 0, g); const t2 = cone(.78, .5, m(telha), 0, .91, 0, g, 4); t2.rotation.y = Math.PI / 4; t2.scale.z = .85; p(new THREE.BoxGeometry(.14, .34, .14), m('#f3e8d4'), .26, 1.0, 0, g); p(new THREE.BoxGeometry(.2, .34, .04), m('#7a4a2b'), 0, .17, .41, g); for (const q of [-.29, .29]) p(new THREE.BoxGeometry(.18, .18, .04), noite ? m('#ffd873', { emissive: cor('#ffc23d'), emissiveIntensity: 1 }) : m('#3d7fc0'), q, .38, .41, g); };
  const predio = (x, z) => de3d(['torre1', 'torre2', 'torre3', 'torre4', 'torre5'], x, z, entre(1.8, 2.7), entre(-.15, .15), ['#e9c1ff', '#ffd0b0', '#bfe6ff'][r() * 3 | 0]);
  const candeeiro = (x, z) => { const g = grupo(x, z); cil(.035, .05, .9, m('#232a3c'), 0, .45, 0, g); bola(.14, m('#fff3bf', { emissive: cor('#ffdf80'), emissiveIntensity: 1.4 }), 0, .98, 0, g); disco(x, z, .55, .45, new THREE.MeshBasicMaterial({ color: cor('#ffc23d'), transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }), .02); };
  const cacto = (x, z, s) => de3d(['cacto1', 'cacto2'], x, z, 1.3 * s, entre(-.5, .5));
  const rocha = (x, z, s, h = '#9a9ea8') => { const g = grupo(x, z, s, entre(0, 6)); p(bolha(.3, .2, x + z), m(h), 0, .12, 0, g).scale.y = .7; p(bolha(.16, .25, z), m(h), .34, .06, .1, g); };
  const serra = (x, z, s) => { const g = grupo(x, z, s, entre(0, 6)); cone(1.05, 1.5, m('#7d8598', { flatShading: true }), 0, .75, 0, g, 7); cone(.43, .62, m('#ffffff', { flatShading: true }), 0, 1.21, 0, g, 7); cone(.62, .9, m('#6f778b', { flatShading: true }), .72, .45, .3, g, 6); };
  const piramide = (x, z, s) => { const g = grupo(x, z, s, .5); cone(.9, 1, m('#d9914a', { flatShading: true }), 0, .5, 0, g, 4); cone(.5, .56, m('#e8a65c', { flatShading: true }), 1, .28, .35, g, 4); };
  const boneco = (x, z) => { const g = grupo(x, z), b = m('#ffffff'); bola(.26, b, 0, .24, 0, g); bola(.19, b, 0, .6, 0, g); bola(.13, b, 0, .86, 0, g); const n = cone(.035, .18, m('#ff8a2a'), 0, .86, .18, g); n.rotation.x = Math.PI / 2; cil(.09, .09, .16, m('#222838'), 0, 1.02, 0, g); cil(.14, .14, .03, m('#222838'), 0, .95, 0, g); bola(.035, m('#e8283c'), 0, .66, .18, g); };
  const guardaSol = (x, z, h) => { const g = grupo(x, z, 1, entre(0, 6)); cil(.025, .025, .8, m('#ffffff'), 0, .4, 0, g); for (let i = 0; i < 8; i++) p(new THREE.ConeGeometry(.5, .24, 3, 1, false, i * .785, .785), m(i % 2 ? h : '#ffffff'), 0, .86, 0, g); p(new THREE.BoxGeometry(.3, .03, .6), m('#2f9bff'), .46, .03, .1, g); };
  const folhada = (x, z, s, tons) => { const g = grupo(x, z, s), v = m(tons[r() * tons.length | 0]); cil(.09, .14, .5, m('#8a5a38'), 0, .25, 0, g); bola(.42, v, 0, .82, 0, g); bola(.3, v, .28, .62, .08, g); bola(.26, v, -.26, .68, .06, g); };
  const chupa = (x, z) => { const g = grupo(x, z), h = ['#ff4f8b', '#35c3f0', '#ffd23f', '#8b5cf6'][r() * 4 | 0]; cil(.04, .04, .9, m('#ffffff'), 0, .45, 0, g); bola(.38, m(h), 0, 1.05, 0, g, 1, 1, .5); p(new THREE.TorusGeometry(.2, .05, 8, 24), m('#ffffff'), 0, 1.05, .2, g); };
  const goma = (x, z) => bola(entre(.18, .3), m(['#ff4f8b', '#7ddc5a', '#ffb020', '#35c3f0'][r() * 4 | 0]), x, .05, z, c, 1, 1.2, 1);
  const cratera = (x, z) => { const o = p(new THREE.TorusGeometry(entre(.25, .55), .1, 8, 24), m('#9ea2b8'), x, .01, z); o.rotation.x = -Math.PI / 2; };
  const foguete = (x, z) => { const g = grupo(x, z); cil(.2, .26, .8, m('#f2f4fb'), 0, .65, 0, g); cone(.2, .42, m('#e8383c'), 0, 1.26, 0, g); cone(.36, .34, m('#e8383c'), 0, .28, 0, g); bola(.09, m('#35c3f0'), 0, .78, .22, g); };
  const cupula = (x, z) => { const g = grupo(x, z); bola(.55, m('#dfe3f2'), 0, 0, 0, g, 1, .9, 1); bola(.14, m('#35c3f0', { emissive: cor('#1a8fc0'), emissiveIntensity: .9 }), 0, .18, .5, g); };
  const flor = (x, z) => { const h = ['#ff5d8f', '#ffd23f', '#ffffff', '#c77dff'][r() * 4 | 0]; for (let i = 0; i < 5; i++) bola(.055, m(h), x + entre(-.25, .25), .06, z + entre(-.18, .18)); };
  const agua = (x, z, rx, rz, gelo) => { disco(x, z, rx + .14, rz + .14, m(gelo ? '#c3d4ee' : t === 4 ? '#7fb06a' : '#e9d8a6'), .016); disco(x, z, rx, rz, mat(gelo ? '#a9d8f5' : '#35b8e0', { roughness: .1, metalness: .25, envMapIntensity: 1.2 }), .022); };
  // ---- espalhar, longe da estrada e sem sair pelo topo ----
  const ocupado = [];
  const livre = (x, z, raio) => amostras.every((a) => Math.hypot(a.x - x, a.z - z) > raio + .68) && ocupado.every(([ox, oz, or]) => Math.hypot(ox - x, oz - z) > raio + or);
  const por = (quantos, raio, alto, fazer, lados) => { for (let i = 0, f = 0; i < quantos * 40 && f < quantos; i++) { const x = lados ? (r() < .5 ? -1 : 1) * entre(2.6, 4.3) : entre(-4.3, 4.3), z = entre(Z(SOBRA) + alto * coss / sen + .05, Z(H) - .3); if (!livre(x, z, raio)) continue; ocupado.push([x, z, raio]); fazer(x, z); f++; } };
  // cantos reservados para a placa e para o baú
  for (const [i, dx] of [[0, DESVIO[0] > 0 ? -1 : 1], [4, DESVIO[4] > 0 ? -1 : 1]]) ocupado.push([X(W * (.5 + DESVIO[i]) + dx * 100), Z(meio(i)[1]), .95]);
  if (t === 6) { por(1, 1, .3, (x, z) => agua(x, z, 1, .65)); por(4, .72, 1.2, (x, z) => casa(x, z, 1, ['#fff4dc', '#e9b07a'][r() * 2 | 0], '#8a3b22'), true); por(30, .42, 1.3, (x, z) => folhada(x, z, entre(.75, 1.1), ['#c8481f', '#ee8a1d', '#f7b32b'])); por(12, .3, .5, (x, z) => rocha(x, z, .6, '#b08050')); }
  if (t === 7) { por(1, 1.1, .3, (x, z) => agua(x, z, 1.1, .7)); por(3, .72, 1.2, (x, z) => casa(x, z, 1, '#fff4dc', '#3f5f4a'), true); por(28, .42, 1.3, (x, z) => folhada(x, z, entre(.75, 1.1), ['#ff8fb8', '#ffb6d0', '#f472a8'])); por(14, .25, .3, flor); }
  if (t === 8) { por(4, .72, 1.2, (x, z) => casa(x, z, 1, '#b9773f', '#ff4f8b'), true); por(16, .45, 1.6, chupa); por(26, .3, .5, goma); }
  if (t === 9) { por(3, .7, 1.2, cupula, true); por(6, .5, 1.6, foguete); por(18, .55, .3, cratera); por(14, .3, .5, (x, z) => rocha(x, z, .7, '#b6b9cc')); }
  if (t === 0) { por(1, 1, .3, (x, z) => agua(x, z, 1, .65)); por(4, .72, 1.2, (x, z) => casa(x, z, entre(.9, 1.1), ['#fff4dc', '#ffcf4d', '#f59a9a', '#96cbf2'][r() * 4 | 0], '#c8502f'), true); por(20, .42, 1.3, (x, z) => arvore(x, z, entre(.7, 1.05))); por(16, .28, .2, flor); por(5, .3, .3, (x, z) => rocha(x, z, .55)); }
  if (t === 1) { const s = new THREE.Shape(); s.moveTo(6, -(Z(0) - 1)); for (let i = 0; i <= 30; i++) { const z = Z(0) - 1 + i * (Z(H) - Z(0) + 2) / 30; s.lineTo(3.55 + Math.sin(z * 1.4) * .3, -z); } s.lineTo(6, -(Z(H) + 1)); const espuma = chato(s, m('#ffffff'), .017); const mar = chato(s, mat('#2fb4e0', { roughness: .1, metalness: .25, envMapIntensity: 1.2 }), .022); mar.position.x = .16; for (let z = -5; z < 6; z += 1) ocupado.push([3.9, z, .75]); const barco = grupo(3.95, -.6, 1, .3); p(almofada(.42, .18, .9, .2, .03), m('#e8383c'), 0, .05, 0, barco); cil(.025, .025, .9, m('#ffffff'), 0, .66, 0, barco); const vela = cone(.34, .7, m('#ffffff'), .16, .74, 0, barco, 3); vela.scale.z = .12; por(11, .5, 1.6, (x, z) => palmeira(x, z, entre(.8, 1.05))); por(5, .55, 1.1, (x, z) => guardaSol(x, z, ['#ff5a5f', '#2f9bff', '#ffc531'][r() * 3 | 0])); por(12, .25, .3, (x, z) => rocha(x, z, .4, '#c9b48e')); por(10, .2, .2, (x, z) => bola(.09, m('#ff9a7a'), x, .05, z, c, 1, .5, 1)); }
  if (t === 2) { por(2, 1, .3, (x, z) => agua(x, z, 1, .6, true)); por(3, .7, 1.2, (x, z) => casa(x, z, 1, '#b5523b', '#ffffff'), true); por(4, .35, 1.2, boneco); por(24, .42, 1.5, (x, z) => pinheiro(x, z, entre(.7, 1.05), true)); por(14, .3, .3, (x, z) => bola(.3, m('#ffffff'), x, .02, z, c, 1.2, .45, 1)); }
  if (t === 3) { por(16, .55, 2.3, predio); por(6, .25, 1.1, candeeiro); por(8, .42, 1.3, (x, z) => arvore(x, z, .75)); }
  if (t === 4) { por(1, 1.1, .3, (x, z) => { agua(x, z, .9, .6); palmeira(x - .8, z - .2, .75); }); por(3, 1.1, 1.1, (x, z) => piramide(x - .3, z, entre(.75, 1)), true); por(14, .4, 1.4, (x, z) => cacto(x, z, entre(.65, 1))); por(14, .35, .4, (x, z) => rocha(x, z, entre(.5, 1), '#c4804c')); por(10, .25, .2, (x, z) => disco(x, z, .5, .14, m('#f3bd79'), .02)); }
  if (t === 5) {
    const rio = (lado) => { const s = new THREE.Shape(), s2 = new THREE.Shape(); for (const [f, l] of [[s, .42], [s2, .62]]) { for (let i = 0; i <= 40; i++) { const z = Z(0) - 1 + i * (Z(H) - Z(0) + 2) / 40; f[i ? 'lineTo' : 'moveTo'](lado * 3.5 + Math.sin(z * 1.1) * .45 - l, -z); } for (let i = 40; i >= 0; i--) { const z = Z(0) - 1 + i * (Z(H) - Z(0) + 2) / 40; f.lineTo(lado * 3.5 + Math.sin(z * 1.1) * .45 + l, -z); } } chato(s2, m('#d9c79a'), .016); chato(s, mat('#27b4e6', { roughness: .1, metalness: .25, envMapIntensity: 1.2 }), .024); for (let z = -7; z < 7; z += .8) ocupado.push([lado * 3.5 + Math.sin(z * 1.1) * .45, z, .72]); };
    rio(-1);
    por(7, 1, 1.7, (x, z) => serra(x, z, entre(1, 1.35)), true); por(2, .72, 1.2, (x, z) => casa(x, z, 1, '#c98a4e', '#c8502f')); por(90, .27, 1.3, (x, z) => pinheiro(x, z, entre(.6, 1))); por(26, .25, .5, (x, z) => rocha(x, z, entre(.6, 1.1), '#a9adba')); por(30, .15, .3, flor); }
  const dir = new THREE.Vector3(0, Math.sin(ELEV), Math.cos(ELEV)), cam = new THREE.OrthographicCamera(-W / 2 / k, W / 2 / k, H / 2 / k, -(H / 2 + SOBRA) / k, .1, 80);
  cam.position.copy(dir).multiplyScalar(30); cam.lookAt(0, 0, 0);
  render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(W, H + SOBRA, false); render.shadowMap.needsUpdate = true; render.render(c, cam);
  pedacos[chave] = render.domElement.toDataURL('image/jpeg', .9);
  c.traverse((o) => o.geometry?.dispose());
  guardarFoto(chave, pedacos[chave]);
  return pedacos[chave];
}
let fotoBaus = null;
function pintarBaus() {
  if (fotoBaus) return fotoBaus;
  const uma = (aberto) => {
    const c = new THREE.Scene(); c.environment = cena.environment; luzes(c, false);
    const m = (h, e) => mat(h, e), madeira = m('#b5662f', { roughness: .55 }), ouro = m('#ffc531', { metalness: .8, roughness: .28, envMapIntensity: 1.3 });
    malha(almofada(1.5, .72, 1, .1, .04), madeira, 0, 0, 0, c);
    const tampa = new THREE.Group(); tampa.position.set(0, .72, -.5); c.add(tampa);
    const meia = new THREE.CylinderGeometry(.5, .5, 1.5, 20, 1, false, 0, Math.PI); meia.rotateZ(Math.PI / 2);
    malha(meia, madeira, 0, 0, .5, tampa); if (aberto) tampa.rotation.x = -1.9;
    for (const x of [-.55, .55]) { malha(new THREE.BoxGeometry(.14, .76, 1.04), ouro, x, .37, 0, c); const a = new THREE.TorusGeometry(.5, .06, 8, 20, Math.PI); a.rotateY(Math.PI / 2); malha(a, ouro, x, 0, .5, tampa); }
    malha(almofada(.3, .34, .1, .05, .02), ouro, 0, .4, .52, c);
    if (aberto) for (let i = 0; i < 14; i++) malha(new THREE.CylinderGeometry(.14, .14, .05, 12), ouro, -.5 + (i % 5) * .25, .74 + (i % 3) * .06, -.2 + (i % 4) * .12, c).rotation.set(i, 0, i * .5);
    const cam = new THREE.PerspectiveCamera(26, 1.15, .1, 40); cam.position.set(1.4, 2.6, 4.2); cam.lookAt(0, .62, 0);
    render.setPixelRatio(1); render.setSize(230, 200, false); render.shadowMap.needsUpdate = true; render.render(c, cam);
    return render.domElement.toDataURL();
  };
  return (fotoBaus = [uma(false), uma(true)]);
}
// quem vive em cada paisagem do mapa: [boneco, movimento, o que diz]
const BICHOS = [[['🐄', 'salta', 'Muu!'], ['🦋', 'voa'], ['🚜', 'anda']], [['🦀', 'anda'], ['🏖️', 'salta'], ['🐬', 'mergulha']], [['⛄', 'abana', 'Brrr!'], ['🐧', 'anda'], ['🛷', 'anda']],
  [['🦉', 'salta', 'Uh uh!'], ['👻', 'voa'], ['🌙', 'abana']], [['🐪', 'anda'], ['🌵', 'abana', 'Ai!'], ['🦂', 'salta']], [['🐐', 'salta', 'Méé!'], ['🦅', 'voa'], ['⛺', 'abana']],
  [['🦊', 'anda'], ['🍄', 'salta'], ['🐿️', 'salta', '🌰']], [['🐼', 'abana', '♥'], ['🦋', 'voa'], ['🌸', 'abana']], [['🍭', 'abana'], ['🧁', 'salta', 'Nham!'], ['🍩', 'roda']], [['👽', 'salta', '?!'], ['🛸', 'voa'], ['🚀', 'abana']]];
const PETALAS = ['🌼', '💧', '❄️', '✨', '', '☁️', '🍂', '🌸', '🍬', '⭐'];
function desenharViagem(m, feito, ate) {
  const W = larguraMapa(), H = PASSO_M * 5, regioes = Math.ceil(ate / 5), total = regioes * 5, alto = regioes * H;
  const px = (n) => W * (.5 + DESVIO[(n - 1) % 5]), py = (n) => alto - PASSO_M * (n - .5);
  const baus = pintarBaus(), carrinha = miniatura(dados.feitios[0] ?? 0);
  const aqui = Math.floor((dados.max - 1) / 5);
  const fotos = Array.from({ length: regioes }, (_, r) => {
    const t = r % TEMAS.length;
    return pedacos[`${t}|${W}`] ?? (Math.abs(r - aqui) <= 1 ? pintarRegiao(t, W) : null);
  });
  reporDesenhador();
  let extras = '';
  for (let r = 0; r < regioes; r++) {
    const a = r * 5 + 1, b = r * 5 + 5;
    const t = r % TEMAS.length, ganhas = [0, 1, 2, 3, 4].reduce((q, i) => q + (dados.estrelas[a + i] || 0), 0);
    extras += `<span class="portao p${t}" style="top:${alto - r * H - (r ? 10 : 17)}px"><b>${TEMAS[t].nome}</b><em>⭐ ${ganhas}/15</em></span>`;
    BICHOS[t].forEach(([boneco, mexe, fala], i) => {
      const n = a + i + 1, direita = px(n) <= W / 2;
      extras += `<span class="bicho ${mexe}" aria-hidden="true" translate="no" style="${direita ? 'right' : 'left'}:${14 + (i % 2) * 22}px;top:${py(n) + 34}px;--d:${-(r + i) * .47}s">${fala ? `<u style="--d:${-(r * 1.3 + i * 2.1)}s">${fala}</u>` : ''}<i>${boneco}</i></span>`;
    });
    if (PETALAS[t]) for (let i = 0; i < 9; i++) extras += `<span class="voador" aria-hidden="true" style="left:${(i * 61.8) % 100}%;top:${alto - (r + 1) * H + ((i * 38.3) % 100) * H / 100}px;--d:${-i * 1.1}s">${PETALAS[t]}</span>`;
    if (a > dados.max) for (const [lado, dy] of [['left', 120], ['right', 300], ['left', 430]]) extras += `<span class="nuvem" style="${lado}:-46px;top:${alto - (r + 1) * H + dy}px;--d:${-dy / 60}s"></span>`;
    const ix = Math.min(W - 52, Math.max(52, px(b) + (px(b) > W / 2 ? -100 : 100))), aberto = !!dados.estrelas[b];
    extras += `<span class="bau${aberto ? ' aberto' : ''}" style="left:${ix}px;top:${py(b)}px"><img src="${baus[aberto ? 1 : 0]}" alt=""><b>${aberto ? '✓ aberto' : '+1 de cada'}</b></span>`;
  }
  const botoes = Array.from({ length: total }, (_, i) => i + 1).map((n) => {
    const atual = n === dados.max, est = dados.estrelas[n] || 0;
    return `<button data-n="${n}" ${n > dados.max ? 'disabled' : ''} class="no${atual ? ' atual' : dados.estrelas[n] ? ' feito' : ''}${dificil(n) ? ' dificil' : ''}" style="left:${px(n)}px;top:${py(n) - 12}px">${n}${especialDe({ n }) ? `<u class="esp">${especialDe({ n }) === 'ponta' ? '⏱️' : '🚑'}</u>` : ''}${est ? `<small>${[1, 2, 3].map((i) => `<s class="${i <= est ? 'on' : ''}">★</s>`).join('')}</small>` : ''}${atual ? `<img src="${carrinha}" alt=""><u aria-hidden="true"></u><u aria-hidden="true"></u>` : ''}${n > dados.max ? '<span class="chave" aria-hidden="true">🔒</span>' : ''}</button>`;
  }).join('');
  m.classList.remove('cores');
  m.classList.add('viagem');
  const zona = Math.floor((dados.max - 1) / 5), naZona = [1, 2, 3, 4, 5].reduce((t, i) => t + (dados.estrelas[zona * 5 + i] || 0), 0);
  const eu = window.CARRINHA.retrato(1);
  const aba = (classe, icone, nome) => `<button class="${classe}"><img src="${ICONE(icone)}" alt=""><span>${nome}</span></button>`;
  m.innerHTML = `<header><button class="eu-m"><img src="${eu}" alt=""><b>${dados.max}</b></button><div class="zona"><p><span>⭐ ${naZona}<small>/15</small></span><span>${TEMAS[zona % TEMAS.length].nome}</span></p><i><i style="width:${Math.max(8, naZona / 15 * 100)}%"></i></i></div><button class="engrena" aria-label="Definições"><img src="${ICONE('roda')}" alt=""></button></header>
    <div id="estrada"><div class="trilho" style="width:${W}px;height:${alto}px">${fotos.map((f, r) => `<img class="pedaco" ${f ? `src="${f}"` : `data-falta="${r}"`} alt="" style="top:${alto - (r + 1) * H}px;height:${H + SOBRA}px;background:${CHAOS[r % TEMAS.length][0]}">`).join('')}${extras}${botoes}</div></div>
    <div class="lado"><button class="missoes"><img src="${ICONE('fogo')}" alt=""><u>${feitos() === 3 ? '✓' : 3 - feitos()}</u><span>Desafios</span></button>${window.CARRINHA.loja() ? `<button class="loja"><img src="${ICONE('prenda')}" alt=""><span>Ajudas</span></button>` : ''}</div>
    <footer><button class="jogar"><span><b>Jogar</b><small>Nível ${dados.max}</small></span><em>▶</em></button><nav>${aba('inicio', 'casa', 'Início')}${aba('niveis on', 'pino', 'Níveis')}${aba('garagem', 'van', 'Garagem')}${aba('podio', 'taca', 'Top')}${aba('comamigos', 'amigos', 'Amigos')}</nav></footer>`;
  const atual = m.querySelector('.no.atual'); if (atual) atual.insertAdjacentHTML('beforeend', `<span class="pino-eu"><img src="${eu}" alt=""></span>`);
}
function abrirMapa() {
  const m = $('#mapa'), feito = dados.diario.dia === hoje(), ate = dados.max + 6;
  $('#painel').classList.remove('on');
  deMenu = false; $('#inicio')?.classList.remove('on');
  desenharViagem(m, feito, ate);
  m.classList.add('on');
  m.querySelector('.inicio').onclick = () => passagem(abrirInicio);
  m.querySelector('.engrena').onclick = () => abrirDefinicoes(true);
  m.querySelector('.jogar').onclick = () => jogarNivel(dados.max);
  m.querySelector('.podio').onclick = abrirClassificacao;
  m.querySelector('.loja')?.addEventListener('click', lojaAjudas);
  m.querySelector('.missoes').onclick = abrirMissoes;
  m.querySelector('.garagem').onclick = () => passagem(() => abrirGaragem('v'));
  m.querySelector('.comamigos').onclick = menuAmigos;
  m.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => jogarNivel(+b.dataset.n)));
  { const e = $('#estrada'), b = m.querySelector(`[data-n="${dados.max}"]`); if (b) e.scrollTop = b.offsetTop - e.clientHeight * .6; }
  completarMapa();
}
let aCompletar = 0;
function completarMapa() {
  clearTimeout(aCompletar);
  aCompletar = setTimeout(() => {
    const aqui = Math.floor((dados.max - 1) / 5);
    const img = [...document.querySelectorAll('#mapa.on:not([aria-hidden]) img[data-falta]')].sort((a, b) => Math.abs(a.dataset.falta - aqui) - Math.abs(b.dataset.falta - aqui))[0];
    if (!img) return;
    if (!$('#passagem')) { img.src = pintarRegiao(img.dataset.falta % TEMAS.length, larguraMapa()); delete img.dataset.falta; reporDesenhador(); }
    completarMapa();
  }, 220);
}
// com o jogo parado, vai preparando as paisagens à volta do nível atual, para o mapa abrir logo
function prepararMapa() {
  setTimeout(() => {
    const aqui = Math.floor((dados.max - 1) / 5), falta = [aqui, aqui + 1, aqui - 1].filter((r) => r >= 0).map((r) => r % TEMAS.length).find((t) => !pedacos[`${t}|${larguraMapa()}`]);
    if (falta === undefined) return;
    if (!document.hidden && !anims.size && !$('#mapa').classList.contains('on')) { pintarRegiao(falta, larguraMapa()); reporDesenhador(); }
    prepararMapa();
  }, 1500);
}
// desenha cada feitio numa fotografia pequena
const miniaturas = [];
function miniatura(tipo, tinta = '#1673e6') {
  const chave = tipo + tinta;
  if (miniaturas[chave]) return miniaturas[chave];
  const cenaM = new THREE.Scene(); cenaM.environment = cena.environment; luzes(cenaM, false);
  const v = veiculo3d(tinta, 2, tipo); v.g.rotation.y = .75; cenaM.add(v.g);
  const cam = new THREE.PerspectiveCamera(28, 1.4, .1, 50); cam.position.set(0, 2.6, 4.2); cam.lookAt(0, .42, 0);
  render.setPixelRatio(1); render.setSize(280, 200, false); render.render(cenaM, cam);
  miniaturas[chave] = render.domElement.toDataURL();
  enquadrar(); render.setPixelRatio(ratio); render.setSize(jogo.clientWidth, jogo.clientHeight, false); sujo = true;
  return miniaturas[chave];
}
function abrirGaragem(aba) {
  if (aba !== 'c') aba = 'v';
  $('#mapa').classList.remove('viagem');
  const m = $('#mapa'), tem = totalEstrelas(), escolhido = dados.cenario ?? -1;
  const cartao = (atributo, img, nome, emUso, fechado, classe = '', andado = 0) => `<button ${atributo} class="${classe}${fechado ? ' lock' : emUso ? ' on' : ''}" ${fechado ? 'disabled' : ''}><img src="${img}" alt=""><b>${nome}</b>${fechado ? `<i class="falta"><i style="width:${andado * 100}%"></i></i>` : ''}<small>${fechado || (emUso ? '✓ Em uso' : 'Usar')}</small></button>`;
  const largura = Math.min(jogo.clientWidth, 520);
  const itens = aba === 'v'
    ? FEITIOS.map(([nome, e], t) => cartao(`data-t="${t}"`, miniatura(t), nome, dados.feitios.includes(t), tem < e && `${miniIcone('cadeado')} ${tem}/${e} ⭐`, 'veic', tem / e))
    : [cartao('data-c="-1"', pintarRegiao(cenarioAutomatico(), largura), 'Muda sozinho', escolhido < 0, false), ...TEMAS.map((t, i) => cartao(`data-c="${i}"`, pintarRegiao(i, largura), t.nome, escolhido === i, dados.max < NIVEL_CENARIO[i] && `🔒 Nível ${NIVEL_CENARIO[i]}`, '', dados.max / NIVEL_CENARIO[i]))];
  // as fotografias usam o mesmo desenhador do jogo: repõe o tamanho dele
  enquadrar(); render.setPixelRatio(ratio); render.setSize(jogo.clientWidth, jogo.clientHeight, false); fundoVelho = true;
  m.classList.add('on', 'cores');
  m.innerHTML = `${cabeca('van', 'Garagem', `⭐ ${tem}`)}
    <div class="abas-c"><button data-aba="v" class="${aba === 'v' ? 'on' : ''}">${miniIcone('van', '')}<span>Carrinhas</span></button><button data-aba="c" class="${aba === 'c' ? 'on' : ''}">🏞️ <span>Cenários</span></button></div>
    <p>${aba === 'v' ? 'Escolhe os feitios que aparecem no parque.' : 'Escolhe o sítio onde jogas.'}</p><div class="feitios">${itens.join('')}</div>`;
  m.querySelector('.voltar').onclick = sairDoEcra;
  m.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => abrirGaragem(b.dataset.aba)));
  m.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
    const t = +b.dataset.t, i = dados.feitios.indexOf(t);
    if (i < 0) dados.feitios.push(t); else if (dados.feitios.length > 1) dados.feitios.splice(i, 1);
    guardar(); abrirGaragem('v');
  }));
  m.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { dados.cenario = +b.dataset.c; guardar(); abrirGaragem('c'); }));
  sujo = true;
}
const cenarioAutomatico = () => Math.floor((dados.max - 1) / 5) % TEMAS.length;
const limpar = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PAISES = 'PT BR ES FR GB US DE IT NL BE CH LU IE AT PL SE NO DK FI CZ RO HU GR UA TR CA MX AR CL CO PE VE EC UY PY BO CR DO GT HN NI PA SV CU PR AO MZ CV GW ST TL MA DZ TN EG ZA NG KE IN CN JP KR PH ID TH VN MY SG AU NZ IL SA AE'.split(' ');
const bandeira = (p) => (p ? String.fromCodePoint(...[...p].map((c) => 127397 + c.charCodeAt(0))) : '🌍');
const nomePais = (p) => { try { return new Intl.DisplayNames([window.CARRINHA.lingua || 'pt'], { type: 'region' }).of(p); } catch { return p; } };
const cabeca = (icone, titulo, marca) => `<header><button class="voltar" aria-label="Voltar aos níveis">‹</button><div class="estado titulo"><img src="${ICONE(icone)}" alt=""><b>${titulo}</b><em>${marca}</em></div></header>`;
let pedidoClassificacao = 0, meuPais = null;
async function abrirClassificacao(aba, mudar) {
  if (typeof aba !== 'string') aba = 'mundo';
  $('#mapa').classList.remove('viagem');
  const m = $('#mapa'), vez = ++pedidoClassificacao;
  const pintar = (meio) => {
    m.classList.add('on', 'cores');
    m.innerHTML = `${cabeca('taca', 'Classificação', `⭐ ${totalEstrelas()}`)}
      <div class="abas-c">${[['semana', miniIcone('semana', ''), 'Semana'], ['mundo', miniIcone('mundo', ''), 'Mundo'], ['pais', meuPais ? bandeira(meuPais) : miniIcone('bandeira', ''), meuPais ? nomePais(meuPais) : 'País'], ['amigos', miniIcone('amigos', ''), 'Amigos']].map(([k, f, n]) => `<button data-aba="${k}" class="${k === aba ? 'on' : ''}">${f} <span>${n}</span></button>`).join('')}</div>${meio}`;
    m.querySelector('.voltar').onclick = () => { pedidoClassificacao++; sairDoEcra(); };
    m.querySelectorAll('[data-aba]').forEach((x) => (x.onclick = () => abrirClassificacao(x.dataset.aba)));
  };
  pintar('<p>A carregar…</p>');
  const r = await window.CARRINHA.classificacao(aba, mudar);
  // já se mudou de ecrã ou de separador entretanto
  if (vez !== pedidoClassificacao || !m.querySelector('.abas-c')) return;
  if (!r) return pintar('<p>Sem ligação à internet.</p>');
  const eu = r.eu ?? {};
  meuPais = eu.pais;
  const amigos = aba === 'amigos';
  const lista = amigos ? r.classificacao : r.ranking?.lista ?? [];
  const linha = (x, lugar) => `<li class="${x.eu ? 'eu' : ''}"${x.eu ? '' : ` data-c="${x.codigo}" data-n="${limpar(x.nome)}"`}><i>${medalha(lugar - 1) ?? lugar}</i><b>${x.pais ? bandeira(x.pais) + ' ' : ''}${x.eu ? '<span>Tu</span>' : `<span translate="no">${limpar(x.nome)}</span>`}</b><span><span>${aba === 'semana' ? '+' : 'Nível '}${x.nivel}</span><small>⭐ ${x.estrelas}</small></span></li>`;
  const nomeDe = (x) => (x.eu ? '<span>Tu</span>' : `<span translate="no">${limpar(x.nome)}</span>`);
  const degrau = (x, lugar) => `<div class="p${lugar}${x.eu ? ' eu' : ''}"${x.eu ? '' : ` data-c="${x.codigo}" data-n="${limpar(x.nome)}"`}>${lugar === 1 ? `<s class="louros">${miniIcone('coroa', '')}</s>` : ''}<span class="av moldura ${limpar(x.eq?.moldura ?? '')}"><img src="${limpar(window.CARRINHA.retrato(x.avatar, x.eq))}" alt=""></span><i>${medalha(lugar - 1)}</i><b>${x.pais ? bandeira(x.pais) + ' ' : ''}${nomeDe(x)}</b><em>${aba === 'semana' ? '+' : 'Nível '}${x.nivel}</em></div>`;
  const podio = lista.length >= 3;
  let meio = podio ? `<div class="pod">${degrau(lista[1], 2)}${degrau(lista[0], 1)}${degrau(lista[2], 3)}</div>` : '';
  meio += `<ol class="podium">${lista.slice(podio ? 3 : 0).map((x, i) => linha(x, i + (podio ? 4 : 1))).join('')}`;
  if (!amigos && !lista.some((x) => x.eu) && r.ranking?.posicao) meio += linha({ eu: true, pais: eu.pais, nivel: eu.nivel, estrelas: eu.estrelas }, r.ranking.posicao).replace('class="eu"', 'class="eu longe"');
  meio += '</ol>';
  if (aba === 'semana') meio = `<p class="sobre">Quem passa mais níveis esta semana. Recomeça à segunda-feira.</p>${meio}`;
  if (!amigos && !lista.length) meio += '<p>Ainda não há ninguém aqui. Sê o primeiro!</p>';
  if (amigos && lista.length < 2) meio += '<p>Ainda não há amigos teus a jogar. Convida-os!</p>';
  if (amigos) meio += '<button class="grande amigos">👥 Os meus amigos</button>';
  else {
    if (eu.porConfirmar) meio += '<p>Confirma o teu email (no Perfil) para apareceres na classificação.</p>';
    if (aba === 'pais') meio += `<label class="pais-c"><span>O teu país</span><select id="pais">${eu.pais ? '' : '<option value="">Escolhe</option>'}${[...new Set([...(eu.pais ? [eu.pais] : []), ...PAISES])].map((p) => `<option value="${p}" ${p === eu.pais ? 'selected' : ''}>${bandeira(p)} ${limpar(nomePais(p))}</option>`).join('')}</select></label>`;
    meio += `<button class="grande ocultar">${eu.oculto ? '👁️ Voltar a aparecer' : '🙈 Não aparecer na classificação'}</button>`;
    if (lista.length) meio += '<p><small>Toca num nome para denunciar ou bloquear.</small></p>';
  }
  pintar(meio);
  m.querySelector('.amigos')?.addEventListener('click', () => window.CARRINHA.sair('./?abrir=amigos'));
  m.querySelector('.ocultar')?.addEventListener('click', () => abrirClassificacao(aba, { ocultar: !eu.oculto }));
  m.querySelector('#pais')?.addEventListener('change', (e) => e.target.value && abrirClassificacao('pais', { meuPais: e.target.value }));
  m.querySelectorAll('[data-c]').forEach((li) => (li.onclick = () => moderarJogador(li.dataset.c, li.querySelector('b span').textContent, aba)));
}
function moderarJogador(codigo, nome, aba, depois) {
  const el = document.createElement('div');
  el.id = 'moderar-c';
  el.innerHTML = `<div><h2 translate="no">${limpar(nome)}</h2><p>Denunciar avisa o responsável, que responde em menos de 24 horas.</p>
    ${[['insultos', 'Insultos ou assédio'], ['sexual', 'Conteúdo sexual'], ['nome', 'Nome impróprio'], ['outro', 'Outro motivo']].map(([id, t]) => `<button data-m="${id}">🚩 ${t}</button>`).join('')}
    <p>Bloquear deixa de vos juntar: nem pedidos, nem trocas, nem salas, nem mensagens.</p><button data-m="bloquear">🚫 Bloquear</button><button data-x>Fechar</button></div>`;
  el.onclick = async (e) => {
    if (e.target === el || e.target.closest('[data-x]')) return el.remove();
    const b = e.target.closest('[data-m]');
    if (!b) return;
    el.remove();
    const bloquear = b.dataset.m === 'bloquear';
    const r = await window.CARRINHA.moderar(bloquear ? 'bloquear' : 'denunciar', codigo, bloquear ? undefined : b.dataset.m);
    aviso(!r ? 'Sem ligação à internet.' : r.erro ?? (bloquear ? 'Bloqueado.' : 'Denúncia enviada. Obrigado.'), 2500);
    if (bloquear && r && !r.erro) (depois ?? (() => abrirClassificacao(aba)))();
  };
  document.body.append(el);
}
$('#sair').onclick = () => window.CARRINHA.sair('./');
$('#menu').onclick = irMapa;
$('#desfazer').onclick = desfazer;
$('#ordenar').onclick = ordenar;
$('#remix').onclick = remix;
$('#heli').onclick = pedirHeli;
$('#mais').onclick = maisUm;

// ---------- câmara: enquadra tudo em qualquer ecrã ----------
function enquadrar() {
  const W = jogo.clientWidth, H = jogo.clientHeight;
  render.setSize(W, H, false); camara.aspect = W / H; camara.updateProjectionMatrix();
  const alvo = new THREE.Vector3(0, 0, -3.5), dir = new THREE.Vector3(0, Math.sin(1), Math.cos(1));
  const pontos = [[-3.95, 0, 5.3], [3.95, 0, 5.3], [-2.4, 2.2, -11.4], [2.4, 2.2, -11.4]].map((p) => new THREE.Vector3(...p));
  const cima = parseFloat(getComputedStyle($('header.topo')).paddingTop) - 10 || 0;
  const topo = 1 - 2 * (70 + cima) / H, fundo = -1 + 2 * 62 / H;
  let perto = 8, longe = 120;
  const colocar = (d) => { camara.position.copy(alvo).addScaledVector(dir, d); camara.lookAt(alvo); camara.updateMatrixWorld(); return pontos.map((p) => p.clone().project(camara)); };
  camara.clearViewOffset();
  for (let i = 0; i < 30; i++) {
    const d = (perto + longe) / 2, q = colocar(d), xs = q.map((p) => p.x), ys = q.map((p) => p.y);
    if (Math.max(...xs.map(Math.abs)) <= .99 && Math.max(...ys) - Math.min(...ys) <= topo - fundo) longe = d; else perto = d;
  }
  const q = colocar(longe), ys = q.map((p) => p.y), desvio = (Math.max(...ys) + Math.min(...ys)) / 2 - (topo + fundo) / 2;
  camara.setViewOffset(W, H, 0, -desvio * H / 2, W, H); camara.updateProjectionMatrix();
  fundoVelho = true;
  posEtiquetas();
}

// ---------- toques ----------
const raio = new THREE.Raycaster();
render.domElement.addEventListener('pointerdown', (e) => {
  const r = render.domElement.getBoundingClientRect();
  raio.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camara);
  const h = raio.intersectObjects([...S.veiculos.filter((v) => v.estado === 'praca').map((v) => v.obj.g), ...extras.filter((e) => e.visible)], true)[0];
  if (!h) return;
  let o = h.object; while (o && !o.userData.v && !extras.includes(o)) o = o.parent;
  if (extras.includes(o)) return maisUm();
  if (o) tocar(o.userData.v);
});
// o cenário escolhido na garagem; sem escolha muda sozinho de 5 em 5 níveis
const NIVEL_CENARIO = [1, 1, 1, 1, 30, 40, 10, 20, 50, 60];
function cenarioDe(s) {
  if (dados.cenario >= 0 && dados.max >= NIVEL_CENARIO[dados.cenario]) return dados.cenario;
  return (s.modo.diario ? Math.floor(s.semente) : Math.floor((s.semente - 1) / 5)) % TEMAS.length;
}
// no computador o cenário enche o ecrã para os lados
const LARGO = matchMedia('(min-width:760px) and (min-aspect-ratio:1/1)');
let mundo = null, temaFeito = -1, largoFeito = false;
function montarMundo(t) {
  if (t === temaFeito && largoFeito === LARGO.matches) return;
  temaFeito = t; largoFeito = LARGO.matches; fundoVelho = true;
  if (mundo) { cenaFundo.remove(mundo); mundo.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.map?.dispose()); if (o.isInstancedMesh) o.dispose(); }); }
  const havia = new Set(cena.children);
  semeada = 7; folhagem.length = 0;
  const noite = !!TEMAS[t].noite;
  luzFundo.sol.color.copy(cor(noite ? '#8fa8ff' : TEMAS[t].sol ?? '#ffe9c2')); luzFundo.sol.intensity = noite ? .55 : 1.35;
  luzFundo.ceu.color.copy(cor(noite ? '#6f7fd0' : '#cfe6ff')); luzFundo.ceu.intensity = noite ? .2 : .28;
  cenario(TEMAS[t]);
  mundo = new THREE.Group();
  cena.children.filter((o) => !havia.has(o)).forEach((o) => mundo.add(o));
  compactar(mundo, true);
  cenaFundo.add(mundo);
  darVida(t);
}
// o cenário é desenhado uma vez, com toda a qualidade, e fica como uma fotografia atrás do jogo
const VIDA = { Vila: ['ave', 3], Praia: ['ave', 4], Neve: ['neve', 34], Noite: ['luz', 16], Deserto: ['po', 14], Montanha: ['ave', 4], Outono: ['folha', 14], Cerejeiras: ['petala', 18], Doces: ['confeito', 16], Lua: ['estrela', 20] };
function darVida(t) {
  $('#vida')?.remove();
  const [tipo, n] = VIDA[TEMAS[t].nome], caixaV = document.createElement('div'); caixaV.id = 'vida'; caixaV.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = (i * .618) % 1, b = (i * .383) % 1;
    e.className = `v-${tipo}`; e.style.cssText = `--x:${a * 100}%;--y:${tipo === 'ave' ? 6 + b * 20 : b * 90}%;--d:${-b * 14}s;--t:${(tipo === 'ave' ? 13 : tipo === 'estrela' || tipo === 'luz' ? 3 : 8) + a * 6}s;--s:${.7 + ((i * .271) % 1) * .6};--c:${['#ff5d8f', '#ffd23f', '#35c3f0', '#ffffff'][i % 4]}`;
    caixaV.append(e);
  }
  jogo.querySelector('canvas:not(#fundoC)').after(caixaV);
}
function pintarFundo() {
  const W = jogo.clientWidth, H = jogo.clientHeight;
  render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(W, H, false);
  render.shadowMap.needsUpdate = true; render.render(cenaFundo, camara);
  foto.width = render.domElement.width; foto.height = render.domElement.height;
  foto.getContext('2d').drawImage(render.domElement, 0, 0);
  render.setPixelRatio(ratio); render.setSize(W, H, false);
  fundoVelho = false; sujo = true;
}
const texExtra = textura(128, 320, (g) => { g.fillStyle = 'rgba(20,22,40,.55)'; g.fillRect(0, 0, 128, 320); g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.setLineDash([18, 12]); g.strokeRect(8, 8, 112, 304);
  g.fillStyle = '#45d67e'; g.beginPath(); g.arc(64, 118, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(40, 110, 48, 16); g.fillRect(56, 94, 16, 48); g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.fillText('🔒', 64, 232); });
const extras = [4, 5, 6].map((i) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(.82, 2.3), new THREE.MeshBasicMaterial({ transparent: true, map: texExtra })); e.rotation.x = -Math.PI / 2; e.position.set(LX(i), .02, Z_LUGAR); cena.add(e); return e; });
// ---------- ciclo ----------
let antes = 0, ralenti = 0;
// ao abrir o mapa ou a garagem, a carrinha passa a fundo e a página nova destapa-se atrás dela
const CARRINHA_QUE_PASSA = (() => { try {
  // se o painel tiver uma imagem só para esta língua, é essa
  const c = JSON.parse(localStorage.getItem('jogatana.cfg')).capas, b = String(localStorage.getItem('jogatana.lingua') || navigator.languages?.[0] || navigator.language || 'pt').slice(0, 2).toLowerCase();
  return (b !== 'pt' && c['passagem@' + (['es', 'ca', 'gl'].includes(b) ? 'es' : 'en')]) || c.passagem;
} catch { return null; } })() ?? 'passagem.webp';
new Image().src = CARRINHA_QUE_PASSA;
let aPassar = false;

const ICONE = (nome) => { try { return JSON.parse(localStorage.getItem('jogatana.cfg')).capas[`icone-${nome}`] ?? `icones/${nome}.webp`; } catch { return `icones/${nome}.webp`; } };
const miniIcone = (nome, classe = 'mini-i') => `<img class="${classe}" src="${ICONE(nome)}" alt="">`;
const medalha = (i) => (i >= 0 && i < 3 ? miniIcone(['ouro', 'prata', 'bronze'][i], 'med') : null);
// os botões que já vêm na página usam o ícone do painel, se houver
for (const img of document.querySelectorAll('img[data-icone]')) img.src = ICONE(img.dataset.icone);
for (const n of ['fogo', 'van', 'taca', 'amigos', 'estrela', 'roda', 'casa', 'pino', 'calendario', 'missoes', 'evento', 'loja', 'mapa', 'desafios']) new Image().src = ICONE(n);
const DURA = 560; // milissegundos da carrinha a passar
function passagem(mudar) {
  if (aPassar || matchMedia('(prefers-reduced-motion: reduce)').matches) return mudar();
  const m = $('#mapa'), rolado = $('#estrada')?.scrollTop ?? 0, velha = m.classList.contains('on') ? m.cloneNode(true) : null;
  mudar();
  aPassar = true;
  const W = innerWidth, tempo = { duration: DURA, fill: 'both', easing: 'linear' };
  if (velha) { // de uma página do mapa para outra: a antiga fica por baixo enquanto a nova se destapa
    velha.setAttribute('aria-hidden', 'true'); velha.style.cssText = `z-index:${(+getComputedStyle(m).zIndex || 1) - 1};pointer-events:none`;
    m.after(velha);
    const e = velha.querySelector('#estrada'); if (e) e.scrollTop = rolado;
  }
  const el = document.createElement('div'); el.id = 'passagem';
  el.innerHTML = `<div class="faixa"></div><div class="passa">${'<i class="risco"></i>'.repeat(5)}${'<i class="fumo"></i>'.repeat(5)}<img src="${CARRINHA_QUE_PASSA}" alt=""></div>`;
  document.body.append(el);
  const destapa = m.animate([{ clipPath: 'polygon(0 0,-17% 0,-56% 100%,0 100%)' }, { clipPath: 'polygon(0 0,156% 0,117% 100%,0 100%)' }], tempo);
  el.firstChild.animate([{ transform: `translateX(${-.75 * W}px) skewX(-10.7deg)` }, { transform: `translateX(${.96 * W}px) skewX(-10.7deg)` }], tempo);
  el.lastChild.animate([{ transform: `translateX(${-.92 * W - 180}px)` }, { transform: `translateX(${1.11 * W + 60}px)` }], { duration: DURA, fill: 'both' });
  tom(220, .25, 0, 'sawtooth', .03); tom(330, .25, .12, 'sawtooth', .03);
  setTimeout(() => { destapa.cancel(); el.remove(); velha?.remove(); aPassar = false; }, DURA + 40);
}
let aIr = false;
function irMapa() {
  if (aIr) return;
  aIr = true;
  requestAnimationFrame(() => setTimeout(() => { aIr = false; passagem(abrirMapa); }));
}
// os bonecos à espera dizem qualquer coisa de vez em quando
const FALAS = ['Então? ⏰', 'É hoje? 😅', 'Anda lá! 🙌', 'Que calor 🥵', 'Vamos! 🎉', 'Bora! 🚐', '😴 Zzz', 'Falta muito? 🤔', 'Selfie! 🤳', '🎵 la la la'];
let proximaFala = 2;
function reagir(dt) {
  if (!S?.pessoas.length || $('#painel').classList.contains('on') || tapado()) return;
  if ((proximaFala -= dt) > 0) return;
  proximaFala = 1.6 + Math.random() * 2.2;
  const p = S.pessoas[Math.random() * Math.min(14, S.pessoas.length) | 0];
  const b = document.createElement('span'); b.className = 'reacao'; b.textContent = FALAS[Math.random() * FALAS.length | 0];
  colar(b, p.position.x, 1.15, p.position.z); b.style.left = `${Math.min(innerWidth - 90, Math.max(innerWidth * .46, parseFloat(b.style.left)))}px`;
  $('#etiquetas').appendChild(b); setTimeout(() => b.remove(), 1900);
  anims.add({ t: 0, dur: .5, passo: (k) => (p.position.y = .02 + Math.abs(Math.sin(k * Math.PI * 2)) * .16), ok: () => {} });
}
// se o telemóvel não aguenta, baixa a nitidez e o tamanho das sombras para continuar fluido
let medidos = 0, tempo = 0, degrau = 0;
function poupar(seg) {
  if (seg > .5 || degrau > 1) return;
  tempo += seg; if (++medidos < 90) return;
  if (tempo / medidos > 1 / 32) {
    ratio = degrau++ === 0 ? Math.min(devicePixelRatio, 1.25) : 1; render.setPixelRatio(ratio);
    enquadrar();
  }
  medidos = tempo = 0;
}
function ciclo(agora) {
  const real = antes ? (agora - antes) / 1000 : .016;
  const dt = Math.min(.05, real) * rapidez; antes = agora;
  let mexe = anims.size > 0 || fumos.length > 0 || marcas.length > 0;
  if (mexe) { const pisca = Math.floor(agora / 180) % 2; LUZ_V.emissiveIntensity = pisca ? 1.4 : .15; LUZ_A.emissiveIntensity = pisca ? .15 : 1.4; }
  for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.passo(k, dt); if (k === 1) { anims.delete(a); a.ok(); } }
  S?.pessoas.forEach((p, i) => {
    const al = p.userData.alvo; if (!al) return;
    const dx = al.x - p.position.x, dz = al.z - p.position.z;
    if (dx * dx + dz * dz > .0004) { // a fila avança
      mexe = true; p.position.x += dx * Math.min(1, dt * 8); p.position.z += dz * Math.min(1, dt * 8);
      p.rotation.z = Math.sin(agora / 60 + i) * .16; p.position.y = .02 + Math.abs(Math.sin(agora / 75 + i)) * .07;
    } else if (p.rotation.z || p.position.y !== .02) { p.rotation.z = 0; p.position.y = .02; mexe = true; }
    p.rotation.y = al.olhar;
  });
  for (let i = marcas.length - 1; i >= 0; i--) {
    const m = marcas[i]; m.t += dt; m.o.material.opacity = .5 * Math.max(0, 1 - m.t / 2.2);
    if (m.t > 2.2) { cena.remove(m.o); m.o.material.dispose(); marcas.splice(i, 1); }
  }
  for (let i = fumos.length - 1; i >= 0; i--) {
    const f = fumos[i]; f.t += dt; const k = f.t / f.vida;
    if (k >= 1) { cena.remove(f.s); f.s.material.dispose(); fumos.splice(i, 1); continue; }
    f.s.position.x += f.vx * dt; f.s.position.y += f.vy * dt; f.s.position.z += f.vz * dt;
    f.s.scale.setScalar(f.tam * (1.2 + k * 3.2)); f.s.material.opacity = .95 * (1 - k) ** 1.1; f.s.material.rotation += f.giro * dt;
  }
  reagir(real);
  if (fundoVelho && !$('#mapa').classList.contains('on')) pintarFundo();
  if (mexe || sujo) { render.render(cena, camara); if (mexe) poupar(real); sujo = mexe; }
  requestAnimationFrame(ciclo);
}

function abrirDefinicoes(noMapa) {
  const p = $('#painel');
  const botao = (id, icone, nome, ligado) => `<span><button id="${id}" class="${ligado ? '' : 'off'}" aria-label="${nome}" aria-pressed="${ligado}">${icone}</button><em>${nome}</em></span>`;
  const chave = (id, icone, nome, ligado) => `<button id="${id}" class="lin">${miniIcone(icone, '')}<span>${nome}</span><i class="tg${ligado ? ' on' : ''}"></i></button>`;
  p.innerHTML = `<div class="jan"><h2>Definições</h2><button class="x">✕</button><div class="grupo">${chave('d-som', 'som', 'Som', som)}${chave('d-musica', 'musica', 'Música', musica)}${chave('d-vibra', 'vibracao', 'Vibração', vibra)}</div>
    <button class="lin so verde"><span>🗺️ Mapa de níveis</span><b>›</b></button><button class="lin so outra"><span>↻ Recomeçar o nível</span><b>›</b></button><button class="amarelo fraco">Continuar a jogar ▶</button></div>`;
  if (noMapa) { for (const q of ['.verde', '.outra']) p.querySelector(q).remove(); p.querySelector('.fraco').textContent = 'Fechar'; }
  p.classList.add('on');
  $('#d-som').onclick = () => { som = !window.CARRINHA.mudarSom(); abrirDefinicoes(noMapa); };
  $('#d-musica').onclick = () => { musica = !musica; try { localStorage.setItem('jogatana.carrinha-musica', musica); } catch {} abrirDefinicoes(noMapa); };
  $('#d-vibra').onclick = () => { vibra = !vibra; try { localStorage.setItem('jogatana.carrinha-vibrar', vibra); } catch {} vibrar(40); abrirDefinicoes(noMapa); };
  if (!noMapa) p.querySelector('.verde').onclick = irMapa;
  if (!noMapa) p.querySelector('.outra').onclick = () => { p.classList.remove('on'); montar(S.modo); };
  p.querySelector('.fraco').onclick = p.querySelector('.x').onclick = () => p.classList.remove('on');
}
$('#defs').onclick = () => abrirDefinicoes();
const botaoVel = $('#vel'), mostraVel = () => { botaoVel.textContent = `x${rapidez}`; botaoVel.classList.toggle('on', rapidez === 2); };
botaoVel.onclick = () => { rapidez = rapidez === 1 ? 2 : 1; mostraVel(); tom(rapidez === 2 ? 880 : 440, .1); try { localStorage.setItem('jogatana.carrinha-vel', rapidez); } catch {} };
mostraVel();
new ResizeObserver(() => enquadrar()).observe(jogo);
// quem já passou do primeiro nível começa no menu (inicio.js)
const comMenu = nivel > 1 && !window.CARRINHA.convidado && !/[?&](desafio|corrida)=/.test(location.search);
function arrancar() {
  enquadrar(); montar({ n: nivel }); enquadrar(); requestAnimationFrame(ciclo);
prepararMapa();
// cada botão faz um estalido e uma vibração curta
document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled) { tom(560, .045, 0, 'triangle', .05); vibrar(8); } }, true);
// sem isto o iPhone não mostra o botão carregado
document.addEventListener('touchstart', () => {}, { passive: true });
  if (nivel === 1) painel('Carrinha Cheia', 'Toca numa carrinha para a tirar do parque. Só sai se o caminho da seta estiver livre.<br><br>Quem está à frente na fila entra na carrinha da <b>mesma cor</b>. As paragens são poucas, por isso pensa na ordem!', [['Bora!', novidades]]);
  else if (!comMenu) novidades();
}
arrancar();

if (window.CARRINHA.recado) aviso(window.CARRINHA.recado, 3500);
