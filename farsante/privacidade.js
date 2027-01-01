// O que cada pessoa escolheu mostrar e receber. Sem escolha, vale o valor daqui.
import { idade } from './idade.js';
export const PRIVACIDADE = { inventario: true, online: true, jogo: true, soAmigos: false, pedidos: true, pesquisa: false, n_convites: true, n_amigos: true, n_trocas: true, n_admin: true, n_avisos: true };
// na pesquisa por nome só aparece quem é maior de 18, a não ser que a pessoa escolha o contrário
export const privacidade = (dados) => ({ ...PRIVACIDADE, pesquisa: idade(dados?.nasc) >= 18, ...dados?.priv });
// como se compara um nome: sem maiúsculas nem acentos
export const semAcentos = (t) => String(t ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
// há sinal da aplicação aberta há menos de 2 minutos e meio
export const ONLINE_MS = 150_000;
export const JOGOS_PRESENCA = { farsante: 'Farsante', nunca: 'Eu Nunca', provavel: 'Quem É Mais Provável', testa: 'Na Testa', numero: 'Adivinha o Número', stop: 'Stop', noite: 'Noite de Jogos', carrinha: 'Carrinha Cheia' };
export function presenca(dados, agora = Date.now()) {
  if (!privacidade(dados).online || !dados?.online) return { online: false, ha: null };
  const online = agora - dados.online < ONLINE_MS, jogo = online && privacidade(dados).jogo && Object.hasOwn(JOGOS_PRESENCA, dados.jogo) ? dados.jogo : null;
  return { online, ha: Math.max(0, Math.round((agora - dados.online) / 60_000)), ...(jogo && { jogo }) };
}
