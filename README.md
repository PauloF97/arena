# Arena (protótipo)

Salas de torneio com entrada em €, comissão da casa e prémio para o vencedor.
Jogos: **Sueca**, **Sobe e Desce**, **Bingo**. Idiomas: **PT / EN / ES**.

> O saldo é **de demonstração** (10 € iniciais, botão "+10 €"). Não há depósitos nem levantamentos reais.

## Correr
    npm install
    npm start            # http://localhost:3000
    npm run dev          # modo rápido (tempos /25), útil para testar
    npm test             # 13 testes (motores + servidor ponta a ponta)

## Dinheiro
Tudo é guardado em **cêntimos (inteiros)**. Por sala: `bolo = entrada × lugares`,
`comissão = 10% do bolo`, `prémio = bolo − comissão`. Os restos de arredondamento ficam na casa.
Os testes verificam sempre `prémios + casa = bolo`.

## Estrutura
- `src/sueca.js`, `subedesce.js`, `bingo.js` — regras (puras, testadas)
- `src/bots.js` — bots para testar sozinho ("Encher com bots")
- `src/rooms.js` — salas, contagem decrescente, liquidação, comissão
- `src/server.js` — HTTP + WebSocket · `src/store.js` — carteira (ficheiro JSON)
- `public/` — interface (`i18n.js` tem os 3 idiomas)

## Para a fase 2 (não feito)
Supabase (contas/carteira/histórico), pagamentos reais, verificação de idade e identidade (18+),
licença/regulação, anti-conluio na Sueca, reconexão robusta, vários servidores.
