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
import { emManutencaoJogo } from './gestao.js';
export const carrinhaDe = (cfg) => ({ modo: 'admin', emails: [], ...cfg.carrinha });
export function podeJogar(cfg, c, admin) {
  if (!admin && emManutencaoJogo(cfg, 'carrinha')) return false;
  const { modo, emails } = carrinhaDe(cfg);
  if (modo === 'off') return false;
  // um email por confirmar pode não ser de quem o escreveu
  return modo === 'todos' || admin || (modo === 'alguns' && !c.dados?.ativar && emails.includes(c.email));
}

const int = (x, min, max, se = min) => (Number.isInteger(x) && x >= min && x <= max ? x : se);
// desafios do dia: quanto se avançou em cada um, se o baú já saiu e se a janela já apareceu
const DESAFIOS = ['niveis', 'cheias', 'estrelas', 'combos', 'combo', 'diario'];
const desafiosLimpos = (d) => ({ dia: int(d?.dia, 0, 1_000_000), bau: d?.bau === true, visto: d?.visto === true,
  p: Object.fromEntries(DESAFIOS.map((k) => [k, int(d?.p?.[k], 0, 999)]).filter(([, n]) => n)) });
function juntarDesafios(a, b) {
  if (a.dia !== b.dia) return b.dia > a.dia ? b : a;
  const p = { ...a.p };
  for (const [k, n] of Object.entries(b.p)) p[k] = Math.max(n, p[k] ?? 0);
  return { dia: a.dia, bau: a.bau || b.bau, visto: a.visto || b.visto, p };
}
function juntarEvento(a, b) {
  if (a.mes !== b.mes) return b.mes > a.mes ? b : a;
  return { mes: a.mes, pontos: Math.max(a.pontos, b.pontos), dados: Math.max(a.dados, b.dados) };
}
// e[i] = estrelas do nível i+1
function limpo(q) {
  const p = q ?? {};
  const e = typeof p.e === 'string' && /^[0-3]*$/.test(p.e) ? p.e.slice(0, MAX_NIVEL) : '';
  return {
    e, max: Math.min(int(p.max, 1, MAX_NIVEL), e.length + 1),
    t: int(p.t, 0, Number.MAX_SAFE_INTEGER),
    ajudas: Object.fromEntries(AJUDA_TIPOS.map((k) => [k, int(p.ajudas?.[k], 0, 999, 3)])),
    diario: { dia: int(p.diario?.dia, 0, 1_000_000), serie: int(p.diario?.serie, 0, 100_000) },
    feitios: [...new Set((Array.isArray(p.feitios) ? p.feitios : []).filter((x) => int(x, 0, 9, -1) >= 0))],
    cenario: int(p.cenario, -1, 9, -1),
    // para as conquistas e para saber que níveis são difíceis demais
    cheias: int(p.cheias, 0, 10_000_000), combo: int(p.combo, 0, 999), serie: Math.max(int(p.serie, 0, 100_000), int(p.diario?.serie, 0, 100_000)),
    desafios: desafiosLimpos(p.desafios),
    // recompensa diária (último dia e quantas já recebeu) e o evento do mês (pontos e prémios já dados)
    recompensa: { dia: int(p.recompensa?.dia, 0, 1_000_000), n: int(p.recompensa?.n, 0, 100_000) },
    evento: { mes: int(p.evento?.mes, 0, 100_000), pontos: int(p.evento?.pontos, 0, 999), dados: int(p.evento?.dados, 0, 4) },
    falhas: Object.fromEntries(Object.entries(p.falhas && typeof p.falhas === 'object' ? p.falhas : {}).filter(([n, k]) => /^[1-9]\d{0,3}$/.test(n) && +n <= MAX_NIVEL && int(k, 1, 999, 0)).slice(0, MAX_NIVEL)),
    vistos: ['misterio', 'garagem', 'ocultos', 'chave', 'par', 'ponta', 'ambulancia', 'cones', 'sinal'].filter((k) => p.vistos?.[k] === true || p.vistos?.includes?.(k)),
  };
}
// quem adianta o relógio do telemóvel não guarda dias que ainda não chegaram (um dia de folga pelos fusos)
export function semFuturo(prog, agora = Date.now()) {
  const amanha = Math.floor(agora / 86_400_000) + 1, d = new Date(agora + 86_400_000), mes = d.getUTCFullYear() * 12 + d.getUTCMonth() + 1;
  const ate = (o, campo, max) => (o?.[campo] > max ? { ...o, [campo]: max } : o);
  return { ...prog, diario: ate(prog.diario, 'dia', amanha), desafios: ate(prog.desafios, 'dia', amanha), recompensa: ate(prog.recompensa, 'dia', amanha), evento: ate(prog.evento, 'mes', mes) };
}
// junta o que está na conta com o que vem do telemóvel: nunca se perde um nível já passado
export function juntar(a, b) {
  const x = limpo(a), y = limpo(b), novo = y.t >= x.t ? y : x;
  const e = Array.from({ length: Math.max(x.e.length, y.e.length) }, (_, i) => Math.max(+(x.e[i] ?? 0), +(y.e[i] ?? 0))).join('');
  const falhas = { ...x.falhas };
  for (const [n, k] of Object.entries(y.falhas)) falhas[n] = Math.max(k, falhas[n] ?? 0);
  return { ...novo, e, falhas, desafios: juntarDesafios(x.desafios, y.desafios), evento: juntarEvento(x.evento, y.evento),
    recompensa: { dia: Math.max(x.recompensa.dia, y.recompensa.dia), n: Math.max(x.recompensa.n, y.recompensa.n) }, cheias: Math.max(x.cheias, y.cheias), combo: Math.max(x.combo, y.combo), serie: Math.max(x.serie, y.serie), max: Math.max(x.max, y.max), diario: y.diario.dia >= x.diario.dia ? y.diario : x.diario, vistos: [...new Set([...x.vistos, ...y.vistos])] };
}
// no pódio aparece o boneco e a moldura que cada um tem em uso
const aspeto = (eq) => ({ boneco: eq?.boneco, moldura: eq?.moldura });
const porTipo = (o) => Object.fromEntries(AJUDA_TIPOS.map((k) => [k, int(o?.[k], 0, 100_000, 0)]));
const estrelas = (e = '') => [...e].reduce((t, n) => t + +n, 0);
const pais = (x) => (typeof x === 'string' && /^[A-Z]{2}$/.test(x) ? x : null);
// Na classificação mundial e do país, o nível só sobe ao ritmo a que se consegue jogar (um a cada 15 s,
// com 5 de folga): o telemóvel pode mentir no progresso, mas não salta logo para o topo.
export function subirNaClassificacao(antes, prog, criado, agora = Date.now()) {
  const de = antes ?? { n: 1, t: Date.parse(criado) || agora };
  const n = Math.max(de.n, Math.min(prog.max, de.n + 5 + Math.floor((agora - de.t) / 15_000)));
  return { n, e: Math.min(estrelas(prog.e), 3 * (n - 1)), t: antes && n === antes.n ? antes.t : agora };
}

