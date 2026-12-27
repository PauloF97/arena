// Modelos 3D (Three.js) das personagens e dos ícones, com aspeto de plasticina. Usado por render3d.mjs.
import * as THREE from './three.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const mats = new Map();
const mat = (c, r = 0.62) => mats.get(c + r) ?? mats.set(c + r, new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.25, clearcoatRoughness: 0.6 })).get(c + r);
function peca(geo, cor, x = 0, y = 0, z = 0, { e, rot, r } = {}) {
  const m = new THREE.Mesh(geo, mat(cor, r));
  m.position.set(x, y, z);
  if (e) m.scale.set(...e);
  if (rot) m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const esfera = (raio, cor, x, y, z, o) => peca(new THREE.SphereGeometry(raio, 48, 32), cor, x, y, z, o);
const capsula = (raio, alt, cor, x, y, z, o) => peca(new THREE.CapsuleGeometry(raio, alt, 12, 32), cor, x, y, z, o);
const cilindro = (a, b, h, cor, x, y, z, o) => peca(new THREE.CylinderGeometry(a, b, h, 48), cor, x, y, z, o);
const cone = (raio, h, cor, x, y, z, o) => peca(new THREE.ConeGeometry(raio, h, 48), cor, x, y, z, o);
const toro = (raio, tubo, cor, x, y, z, o = {}, arco = Math.PI * 2) => peca(new THREE.TorusGeometry(raio, tubo, 20, 64, arco), cor, x, y, z, o);
function caixa(w, h, d, cor, x, y, z, o = {}) {
  const raio = Math.min(o.canto ?? 0.12, w / 2.2, h / 2.2, d / 2.2);
  const s = new THREE.Shape();
  const a = w / 2 - raio, b = h / 2 - raio;
  s.absarc(a, b, raio, 0, Math.PI / 2); s.absarc(-a, b, raio, Math.PI / 2, Math.PI);
  s.absarc(-a, -b, raio, Math.PI, Math.PI * 1.5); s.absarc(a, -b, raio, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - raio * 2, bevelEnabled: true, bevelSize: raio * 0.5, bevelThickness: raio, bevelSegments: 6, curveSegments: 16 });
  g.center();
  return peca(g, cor, x, y, z, o);
}
function membro(pontos, raio, cor) {
  const curva = new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.Group();
  g.add(peca(new THREE.TubeGeometry(curva, 40, raio, 24), cor));
  g.add(esfera(raio, cor, ...pontos[0]), esfera(raio, cor, ...pontos.at(-1)));
  return g;
}
const grupo = (...f) => { const g = new THREE.Group(); g.add(...f.filter(Boolean)); return g; };
const em = (obj, x, y, z, s = 1, ry = 0) => { obj.position.set(x, y, z); obj.scale.multiplyScalar(s); obj.rotation.y = ry; return obj; };

