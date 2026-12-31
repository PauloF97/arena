// Mensagens da administração para os jogadores (avisos e ofertas), visitas e manutenção.
// As mensagens ficam nas definições; em cada conta só fica o que já leu e o que já recebeu,
// por isso enviar a toda a gente não mexe em conta nenhuma.
import { randomUUID } from 'node:crypto';
import * as eco from './economia.js';
import { CAIXAS, ITEM, AJUDA_TIPOS } from './public/catalogo.js';

const erro = (msg) => ({ erro: msg });
export const MAX_MENSAGENS = 50;
export const MAX_MOEDAS = 5000;
export const MAX_AJUDAS = 99;
export const MAX_ESCOLHIDOS = 100;
const DIA = 86_400_000;

export const manutencaoDe = (cfg) => ({ ligada: false, texto: '', de: null, ate: null, ...cfg?.manutencao });
export function emManutencao(cfg, agora = Date.now()) {
  const m = manutencaoDe(cfg);
  return m.ligada || !!(m.de && m.ate && m.de <= agora && agora < m.ate);
}
// o que continua a funcionar em manutenção: entrar (para o administrador), o painel e o que não mexe no jogo
export const SEM_MANUTENCAO = ['config', 'visita', 'erro', 'entrar', 'eu', 'sair', 'recuperar', 'redefinir', 'admin'];

// só quem já tinha conta quando a mensagem saiu: criar contas novas não dá ofertas repetidas
const paraMim = (m, c, agora) => m.expira > agora && (m.para ? [m.para].flat().includes(c.id) : Date.parse(c.criado ?? 0) <= m.quando);

export function criarMensagens({ gestao, utilizador, mutar, demais, publico }) {
  const comConta = (fn) => async (args) => {
    const c = await utilizador(args.sessao);
    return c ? fn(c, args) : erro('Volta a entrar na tua conta.');
  };
  const minhas = async (c) => ((await gestao.ler()).mensagens ?? []).filter((m) => paraMim(m, c, Date.now())).sort((a, b) => b.quando - a.quando);
  const vista = (l, d) => l.map(({ id, titulo, texto, oferta, quando, expira }) => ({ id, titulo, texto, oferta, quando, expira, lida: !!d.msgLidas?.includes(id), recebida: !!d.msgRecebidas?.includes(id) }));
  const guardar = (lista, id) => [...(lista ?? []).filter((x) => x !== id), id].slice(-MAX_MENSAGENS * 2);

  const OPS = {
    // sem identificar ninguém: o telemóvel só diz se é a primeira vez hoje e se é a primeira vez de sempre
    async visita({ primeira, nova }, ip) {
      if (await demais('vis|' + ip, 40, 60 * 60_000)) return { ok: true };
      gestao.contar('abertura');
      if (primeira === true) gestao.contar('visitante');
      if (nova === true) gestao.contar('visitante_novo');
      return { ok: true };
    },
    mensagens: comConta(async (c, { marcar }) => {
      const l = await minhas(c);
      let d = c.dados;
      if (marcar === true && l.some((m) => !d.msgLidas?.includes(m.id))) {
        d = (await mutar(c.id, (x) => { for (const m of l) x.msgLidas = guardar(x.msgLidas, m.id); return true; })).c.dados;
      }
      return { lista: vista(l, d) };
    }),
    mensagemreceber: comConta(async (c, { id }) => {
      const m = (await minhas(c)).find((x) => x.id === id);
      if (!m?.oferta) return erro('Essa oferta já não está disponível.');
      const r = await mutar(c.id, (d) => {
        if (d.msgRecebidas?.includes(m.id)) return false;
        const e = eco.estado(d), { moedas, caixa, item, ajudas } = m.oferta;
        if (moedas) e.moedas += moedas;
        if (caixa && Object.hasOwn(CAIXAS, caixa)) e.caixas[caixa]++;
        if (item && Object.hasOwn(ITEM, item)) eco.dar(e, item);
        // as ajudas oferecidas contam como as compradas
        if (ajudas) { e.compradas ??= {}; for (const k of AJUDA_TIPOS) if (ajudas[k]) e.compradas[k] = (e.compradas[k] ?? 0) + ajudas[k]; }
        e.msgRecebidas = guardar(e.msgRecebidas, m.id);
        e.msgLidas = guardar(e.msgLidas, m.id);
        return true;
      });
      if (!r?.r) return erro('Já recebeste esta oferta.');
      return { conta: publico(r.c), lista: vista(await minhas(c), r.c.dados) };
    }),
  };
  return { OPS };
}

const limpo = (x, n) => String(x ?? '').replace(/[<>]/g, '').trim().slice(0, n);
const inteiro = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

