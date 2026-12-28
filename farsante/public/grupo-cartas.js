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
  { id: 'n-infancia', jogo: 'nunca', nome: "Infância", emoji: '🧸', cor: 6, lema: "Antes de sermos gente crescida", palavras: `fiz xixi na cama e culpei outra coisa
tive um amigo imaginário
cortei o meu próprio cabelo
desenhei nas paredes de casa
fingi estar doente para não ir à escola
fiquei de castigo sem televisão
escondi legumes no guardanapo
chorei no primeiro dia de escola
fingi que dormia para não me levantar do carro
parti um vidro com uma bola
roubei bolachas antes do jantar
toquei a uma campainha e fugi
acreditei que os brinquedos ganhavam vida
perdi-me num supermercado
quis fugir de casa e voltei à hora do lanche
engoli uma pastilha e fiquei com medo
saltei em cima da cama até se partir alguma coisa
pus a culpa num irmão ou num primo
usei a roupa ou os sapatos dos meus pais
levei um brinquedo às escondidas para a escola
comi terra ou areia
tive medo de um monstro debaixo da cama
fiz uma cabana com cobertores na sala
menti aos meus pais sobre os trabalhos de casa
caí de bicicleta e fiquei com cicatriz
chamei a polícia ou os bombeiros a brincar
guardei um animal às escondidas
acreditei que o ralo da piscina me engolia
abri uma prenda antes do dia
tive vergonha que os meus pais me dessem um beijo à porta da escola`.split('\n') },
  { id: 'n-casa', jogo: 'nunca', nome: "Em Casa", emoji: '🏠', cor: 5, lema: "O que se passa entre quatro paredes", palavras: `deixei o forno ou o fogão ligado ao sair
fiquei fechado fora de casa
encolhi roupa na máquina
tingi a roupa toda por causa de uma peça
usei a mesma toalha mais tempo do que devia
escondi a desarrumação num armário antes de chegarem visitas
matei uma planta por falta de água
deixei a loiça de molho mais de um dia
fingi que não ouvi a campainha
comi diretamente do frigorífico com a porta aberta
acabei o papel higiénico e não repus
deixei comida estragar-se no fundo do frigorífico
montei um móvel e sobraram peças
entupi um cano
passei o dia inteiro de pijama
varri o lixo para debaixo do tapete
queimei água, ou quase
parti um comando ou escondi que o parti
dormi no sofá com a televisão a noite toda
pedi comida tendo o frigorífico cheio
tive medo de uma aranha e chamei alguém
usei a escova de dentes de outra pessoa sem querer
deixei a torneira aberta
pus uma coisa de metal no micro-ondas
fingi que já tinha arrumado o quarto
discuti por causa da temperatura
guardei uma caixa vazia porque podia dar jeito
liguei o alarme sem querer
andei à procura dos óculos com eles postos
deitei o lixo fora e foi junto uma coisa importante`.split('\n') },
  { id: 'n-comida', jogo: 'nunca', nome: "Comida", emoji: '🍕', cor: 1, lema: "Confissões à mesa", palavras: `comi uma pizza inteira sozinho
disse que estava delicioso quando não estava
comi do prato de outra pessoa sem ela ver
escondi um chocolate só para mim
pedi sobremesa mesmo cheio
jantei cereais
comi uma coisa fora do prazo
pus ananás na pizza e gostei
saí de um bufete a rebolar
fingi que cozinhei comida comprada feita
enganei-me e pus sal em vez de açúcar
comi à meia-noite com a luz apagada
provei comida no supermercado mais de uma vez
entornei uma bebida por cima de alguém
menti que já tinha comido
molhei batatas fritas no gelado
repeti três vezes num jantar de família
levei sobras de um casamento ou de uma festa
queimei a língua por não esperar
deixei de comer uma coisa por causa de um vídeo
fiz uma dieta que durou um dia
lambi o prato
comi a massa do bolo crua
roubei a última batata frita
engasguei-me a rir
pedi o mesmo prato dez vezes seguidas
tirei fotografia à comida antes de deixar alguém comer
bebi leite ou sumo pela embalagem
mandei um prato para trás no restaurante
comi picante demais só para me armar`.split('\n') },
  { id: 'n-amizade', jogo: 'nunca', nome: "Amizades", emoji: '🫶', cor: 4, lema: "Para quem se conhece bem", palavras: `esqueci-me de responder a um amigo durante uma semana
inventei uma desculpa para não sair
contei um segredo que não devia
emprestei uma coisa e nunca mais a vi
fiquei com uma coisa emprestada
ri de um amigo antes de o ajudar
dei a minha opinião sobre um penteado e menti
esqueci o nome de alguém que me conhecia bem
tive ciúmes de um amigo novo de um amigo
fiz uma surpresa que correu mal
disse que gostei de uma prenda e troquei-a
cheguei uma hora atrasado a um encontro
desmarquei planos porque preferia ficar em casa
falei mal de alguém e a pessoa ouviu
defendi um amigo sem saber se tinha razão
chorei à frente dos meus amigos
paguei a conta toda para não fazer contas
fiz-me de esquecido na hora de dividir a conta
tive uma alcunha que detestava
criei um grupo só para falar de outra pessoa
fiquei chateado e não disse porquê
pedi conselhos e fiz o contrário
apresentei dois amigos e arrependi-me
cantei os parabéns sem saber o nome do aniversariante
fui o último a saber de uma novidade
dormi em casa de um amigo sem avisar ninguém
combinei uma viagem que nunca aconteceu
fingi que conhecia uma banda para me enturmar
mandei uma captura de ecrã ao grupo errado
perdoei uma coisa que disse que nunca perdoava`.split('\n') },
  { id: 'p-diaadia', jogo: 'provavel', nome: "Dia a Dia", emoji: '☀️', cor: 1, lema: "As pequenas coisas", palavras: `adormecer e perder a paragem
sair de casa com os chinelos calçados
esquecer o telemóvel no frigorífico
chegar antes da hora
carregar no botão errado do elevador
falar sozinho no supermercado
ficar preso numa porta giratória
pôr o despertador dez vezes
responder a um áudio com outro áudio enorme
perder o autocarro por um segundo
beber o café frio porque se esqueceu dele
ter mil separadores abertos
vestir a camisola do avesso
dizer bom dia às três da tarde
apanhar chuva por não ver a previsão
deixar tudo para o último dia
ter a bateria sempre a um por cento
cumprimentar a pessoa errada
entrar numa divisão e não saber o que ia fazer
tropeçar num degrau que não existe
ter a mala cheia de papéis antigos
ler os termos e condições
fazer listas e perder as listas
arrumar a casa à uma da manhã
parar para fazer festas a todos os cães
estacionar em três manobras ou em trinta
responder «também» quando o empregado diz «bom apetite»
nunca encontrar o par das meias
acordar antes do despertador
salvar um dia com uma boa piada`.split('\n') },
  { id: 'p-dinheiro', jogo: 'provavel', nome: "Dinheiro", emoji: '💸', cor: 6, lema: "Quem gasta e quem poupa", palavras: `gastar tudo em saldos
guardar os talões todos
encontrar uma nota na rua
perder uma nota do bolso
comprar uma coisa que nunca vai usar
regatear numa loja de roupa
emprestar e esquecer-se de pedir de volta
pedir emprestado e esquecer-se de pagar
ter um mealheiro a sério
investir numa ideia maluca
ficar rico com uma coisa simples
pagar a conta de toda a gente
fazer contas até ao último cêntimo
assinar um serviço e nunca mais cancelar
comprar às três da manhã na internet
dizer que está sem dinheiro e aparecer com coisas novas
poupar um ano para uma viagem
gastar o subsídio num dia
ganhar uma rifa
cair numa promoção do tipo leve três pague dois sem precisar
vender tudo o que tem em casa na internet
ser o contabilista do grupo
esquecer o código do cartão
trocar de telemóvel todos os anos
usar o mesmo casaco há dez anos
comprar uma coisa cara para poupar
dar gorjeta a mais por vergonha
fazer um orçamento e cumpri-lo
querer dividir a conta ao pormenor
abrir uma loja estranha`.split('\n') },
  { id: 'p-casa', jogo: 'provavel', nome: "Em Casa", emoji: '🛋️', cor: 5, lema: "Quem é o desastre lá de casa?", palavras: `deixar o leite fora do frigorífico
passar o domingo inteiro no sofá
matar um cacto
chamar alguém por causa de uma aranha
montar um móvel sem ler as instruções
inundar a casa de banho
queimar arroz
ter a casa sempre impecável
guardar sacos dentro de sacos
ficar uma hora no duche
deixar as luzes todas acesas
esquecer a roupa na máquina dois dias
falar com as plantas
ter uma gaveta cheia de cabos
reclamar da loiça e não a lavar
mudar os móveis de sítio a meio da noite
perder o comando na própria mão
acordar os outros por fazer barulho
pintar uma parede e desistir a meio
ter um quarto que parece uma loja
decorar a casa um mês antes do Natal
pedir comida com o jantar feito
ficar fechado na varanda
saber onde está tudo
atacar o frigorífico de madrugada
aspirar uma meia
fingir que não está em casa
fazer obras que demoram três anos
dormir com cinco almofadas
ser o primeiro a tratar do que se avaria`.split('\n') },
  { id: 'p-comida', jogo: 'provavel', nome: "Comida", emoji: '🍔', cor: 0, lema: "Os gulosos do grupo", palavras: `comer a sobremesa de outra pessoa
ganhar um concurso de comer
pedir o prato mais estranho da ementa
demorar mais tempo a escolher
acabar primeiro de comer
sujar a camisola logo na primeira garfada
abrir um restaurante
incendiar a cozinha a fazer um ovo
dizer que não tem fome e comer do prato dos outros
levar marmita para todo o lado
experimentar insetos sem hesitar
só comer massa a vida toda
fazer o melhor churrasco
esquecer um jantar no forno
ser vegetariano durante um dia
levar comida para casa de um jantar
reclamar que está salgado
ter doces escondidos
comer pizza fria ao pequeno-almoço
inventar uma receita horrível
tirar os pickles do hambúrguer
pedir molho extra
sobreviver só com café
saber o melhor sítio para comer
chegar ao bufete e não parar
chorar com picante
pedir a conta e logo a seguir um café
misturar doce com salgado sem vergonha
cortar o bolo aos bocadinhos para parecer que comeu menos
convencer o grupo a ir sempre ao mesmo sítio`.split('\n') },
  { id: 'p-caos', jogo: 'provavel', nome: "Caos", emoji: '🌪️', cor: 2, lema: "Quando tudo corre mal", palavras: `ficar trancado na casa de banho de um restaurante
enviar uma mensagem sobre alguém à própria pessoa
perder um sapato a correr para o comboio
disparar o alarme de uma loja
cair numa piscina vestido
ficar sem gasolina
ir ao casamento na data errada
meter conversa com um manequim
entrar no carro de outra pessoa
partir uma coisa numa loja de porcelanas
ficar preso num baloiço de criança
levar com um pombo
rir-se num funeral sem conseguir parar
ser perseguido por um ganso
adormecer na praia e acordar às riscas
partilhar o ecrã numa reunião com a coisa errada aberta
confundir o dia do voo
ligar para a ex-pessoa sem querer
cair ao tentar impressionar alguém
ficar com um dedo preso numa garrafa
comprar um bilhete para a cidade errada
perder a voz no dia de cantar
ser confundido com um empregado
levar o guarda-chuva partido num temporal
salvar o dia sem saber como
pisar a única poça da rua
ficar famoso num vídeo a cair
fazer disparar o alarme do carro a meio da noite
abraçar um desconhecido pelas costas
sair de um problema a rir`.split('\n') },
];
