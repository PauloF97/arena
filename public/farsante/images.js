// TODAS as imagens da aplicação estão aqui. Para usares as tuas, põe o ficheiro em img/
// e muda o nome nesta lista (aceita .png, .jpg, .webp ou .svg). Vê img/LEIAME.md para os tamanhos.
export const IMG = {
  avatares: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `img/avatar${n}.svg`),
  intro: ['img/intro1.svg', 'img/intro2.svg', 'img/intro3.svg'],
  modos: { classico: 'img/modo-classico.svg', desenho: 'img/modo-desenho.svg', perguntas: 'img/modo-perguntas.svg' },
  categorias: Object.fromEntries(['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'].map((id) => [id, `img/cat-${id}.svg`])),
  mao: 'img/mao.svg',
};
