// O que cada pessoa escolheu mostrar e receber. Sem escolha, vale o valor daqui.
export const PRIVACIDADE = { inventario: true, online: true, jogo: true, soAmigos: false, pedidos: true, n_convites: true, n_amigos: true, n_trocas: true, n_admin: true, n_avisos: true };
export const privacidade = (dados) => ({ ...PRIVACIDADE, ...dados?.priv });
// há sinal da aplicação aberta há menos de 2 minutos e meio
export const ONLINE_MS = 150_000;
export const JOGOS_PRESENCA = { farsante: 'Farsante', nunca: 'Eu Nunca', provavel: 'Quem É Mais Provável', testa: 'Na Testa', numero: 'Adivinha o Número', stop: 'Stop', noite: 'Noite de Jogos', carrinha: 'Carrinha Cheia' };
export function presenca(dados, agora = Date.now()) {
  if (!privacidade(dados).online || !dados?.online) return { online: false, ha: null };
  const online = agora - dados.online < ONLINE_MS, jogo = online && privacidade(dados).jogo && Object.hasOwn(JOGOS_PRESENCA, dados.jogo) ? dados.jogo : null;
  return { online, ha: Math.max(0, Math.round((agora - dados.online) / 60_000)), ...(jogo && { jogo }) };
}
