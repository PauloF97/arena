# Jogatana

Jogos para jogar com amigos no telemóvel. Primeiro jogo: **Farsante** (descobrir o impostor: Clássico, Desenho, Perguntas).

    npm install
    npm start          # http://localhost:3000
    npm test

- **Página principal:** `public/hub.js`. Para acrescentar um jogo, junta-o a `JOGOS` e trata o seu id em `abrirJogo` (`public/app.js`).
- **Ecrã inteiro:** o jogo pede ecrã inteiro ao abrir e fecha no X. No iPhone só fica em ecrã inteiro se for adicionado ao ecrã principal.
- **Contas:** `contas.js`. Sem variáveis de ambiente guardam-se em `data/contas.json`; no Render usam o Supabase
  (`JOGATANA_SUPABASE_URL`, `JOGATANA_SUPABASE_KEY`, `JOGATANA_DB_SECRET`). Ainda não há recuperação de palavra-passe.
- **Um dispositivo:** passam o telemóvel. **Multidispositivo:** código de 4 números ou QR (salas em memória).
- **Imagens 3D:** ver `public/img/LEIAME.md`. **Palavras e perguntas:** `public/words.js`.
