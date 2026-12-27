// TODAS as imagens da aplicação estão aqui. Para usares as tuas, põe o ficheiro em img/
// e muda o nome nesta lista (aceita .png, .jpg, .webp ou .svg). Vê img/LEIAME.md para os tamanhos.
const webp = (n) => `img/${n}.webp`;
const CATS = ['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'];
export const IMG = {
  avatares: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => webp(`avatar${n}`)),
  extras: Object.fromEntries(['chef', 'natal', 'pirata', 'bruxa', 'astro', 'rei', 'palhaco', 'ninja', 'vampiro', 'robo'].map((n) => [`b-${n}`, webp(`b-${n}`)])),
  intro: ['intro1', 'intro2', 'intro3'].map(webp),
  modos: { classico: webp('modo-classico'), desenho: webp('modo-desenho'), perguntas: webp('modo-perguntas') },
  categorias: Object.fromEntries(CATS.map((id) => [id, webp(`cat-${id}`)])),
  jogos: { farsante: webp('jogo-farsante'), testa: webp('jogo-testa'), nunca: webp('jogo-nunca'), provavel: webp('jogo-provavel'), numero: 'img/jogo-numero.svg' },
  mao: 'img/mao.svg',
  icone: 'img/icon-192.png',
};

// bonecos trocados no painel: muda as listas no próprio sítio, para valer em toda a aplicação
export const BONECOS_ORIGEM = Object.fromEntries([...IMG.avatares.map((src, i) => [`boneco-${i + 1}`, src]), ...Object.entries(IMG.extras).map(([id, src]) => [`boneco-${id}`, src])]);
export function trocarBonecos(capas = {}) {
  const de = (k) => capas[k] ?? BONECOS_ORIGEM[k];
  IMG.avatares.forEach((_, i) => (IMG.avatares[i] = de(`boneco-${i + 1}`)));
  Object.keys(IMG.extras).forEach((id) => (IMG.extras[id] = de(`boneco-${id}`)));
}
