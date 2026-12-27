// Gera as imagens provisórias (SVG, estilo plasticina) em public/farsante/img. Depois de as trocares pelas tuas, não voltes a correr.
import { writeFileSync } from 'node:fs';

const DIR = new URL('../public/farsante/img/', import.meta.url);
const gravar = (nome, vb, corpo) => writeFileSync(new URL(nome + '.svg', DIR), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${corpo}</svg>\n`);

function sombra(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const m = (v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => m(v).toString(16).padStart(2, '0')).join('');
}
const cores = new Set();
const g = (c) => { cores.add(c); return `url(#g${c.slice(1)})`; };
const defs = () => `<defs>${[...cores].map((c) => `<radialGradient id="g${c.slice(1)}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="${sombra(c, 0.35)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${sombra(c, -0.28)}"/></radialGradient>`).join('')}</defs>`;

const circ = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${g(c)}"/>`;
const elip = (x, y, rx, ry, c, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${g(c)}" transform="rotate(${rot} ${x} ${y})"/>`;
const caixa = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${g(c)}"/>`;
const traco = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const olhos = (x, y, olhar = 0) => [-17, 17].map((dx) => `<circle cx="${x + dx}" cy="${y}" r="13" fill="#fff"/><circle cx="${x + dx + olhar}" cy="${y + 1}" r="6" fill="#241b3a"/><circle cx="${x + dx + olhar + 2}" cy="${y - 2}" r="2" fill="#fff"/>`).join('');

const CHAPEUS = {
  cabelo: (c) => [[-30, -38, 20], [-8, -50, 24], [18, -46, 22], [36, -30, 16]].map(([x, y, r]) => circ(100 + x, 82 + y, r, c)).join(''),
  gorro: (c) => `<path d="M50 62q4-52 50-52t50 52z" fill="${g(c)}"/>${caixa(46, 52, 108, 18, 9, c)}${circ(100, 12, 13, '#ffffff')}`,
  cartola: (c) => caixa(68, 0, 64, 50, 10, c) + elip(100, 48, 52, 11, c),
  rolos: (c) => CHAPEUS.cabelo('#b5562f') + [62, 100, 138].map((x) => circ(x, 34, 14, c) + `<circle cx="${x}" cy="34" r="5" fill="#fff" opacity=".6"/>`).join(''),
  cacto: () => caixa(78, 16, 44, 30, 8, '#d9772f') + caixa(91, -14, 18, 38, 9, '#3f9d52') + caixa(108, -2, 14, 10, 5, '#3f9d52'),
  coroa: (c) => `<path d="M62 46l-6-38 24 20 20-28 20 28 24-20-6 38z" fill="${g(c)}"/>`,
  antenas: (c) => traco('M78 40q-10-30-22-30M122 40q10-30 22-30', c, 7) + circ(56, 10, 11, c) + circ(144, 10, 11, c),
  fones: (c) => traco('M46 80q0-58 54-58t54 58', sombra(c, -0.2), 11) + elip(46, 84, 13, 20, c) + elip(154, 84, 13, 20, c),
};

// personagem de pé, caixa 200x300
function boneco({ pele = '#eaa06a', cabelo = '#6b3a24', camisola = '#e4573d', calcas = '#2f8f6b', sapatos = '#2f6fd6', chapeu = 'cabelo', corChapeu = cabelo, bigode, oculos, mascara, olhar = 0, boca = 'ri', braco = 'baixo' }) {
  const bracos = braco === 'cima'
    ? traco('M66 168Q30 156 30 112', camisola, 26) + circ(30, 108, 17, pele) + traco('M134 168Q172 186 160 218', camisola, 26) + circ(160, 222, 17, pele)
    : traco('M66 168Q34 188 40 222', camisola, 26) + circ(40, 226, 17, pele) + traco('M134 168Q166 188 160 222', camisola, 26) + circ(160, 226, 17, pele);
  return [
    traco('M82 228Q78 254 80 274', calcas, 26), traco('M118 228Q124 254 120 274', calcas, 26),
    elip(74, 282, 27, 14, sapatos), elip(128, 282, 27, 14, sapatos),
    caixa(62, 146, 76, 94, 34, camisola), bracos,
    circ(46, 92, 13, pele), circ(154, 92, 13, pele),
    elip(100, 90, 55, 62, pele),
    chapeu ? CHAPEUS[chapeu](corChapeu) : '',
    mascara ? `<path d="M46 70q54-16 108 0q4 34-24 34q-18 0-30-12q-12 12-30 12q-28 0-24-34z" fill="#241b3a"/>` : '',
    olhos(100, 84, olhar),
    oculos ? `<g fill="none" stroke="#2a2140" stroke-width="5"><circle cx="83" cy="84" r="18"/><circle cx="117" cy="84" r="18"/></g>` : '',
    mascara ? '' : traco('M70 64q12-9 25-2M105 62q12-7 25 2', sombra(cabelo, -0.3), 6),
    elip(100, 106, 12, 11, sombra(pele, -0.08)),
    boca === 'o' ? elip(100, 131, 10, 12, '#7d2b33') : boca === 'matreiro' ? traco('M84 130q18 10 34-6', '#7d2b33', 6) : `<path d="M76 122q24 32 48 0z" fill="#7d2b33"/><path d="M81 124q19 8 38 0z" fill="#fff"/>`,
    bigode ? elip(84, 120, 19, 9, bigode, -14) + elip(116, 120, 19, 9, bigode, 14) : '',
  ].join('');
}

const chao = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="10" fill="#000" opacity=".14"/>`;
const em = (x, y, s, e) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" font-family="'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif">${e}</text>`;
function cena(nome, vb, fazer) { cores.clear(); const corpo = fazer(); gravar(nome, vb, defs() + corpo); }
const em_ = (dx, dy, s, p) => `<g transform="translate(${dx} ${dy}) scale(${s})">${boneco(p)}</g>`;

/* avatares dos jogadores */
const AVATARES = [
  { camisola: '#e4573d', calcas: '#2f8f6b', braco: 'cima' },
  { camisola: '#2f7fd6', calcas: '#c8472f', sapatos: '#d9a11f', pele: '#d98e57', chapeu: null, bigode: '#7a4526', oculos: true },
  { camisola: '#e05a9a', calcas: '#3b4a8c', sapatos: '#f2f0ea', chapeu: 'rolos', corChapeu: '#f26fb0', boca: 'o' },
  { camisola: '#e9b32a', calcas: '#2b2740', chapeu: 'fones', corChapeu: '#6d4fd6', pele: '#b9754a', cabelo: '#2b1c16' },
  { camisola: '#35a36b', calcas: '#6b4a2f', chapeu: 'cacto', pele: '#f2b488', cabelo: '#eee8dc', bigode: '#eee8dc', oculos: true },
  { camisola: '#7a54d6', calcas: '#2f8f9f', chapeu: 'coroa', corChapeu: '#f2b92a', braco: 'cima' },
  { camisola: '#f27b35', calcas: '#3f5fb8', chapeu: 'gorro', corChapeu: '#2f8f6b', boca: 'matreiro', olhar: 4 },
  { camisola: '#2aa5a0', calcas: '#8c3b6b', chapeu: 'antenas', corChapeu: '#e4573d', pele: '#c9805a' },
];
AVATARES.forEach((p, i) => cena(`avatar${i + 1}`, '0 -20 200 320', () => chao(100, 290, 70) + boneco(p)));

/* apresentação */
cena('intro1', '0 0 480 360', () => chao(240, 340, 200)
  + em_(8, 40, 1, { camisola: '#2b2740', calcas: '#2b2740', sapatos: '#2b2740', braco: 'cima' })
  + em_(280, 40, 1, { camisola: '#1f8f8a', calcas: '#1f8f8a', chapeu: 'gorro', corChapeu: '#1f8f8a', boca: 'matreiro', olhar: -4 })
  + em_(144, 46, 1, AVATARES[2]));
cena('intro2', '0 0 480 360', () => chao(240, 340, 200)
  + em_(12, 44, 1, { camisola: '#f4f0e8', chapeu: 'cartola', corChapeu: '#f4f0e8', bigode: '#4a2a1a', olhar: 5, boca: 'o' })
  + em_(280, 44, 1, { camisola: '#2f7fd6', calcas: '#b8915c', boca: 'matreiro', olhar: -5 })
  + em_(146, 30, 1.05, { camisola: '#f27b35', calcas: '#2b2740', chapeu: 'antenas', corChapeu: '#3f9d52', pele: '#f27b35', boca: 'o' }));
cena('intro3', '0 0 360 380', () => chao(180, 362, 110)
  + em_(56, 46, 1.05, { camisola: '#7a3f2a', chapeu: 'cacto', cabelo: '#f1ebdf', bigode: '#f1ebdf', oculos: true, braco: 'cima' })
  + circ(268, 62, 46, '#fdf6e8') + em(268, 84, 58, '❓'));

/* modos */
const mascote = { camisola: '#2b2740', calcas: '#2b2740', sapatos: '#1d1930', chapeu: 'gorro', corChapeu: '#2b2740', mascara: true, boca: 'matreiro', olhar: 4 };
cena('modo-classico', '0 0 240 220', () => `<g transform="translate(20 -4)">${boneco(mascote)}</g>` + elip(120, 206, 96, 16, '#2b2740') + em(208, 60, 40, '✨'));
cena('modo-desenho', '0 0 240 220', () => `<g transform="rotate(-8 110 110)">${caixa(48, 30, 124, 166, 16, '#f6ecd6')}${[68, 90, 112, 134, 156].map((x) => caixa(x - 4, 18, 8, 26, 4, '#3a3355')).join('')}<path d="M64 92q46-18 92 0q4 30-20 30q-16 0-26-11q-10 11-26 11q-24 0-20-30z" fill="#241b3a"/>${[92, 128].map((x) => `<circle cx="${x}" cy="103" r="8" fill="#fff"/><circle cx="${x + 2}" cy="104" r="4" fill="#241b3a"/>`).join('')}${traco('M76 154q14-18 28 0t30-4', '#2f7fd6', 7)}</g>` + `<g transform="rotate(38 188 140)">${caixa(176, 74, 24, 118, 10, '#2f7fd6')}<path d="M176 190h24l-12 22z" fill="#241b3a"/></g>`);
cena('modo-perguntas', '0 0 240 220', () => caixa(22, 34, 116, 100, 26, '#f4efe4') + em(78, 108, 70, '❓') + caixa(84, 70, 132, 122, 30, '#f29b25') + `<path d="M172 186l18 28-44-24z" fill="${g('#f29b25')}"/>` + `<path d="M108 138q42-16 84 0q4 28-18 28q-14 0-24-10q-10 10-24 10q-22 0-18-28z" fill="#241b3a"/>${[132, 168].map((x) => `<circle cx="${x}" cy="148" r="7" fill="#fff"/><circle cx="${x + 2}" cy="149" r="3.5" fill="#241b3a"/>`).join('')}` + em(150, 126, 50, '❔'));

/* categorias */
const CATS = { festa: ['🪩', '🥤'], natal: ['🎅', '🎄'], lugares: ['🏥', '📍'], comida: ['🍣', '🍹'], celebridades: ['🎤', '⭐'], passatempos: ['🎨', '🩰'], familia: ['🏡', '❤️'], educacao: ['🚌', '📝'], futebol: ['⚽', '🏆'], natureza: ['🍄', '🍁'], personagens: ['🐉', '👸'], profissoes: ['👷', '🩺'], animais: ['🦁', '🐘'], cinema: ['🎬', '🍿'], marcas: ['🛍️', '🏷️'], atletas: ['🏅', '🏃'], halloween: ['🎃', '👻'], namoro: ['💘', '🌹'] };
for (const [id, [a, b]] of Object.entries(CATS)) cena(`cat-${id}`, '0 0 120 100', () => em(70, 82, 66, a) + em(32, 52, 40, b));

/* mão do "desliza" e ícone da aplicação */
cena('mao', '0 0 100 110', () => `<g stroke="#241b3a" stroke-width="4">${caixa(22, 6, 20, 62, 10, '#ffffff')}${caixa(20, 44, 62, 48, 22, '#ffffff')}${caixa(28, 86, 46, 18, 9, '#ffffff')}</g>${traco('M44 46v16M58 50v14M70 54v12', '#241b3a', 3)}`);
cena('icone', '0 0 512 512', () => `<rect width="512" height="512" fill="${g('#5b3fd1')}"/><g transform="translate(76 96) scale(1.8)">${boneco(mascote)}</g>`);

console.log('Imagens criadas em public/farsante/img');
