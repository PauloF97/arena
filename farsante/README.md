# Farsante

Jogos para jogar com amigos no telemóvel. Primeiro jogo: descobrir o impostor, em três modos (Clássico, Desenho, Perguntas).

    npm install
    npm start          # http://localhost:3000
    npm test

- **Um dispositivo:** passam o telemóvel. Instalada a partir de um endereço https, funciona sem internet.
- **Multidispositivo:** precisa deste servidor Node (WebSocket). Entra-se por código de 4 números ou QR.
- **Imagens:** ver `public/img/LEIAME.md`.
- **Palavras e perguntas:** `public/words.js`.

As salas ficam em memória: se o servidor reiniciar, é preciso criar sala nova.
