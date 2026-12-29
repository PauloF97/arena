// O que cada conta faz: que jogos abre e acaba, e quando. Fica na conta (apaga-se com ela);
// só o administrador o vê, no painel.
export const JOGOS = ['farsante', 'testa', 'nunca', 'provavel', 'numero', 'stop', 'noite', 'carrinha'];
export const MAX_ATIVIDADE = 150;
export function anotar(d, jogo, tipo, agora = Date.now()) {
  if (!JOGOS.includes(jogo)) return false;
  const j = ((d.jogado ??= {})[jogo] ??= { abriu: 0, acabou: 0, ultima: 0 });
  j[tipo === 'acabou' ? 'acabou' : 'abriu']++;
  j.ultima = agora;
  d.atividade = [...(d.atividade ?? []), [agora, jogo, tipo === 'acabou' ? 1 : 0]].slice(-MAX_ATIVIDADE);
  return true;
}
// o que o painel mostra: junta o registo novo ao que já se contava antes dele existir
export function resumoDe(c) {
  const d = c.dados ?? {}, jogos = {};
  for (const id of JOGOS) {
    // as rondas de Stop num só telemóvel contavam como Farsante
    const antes = Math.max(0, (d.stats?.[id]?.rondas ?? 0) - (id === 'farsante' ? d.jogado?.stop?.acabou ?? 0 : 0)), agora = d.jogado?.[id];
    const acabou = Math.max(antes, agora?.acabou ?? 0), abriu = agora?.abriu ?? 0;
    if (acabou || abriu) jogos[id] = { acabou, abriu, ultima: agora?.ultima ?? 0 };
  }
  return { total: Math.max(c.jogos ?? 0, d.tot?.rondas ?? 0, Object.values(jogos).reduce((t, x) => t + x.acabou, 0)), jogos, ultima: d.atividade?.at(-1)?.[0] ?? 0 };
}
