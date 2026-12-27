// Categorias pagas. Ficam fora de public/ para só chegarem a quem as comprou.
const c = (id, nome, palavras, perguntas) => ({
  id, nome,
  palavras: palavras.split(',').map((x) => { const [p, d] = x.split(':'); return { p: p.trim(), d: d.trim() }; }),
  perguntas,
});

export const PREMIUM = [
  c('musica', 'Música',
    'Guitarra:cordas,Bateria:baquetas,Piano:teclas,Microfone:voz,Concerto:palco,Fado:saudade,Vinil:agulha,Auscultadores:ouvidos,Maestro:batuta,Violino:arco,Rap:rimas,Festival:pulseira,Refrão:repetir,Saxofone:sopro,Coro:vozes,Rádio:sintonia,Acordeão:fole,Ópera:agudos,Flauta:buracos,Banda:ensaio',
    [['Que música cantas no duche?', 'Que música te irrita?'], ['A quantos concertos já foste?', 'A quantos casamentos já foste?'], ['Quanto pagarias por um bilhete para o teu artista favorito?', 'Quanto pagarias por uns ténis?'], ['Que artista levarias para jantar?', 'Que pessoa famosa não suportas?']]),
  c('viagens', 'Viagens',
    'Passaporte:carimbo,Mala:rodas,Avião:asas,Hotel:receção,Mapa:dobras,Comboio:carris,Cruzeiro:camarote,Lembrança:íman,Mochila:costas,Alfândega:controlo,Fotografia:recordar,Autocaravana:estrada,Guia:bandeira,Bilhete:porta,Protetor solar:pele,Fuso horário:sono,Hostel:beliche,Portagem:pagar,Farol:luz,Deserto:dunas',
    [['Quantos países já visitaste?', 'Quantas casas já tiveste?'], ['Que país queres mesmo conhecer?', 'Onde nunca irias sozinho?'], ['Quantos dias dura a viagem ideal?', 'Quantos dias aguentas sem tomar banho?'], ['O que nunca falta na tua mala?', 'O que te esqueces sempre em casa?']]),
  c('anos90', 'Anos 90',
    'Tamagotchi:cuidar,Walkman:cassete,Disquete:guardar,Pager:apitar,Game Boy:pilhas,Cassete de vídeo:rebobinar,Modem:barulho,Ioiô:fio,Tazos:batatas,Discman:saltar,Lista telefónica:páginas,Cabine telefónica:moedas,Calças à boca de sino:largas,Máquina descartável:rolo,Escudo:moeda,Pastilha elástica:balão,Skate:rodas,Telemóvel tijolo:antena,CD:riscos,Teletexto:comando',
    [['Que desenho animado vias em pequeno?', 'Que programa de televisão detestavas?'], ['Quanto era a tua semanada?', 'Quanto gastas por semana em café?'], ['Que brinquedo querias e nunca tiveste?', 'Que presente devolvias?'], ['Em que ano tiveste o primeiro telemóvel?', 'Em que ano começaste a trabalhar ou estudar?']]),
  c('tecnologia', 'Tecnologia',
    'Telemóvel:bolso,Portátil:tampa,Wi-Fi:palavra-passe,Drone:hélices,Robô:programado,Carregador:cabo,Impressora:tinta,Satélite:órbita,Videojogo:comando,Relógio inteligente:pulso,Rato:clique,Nuvem:ficheiros,Vírus:proteção,Câmara:lente,Televisão:ecrã,Impressora 3D:camadas,Aspirador robô:voltas,GPS:caminho,Bateria:percentagem,Coluna:volume',
    [['Quantas horas passas ao telemóvel por dia?', 'Quantas horas passas a ver televisão?'], ['Que aplicação abres primeiro de manhã?', 'Que aplicação apagarias?'], ['Quantas fotografias tens no telemóvel?', 'Quantos contactos tens guardados?'], ['Que aparelho não dispensas?', 'Que aparelho te dá mais problemas?']]),
  c('fantasia', 'Fantasia',
    'Dragão:escamas,Feiticeiro:varinha,Castelo:torres,Fada:asas,Unicórnio:corno,Sereia:cauda,Ogre:pântano,Poção:frasco,Vassoura:voar,Duende:ouro,Gigante:alto,Fantasma:lençol,Lobisomem:lua,Génio:desejos,Cavaleiro:armadura,Princesa:coroa,Fénix:cinzas,Tesouro:mapa,Bola de cristal:futuro,Tapete voador:franjas',
    [['Que superpoder escolhias?', 'Que talento gostavas de ter?'], ['Qual seria o teu animal de estimação mágico?', 'Que animal te mete medo?'], ['O que pedirias primeiro a um génio?', 'O que comprarias primeiro se fosses rico?'], ['Que vilão de um filme gostas mais?', 'Que personagem te irrita?']]),
  c('portugal', 'Portugal',
    'Galo de Barcelos:colorido,Azulejo:parede,Elétrico:carris,Caravela:velas,Cortiça:sobreiro,Sardinha:brasas,Vinho do Porto:cave,Ovos moles:hóstia,Guitarra portuguesa:cordas,Torre de Belém:rio,Calçada:pedras,Manjerico:quadra,Bifana:pão,Ponte 25 de Abril:vermelha,Serra da Estrela:neve,Alheira:fumeiro,Cravo:abril,Rancho folclórico:dança,Queijada:Sintra,Nazaré:ondas',
    [['Qual é a melhor cidade portuguesa para viver?', 'Qual é a cidade com pior trânsito?'], ['Que prato português dás a provar a um turista?', 'Que prato não consegues comer?'], ['Quantos cafés bebes por dia?', 'Quantas vezes vais à praia por mês?'], ['Que festa popular não perdes?', 'Que festa evitas?']]),
];
