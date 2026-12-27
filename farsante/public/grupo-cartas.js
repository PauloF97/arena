// Baralhos grátis do Eu Nunca (completam «Eu nunca…») e do Quem É Mais Provável (completam «Quem é mais provável…»).
export const CARTAS = [
  { id: 'n-leve', jogo: 'nunca', nome: "Leve", emoji: '🙂', cor: 1, lema: "Para começar sem vergonha", palavras: `adormeci no cinema
menti sobre a minha idade
fingi que não vi alguém para não cumprimentar
comi comida que caiu ao chão
cantei no banho como se estivesse num concerto
enviei uma mensagem à pessoa errada
ri num momento em que não podia
fingi que estava a ouvir e não percebi nada
usei a desculpa do trânsito sem ser verdade
repeti roupa dois dias seguidos
falei sozinho no meio da rua
tropecei e fingi que foi de propósito
esqueci o aniversário de um amigo
chorei a ver um desenho animado
comi a sobremesa antes do almoço
fiquei acordado a noite toda só a ver séries
acenei a alguém que afinal não me estava a cumprimentar
empurrei uma porta que dizia «puxe»
ofereci uma prenda que me tinham dado a mim
disse «estou a chegar» ainda em casa
parti alguma coisa e não contei
chamei a alguém o nome errado
pus sal no café sem querer
deixei queimar o jantar
ressonei e neguei
saí de casa com a roupa do avesso
fiz de conta que tinha lido o livro
escondi comida para não partilhar
dancei sozinho à frente do espelho
tive medo do escuro já em adulto`.split('\n') },
  { id: 'n-viagens', jogo: 'nunca', nome: "Viagens", emoji: '✈️', cor: 0, lema: "Férias, aeroportos e peripécias", palavras: `perdi um voo
me enganei no comboio
dormi num aeroporto
perdi a mala numa viagem
acampei debaixo de chuva
me perdi numa cidade sem bateria no telemóvel
trouxe toalhas ou champôs de um hotel
apanhei um escaldão no primeiro dia de férias
enjoei num barco
andei à boleia
visitei um país sem saber dizer uma palavra da língua
paguei uma fortuna por uma água num sítio turístico
esqueci o passaporte ou o cartão de cidadão em casa
fui de férias sem marcar onde dormir
comi uma coisa sem saber o que era
entrei na casa de banho errada por não perceber o sinal
tirei mais de cem fotografias ao mesmo pôr do sol
fiquei preso num elevador de hotel
levei roupa a mais e usei só metade
discuti por causa do GPS
fingi que percebia o que um empregado estrangeiro dizia
fiz uma viagem sozinho
mergulhei no mar de noite
andei de avião com medo do princípio ao fim
cantei no carro a viagem inteira`.split('\n') },
  { id: 'n-telemovel', jogo: 'nunca', nome: "Telemóvel", emoji: '📱', cor: 3, lema: "Confissões digitais", palavras: `deixei cair o telemóvel na sanita
espreitei o perfil de um ex
apaguei uma mensagem antes de a pessoa ler
deixei alguém em «visto» de propósito
fingi que não tinha rede
publiquei uma foto com filtro a mais
pus «gosto» sem querer numa foto muito antiga
enviei um áudio de mais de três minutos
tive uma conta falsa numa rede social
tirei vinte selfies para escolher uma
saí de um grupo sem dizer nada
silenciei o grupo da família
li a conversa de outra pessoa por cima do ombro
adormeci e o telemóvel caiu-me na cara
pesquisei o meu próprio nome na internet
fiz uma captura de ecrã e mandei à própria pessoa
atendi a fingir que estava numa reunião
usei o telemóvel na casa de banho mais de meia hora
gastei dinheiro num jogo sem querer admitir
andei à procura do telemóvel com o telemóvel na mão
ignorei uma chamada e mandei logo mensagem
contei um segredo que vi numa história
acordei com o alarme e pus «adiar» cinco vezes
fui contra alguma coisa a olhar para o ecrã
respondi a uma mensagem só na minha cabeça`.split('\n') },
  { id: 'p-amigos', jogo: 'provavel', nome: "Amigos", emoji: '🤝', cor: 4, lema: "O clássico do grupo", palavras: `chegar atrasado a tudo
ficar rico
aparecer na televisão
adormecer numa festa
perder as chaves
casar primeiro
ter dez gatos
sobreviver a um apocalipse
ser o primeiro a cair num filme de terror
chorar num casamento
esquecer-se da carteira na hora de pagar
rir numa situação séria
mudar de país
comer a última fatia sem perguntar
ficar famoso por uma coisa ridícula
discutir com um empregado
organizar o próximo jantar
desmarcar em cima da hora
falar com desconhecidos na fila
ganhar um concurso de dança
perder-se com o GPS ligado
ter razão numa discussão
contar o final de um filme
responder a uma mensagem três dias depois
dar os melhores conselhos
gastar o ordenado num só dia
adotar todos os animais da rua
partir o telemóvel
inventar uma desculpa em dois segundos
cantar mais alto no carro`.split('\n') },
  { id: 'p-futuro', jogo: 'provavel', nome: "Futuro", emoji: '🔮', cor: 7, lema: "Daqui a dez anos…", palavras: `abrir um negócio
ser presidente de alguma coisa
viver numa quinta
dar a volta ao mundo
escrever um livro
ter uma família enorme
ganhar a lotaria e não contar a ninguém
ir ao espaço
tornar-se influenciador
ser o avô ou a avó mais divertido
continuar a morar com os pais
aparecer nas notícias
inventar uma coisa útil
mudar de profissão cinco vezes
ter uma casa na praia
ficar igualzinho como é hoje
correr uma maratona
tornar-se chef
ficar milionário e emprestar dinheiro a todos
viver sem telemóvel
abrir um bar
entrar num reality show
virar atleta a sério
reformar-se antes dos quarenta
ainda estar neste grupo de amigos`.split('\n') },
];