// ações do painel
export function acoesMensagens({ armazem, gestao, avisarTodos }) {
  const destinoDe = (ids, porId) => (ids.length > 3 ? `${ids.length} pessoas` : ids.map((id) => porId.get(id)?.email ?? 'conta apagada').join(', '));
  async function lista() {
    const [cfg, { contas }] = await Promise.all([gestao.ler(), armazem.exportar()]);
    const porId = new Map(contas.map((c) => [c.id, c]));
    return { mensagens: [...(cfg.mensagens ?? [])].sort((a, b) => b.quando - a.quando).map((m) => ({ ...m,
      destino: m.para ? destinoDe([m.para].flat(), porId) : null,
      lidas: contas.filter((c) => c.dados?.msgLidas?.includes(m.id)).length,
      recebidas: contas.filter((c) => c.dados?.msgRecebidas?.includes(m.id)).length })) };
  }
  async function publicar({ titulo, texto, oferta, para, dias }, notificar) {
    const m = { id: randomUUID(), titulo, texto, oferta, para, quando: Date.now(), expira: Date.now() + dias * DIA };
    await gestao.gravar((c) => { c.mensagens = [...(c.mensagens ?? []).filter((x) => x.expira > Date.now()), m].slice(-MAX_MENSAGENS); });
    if (notificar === true) await avisarTodos(para ? [para].flat() : null, { titulo, corpo: texto.slice(0, 140), abrir: 'mensagens' });
  }
  return {
    mensagens: lista,
    // ajudas da Carrinha Cheia para os escolhidos ou para toda a gente: chegam como oferta nas mensagens
    async darajudas({ tipos, n, ids, todos }) {
      const quais = AJUDA_TIPOS.filter((k) => Array.isArray(tipos) && tipos.includes(k));
      if (!quais.length) return erro('Escolhe pelo menos uma ajuda.');
      if (!inteiro(n, 1, MAX_AJUDAS)) return erro(`Entre 1 e ${MAX_AJUDAS} de cada.`);
      let para = null;
      if (todos !== true) {
        para = [...new Set(Array.isArray(ids) ? ids.map(String) : [])].slice(0, MAX_ESCOLHIDOS);
        if (!para.length) return erro('Escolhe a quem dar.');
        if (!(await Promise.all(para.map((id) => armazem.porId(id)))).every(Boolean)) return erro('Uma dessas contas já não existe.');
      }
      await publicar({ titulo: 'Tens uma oferta 🎁', texto: 'Recebeste ajudas para a Carrinha Cheia.', oferta: { ajudas: Object.fromEntries(quais.map((k) => [k, n])) }, para, dias: 30 }, true);
      return { ok: true };
    },
    async enviarmensagem({ titulo, texto, para, moedas, caixa, item, dias, notificar }) {
      titulo = limpo(titulo, 50); texto = limpo(texto, 500);
      if (!titulo || !texto) return erro('Escreve o título e a mensagem.');
      if (moedas && !inteiro(moedas, 1, MAX_MOEDAS)) return erro(`As moedas vão de 1 a ${MAX_MOEDAS}.`);
      if (caixa && !Object.hasOwn(CAIXAS, caixa)) return erro('Essa caixa não existe.');
      if (item && (!Object.hasOwn(ITEM, item) || ITEM[item].premio)) return erro('Esse item não se pode oferecer.');
      if (!inteiro(dias, 1, 90)) return erro('A mensagem fica entre 1 e 90 dias.');
      let destino = null;
      if (String(para ?? '').trim()) {
        destino = await armazem.porEmail(String(para).trim().toLowerCase());
        if (!destino) return erro('Não há nenhuma conta com esse email.');
      }
      const oferta = moedas || caixa || item ? { ...(moedas && { moedas }), ...(caixa && { caixa }), ...(item && { item }) } : null;
      await publicar({ titulo, texto, oferta, para: destino?.id ?? null, dias }, notificar);
      return lista();
    },
    async apagarmensagem({ id }) {
      await gestao.gravar((c) => { c.mensagens = (c.mensagens ?? []).filter((m) => m.id !== id); });
      return lista();
    },
    async manutencao() { return { manutencao: manutencaoDe(await gestao.ler()) }; },
    async guardarmanutencao({ ligada, texto, de, ate }) {
      const data = (x) => (Number.isFinite(x) && x > 0 ? x : null);
      de = data(de); ate = data(ate);
      if (de && (!ate || ate <= de)) return erro('Para marcar, põe o início e um fim depois do início.');
      await gestao.gravar((c) => { c.manutencao = { ligada: ligada === true, texto: limpo(texto, 200), de, ate }; });
      return { manutencao: manutencaoDe(await gestao.ler()) };
    },
  };
}
