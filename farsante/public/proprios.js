// O que o administrador trocou nos itens: bonecos, molduras, cortinas, festejos e nomes dos títulos.
import { trocarBonecos } from './images.js';
import { ITENS } from './catalogo.js';

export const NOMES_ORIGEM = Object.fromEntries(ITENS.map((i) => [i.id, i.nome]));

export function aplicarProprios(cfg) {
  const capas = cfg.capas ?? {};
  trocarBonecos(capas);
  let css = '';
  for (const i of ITENS) {
    if (i.tipo === 'titulo') i.nome = cfg.titulos?.[i.id] ?? NOMES_ORIGEM[i.id];
    const foto = capas[`${i.tipo}-${i.id}`];
    if (i.tipo === 'festa') i.imagem = foto;
    if (!foto) continue;
    const url = `url("${foto.replace(/["\\\n]/g, '')}")`;
    // a moldura fica por cima do boneco, nos sítios em que é redonda
    if (i.tipo === 'moldura') css += `.moldura.${i.id},.pv-moldura.${i.id}{box-shadow:none;position:relative}.moldura.${i.id}::after,.pv-moldura.${i.id}::after{content:'';position:absolute;inset:0;background:${url} center/100% 100% no-repeat;pointer-events:none}`;
    // o retrato do perfil é alto: com um aro teu passa a redondo, para não o esticar
    if (i.tipo === 'moldura') css += `.retrato.moldura.${i.id}{width:200px;height:200px;border-radius:50%;padding:22px;overflow:hidden}`;
    if (i.tipo === 'cortina') css += `.cortina.${i.id},.pv-cortina.${i.id}{background:${url} center/cover !important}`;
  }
  let folha = document.getElementById('proprios');
  if (!folha) { folha = Object.assign(document.createElement('style'), { id: 'proprios' }); document.head.append(folha); }
  folha.textContent = css;
}
