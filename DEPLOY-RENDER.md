# Pôr o Arena online no Render (grátis)

1. **GitHub**: cria um repositório (ex. `arena`) e carrega para lá o conteúdo desta pasta
   (sem `node_modules`, `data` e `web-local`). Pelo site do GitHub: *Add file → Upload files*.
2. **Render** (render.com): *New → Blueprint* → liga ao repositório → o `render.yaml` cria o serviço
   `arena` no plano **Free** (Frankfurt).
3. Quando acabar, abre o endereço `https://arena-XXXX.onrender.com`. O mesmo endereço serve o site e o jogo,
   por isso o multijogador funciona logo (wss automático).
4. **Manter acordado** (o plano grátis adormece após ~15 min sem tráfego): o servidor já chama o seu próprio
   endereço de 10 em 10 min. Como ele não se consegue acordar a si próprio depois de um reinício/crash,
   põe também um monitor externo:
   no UptimeRobot (grátis) cria um monitor HTTP para `https://arena-XXXX.onrender.com/api/health`, intervalo 5 min.

5. **Terceira camada (já incluída)**: o ficheiro `.github/workflows/keepalive.yml` chama o servidor de 10 em 10 min.
   No GitHub: *Settings → Secrets and variables → Actions → Variables → New* → nome `ARENA_URL`, valor o endereço do Render.

Resumo das camadas: (1) o servidor chama-se a si próprio; (2) UptimeRobot; (3) GitHub Actions.
Se uma falhar, as outras acordam o servidor.

## Limites do plano grátis (a saber)
- O disco é temporário: contas e saldos **demo** reiniciam quando o serviço reinicia/redeploya.
  (A persistência definitiva fica para a fase do Supabase.)
- Reinícios ocasionais cancelam jogos a decorrer.
- ~750 horas/mês de instância: chega para 1 serviço ligado sempre.

## Administrador
Define na Render (Environment) a variavel `ADMIN_EMAILS` com o email (ou varios, separados por virgula) das contas que podem abrir o separador **Admin**. A conta tem de existir (registo normal) e o email tem de coincidir. Sem esta variavel ninguem e admin.