/* ---------- personagens (cabeça grande, corpo curto) ---------- */
const CHAPEUS = {
  cabelo: (c) => grupo(...[[-0.42, 0.66, 0.2, 0.3], [-0.12, 0.84, 0.22, 0.36], [0.24, 0.8, 0.2, 0.34], [0.5, 0.56, 0.05, 0.27], [0, 0.6, -0.4, 0.5], [-0.55, 0.3, -0.2, 0.3], [0.55, 0.3, -0.2, 0.3]].map(([x, y, z, r]) => esfera(r, c, x, y, z))),
  gorro: (c) => grupo(esfera(0.88, c, 0, 0.3, -0.05, { e: [1, 0.85, 1] }), toro(0.8, 0.13, c, 0, 0.42, -0.02, { rot: [Math.PI / 2 - 0.12, 0, 0] }), esfera(0.2, '#ffffff', 0, 1.12, -0.05)),
  cartola: (c) => grupo(cilindro(0.85, 0.85, 0.1, c, 0, 0.66, 0), cilindro(0.48, 0.52, 0.7, c, 0, 1.02, 0), cilindro(0.53, 0.53, 0.12, '#c8324a', 0, 0.78, 0)),
  rolos: () => grupo(CHAPEUS.cabelo('#b5562f'), ...[-0.42, 0, 0.42].map((x) => cilindro(0.17, 0.17, 0.34, '#f26fb0', x, 0.96 - Math.abs(x) * 0.25, 0.18, { rot: [Math.PI / 2, 0, 0] }))),
  cacto: () => grupo(cilindro(0.34, 0.26, 0.34, '#d9772f', 0, 0.95, 0), capsula(0.17, 0.42, '#3f9d52', 0, 1.34, 0), capsula(0.08, 0.14, '#3f9d52', 0.24, 1.38, 0, { rot: [0, 0, -0.9] }), capsula(0.08, 0.1, '#3f9d52', -0.22, 1.3, 0, { rot: [0, 0, 0.9] })),
  coroa: (c) => grupo(cilindro(0.55, 0.5, 0.24, c, 0, 0.86, 0, { r: 0.3 }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3; return cone(0.13, 0.36, c, Math.sin(a) * 0.45, 1.13, Math.cos(a) * 0.45, { r: 0.3 }); })),
  antenas: (c) => grupo(membro([[-0.3, 0.7, 0], [-0.55, 1.1, 0], [-0.75, 1.2, 0]], 0.05, c), esfera(0.15, c, -0.75, 1.22, 0), membro([[0.3, 0.7, 0], [0.55, 1.1, 0], [0.75, 1.2, 0]], 0.05, c), esfera(0.15, c, 0.75, 1.22, 0)),
  chef: () => grupo(cilindro(0.55, 0.55, 0.3, '#ffffff', 0, 0.82, 0), esfera(0.42, '#ffffff', -0.32, 1.18, 0), esfera(0.42, '#ffffff', 0.32, 1.18, 0), esfera(0.48, '#ffffff', 0, 1.34, -0.05)),
  natal: () => grupo(toro(0.62, 0.16, '#ffffff', 0, 0.66, 0, { rot: [Math.PI / 2 - 0.1, 0, 0] }), cone(0.6, 1, '#d8323c', 0.12, 1.14, -0.05, { rot: [0, 0, -0.35] }), esfera(0.2, '#ffffff', 0.45, 1.58, -0.05)),
  pirata: () => grupo(toro(0.68, 0.1, '#d8323c', 0, 0.55, 0, { rot: [Math.PI / 2 - 0.15, 0, 0] }), esfera(0.72, '#241b3a', 0, 0.68, -0.05, { e: [1.3, 0.65, 0.8] }), esfera(0.17, '#ffffff', 0, 0.82, 0.54, { e: [1, 1, 0.5] })),
  bruxa: () => grupo(cilindro(1.15, 1.15, 0.08, '#3b2a5e', 0, 0.62, 0), cone(0.62, 1.25, '#3b2a5e', 0, 1.28, 0), cilindro(0.55, 0.6, 0.16, '#f27b1f', 0, 0.78, 0)),
  astro: () => grupo(toro(0.9, 0.14, '#e8ecf5', 0, 0.05, -0.05), esfera(0.93, '#cfd6e8', 0, 0.12, -0.2, { e: [1.05, 1.05, 0.85] }), membro([[0.45, 0.85, 0], [0.7, 1.25, 0]], 0.04, '#cfd6e8'), esfera(0.12, '#e4573d', 0.72, 1.3, 0)),
  palhaco: () => grupo(...[[-0.75, 0.35], [-0.6, 0.65], [-0.3, 0.85], [0.3, 0.85], [0.6, 0.65], [0.75, 0.35]].map(([x, y], i) => esfera(0.28, ['#e4573d', '#ffd23c', '#35a36b', '#2f7fd6', '#e05a9a', '#8b3fd1'][i], x, y, -0.05)), esfera(0.21, '#e4252f', 0, -0.17, 0.95)),
  ninja: () => grupo(esfera(0.86, '#1d1930', 0, 0.16, -0.14), toro(0.66, 0.11, '#e4573d', 0, 0.55, 0.02, { rot: [Math.PI / 2 - 0.2, 0, 0] })),
  vampiro: () => grupo(CHAPEUS.cabelo('#1d1930'), ...[-1, 1].map((l) => cone(0.06, 0.2, '#ffffff', 0.12 * l, -0.52, 0.72, { rot: [Math.PI, 0, 0] })), ...[-1, 1].map((l) => cone(0.55, 1.1, '#a8192e', 0.62 * l, -0.6, -0.6, { rot: [0, 0, -0.5 * l] }))),
  robo: () => grupo(caixa(1.75, 0.5, 1.5, '#b9c3d8', 0, 0.62, -0.05, { canto: 0.2 }), ...[-1, 1].map((l) => cilindro(0.22, 0.22, 0.3, '#2aa5c8', 0.95 * l, 0, 0, { rot: [0, 0, Math.PI / 2] })), cilindro(0.04, 0.04, 0.4, '#7a8290', 0, 1.05, 0), esfera(0.16, '#35e0a0', 0, 1.3, 0)),
  fones: (c) => grupo(toro(0.86, 0.09, c, 0, 0.05, 0, {}, Math.PI), esfera(0.27, c, -0.84, 0, 0, { e: [0.65, 1, 1] }), esfera(0.27, c, 0.84, 0, 0, { e: [0.65, 1, 1] })),
};

