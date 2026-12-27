// Tudo o que se ganha ou compra. Usado pelo servidor (que decide) e pelo telemóvel (que mostra).
// Só aparência e categorias de palavras: nada aqui dá vantagem a jogar.

export const RARIDADES = { com: 'Comum', rar: 'Raro', epi: 'Épico', len: 'Lendário' };
export const TIPOS = { boneco: 'Bonecos', moldura: 'Molduras', cortina: 'Cortinas', titulo: 'Títulos', festa: 'Festejos' };

// preco = moedas na loja · caixa = sai nas caixas · pack = só num pack
const it = (tipo, id, nome, r, extra) => ({ tipo, id, nome, r, ...extra });
const loja = (preco) => ({ preco, caixa: true });
const caixa = { caixa: true };
const pack = (p) => ({ pack: p });

export const ITENS = [
  ...[
    ['b-chef', 'Cozinheiro', 'com', loja(200)], ['b-natal', 'Pai Natal', 'rar', loja(500)], ['b-pirata', 'Pirata', 'rar', loja(500)],
    ['b-bruxa', 'Bruxa', 'epi', caixa], ['b-astro', 'Astronauta', 'epi', caixa], ['b-rei', 'Rei Dourado', 'len', caixa],
    ['b-palhaco', 'Palhaço', 'rar', pack('arranque')], ['b-ninja', 'Ninja', 'epi', pack('arranque')], ['b-vampiro', 'Vampiro', 'epi', pack('noite')], ['b-robo', 'Robô', 'len', pack('noite')],
  ].map(([id, nome, r, e]) => it('boneco', id, nome, r, e)),
  ...[
    ['m-menta', 'Menta', 'com', loja(100)], ['m-coral', 'Coral', 'com', loja(100)], ['m-ouro', 'Ouro', 'rar', loja(400)], ['m-neon', 'Néon', 'rar', caixa],
    ['m-arco', 'Arco-íris', 'epi', caixa], ['m-fogo', 'Chamas', 'len', caixa], ['m-gelo', 'Gelo', 'epi', pack('arranque')], ['m-toxico', 'Tóxico', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('moldura', id, nome, r, e)),
  ...[
    ['c-bolas', 'Bolinhas', 'com', loja(150)], ['c-riscas', 'Riscas', 'com', loja(150)], ['c-oceano', 'Oceano', 'rar', loja(400)], ['c-selva', 'Selva', 'rar', caixa],
    ['c-galaxia', 'Galáxia', 'len', caixa], ['c-lava', 'Lava', 'epi', caixa], ['c-doce', 'Algodão doce', 'epi', pack('arranque')], ['c-sombra', 'Meia-noite', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('cortina', id, nome, r, e)),
  ...[
    ['t-novato', 'Novato', 'com', loja(50)], ['t-detetive', 'Detetive', 'com', loja(150)], ['t-mentiroso', 'Mentiroso nato', 'rar', caixa], ['t-raposa', 'Raposa', 'rar', caixa],
    ['t-mestre', 'Mestre do bluff', 'epi', caixa], ['t-lenda', 'Lenda', 'len', caixa], ['t-anfitriao', 'Anfitrião de luxo', 'epi', pack('arranque')], ['t-fantasma', 'Fantasma', 'epi', pack('noite')],
  ].map(([id, nome, r, e]) => it('titulo', id, nome, r, e)),
  ...[
    ['f-coracoes', 'Corações', 'com', loja(200), '❤️'], ['f-estrelas', 'Estrelas', 'rar', caixa, '⭐'], ['f-bananas', 'Bananas', 'rar', loja(500), '🍌'],
    ['f-dinheiro', 'Chuva de notas', 'epi', caixa, '💸'], ['f-coroas', 'Coroas', 'len', caixa, '👑'], ['f-abobora', 'Abóboras', 'epi', pack('noite'), '🎃'],
  ].map(([id, nome, r, e, emoji]) => it('festa', id, nome, r, { ...e, emoji })),
];
export const ITEM = Object.fromEntries(ITENS.map((i) => [i.id, i]));

// baralhos pagos do Eu Nunca e do Quem É Mais Provável, para os mostrar trancados
export const GRUPO_PAGOS = [
  { id: 'n-escola', jogo: 'nunca', nome: 'Escola', emoji: '🎒' }, { id: 'n-trabalho', jogo: 'nunca', nome: 'Trabalho', emoji: '💼' }, { id: 'n-festas', jogo: 'nunca', nome: 'Festas', emoji: '🎉' },
  { id: 'p-casais', jogo: 'provavel', nome: 'Casais', emoji: '💘' }, { id: 'p-trabalho', jogo: 'provavel', nome: 'Trabalho', emoji: '🗂️' }, { id: 'p-viagens', jogo: 'provavel', nome: 'Viagens', emoji: '🧳' },
];

// categorias de palavras pagas (o conteúdo vive só no servidor)
export const CATS_PREMIUM = [
  { id: 'musica', nome: 'Música' }, { id: 'viagens', nome: 'Viagens' }, { id: 'anos90', nome: 'Anos 90' },
  { id: 'tecnologia', nome: 'Tecnologia' }, { id: 'fantasia', nome: 'Fantasia' }, { id: 'portugal', nome: 'Portugal' },
];

// pagos com dinheiro, conteúdo fixo (sem sorte). preco em cêntimos, IVA incluído.
export const PACKS = [
  { id: 'arranque', nome: 'Pack Arranque', preco: 199, lema: '2 bonecos, moldura, cortina e título exclusivos' },
  { id: 'noite', nome: 'Pack Noite', preco: 249, lema: '2 bonecos, moldura, cortina, título e festejo' },
  { id: 'palavras', nome: 'Pack Palavras', preco: 299, lema: '6 categorias no Farsante e 12 baralhos nos outros jogos', cats: true },
  { id: 'tudo', nome: 'Pack Tudo', preco: 599, lema: 'Os três packs com desconto', junta: ['arranque', 'noite', 'palavras'] },
];
export const conteudoDoPack = (id) => {
  const p = PACKS.find((x) => x.id === id);
  if (!p) return null;
  const ids = p.junta ?? [id];
  return { itens: ITENS.filter((i) => ids.includes(i.pack)).map((i) => i.id), cats: ids.includes('palavras') ? CATS_PREMIUM.map((c) => c.id) : [] };
};

export const CAIXAS = {
  bronze: { nome: 'Caixa de bronze', odds: { com: 68, rar: 25, epi: 6, len: 1 } },
  prata: { nome: 'Caixa de prata', odds: { com: 30, rar: 48, epi: 18, len: 4 } },
  ouro: { nome: 'Caixa de ouro', odds: { com: 0, rar: 50, epi: 38, len: 12 } },
};
export const REPETIDO = { com: 25, rar: 75, epi: 200, len: 600 };   // moedas em vez de um item repetido

export const MISSOES = [
  { id: 'jogar3', nome: 'Joga 3 rondas', meta: 3, conta: 'rondas', moedas: 60 },
  { id: 'ganhar1', nome: 'Ganha uma ronda', meta: 1, conta: 'vitorias', moedas: 40 },
  { id: 'caixa1', nome: 'Abre uma caixa', meta: 1, conta: 'caixas', moedas: 30 },
];
