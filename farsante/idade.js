// Idade a partir da data de nascimento (AAAA-MM-DD). Devolve null se a data não fizer sentido.
export function idade(nasc, agora = Date.now()) {
  if (typeof nasc !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(nasc)) return null;
  const d = new Date(`${nasc}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== nasc || d.getTime() > agora || d.getUTCFullYear() < 1900) return null;
  const hoje = new Date(agora);
  const antes = hoje.getUTCMonth() < d.getUTCMonth() || (hoje.getUTCMonth() === d.getUTCMonth() && hoje.getUTCDate() < d.getUTCDate());
  return hoje.getUTCFullYear() - d.getUTCFullYear() - (antes ? 1 : 0);
}
