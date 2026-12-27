// Palavras e perguntas. Cada palavra tem uma dica vaga para o impostor: "palavra:dica".
// Perguntas: [pergunta do grupo, pergunta do impostor]. Podes editar e acrescentar à vontade.
const c = (id, nome, palavras, perguntas) => ({
  id, nome,
  palavras: palavras.split(',').map((x) => { const [p, d] = x.split(':'); return { p: p.trim(), d: d.trim() }; }),
  perguntas,
});

export const CATEGORIAS = [
  c('festa', 'Festa',
    'Balão:ar,Bolo de aniversário:velas,DJ:música,Karaoke:microfone,Confetes:chão,Bola de espelhos:brilho,Champanhe:brinde,Convite:data,Máscara:rosto,Fogo de artifício:céu,Pinhata:pau,Pista de dança:pés,Velas:sopro,Presente:laço,Discoteca:noite,Brinde:copos,Serpentinas:papel,Despedida de solteiro:noivos,Passagem de ano:meia-noite,Santos Populares:sardinhas',
    [['Quantas horas costuma durar uma boa festa?', 'Quantas horas dormes por noite?'], ['Que música nunca pode faltar numa festa?', 'Que música te faz mudar de estação?'], ['Quanto gastarias num presente de aniversário?', 'Quanto gastarias num jantar fora?'], ['A que horas chegas normalmente a uma festa?', 'A que horas te costumas deitar?']]),
  c('lugares', 'Lugares',
    'Praia:areia,Hospital:batas,Aeroporto:malas,Escola:recreio,Museu:silêncio,Supermercado:carrinho,Cinema:pipocas,Biblioteca:estantes,Farmácia:receita,Estádio:bancadas,Restaurante:ementa,Igreja:sino,Prisão:grades,Circo:tenda,Zoológico:jaulas,Ginásio:pesos,Padaria:forno,Banco:cofre,Parque de campismo:tenda,Metro:túnel',
    [['Para onde irias de férias amanhã?', 'Que cidade nunca quererias visitar?'], ['Quanto tempo aguentas num centro comercial?', 'Quanto tempo aguentas na praia?'], ['Que sítio da tua terra mostrarias a um turista?', 'Que sítio da tua terra evitas?'], ['Qual é o teu sítio favorito da casa?', 'Onde costumas perder as chaves?']]),
  c('comida', 'Comida',
    'Pizza:fatia,Sushi:pauzinhos,Francesinha:molho,Gelado:frio,Banana:casca,Pastel de nata:canela,Hambúrguer:pão,Sopa:colher,Chocolate:cacau,Ovo estrelado:gema,Arroz de pato:forno,Melancia:pevides,Queijo:leite,Azeitona:caroço,Pipocas:milho,Caracóis:casa,Iogurte:copo,Lasanha:camadas,Café:chávena,Ananás:coroa',
    [['O que comias todos os dias sem te fartar?', 'O que te obrigavam a comer em criança?'], ['Quantos cafés bebes por dia?', 'Quantas peças de fruta comes por dia?'], ['Qual é o teu prato de domingo?', 'Qual é o teu jantar de recurso?'], ['Que ingrediente vai bem na pizza?', 'Que ingrediente nunca falta no teu frigorífico?']]),
  c('passatempos', 'Passatempos',
    'Pesca:paciência,Xadrez:rei,Fotografia:luz,Jardinagem:terra,Ballet:pontas,Surf:ondas,Tricô:agulhas,Caminhada:trilho,Videojogos:comando,Pintura:tela,Cozinhar:avental,Ciclismo:pedais,Colecionar selos:cartas,Puzzle:peças,Acampar:fogueira,Yoga:tapete,Dança:ritmo,Leitura:páginas,Escalada:corda,Coro:vozes',
    [['Quantas horas por semana dás ao teu passatempo?', 'Quantas horas por semana vês televisão?'], ['Que passatempo querias experimentar?', 'Que passatempo achas aborrecido?'], ['Quanto custa começar um bom passatempo?', 'Quanto gastaste na última compra por impulso?'], ['O que fazes num domingo de chuva?', 'O que fazes quando não consegues dormir?']]),
  c('familia', 'Família',
    'Avó:colo,Casamento:aliança,Bebé:fralda,Sogra:almoço,Irmão mais velho:mandar,Primo:verão,Batizado:água,Álbum de fotografias:memórias,Animal de estimação:pelo,Mesada:moedas,Jantar de domingo:mesa,Padrinho:folar,Gémeos:iguais,Berço:dormir,Herança:testamento,Mudança:caixas,Castigo:quarto,Férias em família:carro,Comando da televisão:sofá,Máquina de lavar:meias',
    [['Quem manda mais na tua casa?', 'Quem cozinha melhor na tua família?'], ['Quantos primos tens?', 'Quantos vizinhos conheces pelo nome?'], ['A que horas se janta em tua casa?', 'A que horas acordas ao domingo?'], ['Que frase a tua mãe mais repetia?', 'Que frase o teu professor mais repetia?']]),
  c('educacao', 'Educação',
    'Quadro:giz,Mochila:costas,Teste:nervos,Professor:sumário,Recreio:campainha,Universidade:traje,Calculadora:teclas,Borracha:erros,Autocarro escolar:amarelo,Cantina:tabuleiro,Diploma:canudo,Trabalho de grupo:um faz tudo,Copianço:cábula,Visita de estudo:lanche,Matemática:contas,Ditado:ortografia,Estojo:fecho,Exame:época,Caderno:linhas,Diretor:gabinete',
    [['Qual era a tua melhor nota?', 'Qual era o teu número da sorte?'], ['Que disciplina acabavas da escola?', 'Que disciplina acrescentavas à escola?'], ['Quantas horas estudavas para um teste?', 'Quantas horas passas ao telemóvel?'], ['Que idade tinhas na melhor fase da escola?', 'Com que idade começaste a sair à noite?']]),
  c('futebol', 'Futebol',
    'Penálti:onze metros,Guarda-redes:luvas,Árbitro:apito,Fora de jogo:linha,Cartão vermelho:rua,Canto:bandeirola,Baliza:redes,Claque:cânticos,Treinador:banco,Taça:erguer,Chuteiras:pitons,Golo:festejo,Livre:barreira,Mundial:quatro anos,VAR:ecrã,Dérbi:rivais,Capitão:braçadeira,Aquecimento:coletes,Transferência:milhões,Matraquilhos:café',
    [['Quantos golos tem um bom jogo?', 'Quantos cafés bebes num dia mau?'], ['Quem é o melhor jogador de sempre?', 'Quem é o desportista mais simpático?'], ['Que posição jogarias?', 'Que emprego num estádio gostarias de ter?'], ['Quanto pagarias por um bilhete de final?', 'Quanto pagarias por um concerto?']]),
  c('natureza', 'Natureza',
    'Cogumelo:chapéu,Vulcão:lava,Arco-íris:cores,Cascata:queda,Floresta:sombra,Trovoada:clarão,Deserto:camelo,Girassol:sol,Rio:margens,Montanha:cume,Abelha:mel,Coruja:noite,Golfinho:saltos,Cacto:picos,Maré:lua,Neve:flocos,Gruta:eco,Borboleta:casulo,Tubarão:barbatana,Carvalho:bolota',
    [['Que animal gostavas de ser?', 'Que animal te mete medo?'], ['Que temperatura é perfeita?', 'Que idade gostavas de ter para sempre?'], ['Qual é a tua estação do ano?', 'Que estação do ano te estraga o humor?'], ['Quanto tempo sobrevivias numa floresta?', 'Quanto tempo aguentas sem telemóvel?']]),
  c('personagens', 'Personagens',
    'Dragão:fogo,Princesa:torre,Pinóquio:nariz,Super-Homem:capa,Bruxa:vassoura,Vampiro:alho,Sereia:cauda,Pirata:papagaio,Robin dos Bosques:arco,Capuchinho Vermelho:cesto,Frankenstein:parafusos,Fada:varinha,Zorro:letra,Sherlock Holmes:lupa,Múmia:ligaduras,Gigante:feijoeiro,Cavaleiro:armadura,Lobisomem:lua,Génio:lâmpada,Ninja:sombra',
    [['Que superpoder querias ter?', 'Que defeito gostavas de eliminar?'], ['Que vilão é o teu favorito?', 'Que herói achas sobrevalorizado?'], ['Quantos desejos pedias ao génio?', 'Quantas vidas achas que tem um gato?'], ['Que personagem eras em criança no Carnaval?', 'Que personagem te assustava em criança?']]),
  c('profissoes', 'Profissões',
    'Bombeiro:mangueira,Médico:estetoscópio,Padeiro:madrugada,Piloto:nuvens,Cabeleireiro:tesoura,Polícia:multa,Agricultor:trator,Carteiro:campainha,Mecânico:óleo,Astronauta:gravidade,Dentista:broca,Advogado:tribunal,Jardineiro:tesoura grande,Pescador:barco,Carpinteiro:serrim,Juiz:martelo,Veterinário:patas,Eletricista:fios,Palhaço:nariz,Arquiteto:planta',
    [['Qual era o teu emprego de sonho em criança?', 'Que emprego nunca aceitarias?'], ['Quanto devia ganhar um bombeiro?', 'Quanto gastas por mês no supermercado?'], ['A que horas começa um bom dia de trabalho?', 'A que horas te dá a fome?'], ['Que profissão dava mais jeito ter na família?', 'Que profissão vai desaparecer primeiro?']]),
  c('animais', 'Animais',
    'Elefante:tromba,Girafa:pescoço,Gato:bigodes,Cão:trela,Pinguim:gelo,Leão:juba,Cavalo:sela,Macaco:banana,Canguru:bolsa,Tartaruga:carapaça,Papagaio:repetir,Polvo:tinta,Crocodilo:pântano,Vaca:leite,Galinha:ovos,Morcego:gruta,Camelo:bossas,Ouriço:picos,Zebra:riscas,Caranguejo:pinças',
    [['Que animal terias em casa?', 'Que animal nunca deixavas entrar em casa?'], ['Quantos animais de estimação já tiveste?', 'Quantos telemóveis já tiveste?'], ['Que animal é o mais engraçado?', 'Que animal é o mais preguiçoso?'], ['Que animal se parece contigo de manhã?', 'Que animal se parece contigo à sexta à noite?']]),
  c('cinema', 'Cinema',
    'Óscar:estatueta,Passadeira vermelha:vestidos,Pipocas:balde,Realizador:ação,Duplo:perigo,Vilão:plano,Banda sonora:música,Legendas:ler,Trailer:antevisão,Sessão da meia-noite:sono,Efeitos especiais:computador,Maquilhagem:pincéis,Bilheteira:fila,Sequela:outra vez,Guião:falas,Câmara:lente,Estreia:primeira,Desenho animado:vozes,Filme de terror:gritos,Final feliz:beijo',
    [['Que filme verias outra vez hoje?', 'Que filme não acabaste de ver?'], ['Quantas vezes por ano vais ao cinema?', 'Quantas vezes por ano vais ao dentista?'], ['Que ator fazia de ti?', 'Que ator achas exagerado?'], ['Qual foi o último filme que viste?', 'Qual foi o último filme que recomendaste?']]),
];

