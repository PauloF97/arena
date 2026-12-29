// Carrinha Cheia (puzzle para uma pessoa): quem o pode jogar, o progresso guardado na conta
// e a classificação entre amigos. Não dá moedas nem prémios, por isso fazer batota não rende nada.
// As ajudas compradas ficam contadas aqui: o telemóvel só pode dizer quantas gastou.
import { codigoDe } from './mercado.js';
import { haBloqueio } from './moderacao.js';
import { anotar } from './atividade.js';
import * as pag from './pagamentos.js';
import { AJUDAS_PACKS, AJUDA_TIPOS } from './public/catalogo.js';

export const MODOS = ['off', 'admin', 'alguns', 'todos'];
const MAX_NIVEL = 1000;
export const carrinhaDe = (cfg) => ({ modo: 'admin', emails: [], ...cfg.carrinha });
export function podeJogar(cfg, c, admin) {
  const { modo, emails } = carrinhaDe(cfg);
  if (modo === 'off') return false;
  // um email por confirmar pode não ser de quem o escreveu
  return modo === 'todos' || admin || (modo === 'alguns' && !c.dados?.ativar && emails.includes(c.email));
}

const int = (x, min, max, se = min) => (Number.isInteger(x) && x >= min && x <= max ? x : se);
// e[i] = estrelas do nível i+1
function limpo(q) {
  const p = q ?? {};
  const e = typeof p.e === 'string' && /^[0-3]*$/.test(p.e) ? p.e.slice(0, MAX_NIVEL) : '';
  return {
    e, max: Math.min(int(p.max, 1, MAX_NIVEL), e.length + 1),
    t: int(p.t, 0, Number.MAX_SAFE_INTEGER),
    ajudas: Object.fromEntries(['desfazer', 'ordenar', 'heli', 'remix'].map((k) => [k, int(p.ajudas?.[k], 0, 999, 3)])),
    diario: { dia: int(p.diario?.dia, 0, 1_000_000), serie: int(p.diario?.serie, 0, 100_000) },
    feitios: [...new Set((Array.isArray(p.feitios) ? p.feitios : []).filter((x) => int(x, 0, 5, -1) >= 0))],
    vistos: ['misterio', 'garagem', 'ocultos', 'chave', 'par'].filter((k) => p.vistos?.[k] === true || p.vistos?.includes?.(k)),
  };
}
// junta o que está na conta com o que vem do telemóvel: nunca se perde um nível já passado
export function juntar(a, b) {
  const x = limpo(a), y = limpo(b), novo = y.t >= x.t ? y : x;
  const e = Array.from({ length: Math.max(x.e.length, y.e.length) }, (_, i) => Math.max(+(x.e[i] ?? 0), +(y.e[i] ?? 0))).join('');
  return { ...novo, e, max: Math.max(x.max, y.max), diario: y.diario.dia >= x.diario.dia ? y.diario : x.diario, vistos: [...new Set([...x.vistos, ...y.vistos])] };
}
const porTipo = (o) => Object.fromEntries(AJUDA_TIPOS.map((k) => [k, int(o?.[k], 0, 100_000, 0)]));
const estrelas = (e = '') => [...e].reduce((t, n) => t + +n, 0);

export function criarCarrinha({ armazem, gestao, utilizador, eAdmin, mutar, demais }) {
  async function classificacao(eu) {
    const amigos = (await Promise.all((eu.dados?.amigos ?? []).map((id) => armazem.porId(id))))
      .filter((c) => c && !c.dados?.bloqueado && c.dados?.carrinha && !haBloqueio(eu, c));
    return [eu, ...amigos].map((c) => ({
      codigo: codigoDe(c.id), nome: c.nome, avatar: c.avatar, eu: c.id === eu.id,
      nivel: c.dados?.carrinha?.max ?? 1, estrelas: estrelas(c.dados?.carrinha?.e),
    })).sort((a, b) => b.nivel - a.nivel || b.estrelas - a.estrelas || a.nome.localeCompare(b.nome, 'pt'));
  }
  return {
    async carrinha({ sessao, prog, ganhou, abriu, usadas }) {
      const c = await utilizador(sessao);
      if (!c) return { erro: 'Volta a entrar na tua conta.' };
      const cfg = await gestao.ler();
      if (!podeJogar(cfg, c, eAdmin(c))) return { erro: 'Ainda não está disponível.', fechado: true };
      if (await demais('carr|' + c.id, 400, 60 * 60_000)) return { erro: 'Muitas tentativas. Espera um pouco.' };
      let eu = c;
      if (prog && typeof prog === 'object') eu = (await mutar(c.id, (d) => (d.carrinha = juntar(d.carrinha, prog)))).c;
      // o total gasto só pode subir, por isso repetir um pedido não gasta duas vezes
      if (usadas && typeof usadas === 'object') {
        const u = porTipo(usadas);
        eu = (await mutar(c.id, (d) => (d.usadas = Object.fromEntries(AJUDA_TIPOS.map((k) => [k, Math.max(u[k], d.usadas?.[k] ?? 0)]))))).c;
      }
      if (ganhou === true) gestao.contar('ronda_carrinha');
      if (abriu === true || ganhou === true) await mutar(c.id, (d) => anotar(d, 'carrinha', ganhou === true ? 'acabou' : 'abriu'));
      return {
        prog: eu.dados?.carrinha ?? null, classificacao: await classificacao(eu),
        saldo: { compradas: porTipo(eu.dados?.compradas), usadas: porTipo(eu.dados?.usadas) },
        venda: pag.ligados() && cfg.loja ? { packs: AJUDAS_PACKS, vendedor: pag.vendedor() } : null,
      };
    },
  };
}
