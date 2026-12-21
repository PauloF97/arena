// Loja de cosmeticos, Clube e Ligas. So aparencia: nada aqui da saldo, premios ou vantagem nos jogos.
// Pagamentos: nao ha processador ligado. Em modo "pre-visualizacao" (por omissao) os itens ativam-se sem cobrar;
// com a pre-visualizacao desligada, comprar devolve E_PAY_OFF ate existir um processador de pagamentos.
import { AVATARS } from './profile.js';
import { BOX_ITEMS } from './boxitems.js';

const L = (pt, en, es) => ({ pt, en, es });
// slots: frame (moldura), avatar (emoji extra), deck (costas das cartas), table (feltro), pieces (damas)
export const CATALOG = [
  { id: 'fr-gold', type: 'frame', price: 199, isNew: true, n: L('Coroa dourada', 'Golden crown', 'Corona dorada'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-flame', type: 'frame', price: 99, n: L('Chama', 'Flame', 'Llama'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-emerald', type: 'frame', price: 99, n: L('Esmeralda', 'Emerald', 'Esmeralda'), d: L('Moldura', 'Frame', 'Marco') },
  { id: 'fr-ice', type: 'frame', price: 99, n: L('Gelo', 'Ice', 'Hielo'), d: L('Moldura', 'Frame', 'Marco') },
  { id: 'fr-royal', type: 'frame', club: true, n: L('Real', 'Royal', 'Real'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'av-dragon', type: 'avatar', club: true, emoji: '🐉', n: L('Dragão', 'Dragon', 'Dragón'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'av-ninja', type: 'avatar', price: 99, emoji: '🥷', n: L('Ninja', 'Ninja', 'Ninja'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-wizard', type: 'avatar', price: 99, isNew: true, emoji: '🧙', n: L('Feiticeiro', 'Wizard', 'Mago'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-robot', type: 'avatar', price: 99, emoji: '🦾', n: L('Ciborgue', 'Cyborg', 'Cíborg'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'dk-blue', type: 'deck', def: true, n: L('Azul clássico', 'Classic blue', 'Azul clásico'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-gold', type: 'deck', price: 149, isNew: true, n: L('Preto e ouro', 'Black & gold', 'Negro y oro'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-red', type: 'deck', price: 149, n: L('Bordô', 'Burgundy', 'Burdeos'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-night', type: 'deck', club: true, n: L('Noite', 'Night', 'Noche'), d: L('Exclusivo do Clube', 'Club exclusive', 'Exclusivo del Club') },
  { id: 'tb-green', type: 'table', def: true, n: L('Feltro verde', 'Green felt', 'Fieltro verde'), d: L('Mesa clássica', 'Classic table', 'Mesa clásica') },
  { id: 'tb-blue', type: 'table', price: 199, isNew: true, n: L('Feltro azul', 'Blue felt', 'Fieltro azul'), d: L('Mesa de clube', 'Club table', 'Mesa de club') },
  { id: 'tb-red', type: 'table', price: 199, n: L('Feltro bordô', 'Burgundy felt', 'Fieltro burdeos'), d: L('Mesa de casino', 'Casino table', 'Mesa de casino') },
  { id: 'tb-night', type: 'table', club: true, n: L('Noite', 'Night', 'Noche'), d: L('Exclusiva do Clube', 'Club exclusive', 'Exclusiva del Club') },
  { id: 'fr-aurora', type: 'frame', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'dk-aurora', type: 'deck', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'tb-aurora', type: 'table', club: true, month: '2026-12', n: L('Aurora', 'Aurora', 'Aurora'), d: L('Item do mês · Clube', 'Item of the month · Club', 'Artículo del mes · Club') },
  { id: 'pc-classic', type: 'pieces', def: true, n: L('Clássicas', 'Classic', 'Clásicas'), d: L('Brancas e vermelhas', 'White and red', 'Blancas y rojas') },
  { id: 'pc-gold', type: 'pieces', price: 149, isNew: true, n: L('Ouro e ébano', 'Gold & ebony', 'Oro y ébano'), d: L('Peças de luxo', 'Luxury pieces', 'Piezas de lujo') },
  { id: 'pc-blue', type: 'pieces', price: 149, n: L('Azul e laranja', 'Blue & orange', 'Azul y naranja'), d: L('Peças', 'Pieces', 'Piezas') },
  // ---- fase 1: mais itens, raridades, conquistas e tipos novos ----
  { id: 'fr-neon', type: 'frame', r: 'rar', price: 199, n: L('Néon', 'Neon', 'Neón'), d: L('Moldura brilhante', 'Glowing frame', 'Marco brillante') },
  { id: 'fr-rose', type: 'frame', r: 'com', price: 99, n: L('Rosa', 'Rose', 'Rosa'), d: L('Moldura', 'Frame', 'Marco') },
  { id: 'fr-sun', type: 'frame', r: 'epi', price: 349, n: L('Sol', 'Sun', 'Sol'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-void', type: 'frame', r: 'epi', price: 349, n: L('Vazio', 'Void', 'Vacío'), d: L('Moldura animada', 'Animated frame', 'Marco animado') },
  { id: 'fr-rainbow', type: 'frame', r: 'len', price: 599, n: L('Arco-íris', 'Rainbow', 'Arcoíris'), d: L('Moldura lendária', 'Legendary frame', 'Marco legendario') },
  { id: 'fr-laurel', type: 'frame', r: 'epi', ach: { k: 'wins', n: 10 }, n: L('Louros', 'Laurels', 'Laureles'), d: L('Ganha 10 partidas', 'Win 10 games', 'Gana 10 partidas') },
  { id: 'fr-bronze', type: 'frame', r: 'rar', ach: { k: 'played', n: 25 }, n: L('Bronze', 'Bronze', 'Bronce'), d: L('Joga 25 partidas', 'Play 25 games', 'Juega 25 partidas') },
  { id: 'av-trex', type: 'avatar', r: 'com', price: 99, emoji: '🦖', n: L('T-Rex', 'T-Rex', 'T-Rex'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-alien', type: 'avatar', r: 'com', price: 99, emoji: '👽', n: L('Extraterrestre', 'Alien', 'Alienígena'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-skull', type: 'avatar', r: 'rar', price: 199, emoji: '💀', n: L('Caveira', 'Skull', 'Calavera'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-vamp', type: 'avatar', r: 'rar', price: 199, emoji: '🧛', n: L('Vampiro', 'Vampire', 'Vampiro'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-genie', type: 'avatar', r: 'epi', price: 349, emoji: '🧞', n: L('Génio', 'Genie', 'Genio'), d: L('Avatar', 'Avatar', 'Avatar') },
  { id: 'av-shark', type: 'avatar', r: 'epi', ach: { k: 'streak', n: 5 }, emoji: '🦈', n: L('Tubarão', 'Shark', 'Tiburón'), d: L('5 vitórias seguidas', '5 wins in a row', '5 victorias seguidas') },
  { id: 'av-robot2', type: 'avatar', r: 'rar', ach: { k: 'played', n: 50 }, emoji: '🤖', n: L('Robô', 'Robot', 'Robot'), d: L('Joga 50 partidas', 'Play 50 games', 'Juega 50 partidas') },
  { id: 'dk-emerald', type: 'deck', r: 'rar', price: 199, n: L('Esmeralda', 'Emerald', 'Esmeralda'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-royal', type: 'deck', r: 'epi', price: 349, n: L('Roxo real', 'Royal purple', 'Púrpura real'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-mono', type: 'deck', r: 'com', price: 99, n: L('Cinza', 'Slate', 'Gris'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-sunset', type: 'deck', r: 'epi', price: 349, n: L('Pôr do sol', 'Sunset', 'Atardecer'), d: L('Costas das cartas', 'Card backs', 'Reverso de cartas') },
  { id: 'dk-legend', type: 'deck', r: 'len', ach: { k: 'streak', n: 10 }, n: L('Lendário', 'Legendary', 'Legendario'), d: L('10 vitórias seguidas', '10 wins in a row', '10 victorias seguidas') },
  { id: 'tb-purple', type: 'table', r: 'rar', price: 199, n: L('Feltro roxo', 'Purple felt', 'Fieltro morado'), d: L('Mesa', 'Table', 'Mesa') },
  { id: 'tb-black', type: 'table', r: 'rar', price: 199, n: L('Feltro preto', 'Black felt', 'Fieltro negro'), d: L('Mesa', 'Table', 'Mesa') },
  { id: 'tb-wood', type: 'table', r: 'epi', price: 349, n: L('Madeira nobre', 'Fine wood', 'Madera noble'), d: L('Mesa', 'Table', 'Mesa') },
  { id: 'tb-gold', type: 'table', r: 'len', ach: { k: 'level', n: 25 }, n: L('Feltro dourado', 'Golden felt', 'Fieltro dorado'), d: L('Chega ao nível 25', 'Reach level 25', 'Llega al nivel 25') },
  { id: 'pc-neon', type: 'pieces', r: 'rar', price: 199, n: L('Néon', 'Neon', 'Neón'), d: L('Peças', 'Pieces', 'Piezas') },
  { id: 'pc-marble', type: 'pieces', r: 'epi', price: 349, n: L('Mármore', 'Marble', 'Mármol'), d: L('Peças de luxo', 'Luxury pieces', 'Piezas de lujo') },
  { id: 'pc-wood', type: 'pieces', r: 'com', price: 99, n: L('Madeira', 'Wood', 'Madera'), d: L('Peças', 'Pieces', 'Piezas') },
  { id: 'ti-night', type: 'title', r: 'com', price: 99, n: L('Coruja noturna', 'Night owl', 'Búho nocturno'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') },
  { id: 'ti-gent', type: 'title', r: 'com', price: 99, n: L('Cavalheiro', 'Gentleman', 'Caballero'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') },
  { id: 'ti-lucky', type: 'title', r: 'rar', price: 199, n: L('Sortudo', 'Lucky', 'Afortunado'), d: L('Título sob o nome', 'Title under your name', 'Título bajo tu nombre') },
  { id: 'ti-legend', type: 'title', r: 'len', price: 599, n: L('Lenda', 'Legend', 'Leyenda'), d: L('Título lendário', 'Legendary title', 'Título legendario') },
  { id: 'ti-ace', type: 'title', r: 'rar', ach: { k: 'wins', n: 20 }, n: L('Ás', 'Ace', 'As'), d: L('Ganha 20 partidas', 'Win 20 games', 'Gana 20 partidas') },
  { id: 'ti-master', type: 'title', r: 'epi', ach: { k: 'level', n: 20 }, n: L('Mestre', 'Master', 'Maestro'), d: L('Chega ao nível 20', 'Reach level 20', 'Llega al nivel 20') },
  { id: 'ti-sueca', type: 'title', r: 'rar', ach: { k: 'game', g: 'sueca', n: 30 }, n: L('Rei da Sueca', 'Sueca king', 'Rey de la Sueca'), d: L('Joga 30 partidas de Sueca', 'Play 30 Sueca games', 'Juega 30 partidas de Sueca') },
  { id: 'ti-domino', type: 'title', r: 'rar', ach: { k: 'game', g: 'domino', n: 30 }, n: L('Mestre do Dominó', 'Domino master', 'Maestro del Dominó'), d: L('Joga 30 partidas de Dominó', 'Play 30 Domino games', 'Juega 30 partidas de Dominó') },
  { id: 'wn-hearts', type: 'win', r: 'com', price: 99, n: L('Chuva de corações', 'Heart rain', 'Lluvia de corazones'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-stars', type: 'win', r: 'rar', price: 199, n: L('Estrelas', 'Stars', 'Estrellas'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-snow', type: 'win', r: 'rar', price: 199, n: L('Neve', 'Snow', 'Nieve'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-gold', type: 'win', r: 'rar', price: 199, n: L('Chuva de ouro', 'Gold rain', 'Lluvia de oro'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-fire', type: 'win', r: 'epi', price: 349, n: L('Vitória em chamas', 'Victory in flames', 'Victoria en llamas'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-neon', type: 'win', r: 'epi', price: 349, n: L('Néon', 'Neon', 'Neón'), d: L('Animação de vitória', 'Victory animation', 'Animación de victoria') },
  { id: 'wn-royal', type: 'win', r: 'len', price: 599, n: L('Chuva real', 'Royal rain', 'Lluvia real'), d: L('Animação lendária', 'Legendary animation', 'Animación legendaria') },
  { id: 'fx-smoke', type: 'fx', r: 'com', price: 99, n: L('Fumo', 'Smoke', 'Humo'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') },
  { id: 'fx-hearts', type: 'fx', r: 'com', price: 99, n: L('Corações', 'Hearts', 'Corazones'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') },
  { id: 'fx-spark', type: 'fx', r: 'rar', price: 199, n: L('Faíscas', 'Sparks', 'Chispas'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') },
  { id: 'fx-gold', type: 'fx', r: 'rar', price: 199, n: L('Moedas', 'Coins', 'Monedas'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') },
  { id: 'fx-neon', type: 'fx', r: 'epi', price: 349, n: L('Néon', 'Neon', 'Neón'), d: L('Efeito ao jogar uma carta', 'Card play effect', 'Efecto al jugar carta') },
  { id: 'fx-flame', type: 'fx', r: 'len', price: 599, n: L('Chamas', 'Flames', 'Llamas'), d: L('Efeito lendário', 'Legendary effect', 'Efecto legendario') },
  { id: 'em-fun', type: 'emote', r: 'com', price: 99, emojis: ['😎', '🤣', '😱', '🔥', '👏', '🥳'], n: L('Pack divertido', 'Fun pack', 'Pack divertido'), d: L('6 emotes para o chat', '6 chat emotes', '6 emotes para el chat') },
  { id: 'em-cards', type: 'emote', r: 'rar', price: 199, emojis: ['🃏', '♠️', '♥️', '👑', '🍀', '🎯'], n: L('Pack de cartas', 'Cards pack', 'Pack de cartas'), d: L('6 emotes para o chat', '6 chat emotes', '6 emotes para el chat') },
  { id: 'em-mood', type: 'emote', r: 'rar', price: 199, emojis: ['😈', '💪', '🤝', '😤', '🙄', '😴'], n: L('Pack de atitude', 'Attitude pack', 'Pack de actitud'), d: L('6 emotes para o chat', '6 chat emotes', '6 emotes para el chat') },
  { id: 'em-party', type: 'emote', r: 'epi', price: 349, emojis: ['🎉', '🍾', '🏆', '💎', '🚀', '🌟'], n: L('Pack de festa', 'Party pack', 'Pack de fiesta'), d: L('6 emotes para o chat', '6 chat emotes', '6 emotes para el chat') },
  // exclusivos (so se ganham no Passe de Epoca ou a completar colecoes: nao se compram)
  { id: 'fr-season', type: 'frame', r: 'epi', pass: true, n: L('Época', 'Season', 'Temporada'), d: L('Exclusivo do Passe', 'Pass exclusive', 'Exclusivo del Pase') },
  { id: 'ti-veteran', type: 'title', r: 'rar', pass: true, n: L('Veterano', 'Veteran', 'Veterano'), d: L('Exclusivo do Passe', 'Pass exclusive', 'Exclusivo del Pase') },
  { id: 'ti-champ', type: 'title', r: 'len', pass: true, n: L('Campeão da Época', 'Season champion', 'Campeón de la temporada'), d: L('Nível 30 do Passe', 'Pass level 30', 'Nivel 30 del Pase') },
  { id: 'wn-season', type: 'win', r: 'epi', pass: true, n: L('Troféus', 'Trophies', 'Trofeos'), d: L('Exclusivo do Passe', 'Pass exclusive', 'Exclusivo del Pase') },
  { id: 'fx-season', type: 'fx', r: 'epi', pass: true, n: L('Troféu', 'Trophy', 'Trofeo'), d: L('Exclusivo do Passe', 'Pass exclusive', 'Exclusivo del Pase') },
  { id: 'em-season', type: 'emote', r: 'epi', pass: true, emojis: ['🏆', '🥇', '🎖️', '💪', '😎', '🙌'], n: L('Emotes da Época', 'Season emotes', 'Emotes de temporada'), d: L('Exclusivo do Passe', 'Pass exclusive', 'Exclusivo del Pase') },
  { id: 'ti-col-neon', type: 'title', r: 'epi', pass: true, n: L('Rei do Néon', 'Neon king', 'Rey del neón'), d: L('Coleção Néon completa', 'Neon collection complete', 'Colección Neón completa') },
  { id: 'ti-col-royal', type: 'title', r: 'epi', pass: true, n: L('Realeza', 'Royalty', 'Realeza'), d: L('Coleção Real completa', 'Royal collection complete', 'Colección Real completa') },
  { id: 'ti-col-gold', type: 'title', r: 'epi', pass: true, n: L('Mão de Ouro', 'Golden hand', 'Mano de oro'), d: L('Coleção Ouro completa', 'Gold collection complete', 'Colección Oro completa') },
  { id: 'ti-col-fire', type: 'title', r: 'epi', pass: true, n: L('Incendiário', 'Firestarter', 'Incendiario'), d: L('Coleção Fogo completa', 'Fire collection complete', 'Colección Fuego completa') },
];
CATALOG.push(...BOX_ITEMS);
// raridade dos itens que ja existiam
const RAR0 = { 'fr-gold': 'epi', 'fr-flame': 'rar', 'fr-emerald': 'com', 'fr-ice': 'com', 'fr-royal': 'epi', 'av-dragon': 'epi', 'av-ninja': 'com', 'av-wizard': 'rar', 'av-robot': 'com', 'dk-blue': 'com',
  'dk-gold': 'rar', 'dk-red': 'com', 'dk-night': 'epi', 'tb-green': 'com', 'tb-blue': 'rar', 'tb-red': 'com', 'tb-night': 'epi', 'fr-aurora': 'len', 'dk-aurora': 'len', 'tb-aurora': 'len', 'pc-classic': 'com', 'pc-gold': 'rar', 'pc-blue': 'com' };
CATALOG.forEach((i) => { i.r ??= RAR0[i.id] ?? 'com'; });
export const BY_ID = Object.fromEntries(CATALOG.map((i) => [i.id, i]));
export const SLOTS = ['frame', 'avatar', 'deck', 'table', 'pieces', 'title', 'win', 'fx'];   // 'emote' nao se equipa: o pack da acesso aos emotes no chat
export const DEFAULTS = { deck: 'dk-blue', table: 'tb-green', pieces: 'pc-classic' };
export const PLANS = { month: { days: 30, price: 299 }, year: { days: 365, price: 2499 } };
export const SHOP_DEFAULT = { on: true, preview: true, balance: true };
// o modo gratis so existe se o servidor o permitir (CLUB_PREVIEW=1); em producao com pagamentos fica sempre fechado
export const effShop = (S) => ({ ...S, preview: !!S.preview && process.env.CLUB_PREVIEW === '1' });

export const isClub = (u, now = Date.now()) => (u.club?.until ?? 0) > now;
// progresso das conquistas que desbloqueiam itens (calculado a partir do perfil: nada para guardar)
const lvl = (xp = 0) => Math.floor(Math.sqrt(xp / 60)) + 1;
export function progress(u, a) {
  const cur = a.k === 'wins' ? (u.won ?? 0) : a.k === 'played' ? (u.played ?? 0) : a.k === 'level' ? lvl(u.xp) : a.k === 'streak' ? Math.max(u.bestStreak ?? 0, u.streak ?? 0) : a.k === 'game' ? (u.games?.[a.g] ?? 0) : 0;
  return { cur: Math.min(cur, a.n), n: a.n, done: cur >= a.n };
}
const own = (u, id) => { const it = BY_ID[id]; return !!it && (it.def || (u.inv ?? []).includes(id) || (!!it.ach && progress(u, it.ach).done)); };
export const ownedEmotes = (u, now = Date.now()) => CATALOG.filter((i) => i.type === 'emote' && usable(u, i.id, now)).map((i) => ({ id: i.id, emojis: i.emojis }));

// loja rotativa: todos os dias 6 itens + 1 destaque lendario (determinista, igual para todos). UTC.
const buyable = (i) => i.price && !i.club && !i.def && !i.ach && !i.pass && !i.box;
const rngOf = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function todaySet(now = Date.now()) {
  const d = Math.floor(now / 86400000), pool = CATALOG.filter(buyable), len = pool.filter((i) => i.r === 'len'), rest = pool.filter((i) => i.r !== 'len');
  const featured = len.length ? len[d % len.length].id : null, r = rngOf(d * 2654435761 + 17), arr = rest.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return { ids: arr.slice(0, 6).map((i) => i.id), featured, endsAt: (d + 1) * 86400000 };
}
const onSale = (S, id, now) => S.rotate === false || todaySet(now).ids.includes(id) || todaySet(now).featured === id;
export const ownedItems = (u) => CATALOG.filter((i) => !i.def && own(u, i.id)).map((i) => i.id);
export const usable = (u, id, now = Date.now()) => { const it = BY_ID[id]; return !!it && (own(u, id) || (!!it.club && isClub(u, now))); };

// o que cada slot esta realmente a usar (itens do Clube voltam ao predefinido quando a subscricao acaba)
export function equipped(u, now = Date.now()) {
  const eq = u.eq ?? {}, out = { ...DEFAULTS };
  for (const s of SLOTS) { const id = eq[s]; if (id && BY_ID[id]?.type === s && usable(u, id, now)) out[s] = id; }
  return out;
}
export const avatarAllowed = (u, e, now = Date.now()) => AVATARS.includes(e) || CATALOG.some((i) => i.type === 'avatar' && i.emoji === e && usable(u, i.id, now));
// aparencia que os outros jogadores veem (moldura e distintivo)
export const fxOf = (u, now = Date.now()) => { const q = equipped(u, now); return { f: q.frame ?? null, c: isClub(u, now) ? 1 : 0, t: q.title ?? null, p: q.fx ?? null }; };

export function shopView(u, S, now = Date.now(), C = null) {
  const club = isClub(u, now);
  return { on: S.on, preview: S.preview, balance: !!S.balance, items: CATALOG.filter((i) => !i.month || i.month <= new Date(now).toISOString().slice(0, 7)).map(({ id, type, price, club: c, isNew, def, emoji, emojis, n, d, month, r, ach, pass, box }) => ({ pass: !!pass, box: !!box, spare: u.stash?.[id] ?? 0, id, type, r, month: month ?? null, price: price ?? 0, club: !!c, isNew: !!isNew, def: !!def, emoji: emoji ?? null, emojis: emojis ?? null, n, d, owned: own(u, id), usable: usable(u, id, now),
      ach: ach ? { ...ach, ...progress(u, ach) } : null, sale: !ach && !pass && !box && !c && !def && !!price && onSale(S, id, now) })),
    today: { ...todaySet(now), on: S.rotate !== false },
    eq: equipped(u, now), club: { active: club, managed: !!u.club?.stripe?.customer, until: u.club?.until ?? 0, on: C ? C.on : true, plans: { month: { days: 30, price: C?.priceMonth ?? PLANS.month.price }, year: { days: 365, price: C?.priceYear ?? PLANS.year.price } } } };
}

export function buy(u, id, S, now = Date.now(), store = null) {
  if (!S.on) return { ok: false, error: 'E_SHOP_OFF' };
  const it = BY_ID[id];
  if (!it || it.def) return { ok: false, error: 'E_BAD_CONFIG' };
  if (it.club) return { ok: false, error: 'E_CLUB_ONLY' };
  if (own(u, id)) return { ok: false, error: 'E_OWNED' };
  if (it.ach || it.pass || it.box) return { ok: false, error: 'E_LOCKED' };
  if (!onSale(S, id, now)) return { ok: false, error: 'E_NOT_TODAY' };
  if (S.balance && store) {                       // compra com o saldo de demonstração (€ virtual, sem valor real)
    if (u.balance < it.price) return { ok: false, error: 'E_INSUFFICIENT' };
    store.adjust(u, -it.price); store.house.shopSpent = (store.house.shopSpent ?? 0) + it.price;
  } else if (!S.preview) return { ok: false, error: 'E_PAY_OFF' };
  (u.inv ??= []).push(id);
  return { ok: true };
}
export function equip(u, slot, id, now = Date.now()) {
  if (!SLOTS.includes(slot)) return { ok: false, error: 'E_BAD_CONFIG' };
  u.eq ??= {};
  if (id == null) { delete u.eq[slot]; return { ok: true }; }       // tirar a moldura / voltar ao predefinido
  if (BY_ID[id]?.type !== slot || !usable(u, id, now)) return { ok: false, error: 'E_NOT_OWNED' };
  u.eq[slot] = id; return { ok: true };
}
export function joinClub(u, plan, S, now = Date.now(), C = null) {
  if (!S.on) return { ok: false, error: 'E_SHOP_OFF' };
  if (C && !C.on) return { ok: false, error: 'E_CLUB_OFF' };
  const p = PLANS[plan];
  if (!p) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!S.preview) return { ok: false, error: 'E_PAY_OFF' };
  const from = Math.max(now, u.club?.until ?? 0);
  u.club = { until: from + p.days * 86400000, plan };
  return { ok: true };
}
export function grant(u, what, now = Date.now()) {          // so para administradores
  if (what.club) { const d = Math.min(3650, Math.max(1, Math.round(Number(what.club)))); u.club = { ...(u.club ?? {}), until: Math.max(now, u.club?.until ?? 0) + d * 86400000, plan: u.club?.plan ?? 'grant' }; return { ok: true }; }
  if (what.club === 0 || what.revoke) { if (u.club) u.club = { ...u.club, until: 0 }; return { ok: true }; }
  const it = BY_ID[what.item];
  if (!it || it.def || it.club) return { ok: false, error: 'E_BAD_CONFIG' };
  if (!(u.inv ??= []).includes(it.id)) u.inv.push(it.id);
  return { ok: true };
}

/* ---------------- Ligas ---------------- */
export const LEAGUE_MAX = 12;
export const POINTS = { play: 5, win: 25 };
const clean = (v, max) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
export function cleanLeague(m, cur = null, now = Date.now()) {
  const name = clean(m.name ?? cur?.name, 60); if (name.length < 3) return null;
  const game = ['any', 'sueca', 'bisca', 'copas', 'domino', 'damas', 'galo', 'moinho', 'stop', 'subedesce', 'bingo'].includes(m.game) ? m.game : (cur?.game ?? 'any');
  const start = Number.isFinite(Number(m.start)) ? Number(m.start) : (cur?.start ?? now);
  const end = Number.isFinite(Number(m.end)) ? Number(m.end) : (cur?.end ?? now + 30 * 86400000);
  if (end <= start || end - start > 366 * 86400000) return null;
  const prizes = (Array.isArray(m.prizes) ? m.prizes : cur?.prizes ?? []).slice(0, 5).map((p, i) => ({ place: i + 1, label: clean(typeof p === 'string' ? p : p?.label, 40) })).filter((p) => p.label);
  let url = clean(m.url ?? cur?.sponsor?.url, 300); if (url && !/^https:\/\//i.test(url)) url = '';
  return { name, game, start, end, prizes, desc: clean(m.desc ?? cur?.desc, 200), sponsor: { name: clean(m.sponsor ?? cur?.sponsor?.name, 40), url }, on: m.on === undefined ? (cur?.on ?? true) : !!m.on,
    club: m.club === undefined ? !!cur?.club : !!m.club, coins: (Array.isArray(m.coins) ? m.coins : cur?.coins ?? []).slice(0, 5).map((c) => Math.max(0, Math.min(100000, Math.round(Number(c)) || 0))).filter((c) => c > 0) };
}
export const leagueOpen = (l, now = Date.now()) => l.on && now >= l.start && now < l.end;
export function leagueRecord(house, u, games, won, now = Date.now()) {
  for (const l of house.leagues ?? []) {
    if (!leagueOpen(l, now) || !l.scores[u.id]) continue;
    if (l.game !== 'any' && !games.includes(l.game)) continue;
    l.scores[u.id].p += POINTS.play + (won ? POINTS.win : 0); l.scores[u.id].n = u.name;
  }
}
export function leaguesView(house, u, now = Date.now()) {
  return (house.leagues ?? []).filter((l) => l.on || false).map((l) => {
    const rows = Object.entries(l.scores).map(([id, s]) => ({ id, name: s.n, p: s.p })).sort((a, b) => b.p - a.p || a.name.localeCompare(b.name));
    const idx = rows.findIndex((r) => r.id === u.id);
    return { id: l.id, name: l.name, game: l.game, start: l.start, end: l.end, prizes: l.prizes, club: !!l.club, locked: !!l.club && !isClub(u, now), desc: l.desc, sponsor: l.sponsor, open: leagueOpen(l, now), ended: now >= l.end, players: rows.length, joined: idx >= 0,
      top: rows.slice(0, 10).map((r, i) => ({ pos: i + 1, name: r.name, p: r.p, me: r.id === u.id })), me: idx >= 0 ? { pos: idx + 1, p: rows[idx].p } : null };
  }).sort((a, b) => Number(b.open) - Number(a.open) || a.end - b.end);
}
export function leagueJoin(house, u, id, now = Date.now()) {
  const l = (house.leagues ?? []).find((x) => x.id === id);
  if (!l || !l.on) return { ok: false, error: 'E_BAD_CONFIG' };
  if (now >= l.end) return { ok: false, error: 'E_LEAGUE_ENDED' };
  if (l.club && !isClub(u, now)) return { ok: false, error: 'E_CLUB_ONLY' };
  l.scores[u.id] ??= { n: u.name, p: 0 };
  return { ok: true };
}
