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
  jogos: { farsante: webp('jogo-farsante'), testa: webp('jogo-testa'), nunca: webp('jogo-nunca'), provavel: webp('jogo-provavel'), numero: 'img/jogo-numero.svg', stop: 'img/jogo-stop.svg' },
  mao: 'img/mao.svg',
  // o ícone de cada categoria do Stop; «outra» é o das categorias criadas por quem joga
  stop: Object.fromEntries(Object.entries({ nome: 'avatar1', animal: 'cat-animais', pais: 'cat-lugares', comida: 'cat-comida', objeto: 'cat-festa', profissao: 'cat-profissoes', cor: 'cat-passatempos', marca: 'cat-marcas', filme: 'cat-cinema', desporto: 'cat-atletas', corpo: 'cat-namoro', famoso: 'cat-celebridades', outra: 'cat-personagens' }).map(([id, n]) => [id, webp(n)])),
  logo: 'img/logo.webp',
  // só têm imagem se for escolhida no painel; sem ela fica o emoji
  baralhos: {},
  colecoes: {}, packs: {},
  icone: 'img/icon-192.png',
  manutencao: null, mensagem: null,
};

// bonecos trocados no painel: muda as listas no próprio sítio, para valer em toda a aplicação
export const BONECOS_ORIGEM = Object.fromEntries([...IMG.avatares.map((src, i) => [`boneco-${i + 1}`, src]), ...Object.entries(IMG.extras).map(([id, src]) => [`boneco-${id}`, src])]);
export function trocarBonecos(capas = {}) {
  const de = (k) => capas[k] ?? BONECOS_ORIGEM[k];
  IMG.avatares.forEach((_, i) => (IMG.avatares[i] = de(`boneco-${i + 1}`)));
  Object.keys(IMG.extras).forEach((id) => (IMG.extras[id] = de(`boneco-${id}`)));
}

// o resto das imagens trocadas no painel (logótipo, introdução, modos, categorias, mão, baralhos e packs)
const ORIGEM = { logo: IMG.logo, mao: IMG.mao, intro: [...IMG.intro], modos: { ...IMG.modos }, categorias: { ...IMG.categorias }, stop: { ...IMG.stop } };
export function trocarImagens(capas = {}) {
  IMG.logo = capas.logo ?? ORIGEM.logo;
  IMG.cartao = capas.cartao ?? null;
  IMG.mao = capas.mao ?? ORIGEM.mao;
  IMG.mensagem = capas.mensagem ?? null;
  ORIGEM.intro.forEach((src, i) => (IMG.intro[i] = capas[`intro-${i + 1}`] ?? src));
  Object.entries(ORIGEM.modos).forEach(([id, src]) => (IMG.modos[id] = capas[`modo-${id}`] ?? src));
  const com = (prefixo) => Object.fromEntries(Object.entries(capas).filter(([k]) => k.startsWith(prefixo)).map(([k, v]) => [k.slice(prefixo.length), v]));
  IMG.categorias = { ...ORIGEM.categorias, ...com('cat-') };
  IMG.stop = { ...ORIGEM.stop, ...com('stop-') };
  IMG.baralhos = com('baralho-');
  IMG.packs = com('pack-');
  IMG.colecoes = com('colecao-');
}
// o desenho de um baralho: a imagem do painel ou o emoji
export const desenhoBaralho = (id, emoji) => (IMG.baralhos[id] ? `<span><img src="${IMG.baralhos[id].replace(/"/g, '&quot;')}" alt=""></span>` : `<span>${emoji}</span>`);
