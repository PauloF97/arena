# Play Store e App Store: o que está feito e o que falta

Estado em 2026-12-28. As regras das lojas mudam: confirmar antes de submeter.

Ainda não é para publicar nas lojas: fica para o futuro. Mas cada atualização tem de contar com isso.

## Em cada atualização

- Texto novo vai nas três línguas: português no código, inglês e espanhol em `i18n/extra.txt` (depois `node i18n/gerar.mjs`); emails e notificações em `correio-traducoes.js`; textos legais em `public/legal-linguas.js`; palavras e cartas em `i18n/conteudo/` (depois `node i18n/juntar.mjs`). O painel de administração fica em português.
- Texto novo que outras pessoas veem passa pelo filtro (`censurar` ou `temPalavrao`, em `moderacao.js`).
- Sítio novo onde aparecem outras pessoas tem de dar para denunciar e bloquear, e respeitar os bloqueios.
- Compra ou preço novo fica escondido dentro da app (`NA_LOJA`), sem ligações nem avisos para comprar no site.
- Conteúdo +18 nunca aparece dentro da app.
- Caixas ou sorteios novos mostram as probabilidades antes de abrir; nunca se compram com dinheiro.
- Dado pessoal novo entra na política de privacidade (`public/legal.js`) e é apagado com a conta.
- Login com Google, Facebook ou outro obriga a ter também o da Apple no iOS: perguntar antes.
- Permissão nova no telemóvel (câmara, localização, contactos) só se for mesmo precisa.

## Feito na aplicação

| Exigência | Onde está |
|---|---|
| Filtro de linguagem ofensiva | `moderacao.js` (nomes, conversa, pistas, respostas, perguntas, baralhos criados, Stop) |
| Denunciar | salas (nome do jogador ou 🚩 na conversa), perfil do amigo, pedidos, trocas |
| Bloquear e desbloquear | os mesmos sítios; lista em Perfil → Privacidade |
| Responder às denúncias | painel → Denúncias (mudar nome, bloquear, apagar) |
| Regras sem tolerância, aceites no registo | Condições (`public/legal.js`) |
| Apagar a conta dentro da aplicação | Perfil → Apagar a minha conta |
| Páginas públicas | `/privacidade/`, `/termos/`, `/apagar-conta/` |
| Probabilidades das caixas | Caixas → «O que pode sair» |
| Sem vendas Stripe nem +18 dentro da app | `?app=android` / `?app=ios` (`public/lojas.js`) |
| Android 16 (API 36) | `android/app/build.gradle`, versão 1.1 |

## Antes de submeter na Play Store

1. Criar a conta Google Play Console (paga-se uma vez, cerca de 25 USD) e verificar a identidade.
2. Conta pessoal nova: teste fechado com **12 pessoas durante 14 dias seguidos** antes de poder publicar.
3. Declarar se és comerciante (UE). Os contactos ficam públicos na ficha.
4. Enviar o `app-release.aab`. Ligar a «Play App Signing» e juntar a **segunda** impressão digital SHA-256
   (Play Console → Integridade da app) ao `public/.well-known/assetlinks.json`. Sem isso aparece a barra do navegador.
5. Ficha: descrição, ícone 512×512, imagem 1024×500, pelo menos 2 capturas.
6. Formulários: Segurança dos dados (ver abaixo), classificação etária (dizer que há conversa entre jogadores
   e itens aleatórios ganhos a jogar, sem compras), público-alvo 13+, anúncios: não.
7. Conta de teste para a revisão (email e palavra-passe já ativados).

### Segurança dos dados
Recolhidos: email, nome de jogador, data de nascimento, mensagens da conversa (temporárias), atividade no jogo.
Cifrados no envio. Não vendidos nem partilhados para publicidade. A pessoa pode pedir para apagar.

## Antes de submeter na App Store

1. Conta Apple Developer (99 USD por ano) e um Mac com Xcode, ou um serviço de compilação na nuvem.
2. **Ainda não há projeto iOS.** Tem de ter funções de aplicação (regra 4.2: não pode ser só o site),
   no mínimo notificações nativas, vibração e partilha. Abre o site com `?app=ios`.
3. Teste no TestFlight num iPhone.
4. Privacidade («nutrition label») com os mesmos dados de cima e a ligação `/privacidade/`.

## Para vender dentro das aplicações (por fazer)

Hoje as aplicações não vendem nada. Para venderem é preciso a faturação da Google e a da Apple
(cerca de 15% de comissão nos programas para pequenos programadores), com os recibos confirmados no servidor.
A Apple pode exigir a compra na app para deixar usar o que foi comprado no site (regra 3.1.3(b)):
tratar disso antes de submeter no iOS.
