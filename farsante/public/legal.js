// Os textos legais, usados dentro da aplicação e nas páginas públicas que as lojas pedem.
import LINGUAS_LEGAIS from './legal-linguas.js';

export const CONTACTO = 'geral@jogatana.com';
const PRIVACIDADE_TEXTO = [
  `<p>Para jogar precisas de uma conta. Guardamos o teu email, o nome de jogador, o boneco, a data de nascimento (para confirmar que tens 13 anos ou mais e só mostrar conteúdo para adultos a maiores de 18), a palavra-passe cifrada (nunca em texto), moedas, itens, compras, o número de jogos e vitórias, nível e conquistas, os anúncios e propostas de troca, o último dia e a última hora em que usaste a aplicação, as tuas escolhas de privacidade, a língua em que usas a aplicação, o teu progresso na Carrinha Cheia (nível e estrelas, que os teus amigos veem na classificação) e um registo dos jogos que abres e acabas, com o dia e a hora, para o administrador perceber o que se usa. Contamos também, sem nomes, quantas visitas, rondas e compras há por dia: o teu telemóvel guarda a data da última visita para não contar a mesma pessoa duas vezes, sem nos dizer quem é. Na tua conta fica também que mensagens da Jogatana leste e que ofertas recebeste. O administrador pode ver os dados das contas para dar apoio e travar abusos, e pode bloquear ou apagar contas.</p>`,
  `<p>Na Carrinha Cheia há uma classificação mundial e por país: quem joga vê o teu nome de jogador, o boneco e a moldura que tens em uso, o país, o nível e as estrelas. O país vem da língua do teu telemóvel (não usamos a localização) e podes mudá-lo. Há ainda uma classificação da semana, com os níveis que passaste desde segunda-feira. Podes deixar de aparecer no próprio ecrã da classificação. Do teu progresso na Carrinha Cheia guardamos na conta os níveis e as estrelas, quantas carrinhas encheste e em que níveis encravaste, para as tuas conquistas e para afinarmos os níveis difíceis demais.</p>`,
  `<p>Na Carrinha Cheia podes jogar com amigos. Numa corrida, quem entra na mesma sala vê o teu nome de jogador, o boneco, a moldura, o teu avanço e o teu tempo; a sala é apagada ao fim de pouco tempo sem uso. Numa ligação de desafio vão o nível, o tempo e o teu código de jogador: quem a abrir, mesmo sem conta, vê o teu nome, o boneco e a moldura.</p>`,
  `<p>No mercado e nas trocas, os outros jogadores veem o teu nome de jogador e o item. Os teus amigos na aplicação veem o teu nome, o boneco, o nível, se estás online e o teu inventário (estes dois podes desligar em «Privacidade e notificações»). Os teus amigos veem também em que jogo estás (também se pode desligar), e quando recusas um convite deles são avisados. Com «Aparecer na pesquisa» ligado (de origem só para maiores de 18), qualquer jogador com conta pode encontrar-te pelo nome e ver o nome, o boneco, a moldura e o nível. Quem joga na mesma sala que tu pode pedir-te amizade; só fica teu amigo quem tu aceitares ou quem entrar pela tua ligação (e tu pela ligação de quem te convidou). Nas salas com vários telemóveis, o nome, os desenhos, as respostas, o que escreves na conversa e os baralhos que criaste (se fores o anfitrião) passam pelo nosso servidor para os outros os verem, e desaparecem com a sala.</p>`,
  `<p>Podes denunciar e bloquear outras pessoas. Guardamos quem bloqueaste e as denúncias (quem denunciou, o motivo, a data e, nas salas, as últimas mensagens da pessoa denunciada) para o responsável as poder tratar. Um filtro esconde palavrões no que se escreve para os outros.</p>`,
  `<p>Quando a aplicação falha, guardamos o erro, o ecrã onde aconteceu e o tipo de telemóvel e navegador, sem o teu nome nem a tua conta, para o podermos corrigir.</p>`,
  `<p>Para voltares a uma sala de onde saíste sem querer, o teu telemóvel guarda o código dela durante 30 minutos.</p>`,
  `<p>Se enviares uma sugestão, guardamos o que escreveste, com o teu nome e email, até ser arquivada ou até apagares a conta. Só o responsável a lê.</p>`,
  `<p>Se ligares as notificações, guardamos o endereço que o teu telemóvel nos dá para as receber; passam, cifradas, pelo serviço de notificações do telemóvel (Google, Apple, Mozilla ou Microsoft). Desligam-se a qualquer momento.</p>`,
  `<p>O email serve para entrar, ativar a conta, recuperar a palavra-passe e enviar avisos sobre a conta e as compras; não enviamos publicidade. Não vendemos nem partilhamos estes dados. Os pagamentos são feitos na Stripe: nunca vemos o teu cartão.</p>`,
  `<p><b>Cookies e o que fica no teu aparelho.</b> Guardamos no teu aparelho o que é preciso para a Jogatana funcionar: a tua sessão, as preferências e a data da última visita, que serve só para contar visitantes, sem saber quem és. O nosso fornecedor de servidores pode usar um cookie de segurança contra robôs. Não usamos cookies de publicidade nem de seguimento. Podes apagar tudo nas definições do navegador; terás de voltar a entrar.</p>`,
  `<p>Os dados e o servidor estão no Supabase (União Europeia) e o site na Hostinger.</p>`,
  `<p>Guardamos estes dados enquanto a conta existir. Podes apagar a conta no teu perfil, a qualquer momento. Para não se perder nada numa avaria, fazemos cópias de segurança: uma conta apagada pode ficar nelas até 14 dias (mais nas cópias guardadas pelo responsável, que só servem para recuperar o serviço).</p>`,
  `<p>Tens direito a aceder, corrigir, apagar e receber os teus dados, e a opor-te ao seu uso: fala connosco pelo contacto acima. Podes também reclamar na <a href="https://www.cnpd.pt" target="_blank" rel="noopener">CNPD</a>.</p>`,
];
const REGRAS = [
  `<p><b>Regras da comunidade.</b> Cada pessoa usa a sua conta. Não há qualquer tolerância para insultos, assédio, ameaças, discursos de ódio, conteúdo sexual envolvendo menores ou outro conteúdo ofensivo, seja em nomes, na conversa, em desenhos, respostas ou baralhos criados.</p>`,
  `<p>Cada um é responsável pelo que escreve e desenha. Podes denunciar e bloquear qualquer pessoa; analisamos as denúncias em menos de 24 horas e podemos apagar o conteúdo, mudar o nome ou fechar a conta de quem não cumprir, sem direito a reembolso.</p>`,
  `<p>Para criar conta é preciso ter 13 anos ou mais.</p>`,
];
const VENDAS = [
  `<p>Os packs são conteúdo digital (aparência e categorias de palavras), com preço fixo em euros e IVA incluído. Não dão vantagem no jogo e não são convertíveis em dinheiro.</p>`,
  `<p>O Pack Tudo inclui o conteúdo que existe no jogo na data da compra. Não garante atualizações futuras: novos packs e expansões são vendidos à parte, e quem tem o Pack Tudo compra as expansões a metade do preço.</p>`,
  `<p>São entregues na tua conta logo após o pagamento. Ao comprar pedes essa entrega imediata e reconheces que perdes o direito de livre resolução de 14 dias. Se algo não chegar ou não funcionar, contacta o vendedor.</p>`,
  `<p>Menores de 18 anos só podem comprar com autorização de quem tem a sua guarda.</p>`,
];
const GERAIS = [
  `<p>As caixas e as moedas ganham-se a jogar. Não se compram, não se vendem e não valem dinheiro. No mercado e nas trocas só se usam moedas e itens saídos das caixas; é proibido vendê-los por dinheiro, e podemos fechar contas que o façam ou que usem contas falsas para acumular itens.</p><p>Na Loja, as moedas também podem ser trocadas por um baralho ou por uma ajuda da Carrinha Cheia. O que se troca por moedas não se vende, não se passa a outra conta e não é reembolsável.</p>`,
  `<p>Aplica-se a lei portuguesa. Podes reclamar no <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener">Livro de Reclamações eletrónico</a> ou recorrer a uma entidade de resolução de litígios de consumo (lista em <a href="https://www.consumidor.gov.pt" target="_blank" rel="noopener">consumidor.gov.pt</a>).</p>`,
];

