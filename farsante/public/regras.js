// «Como se joga» de cada jogo. Cada secção é [título, texto] ou [título, [pontos]].
export const REGRAS = {
  farsante: { nome: 'Farsante', seccoes: [
    ['O objetivo', 'Há um impostor entre vocês que não sabe a palavra secreta. Os outros têm de o descobrir; ele tem de disfarçar.'],
    ['Quem joga', '3 a 20 pessoas. Num só telemóvel (passam de mão em mão) ou cada um no seu, numa sala com código.'],
    ['Preparar', ['Escrevam os nomes ou criem uma sala.', 'Escolham o modo e uma ou mais categorias.', 'Escolham quantos impostores, o tempo, se há dicas e até quantos pontos se joga.']],
    ['Ver o segredo', 'Cada um desliza o ecrã para cima, vê o seu segredo sem mostrar a ninguém, e passa o telemóvel. Quase todos veem a mesma palavra; o impostor só fica a saber que é o impostor (e a dica, se estiver ligada).'],
    ['Modo Clássico', 'À vez, cada um diz uma palavra ou frase curta ligada ao segredo. Nem óbvia demais (o impostor aprende), nem vaga demais (vão desconfiar de ti).'],
    ['Longe uns dos outros', 'Na sala, escolham «Pistas escritas»: cada um escreve a sua pista à vez e discutem na conversa. Os modos Desenho e Perguntas já funcionam à distância.'],
    ['Modo Desenho', 'À vez, cada um acrescenta um traço ao mesmo desenho. O impostor tem de desenhar sem saber o quê.'],
    ['Modo Perguntas', 'Todos respondem a uma pergunta, mas o impostor recebe uma pergunta diferente, sem saber. Descubram quem respondeu a outra coisa.'],
    ['Dica difícil', 'Com as dicas ligadas, podem escolher «Difícil»: o impostor não vê a categoria e a dica é muito mais indireta.'],
    ['Votar', 'Quando o tempo acaba (ou quando quiserem), carreguem em «Votar»; o impostor ainda pode arriscar a palavra. Cada um vota em segredo, um de cada vez, incluindo o impostor, que já tem o voto marcado. No fim aparece quem votou em quem.'],
    ['Pontos', ['Votaste no impostor: 1 ponto.', 'Falhaste: 0 pontos.', 'Impostor que ninguém descobriu: 1 ponto.', 'Impostor descoberto tem uma última hipótese: se disser a palavra secreta, 1 ponto.', 'O impostor vota num ecrã igual ao dos outros, mas não vota em si próprio: com 2 impostores marca só 1 e, se for o único, não marca ninguém. O voto dele não dá pontos.', 'Com vários impostores, cada um que acertares vale 1 ponto.']],
    ['Arriscar antes', 'Durante a conversa, o impostor que ache que sabe a palavra pode arriscar. Se acertar, ganha 1 ponto; se falhar, todos os outros ganham 1 ponto. A ronda acaba aí.'],
    ['Reviravolta surpresa', 'Opcional. Algumas rondas são diferentes (todos impostores, nenhum, ou palavras diferentes) e ninguém ganha pontos.'],
    ['Quem ganha', 'O primeiro a chegar ao limite de pontos que escolheram. Sem limite, jogam até quererem e ganha quem tiver mais.'],
    ['Exemplo', 'A palavra é «Praia». A Ana diz «areia», o Rui diz «verão», o impostor arrisca «calor». Na votação, quem apontar para o impostor ganha 1 ponto.'],
  ] },
  testa: { nome: 'Na Testa', seccoes: [
    ['O objetivo', 'Adivinhar o máximo de palavras que tens na testa, só com a ajuda dos teus amigos.'],
    ['Quem joga', '2 ou mais pessoas, num só telemóvel. Sozinhos, à procura do recorde, ou em 2 a 4 equipas.'],
    ['À distância', 'Numa sala, quem adivinha não vê a palavra: os outros veem-na e dão pistas por chamada ou pela conversa. Acertas a escrever, ou alguém toca em «Acertou». Os baralhos que o anfitrião criou também aparecem.'],
    ['Preparar', ['Escolham um ou vários baralhos.', 'Escolham o tempo por ronda e as equipas.']],
    ['Como se joga', ['Quem adivinha põe o telemóvel deitado na testa, com o ecrã virado para os outros.', 'Os outros dão pistas, fazem mímica ou imitam, sem dizer a palavra nem partes dela.', 'Acertaste: inclina o ecrã para o teto.', 'Não sabes: inclina o ecrã para o chão para passar.', 'No computador, quem adivinha senta-se de costas para o ecrã e os outros usam as setas ⬆ e ⬇.', 'Volta à testa e aparece a palavra seguinte.']],
    ['Fim da ronda', 'Quando o tempo acaba, veem a lista. Se o telemóvel contou mal, toquem na palavra para corrigir.'],
    ['Quem ganha', 'Com equipas, ganha a que somar mais palavras certas. Sem equipas, tentem bater o recorde.'],
    ['Sem sensores?', 'Aparecem os botões «Passar» e «Acertou» no ecrã.'],
  ] },
  nunca: { nome: 'Eu Nunca', seccoes: [
    ['O objetivo', 'Ficar com vidas até ao fim. Quanto mais coisas já fizeste, mais depressa as perdes.'],
    ['Quem joga', '2 ou mais pessoas. Num só telemóvel ou cada um no seu, numa sala com código.'],
    ['À distância', 'Na sala, cada um carrega em «Já fiz» ou «Nunca» no seu telemóvel. Só se vê quem fez quando todos tiverem respondido. Os baralhos que o anfitrião criou também aparecem.'],
    ['Preparar', ['Escolham um ou vários baralhos e escrevam os nomes.', 'Escolham as vidas de cada um: 3, 5 ou 10.']],
    ['Como se joga', ['Alguém lê a frase em voz alta: «Eu nunca…».', 'Quem já fez aquilo toca no seu nome e perde uma vida.', 'Enganaste-te? Toca outra vez e a vida volta.', 'Toquem em «Próxima frase». Se a frase não serve, «Trocar frase».']],
    ['Quem ganha', 'O último com vidas, ou quem tiver mais quando terminarem. É o mais santo do grupo.'],
    ['Dica', 'Peçam as histórias, mas ninguém é obrigado a contar.'],
  ] },
  provavel: { nome: 'Quem É Mais Provável', seccoes: [
    ['O objetivo', 'O grupo decide quem é mais provável fazer cada coisa.'],
    ['Quem joga', '3 ou mais pessoas. Num só telemóvel ou cada um no seu, numa sala com código.'],
    ['À distância', 'Na sala, todos votam ao mesmo tempo, em segredo. Só se vê o total de votos, nunca quem votou em quem. Os baralhos que o anfitrião criou também aparecem.'],
    ['Preparar', ['Escolham um ou vários baralhos e escrevam os nomes.', 'Escolham quantas perguntas e como votam.']],
    ['Voto em segredo', 'Passam o telemóvel e cada um vota sem os outros verem.'],
    ['Voto ao mesmo tempo', 'Contam até três, apontam todos para uma pessoa e tocam em quem levou mais dedos.'],
    ['Depois de cada pergunta', 'Aparece o pódio com quem levou mais votos.'],
    ['No fim', 'Cada um recebe o seu prémio, conforme as perguntas que ganhou.'],
  ] },
  numero: { nome: 'Adivinha o Número', seccoes: [
    ['O objetivo', 'Descobrir o teu número antes do adversário.'],
    ['Quem joga', '2 pessoas. Num só telemóvel ou cada um no seu.'],
    ['À distância', 'Na sala, perguntas por escrito e o outro responde «Sim» ou «Não». Se houver mais gente, assiste e joga no duelo seguinte.'],
    ['Preparar', ['Escrevam os dois nomes.', 'Escolham até que número: 50, 100 ou 1000.', 'Cada um vê, à vez, o número do outro. O teu nunca o vês.']],
    ['Como se joga', ['À vez, fazes uma pergunta em voz alta: «É maior que 50?», «É par?», «Posso ter essa idade?».', 'O outro responde a verdade.', 'Depois passa a vez.']],
    ['Arriscar', 'Na tua vez, quando achares que sabes, escreve o número. Se errares, perdes a vez.'],
    ['Quem ganha', 'O primeiro a acertar no seu número.'],
  ] },
  stop: { nome: 'Stop', seccoes: [
    ['O objetivo', 'Fazer mais pontos, escrevendo palavras que começam pela letra sorteada.'],
    ['Quem joga', '2 a 20 pessoas, cada uma no seu telemóvel. Juntas ou em casas diferentes.'],
    ['Preparar', ['Um cria a sala e os outros entram com o código ou o QR.', 'O anfitrião escolhe as categorias (pelo menos 3, todas as que quiser), as rondas e o tempo máximo.', 'Pode criar categorias próprias (Cidade, Clube, Coisas que há no frigorífico…): ficam guardadas no telemóvel.', 'Também pode tirar as letras que não quer que saiam.']],
    ['Como se joga', ['Sai uma letra, igual para todos.', 'Cada um preenche as categorias com palavras que começam por essa letra.', 'Quem tiver tudo preenchido carrega em STOP!, e os outros ficam com 5 segundos para acabar.', 'Não há tempo limite, a não ser que o anfitrião escolha um. Sem tempo, o anfitrião também pode acabar a ronda.']],
    ['Validar', ['Vê-se uma categoria de cada vez.', 'Toca em 👎 numa resposta que não vale. Se a maioria dos outros recusar, fica com zero.']],
    ['Pontos', ['Resposta única: 10 pontos.', 'Resposta repetida: 5 pontos.', 'Plurais e letras dobradas contam como a mesma palavra.', 'Vazia, recusada ou com a letra errada: 0.']],
    ['Quem ganha', 'Quem tiver mais pontos no fim das rondas.'],
  ] },
};

export const corpoRegras = (id) => {
  const r = REGRAS[id];
  return `<h2>Como se joga</h2><p><b>${r.nome}</b></p>${r.seccoes.map(([t, x]) => `<section><h3>${t}</h3>${Array.isArray(x) ? `<ul>${x.map((l) => `<li>${l}</li>`).join('')}</ul>` : `<p>${x}</p>`}</section>`).join('')}`;
};
export const botaoAjuda = (id) => `<button class="icb ajuda" data-a="regras" data-v="${id}" aria-label="Como se joga">?</button>`;
export const botaoRegras = (id) => `<button class="btn fantasma" data-a="regras" data-v="${id}">❓ Como se joga?</button>`;
