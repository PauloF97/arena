# Jogatana

Jogos para jogar com amigos no telemóvel. Primeiro jogo: **Farsante** (descobrir o impostor: Clássico, Desenho, Perguntas).

    npm install
    npm start          # http://localhost:3000
    npm test

- **Na Testa:** `public/testa.js`; baralhos grátis em `public/testa-palavras.js`, pagos em `testa-premium.js`.
- **Página principal:** `public/hub.js`. Para acrescentar um jogo, junta-o a `JOGOS` e trata o seu id em `abrirJogo` (`public/app.js`).
- **Ecrã inteiro:** o jogo pede ecrã inteiro ao abrir e fecha no X. No iPhone só fica em ecrã inteiro se for adicionado ao ecrã principal.
- **Contas (obrigatórias no site):** `contas.js`. Sem variáveis de ambiente guardam-se em `data/contas.json`; no site usam o Supabase,
  só através da função `supabase/funcao.ts`, com a chave de serviço (ver `supabase/fechar.sql`).
- **Moedas, caixas e missões:** regras em `economia.js`; itens, preços, probabilidades e packs em `public/catalogo.js`; palavras pagas em `premium.js`.
- **Um dispositivo:** passam o telemóvel. **Multidispositivo:** código de 4 números ou QR (salas em memória).
- **Imagens 3D:** ver `public/img/LEIAME.md`. **Palavras e perguntas:** `public/words.js`.

## Recuperar a palavra-passe

Envia um código de 6 números por email, pela API de email da Hostinger (`correio.js`). Precisa de `JOGATANA_MAIL_TOKEN` e `JOGATANA_MAIL_CAIXA`.

## Ligar os pagamentos (Stripe)

A loja mostra "em breve" até existirem todas estas variáveis no serviço do Render:

| Variável | O que é |
|---|---|
| `STRIPE_SECRET_KEY` | chave secreta da Stripe (experimenta primeiro com a de teste, `sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | do webhook criado na Stripe para `https://<site>/api/stripe`, evento `checkout.session.completed` |
| `JOGATANA_VENDEDOR` | nome e NIF de quem vende (aparece nas condições) |
| `JOGATANA_CONTACTO` | email de apoio ao cliente |

Antes de vender a sério: revê as condições em `public/hub.js`, trata da faturação e do IVA, e não há reembolso automático (um reembolso na Stripe não retira o pack).
Se a aplicação for para a Google Play ou App Store, as compras têm de passar pelo pagamento da própria loja.

## Administração

`JOGATANA_ADMIN` = email(s) do administrador, separados por vírgulas. A conta com esse email só passa a administradora depois de definir a palavra-passe por «Esqueci a palavra-passe» (prova que lê o email). O painel está no Perfil: resumo e estatísticas, jogadores, loja, jogos e categorias, baralhos do Na Testa. Precisa da migração `jogatana_admin` (tabelas `jogatana_config` e `jogatana_estat`).

## Eu Nunca e Quem É Mais Provável

Código em `public/grupo.js`. Cartas grátis em `public/grupo-cartas.js`; as do Pack Palavras em `grupo-premium.js` (só no servidor). Os baralhos destes jogos usam o mesmo sistema do Na Testa (campo `jogo`) e editam-se no painel.

## O que é grátis e o que é pago

Os jogos são todos grátis. Paga-se o Pack Palavras (mais 12 categorias e 24 baralhos) e o aspeto (Arranque, Noite; o Tudo desbloqueia tudo).

O **Pack Tudo** inclui o que há no jogo na data da compra. Expansões futuras (`expansao: true` no catálogo) vendem-se à parte, a metade do preço para quem tem o Pack Tudo.

**+18:** desligado por defeito; liga-se no painel (Jogos), é grátis para maiores de 18 e **nunca se vende** (a Stripe restringe conteúdo para adultos e a conta é partilhada com o Arena).

## Emails e ativação

Os modelos estão em `emails.js`: ativação, boas-vindas, recuperação, palavra-passe alterada, compra confirmada e conta apagada. Contas novas só jogam depois de escrever o código de ativação (as antigas continuam ativas; recuperar a palavra-passe também ativa). Quando houver logótipo, pôr em `public/img/logo.png`.
