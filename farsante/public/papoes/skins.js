// As skins dos Papões: as de moedas compram-se, as outras só vão sair das caixas.
export const SKINS = [
  { id: 'amarelo', nome: 'Amarelo', nota: 'Já é tua', preco: 0 },
  { id: 'melancia', nome: 'Melancia', nota: 'Fresquinha', preco: 300 },
  { id: 'bola', nome: 'Bola', nota: 'Golo!', preco: 500 },
  { id: 'jupiter', nome: 'Júpiter', nota: 'Planeta', preco: 800 },
  { id: 'arcoiris', nome: 'Arco-íris', nota: 'Todas as cores', preco: 1200 },
  { id: 'lava', nome: 'Lava', nota: '🟣 Rara', caixa: true },
  { id: 'galaxia', nome: 'Galáxia', nota: '🟡 Lendária', caixa: true },
  { id: 'discoteca', nome: 'Discoteca', nota: '🟣 Rara', caixa: true },
  { id: 'rei', nome: 'Rei', nota: '🟡 Lendário', caixa: true },
];
export const SKIN = Object.fromEntries(SKINS.map((s) => [s.id, s]));
