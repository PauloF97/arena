// «Enviar sugestão»: ideias e problemas que os jogadores escrevem ao dono, só ele os vê.
// Ficam na conta de quem escreveu (d.sugestoes), por isso desaparecem quando a conta é apagada.
export const MAX_SUGESTOES = 20, MAX_LETRAS = 600;
const erro = (msg) => ({ erro: msg });

export function criarSugestoes({ utilizador, mutar, demais, avisarDonos }) {
  const OPS = {
    async sugestao({ sessao, tipo, texto }) {
      const c = await utilizador(sessao);
      if (!c) return erro('Volta a entrar na tua conta.');
      const t = String(texto ?? '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_LETRAS);
      if (t.length < 5) return erro('Escreve um pouco mais.');
      if (await demais(`sugestao|${c.id}`, 5, 24 * 60 * 60_000)) return erro('Já enviaste várias hoje. Obrigado! Volta amanhã.');
      const s = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, tipo: tipo === 'problema' ? 'problema' : 'ideia', texto: t, quando: Date.now() };
      await mutar(c.id, (d) => { d.sugestoes = [...(d.sugestoes ?? []), s].slice(-MAX_SUGESTOES); return true; });
      await avisarDonos('aviso-sugestao', { titulo: 'Nova sugestão', corpo: 'Há uma sugestão nova no painel.', abrir: 'inicio' });
      return { ok: true };
    },
  };
  return { OPS };
}