export function boneco({ pele = '#f0aa72', cabelo = '#6b3a24', camisola = '#e4573d', calcas = '#2f8f6b', sapatos = '#2f6fd6', chapeu = 'cabelo', corChapeu = cabelo, bigode, oculos, mascara, olhar = 0, boca = 'ri', braco = 'baixo' } = {}) {
  const g = new THREE.Group();
  for (const l of [-1, 1]) {
    g.add(membro([[0.25 * l, 0.95, 0], [0.3 * l, 0.6, 0.03], [0.3 * l, 0.28, 0]], 0.17, calcas));
    g.add(esfera(0.3, sapatos, 0.33 * l, 0.17, 0.12, { e: [1, 0.6, 1.35] }));
  }
  g.add(capsula(0.5, 0.42, camisola, 0, 1.38, 0, { e: [1, 1, 0.82] }));
  const acena = braco === 'cima';
  g.add(membro([[-0.42, 1.65, 0], [-0.82, 1.45, 0.08], [-0.86, 1.05, 0.14]], 0.15, camisola), esfera(0.2, pele, -0.86, 0.98, 0.15));
  g.add(acena ? membro([[0.42, 1.65, 0], [0.92, 1.72, 0.12], [1.02, 2.2, 0.2]], 0.15, camisola) : membro([[0.42, 1.65, 0], [0.82, 1.45, 0.08], [0.86, 1.05, 0.14]], 0.15, camisola));
  g.add(esfera(0.2, pele, acena ? 1.03 : 0.86, acena ? 2.3 : 0.98, acena ? 0.2 : 0.15));

  const cabeca = new THREE.Group();
  cabeca.position.set(0, 2.62, 0);
  cabeca.add(esfera(0.82, pele, 0, 0, 0, { e: [1, 1.06, 0.96] }));
  for (const l of [-1, 1]) {
    cabeca.add(esfera(0.18, pele, 0.8 * l, -0.03, 0, { e: [0.7, 1, 0.8] }));
    cabeca.add(esfera(0.205, '#ffffff', 0.27 * l, 0.1, mascara ? 0.8 : 0.7, { r: 0.2 }));
    cabeca.add(esfera(0.095, '#241b3a', 0.27 * l + olhar * 0.014, 0.09, mascara ? 0.985 : 0.885, { r: 0.1 }));
    cabeca.add(esfera(0.027, '#ffffff', 0.27 * l + olhar * 0.014 + 0.03, 0.13, mascara ? 1.07 : 0.97, { r: 0.1 }));
    if (!mascara) cabeca.add(capsula(0.045, 0.22, chapeu === 'cabelo' ? cabelo : '#5a3522', 0.29 * l, 0.4, 0.75, { rot: [0, 0, Math.PI / 2 - 0.13 * l * (boca === 'matreiro' ? -1.8 : 1)] }));
    if (oculos) cabeca.add(toro(0.26, 0.035, '#2a2140', 0.28 * l, 0.1, 0.94, { r: 0.3 }));
  }
  if (oculos) cabeca.add(capsula(0.03, 0.04, '#2a2140', 0, 0.13, 0.94, { rot: [0, 0, Math.PI / 2] }));
  if (mascara) cabeca.add(peca(new THREE.SphereGeometry(0.835, 64, 24, 0, Math.PI * 2, 1.17, 0.54), '#241b3a', 0, 0, 0, { e: [1, 1.06, 0.99] }));
  cabeca.add(esfera(0.17, '#e28d5c', 0, -0.17, 0.82));
  if (boca === 'o') cabeca.add(esfera(0.13, '#7d2b33', 0, -0.47, 0.67, { e: [1, 1.2, 0.6] }));
  else if (boca === 'matreiro') cabeca.add(membro([[-0.22, -0.46, 0.7], [0, -0.5, 0.74], [0.27, -0.37, 0.68]], 0.04, '#7d2b33'));
  else cabeca.add(esfera(0.27, '#7d2b33', 0, -0.4, 0.62, { e: [1, 0.62, 0.55] }), caixa(0.34, 0.08, 0.08, '#ffffff', 0, -0.34, 0.77, { canto: 0.03 }));
  if (bigode) for (const l of [-1, 1]) cabeca.add(capsula(0.1, 0.22, bigode, 0.18 * l, -0.31, 0.82, { rot: [0, 0, Math.PI / 2 + 0.3 * l] }));
  if (chapeu) cabeca.add(CHAPEUS[chapeu](corChapeu));
  g.add(cabeca);
  return g;
}

export const AVATARES = [
  { camisola: '#e4573d', calcas: '#2f8f6b', braco: 'cima' },
  { camisola: '#2f7fd6', calcas: '#c8472f', sapatos: '#d9a11f', pele: '#e09a62', chapeu: null, bigode: '#7a4526', oculos: true },
  { camisola: '#e05a9a', calcas: '#3b4a8c', sapatos: '#f2f0ea', chapeu: 'rolos', boca: 'o' },
  { camisola: '#e9b32a', calcas: '#2b2740', chapeu: 'fones', corChapeu: '#6d4fd6', pele: '#b9754a', cabelo: '#2b1c16' },
  { camisola: '#35a36b', calcas: '#6b4a2f', chapeu: 'cacto', pele: '#f2b488', bigode: '#eee8dc', oculos: true },
  { camisola: '#7a54d6', calcas: '#2f8f9f', chapeu: 'coroa', corChapeu: '#f2b92a', braco: 'cima' },
  { camisola: '#f27b35', calcas: '#3f5fb8', chapeu: 'gorro', corChapeu: '#2f8f6b', boca: 'matreiro', olhar: 4 },
  { camisola: '#2aa5a0', calcas: '#8c3b6b', chapeu: 'antenas', corChapeu: '#e4573d', pele: '#c9805a' },
];
export const EXTRAS = {
  'b-chef': { camisola: '#f4f0e8', calcas: '#2b2740', chapeu: 'chef', bigode: '#4a2a1a' },
  'b-natal': { camisola: '#d8323c', calcas: '#d8323c', sapatos: '#241b3a', chapeu: 'natal', bigode: '#ffffff', braco: 'cima' },
  'b-pirata': { camisola: '#8a2f2f', calcas: '#2b2740', sapatos: '#4a2a1a', chapeu: 'pirata', boca: 'matreiro', bigode: '#241b3a' },
  'b-bruxa': { camisola: '#4a2f7a', calcas: '#2b2740', chapeu: 'bruxa', pele: '#9ccf7a', boca: 'matreiro', olhar: 4 },
  'b-astro': { camisola: '#e8ecf5', calcas: '#e8ecf5', sapatos: '#9aa6c0', chapeu: 'astro', braco: 'cima' },
  'b-rei': { camisola: '#e9b32a', calcas: '#a8192e', sapatos: '#a8192e', chapeu: 'coroa', corChapeu: '#ffd23c', pele: '#ffd97a', bigode: '#fff1b8' },
  'b-palhaco': { camisola: '#ffd23c', calcas: '#2f7fd6', sapatos: '#e4573d', chapeu: 'palhaco', pele: '#fbe3d0' },
  'b-ninja': { camisola: '#1d1930', calcas: '#1d1930', sapatos: '#1d1930', chapeu: 'ninja', mascara: true, braco: 'cima', boca: 'matreiro' },
  'b-vampiro': { camisola: '#241b3a', calcas: '#241b3a', sapatos: '#1d1930', chapeu: 'vampiro', pele: '#e3dcf0', boca: 'matreiro', olhar: -4 },
  'b-robo': { camisola: '#8f9cb8', calcas: '#5d6880', sapatos: '#2aa5c8', chapeu: 'robo', pele: '#c4cde0', boca: 'o' },
};
export const MASCOTE = { camisola: '#2b2740', calcas: '#2b2740', sapatos: '#1d1930', chapeu: 'gorro', corChapeu: '#3b3560', mascara: true, boca: 'matreiro', olhar: 4 };