// Modo difícil: dicas mais indiretas, pela mesma ordem das palavras de cada categoria.
const DIFICEIS = {
  festa: 'leveza,contagem,cabeça,coragem,limpeza,teto,pressão,compromisso,identidade,cães,pontaria,centro,romance,talão,volume,cruzar,arremesso,último,balanço,bairro',
  lugares: 'horizonte,espera,despedida,horário,vigilante,lista,intervalo,multa,balcão,portões,reserva,eco,rotina,aplausos,famílias,mensalidade,madrugada,senha,vizinhos,pressa',
  comida: 'partilhar,precisão,peso,pressa,lanche,turistas,altura,constipação,consolo,ponto,domingo,piquenique,cura,entrada,escuro,julho,validade,travessa,conversa,digestão',
  passatempos: 'silêncio,antecipar,memória,estações,disciplina,equilíbrio,contagem,domingo,horas,manchas,cheiro,subida,lupa,mesa,mosquitos,descalço,contar,óculos,confiança,respiração',
  familia: 'histórias,lugares,noites,cerimónia,exemplo,cumplicidade,convidados,sótão,despesa,responsabilidade,hábito,Páscoa,confusão,balanço,silêncio,cansaço,reflexão,trânsito,disputa,sábado',
  educacao: 'frente,peso,silêncio,paciência,joelhos,independência,atalho,arrependimento,manhã,fila,moldura,boleia,discrição,autorização,medo,lentidão,organização,calor,capa,chamada',
  futebol: 'pressão,solidão,polémica,passo,balneário,quina,fundo,domingo,conferência,vitrine,número,abraço,distância,bandeiras,espera,vizinhos,moeda,antes,contrato,pulso',
  natureza: 'outono,ilha,depois,ruído,fresco,susto,extremos,óleo,percurso,paciência,alergia,celeiro,sorriso,resistência,calendário,silêncio,humidade,fragilidade,medo,sombra',
  personagens: 'gruta,espera,consciência,identidade,noite,convite,escolha,código,impostos,atalho,rejeição,meia-noite,justiça,pormenor,pano,vista,honra,calendário,três,silêncio',
  profissoes: 'calor,privacidade,cedo,fuso,conversa,rádio,época,rotina,orçamento,treino,semestre,prazo,estações,previsão,medida,silêncio,consulta,quadro,sapatos,luz',
  animais: 'circo,tensão,caixa,carteiro,fraque,preguiça,potência,curiosidade,murro,idade,companhia,disfarce,paciência,sino,quintal,fruta,travessia,jardim,manada,rocha',
  cinema: 'discurso,flashes,partilha,decisão,anonimato,motivo,ambiente,atenção,expectativa,táxi,orçamento,cadeira,espera,lucro,ensaio,ângulo,convite,infância,almofada,alívio',
};
for (const x of CATEGORIAS) DIFICEIS[x.id].split(',').forEach((dd, i) => (x.palavras[i].dd = dd));