// as semanas começam à segunda-feira (UTC)
export const semanaDe = (agora = Date.now()) => Math.floor((agora / 86_400_000 + 3) / 7);
// quantos níveis subiu na classificação desde o início desta semana
export function semanaNaClassificacao(semana, antes, depois, agora = Date.now()) {
  const s = semanaDe(agora), base = semana?.s === s ? semana.n0 : antes?.n ?? 1;
  return { s, n0: base, p: Math.max(0, depois.n - base) };
}
// o resumo para o painel: até onde chegaram, onde pararam há mais de uma semana e onde encravam
export function funilDe({ max = [], falhas = {} } = {}) {
  const por = new Map(max.map((l) => [+l.n, l])), ultimo = Math.max(0, ...por.keys(), ...Object.keys(falhas).map(Number));
  const jogadores = max.reduce((t, l) => t + +l.t, 0);
  let antes = 0;
  const niveis = [];
  for (let n = 1; n <= ultimo; n++) {
    const l = por.get(n), chegaram = jogadores - antes, pararam = +(l?.p ?? 0), encravou = +(falhas[n] ?? 0);
    antes += +(l?.t ?? 0);
    if (pararam || encravou) niveis.push({ n, chegaram, pararam, falhas: encravou });
  }
  return { jogadores, niveis };
}

