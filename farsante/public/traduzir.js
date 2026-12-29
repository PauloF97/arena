// Troca o conteúdo dos jogos (palavras, cartas, perguntas) pelo da língua escolhida.
// Serve o telemóvel e o servidor. O que não tiver tradução (baralhos criados por alguém) fica como está.
export function traduzido(item, dicionario) {
  const tr = dicionario?.[item.id];
  if (!tr) return item;
  return {
    ...item,
    nome: tr.nome ?? item.nome,
    ...(tr.lema && item.lema !== undefined ? { lema: tr.lema } : {}),
    // nas categorias do Farsante cada palavra traz a dica fácil e a difícil
    ...(item.palavras ? { palavras: tr.palavras.map((p) => (Array.isArray(p) ? { p: p[0], d: p[1], dd: p[2] } : p)) } : {}),
    ...(tr.perguntas && item.perguntas ? { perguntas: tr.perguntas } : {}),
  };
}
