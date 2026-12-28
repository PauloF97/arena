// O que o administrador trocou nos itens: bonecos, molduras, cortinas, festejos e nomes dos títulos.
import { trocarSons } from './sons.js';
import { trocarBonecos, trocarImagens } from './images.js';
import { ITENS } from './catalogo.js';

export const NOMES_ORIGEM = Object.fromEntries(ITENS.map((i) => [i.id, i.nome]));

// Molduras com imagem: o aro fica à volta do boneco, que se encaixa no buraco (medido em cada imagem).
let molduras = {}, base = '';
const BURACO = 0.73; // até a imagem ser medida

function regras(id, url, buraco) {
  const d = Math.min(0.9, Math.max(0.55, buraco)) + 0.03, m = `${((1 - d) * 50).toFixed(1)}%`, lado = `${(d * 100).toFixed(1)}%`;
  const todas = (fim) => ['.moldura', '.pv-moldura'].map((c) => `${c}.${id}${fim}`).join(',');
  return `${todas('')}{position:relative;overflow:visible;background:none;box-shadow:none;padding:0;border-radius:0}
${todas('::after')}{content:'';position:absolute;inset:0;background:${url} center/100% 100% no-repeat;pointer-events:none;filter:drop-shadow(0 4px 5px #0006)}
${todas(' img:first-child')}{position:absolute;left:${m};top:${m};width:${lado};height:${lado};border-radius:50%;background:radial-gradient(circle at 50% 32%,#a98bff,#4a2b9c 75%);object-fit:cover;object-position:center top}
.retrato.moldura.${id}{width:min(270px,76vw);height:auto;aspect-ratio:1;margin:-4px 0}
.retrato.moldura.${id} img{object-fit:contain;object-position:center}
.eu .moldura.${id}{width:50px;height:50px;margin:-8px 0 -8px -14px}
`;
}

// distância do centro ao aro, em 72 direções; fica a do meio
function medir(endereco) {
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => ok(null);
    img.onload = () => {
      const L = 300, m = L / 2, t = Object.assign(document.createElement('canvas'), { width: L, height: L }), x = t.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, L, L);
      const a = x.getImageData(0, 0, L, L).data, raios = [];
      for (let k = 0; k < 72; k++) {
        const g = (k * Math.PI) / 36;
        let r = 0;
        while (r < m - 1 && a[(Math.round(m + r * Math.sin(g)) * L + Math.round(m + r * Math.cos(g))) * 4 + 3] < 100) r++;
        raios.push(r / m);
      }
      ok(raios.sort((p, q) => p - q)[36]);
    };
    img.src = endereco;
  });
}

const medidas = new Map();
function emoldurar(id, url, foto) {
  molduras[id] = regras(id, url, medidas.get(foto) ?? BURACO);
  if (medidas.has(foto)) return;
  medidas.set(foto, BURACO);
  medir(foto).then((b) => {
    if (b === null) return;
    medidas.set(foto, b);
    molduras[id] = regras(id, url, b);
    const folha = document.getElementById('proprios');
    if (folha) folha.textContent = base + Object.values(molduras).join('');
  });
}

export function aplicarProprios(cfg) {
  const capas = cfg.capas ?? {};
  trocarBonecos(capas);
  trocarImagens(capas);
  trocarSons(capas);
  let css = '';
  molduras = {};
  for (const i of ITENS) {
    if (i.tipo === 'titulo') i.nome = cfg.titulos?.[i.id] ?? NOMES_ORIGEM[i.id];
    const foto = capas[`${i.tipo}-${i.id}`];
    if (i.tipo === 'festa') i.imagem = foto;
    if (!foto) continue;
    const url = `url("${foto.replace(/["\\\n]/g, '')}")`;
    if (i.tipo === 'moldura') { emoldurar(i.id, url, foto); continue; }
    if (i.tipo === 'cortina') css += `.cortina.${i.id},.pv-cortina.${i.id}{background:${url} center/cover !important}`;
    // por cima de uma imagem o texto preto pode não se ler: passa a branco com sombra
    if (i.tipo === 'cortina') css += `.cortina.${i.id} .voltar,.cortina.${i.id} .depois p,.cortina.${i.id} .depois .chev{color:#fff;text-shadow:0 1px 3px #000,0 0 10px #000a;filter:drop-shadow(0 1px 3px #000)}.cortina.${i.id} .dica-gesto{background:#0009}`;
  }
  let folha = document.getElementById('proprios');
  if (!folha) { folha = Object.assign(document.createElement('style'), { id: 'proprios' }); document.head.append(folha); }
  base = css;
  folha.textContent = css + Object.values(molduras).join('');
}
