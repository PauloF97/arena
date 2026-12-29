// Produtos físicos (porta-chaves, figuras…) e códigos de desbloqueio. O dono escolhe no painel
// quem os vê: ninguém, só o administrador (para experimentar) ou toda a gente.
import { randomInt } from 'node:crypto';
import * as eco from './economia.js';
import { ITEM } from './public/catalogo.js';

const erro = (msg) => ({ erro: msg });
export const MODOS = ['off', 'admin', 'todos'];
export const fisicaDe = (cfg) => ({ modo: 'off', portes: 0, produtos: [], ...cfg.fisica });
export const podeVer = (cfg, admin) => fisicaDe(cfg).modo === 'todos' || (fisicaDe(cfg).modo === 'admin' && admin);

// sem I, O, 0 e 1, que se confundem num papel impresso
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const novoCodigo = () => Array.from({ length: 12 }, () => LETRAS[randomInt(LETRAS.length)]).join('').replace(/(.{4})(?=.)/g, '$1-');
export const limparCodigo = (x) => {
  const s = String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 12 ? s.replace(/(.{4})(?=.)/g, '$1-') : null;
};

export function criarProdutos({ armazem, gestao, pag, utilizador, eAdmin, mutar, demais, publico }) {
  const FECHADO = erro('Ainda não está disponível.');
  async function quem(sessao) {
    const c = await utilizador(sessao);
    if (!c) return { r: erro('Volta a entrar na tua conta.') };
    const cfg = await gestao.ler();
    return podeVer(cfg, eAdmin(c)) ? { c, cfg } : { r: FECHADO };
  }
  return {
    async produtos({ sessao }) {
      const { r, c, cfg } = await quem(sessao);
      if (r) return r;
      const f = fisicaDe(cfg);
      return {
        portes: f.portes, aberta: pag.ligados() && cfg.loja,
        produtos: f.produtos.filter((p) => p.ativo).map(({ id, nome, desc, preco, item }) => ({ id, nome, desc, preco, item })),
        encomendas: (c.dados?.encomendas ?? []).map(({ nome, valor, quando, estado }) => ({ nome, valor, quando, estado })).reverse(),
      };
    },
    async encomendar({ sessao, produto, aceito, lingua }) {
      const { r, c, cfg } = await quem(sessao);
      if (r) return r;
      const f = fisicaDe(cfg), p = f.produtos.find((x) => x.id === produto && x.ativo);
      if (!p) return erro('Esse produto não está à venda.');
      if (!pag.ligados() || !cfg.loja) return erro('A loja está fechada.');
      if (aceito !== true) return erro('Confirma que aceitas as condições de compra.');
      if (await demais('compra|' + c.id, 10, 60 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      gestao.contar('checkout');
      return { url: await pag.criarEncomenda(c.id, p, f.portes, undefined, lingua) };
    },
    async resgatar({ sessao, codigo }, ip) {
      const { r, c } = await quem(sessao);
      if (r) return r;
      if (await demais('cod|' + c.id, 10, 60 * 60_000) || await demais('cod|' + ip, 30, 60 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      const limpo = limparCodigo(codigo), x = limpo && await armazem.codigoLer(limpo);
      if (!x || !ITEM[x.item]) return erro('Esse código não existe. Confirma as letras.');
      if (x.usado) return erro('Esse código já foi usado.');
      // quem já o tem para sempre não gasta o código: pode oferecê-lo
      if (eco.estado(structuredClone(c.dados ?? {})).fixo.includes(x.item)) return erro(`Já tens "${ITEM[x.item].nome}". O código continua por usar.`);
      const item = await armazem.codigoUsar(limpo, c.id);
      if (!item) return erro('Esse código já foi usado.');
      const m = await mutar(c.id, (d) => { eco.desbloquear(d, item); return true; });
      return { conta: publico(m.c), item };
    },
  };
}
