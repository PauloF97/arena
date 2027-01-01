// Tudo o que se ganha ou compra. Usado pelo servidor (que decide) e pelo telemóvel (que mostra).
// Só aparência e categorias de palavras: nada aqui dá vantagem a jogar.

export const RARIDADES = { com: 'Comum', rar: 'Raro', epi: 'Épico', len: 'Lendário' };
export const TIPOS = { boneco: 'Bonecos', moldura: 'Molduras', cortina: 'Cortinas', titulo: 'Títulos', festa: 'Festejos' };

// caixa = só sai nas caixas (pode vender-se e trocar-se) · pack = só num pack (nunca muda de dono)
const it = (tipo, id, nome, r, extra) => ({ tipo, id, nome, r, ...extra });
const caixa = { caixa: true };
const pack = (p) => ({ pack: p });

export const ITENS = [
  ...[
    ['b-chef', 'Cozinheiro', 'com', caixa], ['b-natal', 'Pai Natal', 'rar', caixa], ['b-pirata', 'Pirata', 'rar', caixa],
    ['b-bruxa', 'Bruxa', 'epi', caixa], ['b-astro', 'Astronauta', 'epi', caixa], ['b-rei', 'Rei Dourado', 'len', caixa],
    ['b-palhaco', 'Palhaço', 'rar', pack('arranque')], ['b-ninja', 'Ninja', 'epi', pack('arranque')], ['b-vampiro', 'Vampiro', 'epi', pack('noite')], ['b-robo', 'Robô', 'len', pack('noite')],
  ].map(([id, nome, r, e]) => it('boneco', id, nome, r, e)),
  ...[
    ['m-menta', 'Menta', 'com', caixa], ['m-coral', 'Coral', 'com', caixa], ['m-ouro', 'Ouro', 'rar', caixa], ['m-neon', 'Néon', 'rar', caixa],
    ['m-arco', 'Arco-íris', 'epi', caixa], ['m-fogo', 'Chamas', 'len', caixa], ['m-gelo', 'Gelo', 'epi', pack('arranque')], ['m-toxico', 'Tóxico', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('moldura', id, nome, r, e)),
  ...[
    ['c-bolas', 'Bolinhas', 'com', caixa], ['c-riscas', 'Riscas', 'com', caixa], ['c-oceano', 'Oceano', 'rar', caixa], ['c-selva', 'Selva', 'rar', caixa],
    ['c-galaxia', 'Galáxia', 'len', caixa], ['c-lava', 'Lava', 'epi', caixa], ['c-doce', 'Algodão doce', 'epi', pack('arranque')], ['c-sombra', 'Meia-noite', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('cortina', id, nome, r, e)),
  ...[
    ['t-novato', 'Novato', 'com', caixa], ['t-detetive', 'Detetive', 'com', caixa], ['t-mentiroso', 'Mentiroso nato', 'rar', caixa], ['t-raposa', 'Raposa', 'rar', caixa],
    ['t-mestre', 'Mestre do bluff', 'epi', caixa], ['t-lenda', 'Lenda', 'len', caixa], ['t-anfitriao', 'Anfitrião de luxo', 'epi', pack('arranque')], ['t-fantasma', 'Fantasma', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('titulo', id, nome, r, e)),
  ...[
    ['f-coracoes', 'Corações', 'com', caixa, '❤️'], ['f-estrelas', 'Estrelas', 'rar', caixa, '⭐'], ['f-bananas', 'Bananas', 'rar', caixa, '🍌'],
    ['f-dinheiro', 'Chuva de notas', 'epi', caixa, '💸'], ['f-coroas', 'Coroas', 'len', caixa, '👑'], ['f-abobora', 'Abóboras', 'epi', pack('noite'), '🎃'],
  ].map(([id, nome, r, e, emoji]) => it('festa', id, nome, r, { ...e, emoji })),
  // prémios das coleções: ganham-se a completá-las (ou vêm no Pack Tudo); não saem em caixas e não mudam de dono
  ...[
    ['t-veterano', 'Veterano', 'rar', 'primeiros'], ['t-capitao', 'Capitão dos mares', 'epi', 'mar'], ['t-magico', 'Alma mágica', 'epi', 'magia'],
    ['t-majestade', 'Majestade', 'len', 'realeza'], ['t-semfronteiras', 'Sem fronteiras', 'len', 'aventura'], ['t-festeiro', 'Alma da festa', 'epi', 'festa'],
  ].map(([id, nome, r, premio]) => it('titulo', id, nome, r, { premio })),
  it('moldura', 'm-colecao', 'Colecionador', 'len', { premio: 'mestre' }),
];
export const ITEM = Object.fromEntries(ITENS.map((i) => [i.id, i]));

// cada coleção junta itens das caixas (também dá para os obter no mercado e nas trocas) e dá um prémio
export const COLECOES = [
  ['primeiros', '🌱', 'Primeiros passos', ['b-chef', 'm-menta', 'm-coral', 'c-bolas', 'c-riscas', 't-novato', 't-detetive', 'f-coracoes'], 't-veterano'],
  ['mar', '🌊', 'Alto-mar', ['b-pirata', 'm-ouro', 'c-oceano', 'f-bananas'], 't-capitao'],
  ['magia', '✨', 'Noite mágica', ['b-bruxa', 'm-neon', 'c-galaxia', 'f-estrelas'], 't-magico'],
  ['realeza', '🏰', 'Realeza', ['b-rei', 't-lenda', 'f-dinheiro', 'f-coroas'], 't-majestade'],
  ['aventura', '🚀', 'Aventura', ['b-astro', 'm-arco', 'm-fogo', 'c-selva', 'c-lava'], 't-semfronteiras'],
  ['festa', '🎉', 'Festa em casa', ['b-natal', 't-mentiroso', 't-raposa', 't-mestre'], 't-festeiro'],
  ['mestre', '🏅', 'Grande colecionador', ['t-veterano', 't-capitao', 't-magico', 't-majestade', 't-semfronteiras', 't-festeiro'], 'm-colecao'],
].map(([id, emoji, nome, itens, premio]) => ({ id, emoji, nome, itens, premio }));

// categorias de palavras pagas (o conteúdo vive só no servidor)
export const CATS_PREMIUM = [
  { id: 'musica', nome: 'Música' }, { id: 'viagens', nome: 'Viagens' }, { id: 'anos90', nome: 'Anos 90' },
  { id: 'tecnologia', nome: 'Tecnologia' }, { id: 'fantasia', nome: 'Fantasia' }, { id: 'portugal', nome: 'Portugal' },
  { id: 'celebridades', nome: 'Celebridades' }, { id: 'marcas', nome: 'Marcas' }, { id: 'atletas', nome: 'Atletas' },
  { id: 'halloween', nome: 'Halloween' }, { id: 'namoro', nome: 'Namoro' }, { id: 'natal', nome: 'Natal' },
];

// pagos com dinheiro, conteúdo fixo (sem sorte). preco em cêntimos, IVA incluído.
export const PACKS = [
  { id: 'arranque', nome: 'Pack Arranque', preco: 199, lema: '2 bonecos, moldura, cortina e título exclusivos' },
  { id: 'noite', nome: 'Pack Noite', preco: 249, lema: '2 bonecos, moldura, cortina, título e festejo' },
  { id: 'palavras', nome: 'Pack Palavras', preco: 299, lema: '12 categorias no Farsante e 24 baralhos nos outros jogos', cats: true },
  // tudo o que existe no jogo base (itens e palavras) no momento da compra. O que vier depois em expansões não está incluído.
  // Uma expansão nova leva expansao: true (e cats: [ids] se trouxer palavras); quem tem o Pack Tudo paga metade.
  { id: 'tudo', nome: 'Pack Tudo', preco: 999, lema: 'Tudo o que há no jogo hoje', tudo: true },
];
export const conteudoDoPack = (id) => {
  const p = PACKS.find((x) => x.id === id);
  if (!p) return null;
  const tudo = !!p.tudo, expansoes = PACKS.filter((x) => x.expansao);
  const itens = ITENS.filter((i) => i.pack === id || (tudo && !expansoes.some((x) => x.id === i.pack))).map((i) => i.id);
  const todas = CATS_PREMIUM.map((c) => c.id);
  const cats = tudo ? todas.filter((c) => !expansoes.some((x) => x.cats?.includes?.(c))) : p.cats === true ? todas.filter((c) => !expansoes.some((x) => x.cats?.includes?.(c))) : p.cats ?? [];
  return { itens, cats, tudo };
};
export const precoPara = (p, temTudo) => (p.expansao && temTudo ? Math.round(p.preco / 2) : p.preco);

export const CAIXAS = {
  bronze: { nome: 'Caixa de bronze', odds: { com: 68, rar: 25, epi: 6, len: 1 } },
  prata: { nome: 'Caixa de prata', odds: { com: 30, rar: 48, epi: 18, len: 4 } },
  ouro: { nome: 'Caixa de ouro', odds: { com: 0, rar: 50, epi: 38, len: 12 } },
};
// moedas: só se ganham a jogar, e devagar. Nunca se compram nem se vendem por dinheiro.
export const VENDA = { com: 5, rar: 15, epi: 50, len: 200 };   // o que a loja paga por um item
export const PRECOS = { com: [10, 100], rar: [30, 300], epi: [100, 800], len: [300, 3000] };   // limites no mercado
// o que também se pode trocar por moedas na Loja
export const PRECO_BARALHO = 2000;    // um baralho ou categoria paga, à escolha
export const PRECO_AJUDA = 150;       // uma ajuda da Carrinha Cheia, no máximo uma por dia
export const TAXA = 0.1;              // parte de cada venda no mercado que desaparece
export const RONDAS_MERCADO = 10;     // rondas jogadas antes de poder usar o mercado e as trocas
export const MAX_ANUNCIOS = 5;
export const MAX_FAVORITOS = 3;

export const nivel = (xp = 0) => Math.floor(Math.sqrt(xp / 50)) + 1;
export const xpDoNivel = (n) => 50 * (n - 1) ** 2;

const colecao = (c) => c.inv.filter((i) => ITEM[i]).length;
export const CONQUISTAS = [
  ['estreia', '🎲', 'Estreia', 'Joga a primeira ronda', 1, (c) => c.tot.rondas],
  ['habitue', '🔥', 'Habitué', 'Joga 100 rondas', 100, (c) => c.tot.rondas],
  ['vencedor', '🏆', 'Vencedor', 'Ganha 25 rondas', 25, (c) => c.tot.vitorias],
  ['farsante', '🎭', 'Grande farsante', 'Sê o impostor 10 vezes', 10, (c) => c.tot.impostor],
  ['todos', '🧭', 'Explorador', 'Joga Farsante, Na Testa, Eu Nunca e Mais Provável', 4, (c) => Object.keys(c.stats).length],
  ['caixas', '📦', 'Caça-caixas', 'Abre 25 caixas', 25, (c) => c.tot.caixas],
  ['colecionador', '🧺', 'Colecionador', 'Junta 20 itens', 20, colecao],
  ['completo', '👑', 'Coleção completa', 'Junta todos os itens', ITENS.length, colecao],
  ['negociante', '🤝', 'Negociante', 'Faz 5 vendas ou trocas', 5, (c) => c.tot.vendas + c.tot.trocas],
].map(([id, emoji, nome, texto, meta, conta]) => ({ id, emoji, nome, texto, meta, conta }));

// só aparecem a quem já jogou a Carrinha Cheia; não dão moedas
export const CONQUISTAS_CARRINHA = [
  ['motorista', '🚐', 'Motorista', 'Enche 100 carrinhas', 100, (c) => c.carrinha.cheias],
  ['frota', '🚛', 'Frota cheia', 'Enche 1000 carrinhas', 1000, (c) => c.carrinha.cheias],
  ['viajante', '🗺️', 'Viajante', 'Passa 25 níveis', 25, (c) => c.carrinha.niveis],
  ['cabeca', '🧠', 'Sem ajudas', 'Passa 10 níveis sem ajudas', 10, (c) => c.carrinha.limpos],
  ['cadeia', '⚡', 'Em cadeia', 'Faz um combo de 4 carrinhas', 4, (c) => c.carrinha.combo],
  ['semana', '📅', 'Semana seguida', 'Faz o desafio do dia 7 dias seguidos', 7, (c) => c.carrinha.serie],
].map(([id, emoji, nome, texto, meta, conta]) => ({ id, emoji, nome, texto, meta, conta }));

export const MISSOES = [
  { id: 'jogar3', nome: 'Joga 3 rondas', meta: 3, conta: 'rondas', moedas: 15 },
  { id: 'ganhar1', nome: 'Ganha uma ronda', meta: 1, conta: 'vitorias', moedas: 10 },
  { id: 'caixa1', nome: 'Abre uma caixa', meta: 1, conta: 'caixas', moedas: 5 },
];

// Ajudas da Carrinha Cheia à venda (preço em cêntimos). Sem sorte: recebe-se exatamente isto.
export const AJUDAS_PACKS = [
  { id: 'ajudas-5', nome: 'Pack de ajudas pequeno', n: 5, preco: 199 },
  { id: 'ajudas-15', nome: 'Pack de ajudas grande', n: 15, preco: 449 },
];
export const AJUDA_TIPOS = ['desfazer', 'ordenar', 'heli', 'remix'];