/* ---------- objetos ---------- */
const interrogacao = (cor) => grupo(toro(0.34, 0.13, cor, 0, 0.3, 0, { rot: [0, 0, -Math.PI / 2] }, Math.PI * 1.5), capsula(0.13, 0.16, cor, 0, -0.18, 0), esfera(0.16, cor, 0, -0.66, 0));
const estrela = (cor, raio = 0.6) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? raio * 0.48 : raio; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: raio * 0.25, bevelEnabled: true, bevelSize: raio * 0.08, bevelThickness: raio * 0.1, bevelSegments: 4 });
  g.center();
  return peca(g, cor, 0, 0, 0, { r: 0.35 });
};
const coracao = (cor) => grupo(esfera(0.42, cor, -0.3, 0.2, 0), esfera(0.42, cor, 0.3, 0.2, 0), cone(0.66, 0.9, cor, 0, -0.33, 0, { rot: [Math.PI, 0, 0], e: [1, 1, 0.63] }));
const pinheiro = () => grupo(cilindro(0.16, 0.2, 0.35, '#7a4a2a', 0, -0.9, 0), cone(0.85, 0.8, '#2f9d55', 0, -0.4, 0), cone(0.68, 0.75, '#38ad60', 0, 0.1, 0), cone(0.48, 0.65, '#43bd6c', 0, 0.55, 0), em(estrela('#ffd23c', 0.24), 0, 0.98, 0), ...[[-0.45, -0.55, 0.55], [0.4, -0.2, 0.5], [-0.2, 0.2, 0.48], [0.2, -0.65, 0.66]].map((p, i) => esfera(0.11, ['#e4573d', '#ffd23c', '#4aa8ff', '#f26fb0'][i], ...p, { r: 0.2 })));
const bola = (cor, pintas) => { const g = grupo(esfera(0.6, cor, 0, 0, 0, { r: 0.4 })); for (const v of new THREE.IcosahedronGeometry(0.585, 0).attributes.position.array.reduce((l, _, i, a) => (i % 3 ? l : [...l, new THREE.Vector3(a[i], a[i + 1], a[i + 2])]), [])) g.add(esfera(0.15, pintas, v.x, v.y, v.z)); return g; };

