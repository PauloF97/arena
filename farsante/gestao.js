// Definições que o administrador muda sem publicar código, e contadores para as estatísticas.
import { PACKS } from './public/catalogo.js';
import { BARALHOS } from './public/testa-palavras.js';
import { TESTA_PREMIUM } from './testa-premium.js';
import { TESTA_ADULTOS } from './testa-adultos.js';
import { CARTAS } from './public/grupo-cartas.js';
import { GRUPO_PREMIUM } from './grupo-premium.js';
import { GRUPO_ADULTOS } from './grupo-adultos.js';
import { CATEGORIAS } from './public/words.js';
import { PREMIUM } from './premium.js';
import { traduzido } from './public/traduzir.js';
import TRADUCOES from './traducoes-servidor.js';

// os baralhos de origem na língua pedida; os que foram criados ou mudados no painel ficam como estão
export const traduzirBaralhos = (lista, cfg, lingua) => {
  const t = TRADUCOES[lingua];
  if (!t) return lista;
  const doPainel = new Set(cfg.baralhos.map((b) => b.id));
  return lista.map((b) => (doPainel.has(b.id) ? b : traduzido(b, { ...t.testa, ...t.grupo })));
};

// +18 nunca se vende: a Stripe restringe conteúdo para adultos
export const ACESSOS = ['gratis', 'pago', 'adultos'];
export const JOGOS_COM_BARALHOS = ['testa', 'nunca', 'provavel'];
// jogo em manutenção: só o administrador entra; com prazo, volta sozinho quando ele passa
export const emManutencaoJogo = (cfg, jogo, agora = Date.now()) => { const m = cfg?.manut?.[jogo]; return !!m && (!m.ate || m.ate > agora); };
const DEFEITO = { manut: {}, v: 0, loja: true, registos: true, adultos: false, semFiltros: false, aviso: '', jogos: {}, packs: {}, baralhos: [], escondidos: [], categorias: [], disposicao: 'grelha', capas: {}, titulos: {}, fisica: { modo: 'off', portes: 0, produtos: [] }, mensagens: [], manutencao: null, carrinha: { modo: 'admin', emails: [] } };
const com = (lista, acesso) => lista.map((b) => ({ jogo: 'testa', ...b, acesso }));
const DE_ORIGEM = [...com([...BARALHOS, ...CARTAS], 'gratis'), ...com([...TESTA_PREMIUM, ...GRUPO_PREMIUM], 'pago'), ...com([...TESTA_ADULTOS, ...GRUPO_ADULTOS], 'adultos')];
export const todasCategorias = () => [...CATEGORIAS, ...PREMIUM];
const texto = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function criarGestao(armazem, adiar = (p) => p) {
  let config = null, lida = 0;
  async function ler() {
    if (!config || Date.now() - lida > 60_000) {
      try { config = { ...DEFEITO, ...(await armazem.configLer()) }; lida = Date.now(); }
      catch (e) { console.error('definições:', e.message); config ??= { ...DEFEITO }; }
    }
    return config;
  }
  async function gravar(mudar) {
    const nova = structuredClone({ ...DEFEITO, ...(await armazem.configLer()) });
    mudar(nova);
    nova.v = Date.now();
    await armazem.configGravar(nova);
    config = nova; lida = Date.now();
    return nova;
  }
  const contar = (chave, n = 1) => adiar(armazem.contar(chave, n).catch((e) => console.error('contador:', e.message)));

  // baralhos do Na Testa: os de origem mais os criados no painel (que podem substituir um de origem)
  function baralhos(c) {
    const meus = new Map(c.baralhos.map((b) => [b.id, b]));
    return [...DE_ORIGEM.map((b) => meus.get(b.id) ?? b), ...c.baralhos.filter((b) => !DE_ORIGEM.some((o) => o.id === b.id))];
  }
  const visiveis = (c, acesso) => baralhos(c).filter((b) => b.acesso === acesso && !c.escondidos.includes(b.id));
  const packs = (c) => PACKS.map((p) => ({ ...p, ...c.packs[p.id], ativo: c.packs[p.id]?.ativo !== false }));

  // o que toda a gente pode saber (nada de palavras pagas ou +18)
  async function publica() {
    const c = await ler();
    const origem = new Set(DE_ORIGEM.filter((b) => b.acesso !== 'adultos').map((b) => b.id));
    return {
      v: c.v, fisica: c.fisica?.modo ?? 'off', carrinha: c.carrinha?.modo ?? 'admin', manutencao: c.manutencao ?? null, manut: Object.fromEntries(Object.entries(c.manut ?? {}).filter(([j]) => emManutencaoJogo(c, j))), aviso: c.aviso, jogos: c.jogos, categorias: c.categorias, disposicao: c.disposicao, capas: c.capas, titulos: c.titulos,
      packs: Object.fromEntries(packs(c).map((p) => [p.id, { nome: p.nome, preco: p.preco, ativo: p.ativo }])),
      escondidos: c.escondidos.filter((id) => origem.has(id)),
      baralhos: visiveis(c, 'gratis').filter((b) => c.baralhos.some((x) => x.id === b.id)),
    };
  }

  // devolve um baralho válido ou uma mensagem de erro
  function baralho({ id, nome, emoji, lema, cor, acesso, palavras, jogo = 'testa' }) {
    if (!JOGOS_COM_BARALHOS.includes(jogo)) return 'Escolhe o jogo.';
    const lista = [...new Set((Array.isArray(palavras) ? palavras : []).map((p) => texto(p, jogo === 'testa' ? 40 : 140).replace(/\?$/, '')).filter(Boolean))].slice(0, 500);
    if (!texto(nome, 24)) return 'Dá um nome ao baralho.';
    if (lista.length < 5) return 'São precisas pelo menos 5 palavras.';
    if (!ACESSOS.includes(acesso)) return 'Escolhe quem pode ver o baralho.';
    return {
      id: typeof id === 'string' && /^[a-z0-9-]{1,30}$/.test(id) ? id : `a-${Date.now().toString(36)}`,
      jogo, nome: texto(nome, 24), emoji: [...String(emoji ?? '')].slice(0, 4).join('') || '🃏', lema: texto(lema, 40),
      cor: Number.isInteger(cor) && cor >= 0 && cor < 8 ? cor : 0, acesso, palavras: lista,
    };
  }

  // o +18 que o administrador ligou (os «Sem filtros» acabam em x e têm interruptor próprio)
  const adultos = (c) => visiveis(c, 'adultos').filter((b) => (b.id.endsWith('-18x') ? c.semFiltros : c.adultos));
  // o que esta conta ainda não comprou, para aparecer com cadeado
  const trancados = (c, palavras) => (palavras ? [] : visiveis(c, 'pago').map((b) => ({ id: b.id, jogo: b.jogo ?? 'testa', nome: b.nome, emoji: b.emoji, pack: 'palavras' })));

  return { ler, gravar, contar, baralhos, visiveis, adultos, trancados, packs, publica, baralho };
}