// só entram quando os produtos físicos estão à venda para toda a gente
const FISICOS = [
  `<p><b>Produtos físicos.</b> O preço (com IVA) e os portes aparecem antes de pagar. Para já só enviamos para Portugal. Podes desistir da compra até 14 dias depois de receberes o produto: avisa-nos, devolve-o (os portes da devolução são teus) e reembolsamos. Os produtos têm a garantia legal de 3 anos.</p>`,
  `<p>Os códigos que vêm com os produtos usam-se uma só vez e não valem dinheiro.</p>`,
];
const MORADA = `<p>Se comprares um produto físico, a Stripe recolhe o teu nome e a morada para o podermos enviar. Guardamos na tua conta o produto, o valor, a data e o estado da encomenda.</p>`;

const quemE = (q) => String(q || `Jogatana · ${CONTACTO}`).replace(/[<>&]/g, '');
// sem língua, ou numa que não temos, sai o português
const textos = (lingua) => LINGUAS_LEGAIS[lingua] ?? { responsavelDados: 'Responsável pelos dados', responsavel: 'Responsável', vendedor: 'Vendedor', privacidade: PRIVACIDADE_TEXTO, morada: MORADA, regras: REGRAS, vendas: VENDAS, gerais: GERAIS, fisicos: FISICOS };
export const privacidade = (quem, fisicos = false, lingua = 'pt') => {
  const t = textos(lingua);
  return `<p><b>${t.responsavelDados}:</b> ${quemE(quem)}</p>${t.privacidade.join('')}${fisicos ? t.morada : ''}`;
};
// dentro das aplicações das lojas não se fala de compras
export const termos = (quem, semVendas = false, fisicos = false, lingua = 'pt') => {
  const t = textos(lingua);
  return `<p><b>${semVendas ? t.responsavel : t.vendedor}:</b> ${quemE(quem)}</p>${t.regras.join('')}${semVendas ? '' : t.vendas.join('')}${fisicos && !semVendas ? t.fisicos.join('') : ''}${t.gerais.join('')}`;
};
export const apagarConta = () => `<p>Podes apagar a tua conta da Jogatana e os dados dela a qualquer momento.</p>
<h2>Na aplicação ou no site</h2><ol><li>Entra na tua conta em <a href="/">jogatana.com</a> ou na aplicação.</li><li>Vai ao <b>Perfil</b>.</li><li>Toca em <b>Apagar a minha conta</b> e confirma com a palavra-passe.</li></ol>
<h2>Sem conseguir entrar</h2><p>Envia um email para <a href="mailto:${CONTACTO}?subject=Apagar%20a%20minha%20conta">${CONTACTO}</a> a partir do email da conta, com o assunto «Apagar a minha conta». Respondemos no prazo máximo de 30 dias.</p>
<h2>O que é apagado</h2><p>O email, o nome, o boneco, a data de nascimento, a palavra-passe, as moedas, os itens, o histórico de jogos, os amigos, os anúncios e as propostas. Não há volta atrás.</p>
<h2>O que pode ficar</h2><p>As cópias de segurança guardam a conta até 14 dias (mais nas cópias guardadas pelo responsável, só para recuperar o serviço). Os registos de pagamentos ficam na Stripe e na contabilidade pelo tempo que a lei obriga.</p>`;
