# Jogatana

Jogos para jogar com amigos no telemóvel. Primeiro jogo: **Farsante** (descobrir o impostor: Clássico, Desenho, Perguntas).

    npm install
    npm start          # http://localhost:3000
    npm test

- **Na Testa:** `public/testa.js`; baralhos grátis em `public/testa-palavras.js`, pagos em `testa-premium.js`.
- **Página principal:** `public/hub.js`. Para acrescentar um jogo, junta-o a `JOGOS` e trata o seu id em `abrirJogo` (`public/app.js`).
- **Ecrã inteiro:** o jogo pede ecrã inteiro ao abrir e fecha no X. No iPhone só fica em ecrã inteiro se for adicionado ao ecrã principal.
- **Contas (obrigatórias no site):** `contas.js`. Sem variáveis de ambiente guardam-se em `data/contas.json`; no Render usam o Supabase
  (`JOGATANA_SUPABASE_URL`, `JOGATANA_SUPABASE_KEY`, `JOGATANA_DB_SECRET`).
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