export const ICONES = {
  festa: () => grupo(em(bola('#cfd8ee', '#9fb0d8'), 0.35, -0.1, 0, 1.1), em(grupo(cilindro(0.25, 0.25, 1, '#4a1d12', 0, 0, 0), cilindro(0.1, 0.25, 0.3, '#4a1d12', 0, 0.65, 0), cilindro(0.1, 0.1, 0.25, '#4a1d12', 0, 0.9, 0), cilindro(0.12, 0.12, 0.1, '#d8323c', 0, 1.06, 0), cilindro(0.27, 0.27, 0.42, '#d8323c', 0, -0.05, 0)), -0.75, -0.2, 0.2), em(estrela('#ffd23c', 0.3), 0.9, 0.8, 0)),
  natal: () => grupo(em(pinheiro(), -0.5, 0, -0.2), em(grupo(caixa(0.75, 0.65, 0.75, '#d8323c', 0, 0, 0), caixa(0.16, 0.68, 0.78, '#ffd23c', 0, 0, 0, { canto: 0.04 }), toro(0.14, 0.06, '#ffd23c', -0.13, 0.42, 0), toro(0.14, 0.06, '#ffd23c', 0.13, 0.42, 0)), 0.6, -0.72, 0.35, 1, 0.4)),
  lugares: () => grupo(caixa(1.5, 0.9, 0.9, '#f2e6d0', 0, -0.55, 0), caixa(1.65, 0.22, 1.05, '#e4573d', 0, 0.01, 0), caixa(0.34, 0.5, 0.1, '#2f7fd6', -0.35, -0.72, 0.46), caixa(0.4, 0.32, 0.1, '#8fd3ff', 0.35, -0.55, 0.46), em(grupo(esfera(0.36, '#e4573d', 0, 0.2, 0), cone(0.31, 0.55, '#e4573d', 0, -0.2, 0, { rot: [Math.PI, 0, 0] }), esfera(0.14, '#ffffff', 0, 0.22, 0.3)), 0, 0.75, 0)),
  comida: () => grupo(cilindro(1.15, 1.05, 0.14, '#c98a4b', 0, -0.75, 0), ...[-0.55, 0.2].map((x, i) => em(grupo(cilindro(0.36, 0.36, 0.45, '#24402f', 0, 0, 0), cilindro(0.31, 0.31, 0.48, '#fbf7ee', 0, 0, 0), esfera(0.14, ['#ff8a4c', '#6fbf4a'][i], 0, 0.25, 0)), x, -0.45, 0.25 - i * 0.2, 1, 0)), em(grupo(cilindro(0.3, 0.24, 0.8, '#9fd36a', 0, 0, 0, { r: 0.2 }), cilindro(0.05, 0.05, 0.8, '#ffffff', 0.08, 0.6, 0, { rot: [0, 0, -0.3] })), 0.75, -0.25, -0.35)),
  celebridades: () => grupo(em(estrela('#ffc21c', 0.75), -0.35, 0.25, -0.3), em(grupo(capsula(0.16, 0.7, '#3b3560', 0, -0.35, 0), esfera(0.36, '#c9cede', 0, 0.35, 0, { r: 0.3 }), toro(0.33, 0.05, '#e4573d', 0, 0.3, 0, { rot: [Math.PI / 2, 0, 0] })), 0.45, -0.2, 0.35, 1.1).rotateZ(-0.35)),
  passatempos: () => grupo(esfera(0.95, '#d8a15c', 0, 0, 0, { e: [1, 0.78, 0.16] }), ...[['#e4573d', -0.5, 0.25], ['#ffd23c', -0.05, 0.42], ['#35a36b', 0.45, 0.28], ['#2f7fd6', 0.5, -0.2], ['#8b3fd1', -0.55, -0.18]].map(([c, x, y]) => esfera(0.17, c, x, y, 0.18, { e: [1, 1, 0.5], r: 0.2 })), em(grupo(capsula(0.08, 1.2, '#7a4a2a', 0, -0.2, 0), cilindro(0.1, 0.09, 0.2, '#c9cede', 0, 0.55, 0), cone(0.13, 0.35, '#241b3a', 0, 0.8, 0)), 0.55, -0.1, 0.45).rotateZ(-0.7)),
  familia: () => grupo(caixa(1.25, 0.9, 1, '#f4ead6', -0.15, -0.4, 0), cone(1.12, 0.75, '#e0633f', -0.15, 0.42, 0, { rot: [0, Math.PI / 4, 0] }), caixa(0.3, 0.45, 0.1, '#7a4a2a', -0.15, -0.62, 0.52), caixa(0.24, 0.24, 0.1, '#8fd3ff', -0.52, -0.3, 0.52), caixa(0.24, 0.24, 0.1, '#8fd3ff', 0.22, -0.3, 0.52), em(coracao('#e43d5c'), 0.75, 0.55, 0.45, 0.55)),
  educacao: () => grupo(caixa(1.9, 0.95, 0.85, '#ffbf1f', 0, -0.1, 0, { canto: 0.22 }), ...[-0.55, -0.1, 0.35].map((x) => caixa(0.34, 0.32, 0.9, '#8fd3ff', x, 0.08, 0, { canto: 0.05 })), caixa(0.2, 0.55, 0.9, '#8fd3ff', 0.75, -0.05, 0, { canto: 0.05 }), ...[-0.55, 0.55].map((x) => cilindro(0.27, 0.27, 1, '#241b3a', x, -0.6, 0, { rot: [Math.PI / 2, 0, 0] })), ...[-0.55, 0.55].map((x) => cilindro(0.11, 0.11, 1.04, '#c9cede', x, -0.6, 0, { rot: [Math.PI / 2, 0, 0] }))),
  futebol: () => grupo(em(bola('#f6f6f6', '#241b3a'), -0.4, -0.3, 0.3), em(grupo(cilindro(0.48, 0.2, 0.65, '#ffc21c', 0, 0.4, 0, { r: 0.25 }), cilindro(0.08, 0.1, 0.35, '#ffc21c', 0, -0.05, 0, { r: 0.25 }), cilindro(0.3, 0.36, 0.2, '#8a5a2b', 0, -0.32, 0), toro(0.22, 0.06, '#ffc21c', -0.45, 0.45, 0, { r: 0.25 }), toro(0.22, 0.06, '#ffc21c', 0.45, 0.45, 0, { r: 0.25 })), 0.55, 0.05, -0.3, 1.15)),
  natureza: () => grupo(em(grupo(cilindro(0.24, 0.32, 0.75, '#f4ead6', 0, -0.35, 0), peca(new THREE.SphereGeometry(0.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), '#d8323c', 0, 0, 0), ...[[-0.4, 0.55, 0.35], [0.25, 0.68, 0.22], [0.45, 0.3, 0.52], [-0.05, 0.3, 0.71]].map((p) => esfera(0.11, '#ffffff', ...p, { e: [1, 0.8, 0.8] }))), -0.25, -0.2, 0.2), em(grupo(esfera(0.3, '#43bd6c', 0, 0, 0, { e: [1, 1.8, 0.25] }), capsula(0.03, 0.5, '#2f7d45', 0, -0.6, 0)), 0.75, 0.1, -0.2).rotateZ(-0.6)),
  personagens: () => grupo(esfera(0.62, '#4bb85a', 0, -0.05, 0), esfera(0.44, '#4bb85a', 0, -0.35, 0.45, { e: [1.1, 0.75, 1] }), ...[-1, 1].flatMap((l) => [esfera(0.19, '#ffffff', 0.25 * l, 0.22, 0.52), esfera(0.09, '#241b3a', 0.25 * l, 0.22, 0.69), cone(0.13, 0.45, '#ffd23c', 0.35 * l, 0.62, -0.05, { rot: [0, 0, -0.45 * l] }), esfera(0.06, '#1f5a2b', 0.14 * l, -0.27, 0.9)]), ...[0.6, 0.3].map((y, i) => cone(0.1, 0.22, '#e4573d', 0, y - i * 0.05, -0.3 - i * 0.28, { rot: [-0.7 - i * 0.5, 0, 0] }))),
  profissoes: () => grupo(peca(new THREE.SphereGeometry(0.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc21c', 0, -0.15, 0, { r: 0.35 }), cilindro(0.95, 0.95, 0.1, '#ffc21c', 0, -0.17, 0.05, { r: 0.35 }), toro(0.74, 0.07, '#e9a10c', 0, -0.05, 0, { rot: [Math.PI / 2, 0, 0] }), capsula(0.1, 0.65, '#e9a10c', 0, 0.45, 0, { rot: [Math.PI / 2, 0, 0] }), em(grupo(caixa(0.55, 0.55, 0.14, '#ffffff', 0, 0, 0), caixa(0.36, 0.12, 0.1, '#d8323c', 0, 0, 0.07, { canto: 0.03 }), caixa(0.12, 0.36, 0.1, '#d8323c', 0, 0, 0.07, { canto: 0.03 })), 0.7, -0.62, 0.6)),
  animais: () => grupo(esfera(0.8, '#e8913a', 0, 0, -0.15, { e: [1.15, 1.12, 0.7] }), esfera(0.62, '#ffc966', 0, -0.02, 0.25), ...[-1, 1].flatMap((l) => [esfera(0.2, '#ffc966', 0.5 * l, 0.62, 0.15), esfera(0.085, '#241b3a', 0.22 * l, 0.14, 0.86), esfera(0.19, '#fbf7ee', 0.13 * l, -0.24, 0.78)]), esfera(0.11, '#7d2b33', 0, -0.1, 0.96)),
  cinema: () => grupo(caixa(1.6, 0.9, 0.3, '#2b2740', 0, -0.3, 0), caixa(1.6, 0.22, 0.32, '#f6f6f6', 0, 0.3, 0, { canto: 0.04 }), em(grupo(caixa(1.6, 0.22, 0.32, '#f6f6f6', 0.8, 0, 0, { canto: 0.04 }), ...[0.3, 0.8, 1.3].map((x) => caixa(0.2, 0.23, 0.34, '#2b2740', x, 0, 0, { canto: 0.02 }))), -0.8, 0.55, 0).rotateZ(0.28), ...[-0.5, 0, 0.5].map((x) => caixa(0.2, 0.23, 0.34, '#2b2740', x, 0.3, 0, { canto: 0.02 })), em(estrela('#ffd23c', 0.3), 0, -0.3, 0.3)),
  marcas: () => grupo(em(grupo(caixa(0.95, 1.1, 0.55, '#f26fb0', 0, 0, 0), toro(0.26, 0.05, '#ffffff', 0, 0.55, 0.1, {}, Math.PI)), -0.35, -0.25, 0.1, 1, 0.3), em(grupo(caixa(0.75, 0.85, 0.45, '#2aa5a0', 0, 0, 0), toro(0.2, 0.045, '#ffffff', 0, 0.43, 0.08, {}, Math.PI)), 0.55, -0.4, 0.4, 1, -0.3), em(estrela('#ffc21c', 0.34), 0.45, 0.6, 0)),
  atletas: () => grupo(caixa(0.3, 0.8, 0.1, '#2f7fd6', -0.25, 0.55, -0.1, { rot: [0, 0, 0.4] }), caixa(0.3, 0.8, 0.1, '#e4573d', 0.25, 0.55, -0.1, { rot: [0, 0, -0.4] }), cilindro(0.7, 0.7, 0.2, '#ffc21c', 0, -0.3, 0, { rot: [Math.PI / 2, 0, 0], r: 0.25 }), toro(0.56, 0.06, '#e9a10c', 0, -0.3, 0.11), em(estrela('#fff1b8', 0.36), 0, -0.3, 0.13)),
  halloween: () => grupo(...[-0.42, -0.2, 0, 0.2, 0.42].map((x) => esfera(0.6, '#f27b1f', x, -0.15, -Math.abs(x) * 0.25, { e: [0.7, 1.08 - Math.abs(x) * 0.25, 1] })), capsula(0.11, 0.3, '#3f7d35', 0.05, 0.6, 0, { rot: [0, 0, -0.3] }), ...[-1, 1].map((l) => cone(0.15, 0.24, '#2b1a05', 0.27 * l, 0.02, 0.6, { e: [1, 1, 0.3] })), membro([[-0.38, -0.3, 0.58], [-0.12, -0.45, 0.63], [0.12, -0.38, 0.63], [0.38, -0.3, 0.58]], 0.065, '#2b1a05')),
  namoro: () => grupo(em(coracao('#e43d5c'), -0.2, -0.1, 0.1, 1.15), em(coracao('#ff7fb0'), 0.75, 0.55, -0.1, 0.55).rotateZ(-0.3)),
};

/* ---------- cenas ---------- */
export function cenas() {
  const l = [];
  AVATARES.forEach((p, i) => l.push({ nome: `avatar${i + 1}`, w: 400, h: 600, obj: () => em(boneco(p), 0, 0, 0, 1, -0.16), chao: true }));
  for (const [id, p] of Object.entries(EXTRAS)) l.push({ nome: id, w: 400, h: 600, obj: () => em(boneco(p), 0, 0, 0, 1, -0.16), chao: true });
  l.push({ nome: 'intro1', w: 900, h: 660, chao: true, obj: () => grupo(em(boneco({ camisola: '#2b2740', calcas: '#2b2740', sapatos: '#2b2740', braco: 'cima' }), -1.9, 0, -0.3, 1, 0.3), em(boneco(AVATARES[2]), 0, 0, 0.3), em(boneco({ camisola: '#1f8f8a', calcas: '#1f8f8a', chapeu: 'gorro', corChapeu: '#1f8f8a', boca: 'matreiro', olhar: -4 }), 1.9, 0, -0.3, 1, -0.3)) });
  l.push({ nome: 'intro2', w: 900, h: 660, chao: true, obj: () => grupo(em(boneco({ camisola: '#f4f0e8', chapeu: 'cartola', corChapeu: '#f4f0e8', bigode: '#4a2a1a', olhar: 5, boca: 'o' }), -1.95, 0, -0.2, 1, 0.45), em(boneco({ camisola: '#f27b35', calcas: '#2b2740', chapeu: 'antenas', corChapeu: '#3f9d52', pele: '#f27b35', boca: 'o' }), 0, 0, 0.2, 1.08), em(boneco({ camisola: '#2f7fd6', calcas: '#b8915c', boca: 'matreiro', olhar: -5 }), 1.95, 0, -0.2, 1, -0.45)) });
  l.push({ nome: 'intro3', w: 700, h: 740, chao: true, obj: () => grupo(boneco({ camisola: '#7a3f2a', chapeu: 'cacto', bigode: '#f1ebdf', oculos: true, braco: 'cima' }), em(interrogacao('#ffd23c'), -1.35, 3.2, 0, 0.9, 0.3)) });
  l.push({ nome: 'modo-classico', w: 480, h: 440, obj: () => grupo(boneco(MASCOTE), toro(1.15, 0.2, '#171326', 0, 0.9, 0, { rot: [Math.PI / 2, 0, 0] }), em(estrela('#ffd23c', 0.3), 1.35, 3.2, 0)), alvo: [0.05, 2.25, 0], alt: 3.1 });
  l.push({ nome: 'modo-desenho', w: 480, h: 440, obj: () => { const b = grupo(caixa(2, 2.5, 0.25, '#f6ecd6', 0, 0, 0), ...[-0.6, -0.2, 0.2, 0.6].map((x) => toro(0.14, 0.05, '#3a3355', x, 1.27, 0, { rot: [0, Math.PI / 2, 0] })), caixa(1.6, 0.6, 0.1, '#241b3a', 0, 0.25, 0.16, { canto: 0.28 }), ...[-1, 1].flatMap((s) => [esfera(0.17, '#ffffff', 0.34 * s, 0.25, 0.22), esfera(0.08, '#241b3a', 0.34 * s + 0.03, 0.24, 0.37)]), membro([[-0.6, -0.65, 0.17], [-0.3, -0.4, 0.17], [0, -0.68, 0.17], [0.35, -0.5, 0.17]], 0.055, '#2f7fd6'), em(grupo(capsula(0.17, 1.2, '#2f9fe8', 0, 0, 0), cilindro(0.19, 0.19, 0.3, '#1a5f9a', 0, 0.65, 0), cone(0.16, 0.34, '#241b3a', 0, -0.92, 0, { rot: [Math.PI, 0, 0] })), 1.05, -0.3, 0.45).rotateZ(-0.7)); b.rotation.set(-0.05, -0.3, 0.1); return b; }, alvo: [0, 0, 0], alt: 3.1 });
  l.push({ nome: 'modo-perguntas', w: 480, h: 440, obj: () => grupo(em(grupo(caixa(1.5, 1.25, 0.45, '#f4efe4', 0, 0, 0, { canto: 0.3 }), em(interrogacao('#2aa5c8'), 0, 0, 0.3, 0.75)), -0.7, 0.55, -0.4, 1, 0.3), em(grupo(caixa(1.8, 1.6, 0.6, '#f29b25', 0, 0, 0, { canto: 0.35 }), cone(0.28, 0.6, '#f29b25', 0.45, -0.95, 0, { rot: [0, 0, 2.6] }), em(interrogacao('#ffffff'), 0, 0.3, 0.36, 0.68), caixa(1.45, 0.45, 0.1, '#241b3a', 0, -0.42, 0.33, { canto: 0.2 }), ...[-1, 1].flatMap((s) => [esfera(0.13, '#ffffff', 0.3 * s, -0.42, 0.37), esfera(0.065, '#241b3a', 0.3 * s + 0.03, -0.42, 0.49)])), 0.4, -0.2, 0.3, 1, -0.25)), alvo: [0, 0.1, 0], alt: 3.2 });
  for (const [id, fazer] of Object.entries(ICONES)) l.push({ nome: `cat-${id}`, w: 260, h: 220, obj: () => em(fazer(), 0, 0, 0, 1, -0.3), alvo: [0, 0.02, 0], alt: 2.45 });
  l.push({ nome: 'icone', w: 512, h: 512, png: true, fundo: '#5b3fd1', obj: () => boneco(MASCOTE), alvo: [0, 2.35, 0], alt: 2.9 });
  l.push({ nome: 'jogo-farsante', w: 900, h: 560, obj: () => grupo(em(boneco(AVATARES[2]), -1.75, -0.1, -0.7, 0.92, 0.4), em(boneco(AVATARES[1]), 1.75, -0.1, -0.7, 0.92, -0.4), em(boneco(MASCOTE), 0, 0, 0.3, 1.05)), alvo: [0, 2.05, 0], alt: 4.1 });
  l.push({ nome: 'jogo-testa', w: 900, h: 560, obj: () => grupo(em(boneco({ ...AVATARES[0], braco: 'cima' }), -1.9, -0.1, -0.6, 0.9, 0.45), em(boneco({ ...AVATARES[3], boca: 'o' }), 1.9, -0.1, -0.6, 0.9, -0.45), em(boneco({ camisola: '#7a52d6', calcas: '#2b2740', braco: 'cima' }), 0, 0, 0.3, 1.05), caixa(1.7, 0.82, 0.16, '#171326', 0, 3.5, 1.25, { canto: 0.16 }), caixa(1.5, 0.64, 0.05, '#35a8ff', 0, 3.5, 1.35, { canto: 0.1 }), em(interrogacao('#ffffff'), 0, 3.5, 1.45, 0.34)), alvo: [0, 2.2, 0], alt: 4.3 });
  const coracao = (x, y, z, s, cor = '#ff3d6e') => em(grupo(esfera(0.34, cor, -0.24, 0.16, 0), esfera(0.34, cor, 0.24, 0.16, 0), cone(0.53, 0.72, cor, 0, -0.27, 0, { rot: [Math.PI, 0, 0], e: [1.08, 1, 0.64] })), x, y, z, s);
  l.push({ nome: 'jogo-nunca', w: 900, h: 560, obj: () => grupo(em(boneco({ ...AVATARES[4], boca: 'o' }), -1.85, -0.1, -0.5, 0.92, 0.4), em(boneco({ ...AVATARES[5], braco: 'cima' }), 1.85, -0.1, -0.5, 0.92, -0.4), em(boneco({ ...AVATARES[6], braco: 'cima' }), 0, 0, 0.2, 1.0), coracao(-1.0, 3.75, 0.9, 0.62), coracao(0.05, 4.05, 0.9, 0.78), coracao(1.1, 3.75, 0.9, 0.62, '#6c5a8f')), alvo: [0, 2.25, 0], alt: 4.55 });
  const coroa = (x, y, z) => grupo(cilindro(0.46, 0.4, 0.26, '#ffc21c', x, y, z), ...[-0.32, 0, 0.32].map((dx) => cone(0.14, 0.4, '#ffc21c', x + dx, y + 0.3, z + (dx ? 0 : 0.3))), esfera(0.09, '#ff3d6e', x, y, z + 0.45));
  l.push({ nome: 'jogo-provavel', w: 900, h: 560, obj: () => grupo(em(boneco({ ...AVATARES[7], braco: 'cima', olhar: 1 }), -1.95, -0.1, -0.4, 0.9, 0.7), em(boneco({ ...AVATARES[1], braco: 'cima', olhar: -1 }), 1.95, -0.1, -0.4, 0.9, -0.7), em(boneco({ ...MASCOTE, mascara: false, chapeu: 'cabelo', boca: 'o' }), 0, 0, 0.3, 1.0), coroa(0, 3.75, 0.45)), alvo: [0, 2.2, 0], alt: 4.45 });
  return l;
}

export function desenhar(c) {
  const cena = new THREE.Scene();
  const obj = c.obj();
  cena.add(obj);
  cena.add(new THREE.HemisphereLight('#fff6ea', '#6a5aa8', 1.5));
  const sol = new THREE.DirectionalLight('#fff0dc', 2.3);
  sol.position.set(-4, 7, 6); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0005;
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4 });
  const contra = new THREE.DirectionalLight('#9fb8ff', 1.6);
  contra.position.set(5, 3, -5);
  cena.add(sol, contra);
  const caixaObj = new THREE.Box3().setFromObject(obj);
  if (c.chao) {
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = 0.001; chao.receiveShadow = true;
    cena.add(chao);
  }
  // enquadra o objeto
  const centro = c.alvo ? new THREE.Vector3(...c.alvo) : caixaObj.getCenter(new THREE.Vector3());
  const tam = caixaObj.getSize(new THREE.Vector3());
  const alt = c.alt ?? Math.max(tam.y * 1.1, (tam.x * 1.1 * c.h) / c.w);
  const cam = new THREE.PerspectiveCamera(22, c.w / c.h, 0.1, 100);
  const dist = alt / 2 / Math.tan((11 * Math.PI) / 180);
  cam.position.set(centro.x, centro.y + dist * 0.12, centro.z + dist);
  cam.lookAt(centro);
  renderer.setSize(c.w, c.h, false);
  renderer.setClearColor(c.fundo ?? '#000000', c.fundo ? 1 : 0);
  renderer.render(cena, cam);
  return renderer.domElement.toDataURL(c.png ? 'image/png' : 'image/webp', 0.92);
}
