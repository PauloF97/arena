// Textos legais (PT). Rascunho generico: so contem o que o servico faz de facto.
// Identifica o prestador (nome, NIF, localidade e telefone, por indicacao do proprietario). Faltam licencas, se vierem a ser necessarias.
export const LEGAL = {
  termos: { title: 'Termos e Condições', html: `
<p class="dim">Última atualização: dezembro de 2026</p>
<h3>Quem presta o serviço</h3>
<p>Paulo Ferreira · NIF 253538165 · Braga, Portugal · Telefone <a href="tel:+351911567979">+351 911 567 979</a>.</p>
<h3>1. O que é a Arena</h3>
<p>A Arena é um serviço online de torneios de Sueca, Sobe e Desce e Bingo. Neste momento funciona em <b>modo de demonstração</b>: todos os valores de jogo são <b>fichas virtuais</b>, sem valor monetário real.</p>
<h3>2. Saldo de demonstração</h3>
<p>As fichas (saldo de demonstração) são atribuídas gratuitamente (saldo inicial, reposições e bónus diário). Não pode ser comprado, vendido, transferido, trocado por dinheiro, produtos ou serviços, nem levantado. Pode ser reposto, alterado ou apagado a qualquer momento.</p>
<p>A utilização de dinheiro real só será possível depois de cumpridos todos os requisitos legais aplicáveis em Portugal, incluindo a licença da entidade reguladora (SRIJ). Até lá, nada neste serviço implica pagamentos reais.</p>
<h3>3. Quem pode usar</h3>
<p>Só podem criar conta e jogar pessoas com <b>18 anos ou mais</b>. Ao criar a conta declaras que tens essa idade.</p>
<h3>4. Conta</h3>
<p>Para jogar tens de criar uma conta com nome de jogador, email e palavra-passe. És responsável por manter a palavra-passe em segredo e por tudo o que for feito na tua conta. Cada pessoa deve ter apenas uma conta. O email não é verificado e, de momento, não existe recuperação automática de palavra-passe.</p>
<h3>5. Salas e torneios</h3>
<ul>
<li>Cada sala tem uma <b>entrada</b>, um número de lugares e uma <b>comissão</b>, sempre visíveis antes de entrares.</li>
<li>Todas as entradas juntam-se num bolo. A Arena retém apenas a comissão indicada na sala; o restante é distribuído pelo(s) vencedor(es) segundo as regras da sala.</li>
<li>O jogo só começa quando <b>todos os lugares estão ocupados por jogadores reais</b>. Não são usados bots em salas com prémio.</li>
<li>Antes de o jogo começar podes sair e a entrada é-te devolvida na totalidade. Depois de começar não é possível sair.</li>
<li>Se estiveres ausente, o servidor joga por ti de forma automática para não bloquear os restantes jogadores.</li>
<li>Se o serviço for interrompido antes do fim de um jogo, as entradas das salas por terminar são devolvidas.</li>
<li>Nos torneios criados por utilizadores, quem cria define os jogos, a entrada, a comissão (0, 5, 10 ou 15%) e a distribuição de prémios; essas condições ficam visíveis a quem entra.</li>
</ul>
<h3>6. Treino com bots</h3>
<p>Em qualquer momento podes jogar contra bots (identificados com 🤖). O treino não tem entrada nem prémio, não mexe no saldo e não conta para estatísticas, níveis, conquistas ou histórico.</p>
<h3>7. Baralhagem verificável</h3>
<p>Antes de cada jogo é mostrada uma impressão digital (SHA-256) da semente da baralhagem; no fim a semente é revelada e podes verificar, no teu dispositivo, que as cartas ou bolas não foram alteradas durante o jogo.</p>
<h3>8. Comportamento</h3>
<p>É proibido usar programas automáticos, explorar falhas, combinar jogadas com outros jogadores, ter várias contas ou tentar aceder a contas de terceiros. A Arena pode limitar ou encerrar contas que o façam.</p>
<h3>9. Disponibilidade</h3>
<p>O serviço está em fase de demonstração e é fornecido «como está». Pode ter interrupções, erros ou ser alterado ou descontinuado. Na medida permitida por lei, a Arena não responde por perdas resultantes de falhas de serviço.</p>
<h3>10. Jogo responsável</h3>
<p>Disponibilizamos limite diário e pausas voluntárias no teu perfil. Lê a página de <a href="#/jogo-responsavel">Jogo Responsável</a>.</p>
<h3>11. Alterações a estes termos</h3>
<p>Estes termos podem ser atualizados. A data da última atualização está no topo desta página.</p>
<h3>12. Lei aplicável e reclamações</h3>
<p>Aplica-se a lei portuguesa. Os consumidores podem apresentar reclamações no <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener noreferrer">Livro de Reclamações eletrónico</a>.</p>` },

  privacidade: { title: 'Política de Privacidade', html: `
<p class="dim">Última atualização: dezembro de 2026</p>
<p>Esta política explica que dados pessoais tratamos, porquê e que direitos tens, ao abrigo do Regulamento Geral sobre a Proteção de Dados (RGPD).</p>
<h3>Responsável pelo tratamento</h3>
<p>Paulo Ferreira · NIF 253538165 · Braga, Portugal · Telefone <a href="tel:+351911567979">+351 911 567 979</a>.</p>
<h3>1. Dados que tratamos</h3>
<ul>
<li><b>Conta:</b> email, palavra-passe (guardada apenas sob a forma de «hash» com scrypt; nunca em texto simples) e nome de jogador.</li>
<li><b>Consentimento:</b> data e hora em que confirmaste ter 18 anos ou mais e aceitaste os Termos e a Política de Privacidade.</li>
<li><b>Jogo:</b> saldo de demonstração, estatísticas, nível, conquistas, últimos 20 jogos (com a prova da baralhagem), limite diário e pausas definidas por ti.</li>
<li><b>Social:</b> lista de amigos e pedidos, bloqueios, mensagens privadas entre amigos (últimas 40 por conversa), equipas e o respetivo chat (últimas 60 mensagens). O teu nome, nível e estado online (ligado/desligado e o que estás a jogar) podem ser vistos por amigos e por quem te encontre na pesquisa por nome; podes desativar a pesquisa em Perfil → Privacidade. O inventário pode ser <i>público</i>, <i>só para amigos</i> ou <i>privado</i>, à tua escolha. As mensagens são filtradas (sem ligações, contactos ou linguagem ofensiva) e podem ser denunciadas; o utilizador pode bloquear quem o incomode.</li>
<li><b>Técnicos:</b> o endereço IP é usado na memória do servidor para limitar ligações e tentativas de início de sessão repetidas; não é guardado na base de dados. O prestador de alojamento pode manter registos técnicos de acesso.</li>
<li><b>No teu dispositivo:</b> guardamos no armazenamento local do navegador o código de sessão, o nome de jogador, o idioma e a preferência de som (ver <a href="#/cookies">Cookies</a>).</li>
</ul>
<h3>2. Para que usamos e com que fundamento</h3>
<ul>
<li>Criar e gerir a tua conta e permitir-te jogar — execução do contrato (Termos).</li>
<li>Segurança, prevenção de abusos e batota — interesse legítimo.</li>
<li>Confirmar a maioridade e a aceitação dos termos — cumprimento de obrigações e prova do consentimento.</li>
</ul>
<p>Não usamos os teus dados para publicidade, não os vendemos e não fazemos definição de perfis nem decisões automatizadas com efeitos sobre ti.</p>
<h3>3. Com quem partilhamos</h3>
<p>Usamos prestadores de serviços que tratam dados em nosso nome: <b>Render</b> (alojamento do serviço, servidores em Frankfurt, Alemanha) e <b>Supabase</b> (base de dados, servidores na Irlanda). Estas empresas têm sede fora da União Europeia; eventuais transferências ficam sujeitas às garantias previstas no RGPD. Não partilhamos dados com mais ninguém, exceto quando a lei o exigir.</p>
<p>O teu nome de jogador é visível para os outros jogadores nas salas onde estiveres.</p>
<h3>4. Quanto tempo guardamos</h3>
<p>Enquanto a conta existir. Se a apagares ou pedires a eliminação, apagamos os dados da conta, salvo o que a lei obrigue a conservar.</p>
<h3>5. Os teus direitos</h3>
<p>Tens direito de acesso, retificação, apagamento, limitação, portabilidade e oposição, e podes retirar o consentimento a qualquer momento, sem prejuízo do tratamento já feito. Para exercer estes direitos usa o contacto do operador do serviço. Tens ainda o direito de apresentar reclamação à autoridade de controlo: a <a href="https://www.cnpd.pt" target="_blank" rel="noopener noreferrer">Comissão Nacional de Proteção de Dados (CNPD)</a>.</p>
<h3>6. Segurança</h3>
<p>As ligações são cifradas (HTTPS), as palavras-passe são guardadas com «hash», o acesso à base de dados é restrito ao servidor e há limites a tentativas repetidas de início de sessão. Nenhum sistema é totalmente seguro.</p>
<h3>7. Menores</h3>
<p>O serviço é só para maiores de 18 anos. Se souberes de uma conta de menor, pede a sua eliminação.</p>` },

  cookies: { title: 'Política de Cookies', html: `
<p class="dim">Última atualização: dezembro de 2026</p>
<p>A Arena <b>não usa cookies</b> e não usa ferramentas de análise, publicidade ou rastreio, nem carrega letras, scripts ou imagens de serviços de terceiros.</p>
<p>Usa apenas o armazenamento local do teu navegador (<i>localStorage</i>), estritamente necessário para o serviço funcionar e por isso dispensado de consentimento:</p>
<ul>
<li><b>arena_token</b> — mantém a tua sessão iniciada neste dispositivo.</li>
<li><b>arena_name</b> — o teu nome de jogador.</li>
<li><b>idioma e som</b> — as tuas preferências de língua e de som.</li>
</ul>
<p>Podes apagar estes dados a qualquer momento nas definições do navegador ou terminando a sessão; terás de voltar a iniciar sessão.</p>` },

  'jogo-responsavel': { title: 'Jogo Responsável', html: `
<p>Joga por diversão. A Arena está em modo de demonstração e usa apenas saldo virtual, mas queremos que cada pessoa tenha hábitos saudáveis desde o início.</p>
<h3>Só para maiores de 18 anos</h3>
<p>O serviço é reservado a pessoas com 18 anos ou mais.</p>
<h3>Ferramentas que tens no teu perfil</h3>
<ul>
<li><b>Limite diário</b> — define quanto podes gastar em entradas por dia. Baixar o limite aplica-se logo; subir só entra em vigor mais tarde.</li>
<li><b>Pausa voluntária</b> — suspende a tua participação por 24 horas, 7 dias ou mais, e não pode ser anulada durante esse tempo.</li>
<li><b>Treino com bots</b> — joga sem qualquer valor em jogo.</li>
</ul>
<h3>Sinais de alerta</h3>
<p>Jogar mais do que pretendias, tentar recuperar perdas, esconder o jogo de quem te rodeia ou deixar de ter prazer a jogar são sinais para parar e pedir ajuda.</p>
<h3>Onde pedir ajuda</h3>
<ul>
<li><a href="https://www.sicad.pt" target="_blank" rel="noopener noreferrer">SICAD — Serviço de Intervenção nos Comportamentos Aditivos e nas Dependências</a></li>
<li><a href="https://www.srij.turismodeportugal.pt" target="_blank" rel="noopener noreferrer">SRIJ — Serviço de Regulação e Inspeção de Jogos</a></li>
<li>O teu médico de família ou o SNS 24.</li>
</ul>` },
};
