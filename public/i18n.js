// Idiomas: pt (Portugal), en, es. A chave 'help.*' e 'err.*' tambem sao traduzidas.
export const LANGS = { pt: 'Português', en: 'English', es: 'Español' };
const LOCALE = { pt: 'pt-PT', en: 'en-IE', es: 'es-ES' };

const D = {
pt: {
  'demo': '🧪 Protótipo com <b>saldo de demonstração em €</b> — sem dinheiro real nem pagamentos.',
  'demo.short': 'Demo · sem dinheiro real', 'hero.title': 'Torneios de cartas e bingo', 'hero.sub': 'Entra numa sala, joga até ao fim e o vencedor leva o prémio.',
  'trust.rng': 'Baralhagem verificável (prova no fim)', 'trust.fees': 'Comissão visível antes de entrares',
  'trust.exit': 'Sai antes de começar e recuperas a entrada', 'trust.demo': 'Saldo de demonstração · 18+',
  'sound.on': 'Som ligado', 'sound.off': 'Som desligado', 'bal.label': 'Saldo demo',
  'help.fair': 'Jogo justo', 'help.fair.t': 'As cartas e as bolas são baralhadas com um gerador aleatório criptográfico. O motor do jogo valida cada jogada: não é possível jogar cartas ilegais nem fora de vez. Os bots desta demonstração aparecem sempre identificados com 🤖.',
  'reconnecting': 'A reconectar…', 'connecting': 'A ligar…', 'loading': 'A carregar…',
  'nav.lobby': 'Salas', 'nav.help': 'Como funciona', 'nav.house': 'Casa (demo)',
  'topup': '+10 € (demo)', 'rename': 'mudar', 'rename.prompt': 'Como te queres chamar? (máx. 16 letras)',
  'game.sueca': 'Sueca', 'game.subedesce': 'Sobe e Desce', 'game.bingo': 'Bingo',
  'blurb.sueca': '4 jogadores, 2 duplas. A dupla vencedora (61+ pontos) divide o prémio.',
  'blurb.subedesce': '4 jogadores. Apostas as vazas que fazes: acertar dá pontos, falhar tira.',
  'blurb.bingo': '10 jogadores, 90 bolas. Prémio de Linha e de Bingo. Só sorte.',
  'live': '{n} mesa(s) a jogar agora',
  'entry': 'Entrada', 'prize': 'Prémio', 'entryFee': 'de entrada', 'pot': 'bolo {pot} − {rake}% casa',
  'join': 'Entrar', 'noFunds': 'Sem saldo', 'starting': 'A começar…', 'nobody': 'Sem jogadores',
  'wait.full': 'A sala está cheia. O jogo começa já!',
  'wait.open': 'À espera de jogadores… o jogo começa quando a sala estiver cheia.',
  'fillBots': '🤖 Encher com bots (demo)', 'leave': 'Sair e recuperar a entrada', 'free': 'livre',
  'trump': 'Trunfo', 'we': 'Nós ({a} + {b})', 'they': 'Eles', 'trickN': 'Vaza {n}/10', 'tricksWon': '{n} vazas', 'you': 'tu',
  'turn.of': 'A jogar: {name}', 'turn.sueca': '🔔 É a tua vez — joga uma carta', 'turn.play': '🔔 É a tua vez — joga uma carta',
  'turn.bid': '🔔 Quantas vazas vais fazer? Escolhe a tua aposta', 'trickTo': 'Vaza para <b>{name}</b> (+{pts})', 'trickToShort': 'Vaza para <b>{name}</b>',
  'roundEnd': 'Fim da ronda — a contar pontos…',
  'round': 'Ronda {n}/{total} · {size} carta(s)', 'dealer': 'Dador: {name}', 'betMade': 'Aposta <b>{b}</b> · feitas <b>{w}</b> · {s} pts',
  'betsTable': 'Apostas / vazas feitas', 'roundCol': 'Ronda', 'total': 'Total',
  'ball': 'Bola {n}/90', 'line': 'Linha', 'bingo': 'Bingo', 'lineWin': '🎯 LINHA: {names}', 'bingoWin': '🏆 BINGO: {names}',
  'autoMark': 'O teu cartão é marcado automaticamente. Boa sorte! 🍀',
  'res.win': 'Ganhaste! 🎉', 'res.tie': 'Empate — entrada devolvida', 'res.part': 'Prémio parcial', 'res.lose': 'Não foi desta',
  'res.detail': '(prémio {p} − entrada {e})', 'res.house': 'Comissão da casa neste jogo: {h}', 'res.back': 'Voltar às salas',
  'sum.draw': 'Empate 60-60. Entradas devolvidas.', 'sum.sueca': 'Dupla vencedora: {a} a {b} pontos.',
  'sum.sd': 'Pontuação final: {scores}.', 'sum.bingo': 'Bingo à bola {n}.',
  'house.title': 'Painel da casa (demo)', 'house.rooms': 'Jogos concluídos', 'house.rake': 'Comissão acumulada ({r}%)',
  'house.botIn': 'Entradas pagas por bots', 'house.botWon': 'Prémios ganhos por bots', 'house.refresh': 'Atualizar',
  'house.note': 'Nota: com bots a comissão é teórica (os bots não pagam com dinheiro). Em produção só contam as entradas de jogadores reais.',
  'err.E_CANT_PLAY': 'Não é possível jogar agora.', 'err.E_NOT_TURN': 'Não é a tua vez.', 'err.E_BAD_CARD': 'Carta inválida.',
  'err.E_FOLLOW_SUIT': 'Tens de assistir ao naipe.', 'err.E_BAD_BID': 'Aposta inválida.', 'err.E_BAD_ACTION': 'Ação inválida.',
  'err.E_NO_GAME': 'Sem jogo ativo.', 'err.E_ALREADY_IN_ROOM': 'Já estás numa sala. Sai primeiro.', 'err.E_ROOM_UNAVAILABLE': 'Sala indisponível.',
  'err.E_INSUFFICIENT': 'Saldo insuficiente.', 'err.E_NOT_IN_ROOM': 'Não estás em nenhuma sala.', 'err.E_ALREADY_STARTED': 'O jogo já começou.',
  'err.E_JOIN_FIRST': 'Entra primeiro numa sala aberta.', 'err.E_LEAVE_FIRST': 'Sai da sala primeiro.',
  'sec.custom': 'Torneios e salas de amigos', 'sec.custom.sub': 'Cria o teu torneio com vários jogos, define a entrada e os prémios, ou entra numa sala privada com código.', 'create.btn': 'Criar torneio', 'code.ph': 'CÓDIGO', 'code.go': 'Entrar', 'cm.empty': 'Ainda não há torneios abertos. Cria o primeiro!', 'cr.title': 'Criar torneio', 'cr.name': 'Nome (opcional)', 'cr.name.ph': 'Noite de amigos', 'cr.games': 'Jogos, por ordem', 'cr.games.hint': 'Toca para adicionar (máx. 4, podes repetir).', 'cr.empty': 'Escolhe pelo menos um jogo.', 'cr.fee': 'Entrada por jogador', 'cr.seats': 'Jogadores', 'cr.seats.cards': '4 jogadores (jogos de cartas)', 'cr.payout': 'Prémios (pela classificação final)', 'cr.rake': 'Comissão da casa', 'cr.private': 'Sala privada: só entra quem tiver o código', 'cr.summary': 'Bolo {pool} · comissão {rake} · prémios {prize}', 'cr.create': 'Criar e entrar', 'cr.cancel': 'Cancelar', 'cr.single': 'Com 1 jogo vale a regra desse jogo. Com 2 ou mais, somam-se pontos de torneio (100 por jogo) e o prémio reparte-se pela classificação.', 'payout.winner': 'Só o 1.º lugar', 'payout.top2': '1.º 70% · 2.º 30%', 'payout.podium': '1.º 60% · 2.º 30% · 3.º 10%', 'tour.name': 'Torneio', 'tour.stage': 'Jogo {n}/{m}', 'tour.inter': 'Fim do jogo {n}: {game}', 'tour.standings': 'Classificação', 'tour.next': 'A seguir: {game}…', 'tour.final': 'A calcular prémios…', 'pts': '{n} pts', 'by': 'por {name}', 'private': 'Privada', 'code.share': 'Código da sala', 'code.copy': 'Copiar', 'code.copied': 'Código copiado!', 'sum.tour': 'Pontos de torneio: {scores}.', 'err.E_BAD_CODE': 'Código inválido ou a sala já começou.', 'err.E_BAD_CONFIG': 'Configuração inválida.', 'bid.hint': 'Vaza = cada jogada em que todos põem uma carta; a mais forte ganha a vaza.', 'help.tour': 'Torneios e salas de amigos', 'help.tour.t': 'Quem cria o torneio escolhe os jogos (por ordem), a entrada, a comissão e como se reparte o prémio. Em cada jogo ganham-se pontos de torneio e no fim o prémio vai pela classificação. Salas privadas têm um código de 5 letras: só entra quem o tiver.',
  'help.money': 'Como funciona o dinheiro',
  'help.money.html': `<div class="kv"><div>Entrada</div><div>Cada jogador paga a entrada ao entrar. O valor fica retido até o jogo acabar.</div>
    <div>Bolo</div><div>Entrada × número de jogadores.</div>
    <div>Comissão</div><div>A casa fica com {r}% do bolo (a tua receita). Os restantes {rest}% são o prémio.</div>
    <div>Prémio</div><div>Vai para o vencedor (ou é dividido em caso de empate / dupla vencedora).</div>
    <div>Sala cheia</div><div>O jogo só começa quando todos os lugares estão ocupados. Quem sair antes recupera a entrada.</div></div>`,
  'help.sueca': 'Sueca', 'help.sueca.t': '4 jogadores, duplas opostas. Baralho de 40 cartas (Ás 11, 7 10, Rei 4, Valete 3, Dama 2). Tens de assistir ao naipe; a carta virada define o trunfo. A dupla com 61 ou mais pontos (de 120) ganha. 60-60 é empate e todos recuperam a entrada.',
  'help.sd': 'Sobe e Desce', 'help.sd.t': 'Vaza = cada jogada em que os 4 põem uma carta na mesa; a mais forte (ou o trunfo) ganha a vaza e leva as cartas. 4 jogadores, 7 rondas (1, 2, 3, 4, 3, 2, 1 cartas). Em cada ronda apostas quantas vazas vais fazer; o dador não pode fazer a soma das apostas igualar o número de cartas. Acertar: 10 + 2 por vaza. Falhar: −2 por cada vaza de diferença. Ganha quem tiver mais pontos no fim.',
  'help.bingo': 'Bingo', 'help.bingo.t': '10 jogadores, 90 bolas, cartão de 15 números. A primeira linha ganha 20% do prémio; o Bingo (cartão completo) ganha 80%. É só sorte.',
  'help.time': 'Tempo', 'help.time.t': 'Tens 20 segundos por jogada. Se não jogares, um bot joga por ti para o jogo não parar.',
  'help.real': 'Antes de usar euros reais', 'help.real.t': 'Este protótipo mostra euros mas o saldo é de demonstração. Para movimentar dinheiro real é preciso: licença/regulação do país, um processador de pagamentos que aceite este setor e verificação de idade (18+).',
  'nav.profile': 'Perfil', 'lvl': 'Nível {n}', 'xp.to': '{a} / {b} XP para o próximo nível', 'bonus.claim': 'Receber bónus diário de {v}', 'bonus.sub': 'Saldo de demonstração, de graça', 'bonus.title': 'Bónus diário (demo)', 'bonus.wait': 'Já recebeste. Volta daqui a ~{h} h.', 'rake.pill': 'Comissão {r}%', 'fair.commit.tip': 'Compromisso (hash) da baralhagem, publicado antes de o jogo começar', 'fair.title': 'Baralhagem verificável', 'fair.verify': 'Verificar baralhagem', 'fair.err': 'Não foi possível verificar neste dispositivo.', 'fair.hash': 'O segredo revelado corresponde ao compromisso publicado', 'fair.seen': 'É o mesmo compromisso que viste antes de o jogo começar', 'fair.deal': 'Jogo {n} ({game}): as cartas/bolas saíram exatamente do segredo', 'fair.ok': 'Baralhagem verificada: ninguém a alterou durante o jogo.', 'fair.bad': 'A verificação falhou.', 'last.btn': 'Última vaza', 'need.more': 'Faltam {n} vaza(s)', 'need.done': 'Já fizeste as vazas! Evita ganhar mais', 'need.over': 'Passaste-te nas vazas', 'res.again': 'Jogar outra vez', 'st.played': 'Jogos', 'st.won': 'Vitórias', 'st.rate': '% vitórias', 'st.net': 'Saldo líquido', 'ach.title': 'Conquistas', 'hist.title': 'Histórico (últimos jogos)', 'hist.empty': 'Ainda não jogaste nenhum jogo.', 'board.title': 'Ranking (XP)', 'rg.title': 'Jogo responsável', 'rg.t': 'Define um limite diário de entradas ou faz uma pausa. Baixar o limite vale logo; subir ou retirar só vale passadas 24 horas.', 'rg.note': 'Uma pausa não pode ser cancelada.', 'lim.label': 'Limite diário de entradas', 'lim.none': 'Sem limite', 'lim.pending': 'Mudança para {v} agendada, em vigor daqui a {h} h.', 'lim.spent': 'Gasto hoje em entradas: {a}', 'pause.label': 'Pausa voluntária', 'pause.active': 'Em pausa: ainda {h} h sem poderes entrar em salas.', 'pause.confirm': 'Não poderás entrar em salas durante este período e não dá para cancelar. Continuar?', 'days': 'dias', 'err.E_LIMIT': 'Atingiste o teu limite diário de entradas.', 'err.E_PAUSED': 'Estás em pausa voluntária.', 'err.E_BONUS_WAIT': 'O bónus ainda não está disponível.', 'err.E_NO_GAME': 'Ainda não jogaste nenhum jogo.', 'err.E_ROOM_UNAVAILABLE': 'Não há sala aberta igual neste momento.', 'ach.first_game': 'Estreia', 'ach.first_game.d': 'Joga o 1.º jogo', 'ach.first_win': 'Primeira vitória', 'ach.first_win.d': 'Ganha um jogo', 'ach.wins5': 'Cinco vitórias', 'ach.wins5.d': 'Ganha 5 jogos', 'ach.games10': 'Veterano', 'ach.games10.d': 'Joga 10 jogos', 'ach.all3': 'Completo', 'ach.all3.d': 'Joga Sueca, Sobe e Desce e Bingo', 'ach.tour_win': 'Campeão', 'ach.tour_win.d': 'Ganha um torneio de vários jogos', 'ach.big_win': 'Grande prémio', 'ach.big_win.d': 'Recebe 10 € ou mais num jogo', 'ach.streak3': 'Em chamas', 'ach.streak3.d': '3 vitórias seguidas',
},
en: {
  'demo': '🧪 Prototype with <b>demo balance in €</b> — no real money, no payments.',
  'demo.short': 'Demo · no real money', 'hero.title': 'Card & bingo tournaments', 'hero.sub': 'Join a room, play it out, and the winner takes the prize.',
  'trust.rng': 'Verifiable shuffle (proof at the end)', 'trust.fees': 'Fee shown before you join',
  'trust.exit': 'Leave before it starts and get your entry back', 'trust.demo': 'Demo balance · 18+',
  'sound.on': 'Sound on', 'sound.off': 'Sound off', 'bal.label': 'Demo balance',
  'help.fair': 'Fair play', 'help.fair.t': 'Cards and balls are shuffled with a cryptographic random generator. The game engine validates every move: illegal cards and out-of-turn plays are impossible. The bots in this demo are always labelled with 🤖.',
  'reconnecting': 'Reconnecting…', 'connecting': 'Connecting…', 'loading': 'Loading…',
  'nav.lobby': 'Rooms', 'nav.help': 'How it works', 'nav.house': 'House (demo)',
  'topup': '+€10 (demo)', 'rename': 'change', 'rename.prompt': 'What should we call you? (max 16 characters)',
  'game.sueca': 'Sueca', 'game.subedesce': 'Up & Down', 'game.bingo': 'Bingo',
  'blurb.sueca': '4 players, 2 teams. The winning team (61+ points) splits the prize.',
  'blurb.subedesce': '4 players. Bid how many tricks you will take: exact bids score, misses cost you.',
  'blurb.bingo': '10 players, 90 balls. Prizes for Line and Bingo. Pure luck.',
  'live': '{n} table(s) playing now',
  'entry': 'Entry', 'prize': 'Prize', 'entryFee': 'entry', 'pot': 'pot {pot} − {rake}% house',
  'join': 'Join', 'noFunds': 'No funds', 'starting': 'Starting…', 'nobody': 'No players',
  'wait.full': 'The room is full. The game starts now!',
  'wait.open': 'Waiting for players… the game starts when the room is full.',
  'fillBots': '🤖 Fill with bots (demo)', 'leave': 'Leave and get entry back', 'free': 'free',
  'trump': 'Trump', 'we': 'Us ({a} + {b})', 'they': 'Them', 'trickN': 'Trick {n}/10', 'tricksWon': '{n} tricks', 'you': 'you',
  'turn.of': 'Playing: {name}', 'turn.sueca': '🔔 Your turn — play a card', 'turn.play': '🔔 Your turn — play a card',
  'turn.bid': '🔔 How many tricks will you take? Place your bid', 'trickTo': 'Trick to <b>{name}</b> (+{pts})', 'trickToShort': 'Trick to <b>{name}</b>',
  'roundEnd': 'End of round — counting points…',
  'round': 'Round {n}/{total} · {size} card(s)', 'dealer': 'Dealer: {name}', 'betMade': 'Bid <b>{b}</b> · won <b>{w}</b> · {s} pts',
  'betsTable': 'Bids / tricks won', 'roundCol': 'Round', 'total': 'Total',
  'ball': 'Ball {n}/90', 'line': 'Line', 'bingo': 'Bingo', 'lineWin': '🎯 LINE: {names}', 'bingoWin': '🏆 BINGO: {names}',
  'autoMark': 'Your card is marked automatically. Good luck! 🍀',
  'res.win': 'You won! 🎉', 'res.tie': 'Draw — entry refunded', 'res.part': 'Partial prize', 'res.lose': 'Not this time',
  'res.detail': '(prize {p} − entry {e})', 'res.house': 'House fee for this game: {h}', 'res.back': 'Back to rooms',
  'sum.draw': 'Draw 60-60. Entries refunded.', 'sum.sueca': 'Winning team: {a} to {b} points.',
  'sum.sd': 'Final score: {scores}.', 'sum.bingo': 'Bingo on ball {n}.',
  'house.title': 'House dashboard (demo)', 'house.rooms': 'Games completed', 'house.rake': 'Accumulated fee ({r}%)',
  'house.botIn': 'Entries paid by bots', 'house.botWon': 'Prizes won by bots', 'house.refresh': 'Refresh',
  'house.note': 'Note: with bots the fee is theoretical (bots do not pay with money). In production only real players\' entries count.',
  'err.E_CANT_PLAY': 'You cannot play right now.', 'err.E_NOT_TURN': 'It is not your turn.', 'err.E_BAD_CARD': 'Invalid card.',
  'err.E_FOLLOW_SUIT': 'You must follow suit.', 'err.E_BAD_BID': 'Invalid bid.', 'err.E_BAD_ACTION': 'Invalid action.',
  'err.E_NO_GAME': 'No active game.', 'err.E_ALREADY_IN_ROOM': 'You are already in a room. Leave first.', 'err.E_ROOM_UNAVAILABLE': 'Room unavailable.',
  'err.E_INSUFFICIENT': 'Insufficient balance.', 'err.E_NOT_IN_ROOM': 'You are not in any room.', 'err.E_ALREADY_STARTED': 'The game has already started.',
  'err.E_JOIN_FIRST': 'Join an open room first.', 'err.E_LEAVE_FIRST': 'Leave the room first.',
  'sec.custom': 'Tournaments and friends rooms', 'sec.custom.sub': 'Build your own multi-game tournament, set the entry fee and prizes, or open a private room with an access code.', 'create.btn': 'Create tournament', 'code.ph': 'CODE', 'code.go': 'Join', 'cm.empty': 'No open tournaments yet. Create the first one!', 'cr.title': 'Create tournament', 'cr.name': 'Name (optional)', 'cr.name.ph': 'Friends night', 'cr.games': 'Games, in order', 'cr.games.hint': 'Tap to add (max 4, repeats allowed).', 'cr.empty': 'Pick at least one game.', 'cr.fee': 'Entry per player', 'cr.seats': 'Players', 'cr.seats.cards': '4 players (card games)', 'cr.payout': 'Prizes (by final ranking)', 'cr.rake': 'House fee', 'cr.private': 'Private room: only people with the code can join', 'cr.summary': 'Pot {pool} · fee {rake} · prizes {prize}', 'cr.create': 'Create and join', 'cr.cancel': 'Cancel', 'cr.single': 'With 1 game that game\'s own rule applies. With 2 or more, tournament points are added up (100 per game) and the prize is split by ranking.', 'payout.winner': '1st place only', 'payout.top2': '1st 70% · 2nd 30%', 'payout.podium': '1st 60% · 2nd 30% · 3rd 10%', 'tour.name': 'Tournament', 'tour.stage': 'Game {n}/{m}', 'tour.inter': 'End of game {n}: {game}', 'tour.standings': 'Standings', 'tour.next': 'Next: {game}…', 'tour.final': 'Working out prizes…', 'pts': '{n} pts', 'by': 'by {name}', 'private': 'Private', 'code.share': 'Room code', 'code.copy': 'Copy', 'code.copied': 'Code copied!', 'sum.tour': 'Tournament points: {scores}.', 'err.E_BAD_CODE': 'Invalid code, or the room has already started.', 'err.E_BAD_CONFIG': 'Invalid setup.', 'bid.hint': 'Trick = each round of play where everyone puts down one card; the strongest card wins the trick.', 'help.tour': 'Tournaments and friends rooms', 'help.tour.t': 'Whoever creates a tournament picks the games (in order), the entry fee, the house fee and how the prize is split. Each game earns tournament points and the prize is paid by final ranking. Private rooms have a 5-letter code: only people who have it can join.',
  'help.money': 'How the money works',
  'help.money.html': `<div class="kv"><div>Entry</div><div>Each player pays the entry fee when joining. It is held until the game ends.</div>
    <div>Pot</div><div>Entry × number of players.</div>
    <div>House fee</div><div>The house keeps {r}% of the pot (your revenue). The remaining {rest}% is the prize.</div>
    <div>Prize</div><div>Goes to the winner (split on a tie, or between the winning team).</div>
    <div>Full room</div><div>The game only starts when every seat is taken. Leave before it starts and you get your entry back.</div></div>`,
  'help.sueca': 'Sueca', 'help.sueca.t': '4 players, partners sit opposite. 40-card deck (Ace 11, 7 10, King 4, Jack 3, Queen 2). You must follow suit; the turned-up card sets the trump. The team with 61+ points (out of 120) wins. 60-60 is a draw and everyone gets their entry back.',
  'help.sd': 'Up & Down', 'help.sd.t': 'Trick = each round of play in which all 4 put a card on the table; the strongest card (or a trump) wins the trick and takes the cards. 4 players, 7 rounds (1, 2, 3, 4, 3, 2, 1 cards). Each round you bid how many tricks you will take; the dealer cannot make the bids add up to the number of cards. Exact bid: 10 + 2 per trick. Miss: −2 per trick of difference. Highest score at the end wins.',
  'help.bingo': 'Bingo', 'help.bingo.t': '10 players, 90 balls, 15-number card. The first line wins 20% of the prize; Bingo (full card) wins 80%. Pure luck.',
  'help.time': 'Time', 'help.time.t': 'You have 20 seconds per move. If you do not play, a bot plays for you so the game never stalls.',
  'help.real': 'Before using real euros', 'help.real.t': 'This prototype shows euros but the balance is a demo. Moving real money requires: a licence/regulatory approval for your country, a payment processor that accepts this sector, and age verification (18+).',
  'nav.profile': 'Profile', 'lvl': 'Level {n}', 'xp.to': '{a} / {b} XP to next level', 'bonus.claim': 'Claim daily bonus of {v}', 'bonus.sub': 'Free demo balance', 'bonus.title': 'Daily bonus (demo)', 'bonus.wait': 'Already claimed. Come back in ~{h} h.', 'rake.pill': 'Fee {r}%', 'fair.commit.tip': 'Commitment (hash) of the shuffle, published before the game starts', 'fair.title': 'Verifiable shuffle', 'fair.verify': 'Verify shuffle', 'fair.err': 'Could not verify on this device.', 'fair.hash': 'The revealed secret matches the published commitment', 'fair.seen': 'Same commitment you saw before the game started', 'fair.deal': 'Game {n} ({game}): cards/balls came exactly from the secret', 'fair.ok': 'Shuffle verified: nobody changed it during the game.', 'fair.bad': 'Verification failed.', 'last.btn': 'Last trick', 'need.more': '{n} trick(s) to go', 'need.done': 'You made your tricks! Avoid winning more', 'need.over': 'You went over your bid', 'res.again': 'Play again', 'st.played': 'Games', 'st.won': 'Wins', 'st.rate': 'Win rate', 'st.net': 'Net balance', 'ach.title': 'Achievements', 'hist.title': 'History (latest games)', 'hist.empty': 'You have not played any game yet.', 'board.title': 'Leaderboard (XP)', 'rg.title': 'Responsible play', 'rg.t': 'Set a daily limit on entry fees or take a break. Lowering the limit is immediate; raising or removing it only takes effect after 24 hours.', 'rg.note': 'A break cannot be cancelled.', 'lim.label': 'Daily entry limit', 'lim.none': 'No limit', 'lim.pending': 'Change to {v} scheduled, effective in {h} h.', 'lim.spent': 'Spent on entries today: {a}', 'pause.label': 'Voluntary break', 'pause.active': 'On a break: {h} h left before you can join rooms.', 'pause.confirm': 'You will not be able to join rooms during this period and it cannot be cancelled. Continue?', 'days': 'days', 'err.E_LIMIT': 'You have reached your daily entry limit.', 'err.E_PAUSED': 'You are on a voluntary break.', 'err.E_BONUS_WAIT': 'The bonus is not available yet.', 'err.E_NO_GAME': 'You have not played any game yet.', 'err.E_ROOM_UNAVAILABLE': 'No identical open room right now.', 'ach.first_game': 'Debut', 'ach.first_game.d': 'Play your 1st game', 'ach.first_win': 'First win', 'ach.first_win.d': 'Win a game', 'ach.wins5': 'Five wins', 'ach.wins5.d': 'Win 5 games', 'ach.games10': 'Veteran', 'ach.games10.d': 'Play 10 games', 'ach.all3': 'All-rounder', 'ach.all3.d': 'Play Sueca, Up and Down and Bingo', 'ach.tour_win': 'Champion', 'ach.tour_win.d': 'Win a multi-game tournament', 'ach.big_win': 'Big prize', 'ach.big_win.d': 'Collect €10 or more in one game', 'ach.streak3': 'On fire', 'ach.streak3.d': '3 wins in a row',
},
es: {
  'demo': '🧪 Prototipo con <b>saldo de demostración en €</b> — sin dinero real ni pagos.',
  'demo.short': 'Demo · sin dinero real', 'hero.title': 'Torneos de cartas y bingo', 'hero.sub': 'Entra en una sala, juega hasta el final y el ganador se lleva el premio.',
  'trust.rng': 'Barajado verificable (prueba al final)', 'trust.fees': 'Comisión visible antes de entrar',
  'trust.exit': 'Sal antes de empezar y recuperas la entrada', 'trust.demo': 'Saldo de demostración · 18+',
  'sound.on': 'Sonido activado', 'sound.off': 'Sonido desactivado', 'bal.label': 'Saldo demo',
  'help.fair': 'Juego limpio', 'help.fair.t': 'Las cartas y las bolas se barajan con un generador aleatorio criptográfico. El motor del juego valida cada jugada: es imposible jugar cartas ilegales o fuera de turno. Los bots de esta demostración siempre aparecen identificados con 🤖.',
  'reconnecting': 'Reconectando…', 'connecting': 'Conectando…', 'loading': 'Cargando…',
  'nav.lobby': 'Salas', 'nav.help': 'Cómo funciona', 'nav.house': 'Casa (demo)',
  'topup': '+10 € (demo)', 'rename': 'cambiar', 'rename.prompt': '¿Cómo quieres llamarte? (máx. 16 caracteres)',
  'game.sueca': 'Sueca', 'game.subedesce': 'Sube y Baja', 'game.bingo': 'Bingo',
  'blurb.sueca': '4 jugadores, 2 parejas. La pareja ganadora (61+ puntos) se reparte el premio.',
  'blurb.subedesce': '4 jugadores. Apuestas cuántas bazas harás: acertar suma, fallar resta.',
  'blurb.bingo': '10 jugadores, 90 bolas. Premio de Línea y de Bingo. Solo suerte.',
  'live': '{n} mesa(s) jugando ahora',
  'entry': 'Entrada', 'prize': 'Premio', 'entryFee': 'de entrada', 'pot': 'bote {pot} − {rake}% casa',
  'join': 'Entrar', 'noFunds': 'Sin saldo', 'starting': 'Empezando…', 'nobody': 'Sin jugadores',
  'wait.full': '¡La sala está llena. La partida empieza ya!',
  'wait.open': 'Esperando jugadores… la partida empieza cuando la sala esté llena.',
  'fillBots': '🤖 Llenar con bots (demo)', 'leave': 'Salir y recuperar la entrada', 'free': 'libre',
  'trump': 'Triunfo', 'we': 'Nosotros ({a} + {b})', 'they': 'Ellos', 'trickN': 'Baza {n}/10', 'tricksWon': '{n} bazas', 'you': 'tú',
  'turn.of': 'Juega: {name}', 'turn.sueca': '🔔 Es tu turno — juega una carta', 'turn.play': '🔔 Es tu turno — juega una carta',
  'turn.bid': '🔔 ¿Cuántas bazas harás? Elige tu apuesta', 'trickTo': 'Baza para <b>{name}</b> (+{pts})', 'trickToShort': 'Baza para <b>{name}</b>',
  'roundEnd': 'Fin de la ronda — contando puntos…',
  'round': 'Ronda {n}/{total} · {size} carta(s)', 'dealer': 'Repartidor: {name}', 'betMade': 'Apuesta <b>{b}</b> · hechas <b>{w}</b> · {s} pts',
  'betsTable': 'Apuestas / bazas hechas', 'roundCol': 'Ronda', 'total': 'Total',
  'ball': 'Bola {n}/90', 'line': 'Línea', 'bingo': 'Bingo', 'lineWin': '🎯 LÍNEA: {names}', 'bingoWin': '🏆 BINGO: {names}',
  'autoMark': 'Tu cartón se marca automáticamente. ¡Suerte! 🍀',
  'res.win': '¡Has ganado! 🎉', 'res.tie': 'Empate — entrada devuelta', 'res.part': 'Premio parcial', 'res.lose': 'Esta vez no',
  'res.detail': '(premio {p} − entrada {e})', 'res.house': 'Comisión de la casa en esta partida: {h}', 'res.back': 'Volver a las salas',
  'sum.draw': 'Empate 60-60. Entradas devueltas.', 'sum.sueca': 'Pareja ganadora: {a} a {b} puntos.',
  'sum.sd': 'Puntuación final: {scores}.', 'sum.bingo': 'Bingo en la bola {n}.',
  'house.title': 'Panel de la casa (demo)', 'house.rooms': 'Partidas completadas', 'house.rake': 'Comisión acumulada ({r}%)',
  'house.botIn': 'Entradas pagadas por bots', 'house.botWon': 'Premios ganados por bots', 'house.refresh': 'Actualizar',
  'house.note': 'Nota: con bots la comisión es teórica (los bots no pagan con dinero). En producción solo cuentan las entradas de jugadores reales.',
  'err.E_CANT_PLAY': 'No puedes jugar ahora.', 'err.E_NOT_TURN': 'No es tu turno.', 'err.E_BAD_CARD': 'Carta no válida.',
  'err.E_FOLLOW_SUIT': 'Tienes que servir al palo.', 'err.E_BAD_BID': 'Apuesta no válida.', 'err.E_BAD_ACTION': 'Acción no válida.',
  'err.E_NO_GAME': 'No hay partida activa.', 'err.E_ALREADY_IN_ROOM': 'Ya estás en una sala. Sal primero.', 'err.E_ROOM_UNAVAILABLE': 'Sala no disponible.',
  'err.E_INSUFFICIENT': 'Saldo insuficiente.', 'err.E_NOT_IN_ROOM': 'No estás en ninguna sala.', 'err.E_ALREADY_STARTED': 'La partida ya ha empezado.',
  'err.E_JOIN_FIRST': 'Entra primero en una sala abierta.', 'err.E_LEAVE_FIRST': 'Sal primero de la sala.',
  'sec.custom': 'Torneos y salas de amigos', 'sec.custom.sub': 'Crea tu torneo con varios juegos, fija la entrada y los premios, o abre una sala privada con código.', 'create.btn': 'Crear torneo', 'code.ph': 'CÓDIGO', 'code.go': 'Entrar', 'cm.empty': 'Aún no hay torneos abiertos. ¡Crea el primero!', 'cr.title': 'Crear torneo', 'cr.name': 'Nombre (opcional)', 'cr.name.ph': 'Noche de amigos', 'cr.games': 'Juegos, en orden', 'cr.games.hint': 'Toca para añadir (máx. 4, se pueden repetir).', 'cr.empty': 'Elige al menos un juego.', 'cr.fee': 'Entrada por jugador', 'cr.seats': 'Jugadores', 'cr.seats.cards': '4 jugadores (juegos de cartas)', 'cr.payout': 'Premios (según la clasificación final)', 'cr.rake': 'Comisión de la casa', 'cr.private': 'Sala privada: solo entra quien tenga el código', 'cr.summary': 'Bote {pool} · comisión {rake} · premios {prize}', 'cr.create': 'Crear y entrar', 'cr.cancel': 'Cancelar', 'cr.single': 'Con 1 juego vale la regla de ese juego. Con 2 o más se suman puntos de torneo (100 por juego) y el premio se reparte por clasificación.', 'payout.winner': 'Solo el 1.º puesto', 'payout.top2': '1.º 70% · 2.º 30%', 'payout.podium': '1.º 60% · 2.º 30% · 3.º 10%', 'tour.name': 'Torneo', 'tour.stage': 'Juego {n}/{m}', 'tour.inter': 'Fin del juego {n}: {game}', 'tour.standings': 'Clasificación', 'tour.next': 'Siguiente: {game}…', 'tour.final': 'Calculando premios…', 'pts': '{n} pts', 'by': 'por {name}', 'private': 'Privada', 'code.share': 'Código de la sala', 'code.copy': 'Copiar', 'code.copied': '¡Código copiado!', 'sum.tour': 'Puntos de torneo: {scores}.', 'err.E_BAD_CODE': 'Código no válido o la sala ya empezó.', 'err.E_BAD_CONFIG': 'Configuración no válida.', 'bid.hint': 'Baza = cada jugada en la que todos ponen una carta; la más fuerte gana la baza.', 'help.tour': 'Torneos y salas de amigos', 'help.tour.t': 'Quien crea el torneo elige los juegos (en orden), la entrada, la comisión y cómo se reparte el premio. Cada juego da puntos de torneo y al final el premio se paga por clasificación. Las salas privadas tienen un código de 5 letras: solo entra quien lo tenga.',
  'help.money': 'Cómo funciona el dinero',
  'help.money.html': `<div class="kv"><div>Entrada</div><div>Cada jugador paga la entrada al entrar. Queda retenida hasta que acabe la partida.</div>
    <div>Bote</div><div>Entrada × número de jugadores.</div>
    <div>Comisión</div><div>La casa se queda con el {r}% del bote (tu ingreso). El {rest}% restante es el premio.</div>
    <div>Premio</div><div>Va al ganador (o se reparte en caso de empate / pareja ganadora).</div>
    <div>Sala llena</div><div>La partida solo empieza cuando todos los asientos están ocupados. Quien salga antes recupera la entrada.</div></div>`,
  'help.sueca': 'Sueca', 'help.sueca.t': '4 jugadores, parejas enfrentadas. Baraja de 40 cartas (As 11, 7 10, Rey 4, Sota 3, Caballo 2). Hay que servir al palo; la carta vuelta marca el triunfo. La pareja con 61 o más puntos (de 120) gana. 60-60 es empate y todos recuperan la entrada.',
  'help.sd': 'Sube y Baja', 'help.sd.t': 'Baza = cada jugada en la que los 4 ponen una carta en la mesa; la más fuerte (o el triunfo) gana la baza y se lleva las cartas. 4 jugadores, 7 rondas (1, 2, 3, 4, 3, 2, 1 cartas). En cada ronda apuestas cuántas bazas harás; el repartidor no puede hacer que la suma de apuestas iguale el número de cartas. Acertar: 10 + 2 por baza. Fallar: −2 por cada baza de diferencia. Gana quien tenga más puntos al final.',
  'help.bingo': 'Bingo', 'help.bingo.t': '10 jugadores, 90 bolas, cartón de 15 números. La primera línea gana el 20% del premio; el Bingo (cartón completo) gana el 80%. Solo suerte.',
  'help.time': 'Tiempo', 'help.time.t': 'Tienes 20 segundos por jugada. Si no juegas, un bot juega por ti para que la partida no se pare.',
  'help.real': 'Antes de usar euros reales', 'help.real.t': 'Este prototipo muestra euros pero el saldo es de demostración. Para mover dinero real hace falta: licencia/regulación del país, un procesador de pagos que acepte este sector y verificación de edad (18+).',
  'nav.profile': 'Perfil', 'lvl': 'Nivel {n}', 'xp.to': '{a} / {b} XP para el siguiente nivel', 'bonus.claim': 'Recibir bono diario de {v}', 'bonus.sub': 'Saldo de demostración gratis', 'bonus.title': 'Bono diario (demo)', 'bonus.wait': 'Ya lo recibiste. Vuelve en ~{h} h.', 'rake.pill': 'Comisión {r}%', 'fair.commit.tip': 'Compromiso (hash) del barajado, publicado antes de empezar la partida', 'fair.title': 'Barajado verificable', 'fair.verify': 'Verificar barajado', 'fair.err': 'No se pudo verificar en este dispositivo.', 'fair.hash': 'El secreto revelado coincide con el compromiso publicado', 'fair.seen': 'Es el mismo compromiso que viste antes de empezar', 'fair.deal': 'Juego {n} ({game}): las cartas/bolas salieron exactamente del secreto', 'fair.ok': 'Barajado verificado: nadie lo cambió durante la partida.', 'fair.bad': 'La verificación falló.', 'last.btn': 'Última baza', 'need.more': 'Faltan {n} baza(s)', 'need.done': '¡Hiciste tus bazas! Evita ganar más', 'need.over': 'Te pasaste de bazas', 'res.again': 'Jugar otra vez', 'st.played': 'Partidas', 'st.won': 'Victorias', 'st.rate': '% victorias', 'st.net': 'Saldo neto', 'ach.title': 'Logros', 'hist.title': 'Historial (últimas partidas)', 'hist.empty': 'Aún no has jugado ninguna partida.', 'board.title': 'Ranking (XP)', 'rg.title': 'Juego responsable', 'rg.t': 'Fija un límite diario de entradas o haz una pausa. Bajar el límite es inmediato; subirlo o quitarlo solo vale pasadas 24 horas.', 'rg.note': 'Una pausa no se puede cancelar.', 'lim.label': 'Límite diario de entradas', 'lim.none': 'Sin límite', 'lim.pending': 'Cambio a {v} programado, en vigor dentro de {h} h.', 'lim.spent': 'Gastado hoy en entradas: {a}', 'pause.label': 'Pausa voluntaria', 'pause.active': 'En pausa: faltan {h} h para poder entrar en salas.', 'pause.confirm': 'No podrás entrar en salas durante este periodo y no se puede cancelar. ¿Continuar?', 'days': 'días', 'err.E_LIMIT': 'Has alcanzado tu límite diario de entradas.', 'err.E_PAUSED': 'Estás en pausa voluntaria.', 'err.E_BONUS_WAIT': 'El bono aún no está disponible.', 'err.E_NO_GAME': 'Aún no has jugado ninguna partida.', 'err.E_ROOM_UNAVAILABLE': 'No hay ahora una sala abierta igual.', 'ach.first_game': 'Debut', 'ach.first_game.d': 'Juega tu 1.ª partida', 'ach.first_win': 'Primera victoria', 'ach.first_win.d': 'Gana una partida', 'ach.wins5': 'Cinco victorias', 'ach.wins5.d': 'Gana 5 partidas', 'ach.games10': 'Veterano', 'ach.games10.d': 'Juega 10 partidas', 'ach.all3': 'Completo', 'ach.all3.d': 'Juega Sueca, Sube y Baja y Bingo', 'ach.tour_win': 'Campeón', 'ach.tour_win.d': 'Gana un torneo de varios juegos', 'ach.big_win': 'Gran premio', 'ach.big_win.d': 'Cobra 10 € o más en una partida', 'ach.streak3': 'En racha', 'ach.streak3.d': '3 victorias seguidas',
},
};

export const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
};

let lang = storage.get('arena_lang');
if (!D[lang]) lang = (navigator.language || 'pt').slice(0, 2).toLowerCase();
if (!D[lang]) lang = 'pt';
document.documentElement.lang = lang;

export const getLang = () => lang;
export function setLang(l) { if (D[l]) { lang = l; storage.set('arena_lang', l); document.documentElement.lang = l; } }
export function t(key, params = {}) {
  const s = D[lang][key] ?? D.pt[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
}
export function eur(cents) {
  return new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}
export const num = (n) => Number(n).toLocaleString(LOCALE[lang]);
