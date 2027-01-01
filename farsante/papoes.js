// Papões: o menu, as skins compradas com moedas do jogo, o recorde e a classificação entre amigos.
// Enquanto está em testes só o administrador lá chega.
import { codigoDe } from './mercado.js';
import { censurar, haBloqueio } from './moderacao.js';
import { SKINS, SKIN } from './public/papoes/skins.js';

const MAX_RECORDE = 1_000_000;
const limparNome = (t) => censurar(String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 14));

export function criarPapoes({ armazem, gestao, utilizador, eAdmin, mutar, demais }) {
  async function classificacao(eu) {
    const amigos = (await Promise.all((eu.dados?.amigos ?? []).map((id) => armazem.porId(id))))
      .filter((c) => c && !c.dados?.bloqueado && c.dados?.papoes?.rec && !haBloqueio(eu, c));
    return [eu, ...amigos].map((c) => ({ nome: c.dados?.papoes?.nome || c.nome, codigo: codigoDe(c.id), eu: c.id === eu.id, recorde: c.dados?.papoes?.rec ?? 0, skin: c.dados?.papoes?.skin ?? 'amarelo' }))
      .sort((a, b) => b.recorde - a.recorde || a.nome.localeCompare(b.nome, 'pt'));
  }
  return {
    async papoes({ sessao, comprar, usar, nome, recorde }) {
      let c = await utilizador(sessao);
      if (!c || !eAdmin(c)) return { erro: 'Este jogo ainda está em testes.', fechado: true };
      if (await demais('papoes|' + c.id, 600, 60 * 60_000)) return { erro: 'Muitas tentativas. Espera um pouco.' };
      let falta = false;
      const muda = async (fn) => (c = (await mutar(c.id, fn)).c);
      const tem = (d, id) => id === 'amarelo' || !!d.papoes?.skins?.includes(id);
      if (Object.hasOwn(SKIN, comprar ?? '') && SKIN[comprar].preco) await muda((d) => {
        if (tem(d, comprar)) return false;
        falta = (d.moedas ?? 0) < SKIN[comprar].preco;
        if (falta) return false;
        d.moedas -= SKIN[comprar].preco;
        d.papoes = { ...d.papoes, skins: [...(d.papoes?.skins ?? []), comprar], skin: comprar };
        return true;
      });
      if (Object.hasOwn(SKIN, usar ?? '') && tem(c.dados, usar)) await muda((d) => { d.papoes = { ...d.papoes, skin: usar }; return true; });
      if (typeof nome === 'string' && limparNome(nome).length >= 2) await muda((d) => { d.papoes = { ...d.papoes, nome: limparNome(nome) }; return true; });
      if (Number.isInteger(recorde) && recorde > (c.dados?.papoes?.rec ?? 0) && recorde <= MAX_RECORDE) await muda((d) => { d.papoes = { ...d.papoes, rec: Math.max(recorde, d.papoes?.rec ?? 0) }; return true; });
      const p = c.dados?.papoes ?? {}, capas = (await gestao.ler()).capas ?? {};
      return {
        moedas: c.dados?.moedas ?? 0, nome: p.nome || c.nome, skin: p.skin ?? 'amarelo', minhas: ['amarelo', ...(p.skins ?? [])], recorde: p.rec ?? 0,
        capas: Object.fromEntries(SKINS.filter((s) => capas[`papoes-${s.id}`]).map((s) => [s.id, capas[`papoes-${s.id}`]])),
        classificacao: await classificacao(c), ...(falta && { erro: 'Não tens moedas suficientes.' }),
      };
    },
  };
}