export function criarCarrinha({ armazem, gestao, utilizador, eAdmin, mutar, demais }) {
  async function classificacao(eu) {
    const amigos = (await Promise.all((eu.dados?.amigos ?? []).map((id) => armazem.porId(id))))
      .filter((c) => c && !c.dados?.bloqueado && c.dados?.carrinha && !haBloqueio(eu, c));
    return [eu, ...amigos].map((c) => ({
      codigo: codigoDe(c.id), nome: c.nome, avatar: c.avatar, eq: aspeto(c.dados?.eq), eu: c.id === eu.id, pais: c.dados?.pais ?? null,
      nivel: c.dados?.carrinha?.max ?? 1, estrelas: estrelas(c.dados?.carrinha?.e),
    })).sort((a, b) => b.nivel - a.nivel || b.estrelas - a.estrelas || a.nome.localeCompare(b.nome, 'pt'));
  }
  // os melhores do mundo (ou de um país) e o meu lugar; quem bloqueou ou foi bloqueado não aparece
  async function ranking(eu, onde, semana) {
    const r = semana ? await armazem.carrinhaSemana(semanaDe(), eu.id) : await armazem.carrinhaRanking(onde, eu.id);
    return {
      lista: r.lista.filter((l) => !haBloqueio(eu, { id: l.id, dados: { bloqueios: l.bloqueios } })).slice(0, 50)
        .map((l) => ({ codigo: codigoDe(l.id), nome: l.nome, avatar: l.avatar ?? 0, eq: aspeto(l.eq), eu: l.id === eu.id, pais: l.pais ?? null, nivel: l.n, estrelas: l.e })),
      posicao: r.posicao, total: r.total,
    };
  }
  return {
    async carrinha({ sessao, prog, ganhou, abriu, usadas, aba, regiao, meuPais, ocultar }) {
      // joga-se sem confirmar o email (a classificação é que só mostra contas confirmadas)
      const c = await utilizador(sessao, true);
      if (!c) return { erro: 'Volta a entrar na tua conta.' };
      const cfg = await gestao.ler();
      if (!podeJogar(cfg, c, eAdmin(c))) return { erro: emManutencaoJogo(cfg, 'carrinha') ? 'A Carrinha Cheia está em manutenção.' : 'Ainda não está disponível.', fechado: true };
      if (await demais('carr|' + c.id, 400, 60 * 60_000)) return { erro: 'Muitas tentativas. Espera um pouco.' };
      let eu = c;
      if (prog && typeof prog === 'object') eu = (await mutar(c.id, (d) => {
        d.carrinha = juntar(d.carrinha, semFuturo(prog));
        const antes = d.rank;
        d.rank = subirNaClassificacao(antes, d.carrinha, c.criado);
        d.semana = semanaNaClassificacao(d.semana, antes, d.rank);
        return true;
      })).c;
      // o país escolhido manda; até lá usa-se o da língua do telemóvel
      const escolha = pais(meuPais), palpite = pais(regiao);
      if (escolha || (palpite && !eu.dados?.pais) || typeof ocultar === 'boolean') eu = (await mutar(c.id, (d) => {
        if (escolha) d.pais = escolha;
        else if (palpite) d.pais ??= palpite;
        if (typeof ocultar === 'boolean') d.semRank = ocultar;
        return true;
      })).c;
      // o total gasto só pode subir, por isso repetir um pedido não gasta duas vezes
      if (usadas && typeof usadas === 'object') {
        const u = porTipo(usadas);
        eu = (await mutar(c.id, (d) => (d.usadas = Object.fromEntries(AJUDA_TIPOS.map((k) => [k, Math.max(u[k], d.usadas?.[k] ?? 0)]))))).c;
      }
      if (ganhou === true) gestao.contar('ronda_carrinha');
      if (abriu === true || ganhou === true) await mutar(c.id, (d) => anotar(d, 'carrinha', ganhou === true ? 'acabou' : 'abriu'));
      return {
        agora: Date.now(), // o dia dos prémios é o do servidor, não o do relógio do telemóvel
        prog: eu.dados?.carrinha ?? null, classificacao: await classificacao(eu),
        ...((aba === 'mundo' || aba === 'pais') && { ranking: await ranking(eu, aba === 'pais' ? eu.dados?.pais ?? 'ZZ' : null) }),
        ...(aba === 'semana' && { ranking: await ranking(eu, null, true) }),
        eu: { pais: eu.dados?.pais ?? null, oculto: !!eu.dados?.semRank, porConfirmar: !!eu.dados?.ativar, fora: !!eu.dados?.rankFora, nivel: eu.dados?.rank?.n ?? 1, estrelas: eu.dados?.rank?.e ?? 0 },
        saldo: { compradas: porTipo(eu.dados?.compradas), usadas: porTipo(eu.dados?.usadas) },
        venda: pag.ligados() && cfg.loja ? { packs: AJUDAS_PACKS, vendedor: pag.vendedor() } : null,
      };
    },
  };
}
