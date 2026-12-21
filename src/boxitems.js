// Itens exclusivos das caixas: nao se compram em lado nenhum (so saem de caixas ou do mercado entre jogadores).
// So aparencia: nenhum da vantagem nos jogos.
const L = (pt, en, es) => ({ pt, en, es });
const B = (o) => ({ box: true, ...o });
export const BOX_ITEMS = [
  // molduras (anel animado)
  B({ id: 'fr-pulse', type: 'frame', r: 'com', n: L('Pulso', 'Pulse', 'Pulso'), d: L('Moldura animada', 'Animated frame', 'Marco animado') }),
  B({ id: 'fr-prism', type: 'frame', r: 'rar', n: L('Prisma', 'Prism', 'Prisma'), d: L('Moldura arco-íris', 'Rainbow frame', 'Marco arcoíris') }),
  B({ id: 'fr-toxic', type: 'frame', r: 'rar', n: L('Tóxico', 'Toxic', 'Tóxico'), d: L('Moldura radioativa', 'Radioactive frame', 'Marco radiactivo') }),
  B({ id: 'fr-plasma', type: 'frame', r: 'epi', n: L('Plasma', 'Plasma', 'Plasma'), d: L('Moldura de energia', 'Energy frame', 'Marco de energía') }),
  B({ id: 'fr-blizzard', type: 'frame', r: 'epi', n: L('Nevasca', 'Blizzard', 'Ventisca'), d: L('Moldura gelada', 'Frozen frame', 'Marco helado') }),
  B({ id: 'fr-galaxy', type: 'frame', r: 'len', n: L('Galáxia', 'Galaxy', 'Galaxia'), d: L('Moldura cósmica', 'Cosmic frame', 'Marco cósmico') }),
  B({ id: 'fr-phoenix', type: 'frame', r: 'len', n: L('Fénix', 'Phoenix', 'Fénix'), d: L('Moldura em chamas', 'Blazing frame', 'Marco en llamas') }),
  // costas das cartas
  B({ id: 'dk-carbon', type: 'deck', r: 'com', n: L('Carbono', 'Carbon', 'Carbono'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') }),
  B({ id: 'dk-circuit', type: 'deck', r: 'rar', n: L('Circuito', 'Circuit', 'Circuito'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') }),
  B({ id: 'dk-ocean', type: 'deck', r: 'rar', n: L('Maré', 'Tide', 'Marea'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') }),
  B({ id: 'dk-holo', type: 'deck', r: 'epi', n: L('Holográfica', 'Holographic', 'Holográfica'), d: L('Costas que mudam de cor', 'Color-shifting backs', 'Reverso cambiante') }),
  B({ id: 'dk-sun', type: 'deck', r: 'epi', n: L('Sol nascente', 'Rising sun', 'Sol naciente'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') }),
  B({ id: 'dk-galaxy', type: 'deck', r: 'len', n: L('Galáxia', 'Galaxy', 'Galaxia'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') }),
  B({ id: 'dk-liquid', type: 'deck', r: 'len', n: L('Ouro líquido', 'Liquid gold', 'Oro líquido'), d: L('Costas que brilham', 'Shimmering backs', 'Reverso brillante') }),
  // mesas
  B({ id: 'tb-ocean', type: 'table', r: 'rar', n: L('Oceano profundo', 'Deep ocean', 'Océano profundo'), d: L('Mesa', 'Table', 'Mesa') }),
  B({ id: 'tb-lava', type: 'table', r: 'epi', n: L('Lava', 'Lava', 'Lava'), d: L('Mesa em brasa', 'Glowing table', 'Mesa en brasa') }),
  B({ id: 'tb-synth', type: 'table', r: 'epi', n: L('Synthwave', 'Synthwave', 'Synthwave'), d: L('Mesa retro-neon', 'Retro neon table', 'Mesa retro neón') }),
  B({ id: 'tb-galaxy', type: 'table', r: 'len', n: L('Cosmos', 'Cosmos', 'Cosmos'), d: L('Mesa estrelada', 'Starry table', 'Mesa estrellada') }),
  B({ id: 'tb-royal', type: 'table', r: 'len', n: L('Veludo real', 'Royal velvet', 'Terciopelo real'), d: L('Mesa de luxo', 'Luxury table', 'Mesa de lujo') }),
  // animacoes de vitoria
  B({ id: 'wn-meteor', type: 'win', r: 'rar', n: L('Chuva de meteoros', 'Meteor shower', 'Lluvia de meteoros'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') }),
  B({ id: 'wn-fireworks', type: 'win', r: 'epi', n: L('Fogo de artifício', 'Fireworks', 'Fuegos artificiales'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') }),
  B({ id: 'wn-cosmos', type: 'win', r: 'len', n: L('Big Bang', 'Big Bang', 'Big Bang'), d: L('Animação lendária', 'Legendary animation', 'Animación legendaria') }),
  B({ id: 'wn-jackpot', type: 'win', r: 'len', n: L('Jackpot', 'Jackpot', 'Jackpot'), d: L('Animação lendária', 'Legendary animation', 'Animación legendaria') }),
  // efeitos ao jogar uma carta
  B({ id: 'fx-comet', type: 'fx', r: 'rar', n: L('Cometa', 'Comet', 'Cometa'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') }),
  B({ id: 'fx-bolt', type: 'fx', r: 'epi', n: L('Relâmpago', 'Lightning', 'Relámpago'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') }),
  B({ id: 'fx-dragon', type: 'fx', r: 'len', n: L('Dragão', 'Dragon', 'Dragón'), d: L('Efeito lendário', 'Legendary effect', 'Efecto legendario') }),
  // avatares
  B({ id: 'av-ghost', type: 'avatar', r: 'com', emoji: '👻', n: L('Fantasma', 'Ghost', 'Fantasma'), d: L('Avatar', 'Avatar', 'Avatar') }),
  B({ id: 'av-fox', type: 'avatar', r: 'com', emoji: '🦊', n: L('Raposa', 'Fox', 'Zorro'), d: L('Avatar', 'Avatar', 'Avatar') }),
  B({ id: 'av-unicorn', type: 'avatar', r: 'rar', emoji: '🦄', n: L('Unicórnio', 'Unicorn', 'Unicornio'), d: L('Avatar', 'Avatar', 'Avatar') }),
  B({ id: 'av-dragon2', type: 'avatar', r: 'epi', emoji: '🐲', n: L('Dragão ancestral', 'Ancient dragon', 'Dragón ancestral'), d: L('Avatar', 'Avatar', 'Avatar') }),
  B({ id: 'av-saturn', type: 'avatar', r: 'len', emoji: '🪐', n: L('Saturno', 'Saturn', 'Saturno'), d: L('Avatar', 'Avatar', 'Avatar') }),
  // titulos
  B({ id: 'ti-box1', type: 'title', r: 'com', n: L('Curioso', 'Curious', 'Curioso'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') }),
  B({ id: 'ti-box2', type: 'title', r: 'rar', n: L('Caçador de raridades', 'Rarity hunter', 'Cazador de rarezas'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') }),
  B({ id: 'ti-box3', type: 'title', r: 'epi', n: L('Mão de sorte', 'Lucky hand', 'Mano afortunada'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') }),
  B({ id: 'ti-box4', type: 'title', r: 'len', n: L('Lenda das caixas', 'Box legend', 'Leyenda de las cajas'), d: L('Título lendário', 'Legendary title', 'Título legendario') }),
  // miticos: ultra raros, so saem das caixas (ou do mercado entre jogadores)
  B({ id: 'fr-sovereign', type: 'frame', r: 'myt', n: L('Soberano', 'Sovereign', 'Soberano'), d: L('Moldura mítica', 'Mythic frame', 'Marco mítico') }),
  B({ id: 'dk-prime', type: 'deck', r: 'myt', n: L('Ouro negro', 'Black gold', 'Oro negro'), d: L('Costas míticas', 'Mythic card backs', 'Reverso mítico') }),
  B({ id: 'tb-nebula', type: 'table', r: 'myt', n: L('Nébula viva', 'Living nebula', 'Nebulosa viva'), d: L('Mesa mítica', 'Mythic table', 'Mesa mítica') }),
  B({ id: 'wn-supernova', type: 'win', r: 'myt', n: L('Supernova', 'Supernova', 'Supernova'), d: L('Animação mítica', 'Mythic animation', 'Animación mítica') }),
  B({ id: 'fx-shock', type: 'fx', r: 'myt', n: L('Onda de choque', 'Shockwave', 'Onda de choque'), d: L('Efeito mítico', 'Mythic effect', 'Efecto mítico') }),
  B({ id: 'ti-immortal', type: 'title', r: 'myt', n: L('Imortal', 'Immortal', 'Inmortal'), d: L('Título mítico', 'Mythic title', 'Título mítico') }),
];
