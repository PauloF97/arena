// Contas (email + palavra-passe) e estatísticas. No Render guardam-se no Supabase; no computador, num ficheiro.
import * as modelos from './emails.js';
import { Buffer } from 'node:buffer';
import { env } from './ambiente.js';
import { scrypt, randomBytes, randomInt, randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as eco from './economia.js';
import * as pag from './pagamentos.js';
import * as correio from './correio.js';
import { PACKS, ITEM, conteudoDoPack, precoPara, MAX_FAVORITOS, AJUDAS_PACKS, CATS_PREMIUM } from './public/catalogo.js';
import * as mercado from './mercado.js';
import { criarAmigos } from './amigos.js';
import { criarNotificacoes } from './notificacoes.js';
import { criarMensagens, emManutencao, SEM_MANUTENCAO } from './mensagens.js';
import { privacidade, semAcentos } from './privacidade.js';
import { criarGestao } from './gestao.js';
import { criarAdministracao } from './administracao.js';
import { criarErros } from './erros.js';
import { criarSugestoes } from './sugestoes.js';
import { criarProdutos } from './produtos.js';
import { criarCarrinha, podeJogar } from './carrinha.js';
import { criarPapoes } from './papoes.js';
import { criarDuelo } from './duelo.js';
import { anotar, JOGOS as COM_REGISTO } from './atividade.js';
import { idade } from './idade.js';
import { criarModeracao, temPalavrao, haBloqueio } from './moderacao.js';
import { PREMIUM } from './premium.js';
import { traduzido } from './public/traduzir.js';
import TRADUCOES from './traducoes-servidor.js';
import { traduzirBaralhos } from './gestao.js';
import { LINGUAS_CONTA } from './lingua-servidor.js';

const scryptP = promisify(scrypt);
const resumo = (t) => createHash('sha256').update(t).digest('hex');

/* ---------- armazenamento ---------- */
const SALA_PARADA_MS = 2 * 60 * 60 * 1000;
export function emMemoria(ficheiro = null) {
  const contas = new Map(), salas = new Map(), tentativas = new Map(), erros = new Map();
  if (ficheiro) try { for (const c of JSON.parse(readFileSync(ficheiro, 'utf8'))) contas.set(c.id, c); } catch { /* primeiro arranque */ }
  const gravarTudo = () => { if (!ficheiro) return; mkdirSync(dirname(ficheiro), { recursive: true }); writeFileSync(ficheiro, JSON.stringify([...contas.values()])); };
  const copia = (c) => (c ? structuredClone(c) : null);
  const porEmail = (email) => [...contas.values()].find((c) => c.email === email);
  // definições e contadores: ao lado do ficheiro das contas
  const extra = ficheiro ? ficheiro.replace(/\.json$/, '-extra.json') : null;
  let guardado = { config: {}, estat: [], mercado: { valor: {}, versao: 0 } };
  let push = null;
  if (extra) try { guardado = JSON.parse(readFileSync(extra, 'utf8')); } catch { /* primeiro arranque */ }
  const gravarExtra = () => { if (!extra) return; mkdirSync(dirname(extra), { recursive: true }); writeFileSync(extra, JSON.stringify(guardado)); };
  const hoje = () => new Date().toISOString().slice(0, 10);
  return {
    async criar({ email, nome, pass }) {
      if (porEmail(email)) return null;
      const c = { id: randomUUID(), email, nome, pass, avatar: 0, sessoes: [], jogos: 0, vitorias: 0, impostor: 0, dados: {}, versao: 0, criado: new Date().toISOString() };
      contas.set(c.id, c); gravarTudo(); return copia(c);
    },
    async porEmail(email) { return copia(porEmail(email)); },
    async porId(id) { return copia(contas.get(id)); },
    async porCodigo(codigo) { return copia([...contas.values()].find((c) => mercado.codigoDe(c.id) === codigo)); },
    async procurar(q) { return [...contas.values()].filter((c) => semAcentos(c.nome).includes(q)).slice(0, 200).map(copia); },
    async gravarDados(id, dados, versao) {
      const c = contas.get(id);
      if (!c || (c.versao ?? 0) !== versao) return false;
      Object.assign(c, { dados: structuredClone(dados), versao: versao + 1 }); gravarTudo(); return true;
    },
    async gravarPass(id, pass) { const c = contas.get(id); if (c) Object.assign(c, { pass, sessoes: [] }); gravarTudo(); },
    async porSessao(h) { return copia([...contas.values()].find((c) => c.sessoes.includes(h))); },
    async gravar(id, { nome, avatar, sessoes }) { const c = contas.get(id); if (c) Object.assign(c, { nome, avatar, sessoes }); gravarTudo(); },
    async online() { const agora = Date.now(); return [...contas.values()].filter((c) => agora - (c.dados.online ?? 0) < 150_000).length; },
    async comPush() { return [...contas.values()].filter((c) => c.dados.push?.length).map((c) => c.id); },
    async somar(id, { vitoria, impostor }) { const c = contas.get(id); if (c) { c.jogos++; c.vitorias += vitoria ? 1 : 0; c.impostor += impostor ? 1 : 0; } gravarTudo(); },
    async apagar(id) { contas.delete(id); gravarTudo(); },
    async salaLer(codigo) { return structuredClone(salas.get(codigo) ?? null); },
    async salaCriar(codigo, estado) {
      for (const [k, v] of salas) if (Date.now() - v.atividade > SALA_PARADA_MS) salas.delete(k);
      if (salas.has(codigo)) return false;
      salas.set(codigo, { estado: structuredClone(estado), versao: 0, atividade: Date.now() }); return true;
    },
    async salaGravar(codigo, estado, versao) {
      const g = salas.get(codigo);
      if (!g || g.versao !== versao) return false;
      salas.set(codigo, { estado: structuredClone(estado), versao: versao + 1, atividade: Date.now() }); return true;
    },
    async salaApagar(codigo) { salas.delete(codigo); },
    async salasContar() { return salas.size; },
    // conta mais uma tentativa e diz quantas houve nesta janela
    async limite(chave, janela) {
      const agora = Date.now(), l = (tentativas.get(chave) ?? []).filter((t) => agora - t < janela);
      if (tentativas.size > 10_000) tentativas.clear();
      l.push(agora); tentativas.set(chave, l); return l.length;
    },
    async limiteApagar(chave) { tentativas.delete(chave); },
    async mercadoLer() { return structuredClone(guardado.mercado ??= { valor: {}, versao: 0 }); },
    // grava o mercado e as contas de uma vez; se alguma coisa mudou entretanto, não grava nada
    async mercadoGravar(valor, versao, lista) {
      if ((guardado.mercado?.versao ?? 0) !== versao || lista.some((x) => (contas.get(x.id)?.versao ?? 0) !== x.versao || !contas.has(x.id))) return false;
      for (const x of lista) Object.assign(contas.get(x.id), { dados: structuredClone(x.dados), versao: x.versao + 1 });
      guardado.mercado = { valor: structuredClone(valor), versao: versao + 1 };
      gravarTudo(); gravarExtra(); return true;
    },
    async codigosCriar(lista) { guardado.codigos = [...lista.map((x) => ({ ...x, criado: new Date().toISOString(), usado: false })), ...(guardado.codigos ?? [])]; gravarExtra(); },
    async codigoLer(codigo) { const x = guardado.codigos?.find((c) => c.codigo === codigo); return x ? { item: x.item, usado: x.usado } : null; },
    async codigoUsar(codigo) { const x = guardado.codigos?.find((c) => c.codigo === codigo && !c.usado); if (!x) return null; x.usado = true; gravarExtra(); return x.item; },
    async codigosListar() { return structuredClone(guardado.codigos ?? []); },
    async codigoApagar(codigo) { guardado.codigos = (guardado.codigos ?? []).filter((c) => c.codigo !== codigo || c.usado); gravarExtra(); },
    async chavePush(nova) { guardado.push ??= push ?? nova; push = guardado.push ?? null; if (nova) gravarExtra(); return structuredClone(push); },
    async configLer() { return structuredClone(guardado.config); },
    async configGravar(valor) { guardado.config = structuredClone(valor); gravarExtra(); },
    async contar(chave, n) {
      const l = guardado.estat.find((x) => x.dia === hoje() && x.chave === chave);
      if (l) l.n += n; else guardado.estat.push({ dia: hoje(), chave, n });
      gravarExtra();
    },
    async estatLer(desde) { return guardado.estat.filter((x) => x.dia >= desde); },
    async erroJuntar(id, dados) {
      const agora = new Date().toISOString(), e = erros.get(id);
      erros.delete(id);
      erros.set(id, { ...dados, n: (e?.n ?? 0) + 1, primeiro: e?.primeiro ?? agora, ultimo: agora });
      if (erros.size > 200) erros.delete(erros.keys().next().value);
    },
    async errosLer() { return structuredClone([...erros.values()].reverse()); },
    async errosLimpar() { erros.clear(); },
    // no computador a foto vai dentro do próprio endereço
    async capaGravar(nome, bytes, tipo) { return `data:${tipo};base64,${bytes.toString('base64')}`; },
    async capaApagar() {},
    async exportar() { return structuredClone({ contas: [...contas.values()], config: guardado.config, mercado: guardado.mercado }); },
    async carrinhaSemana(semana, id) {
      const todos = [...contas.values()].filter((c) => c.dados.semana?.s === semana && c.dados.semana.p > 0 && !c.dados.bloqueado && !c.dados.ativar && !c.dados.semRank && !c.dados.rankFora)
        .sort((a, b) => b.dados.semana.p - a.dados.semana.p || b.dados.rank.e - a.dados.rank.e || String(a.id).localeCompare(String(b.id)));
      const i = todos.findIndex((c) => c.id === id);
      return { total: todos.length, posicao: i < 0 ? null : i + 1,
        lista: todos.slice(0, 80).map((c) => ({ id: c.id, nome: c.nome, avatar: c.avatar, eq: c.dados.eq ?? {}, pais: c.dados.pais, n: c.dados.semana.p, e: c.dados.rank.e, bloqueios: c.dados.bloqueios ?? [] })) };
    },
    async carrinhaFunil() {
      const d7 = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10), max = new Map(), falhas = {};
      for (const c of contas.values()) {
        const p = c.dados.carrinha;
        if (!p) continue;
        const l = max.get(p.max) ?? max.set(p.max, { n: p.max, t: 0, p: 0 }).get(p.max);
        l.t++; if ((c.dados.visto ?? '') < d7) l.p++;
        for (const [n, k] of Object.entries(p.falhas ?? {})) falhas[n] = (falhas[n] ?? 0) + k;
      }
      return { max: [...max.values()], falhas };
    },
    async carrinhaRanking(pais, id) {
      const todos = [...contas.values()].filter((c) => c.dados.rank && !c.dados.bloqueado && !c.dados.ativar && !c.dados.semRank && !c.dados.rankFora && (!pais || c.dados.pais === pais))
        .sort((a, b) => b.dados.rank.n - a.dados.rank.n || b.dados.rank.e - a.dados.rank.e || String(a.id).localeCompare(String(b.id)));
      const i = todos.findIndex((c) => c.id === id);
      return { total: todos.length, posicao: i < 0 ? null : i + 1,
        lista: todos.slice(0, 80).map((c) => ({ id: c.id, nome: c.nome, avatar: c.avatar, eq: c.dados.eq ?? {}, pais: c.dados.pais, n: c.dados.rank.n, e: c.dados.rank.e, bloqueios: c.dados.bloqueios ?? [] })) };
    },
    async listar(q, salto) {
      const t = q.toLowerCase(), l = [...contas.values()].filter((c) => c.email.includes(t) || c.nome.toLowerCase().includes(t)).reverse();
      return { total: l.length, contas: l.slice(salto, salto + 20).map((c) => ({ id: c.id, email: c.email, nome: c.nome, jogos: c.jogos, criado: c.criado, visto: c.dados.visto, bloqueado: !!c.dados.bloqueado })) };
    },
    async totais() {
      const l = [...contas.values()], d7 = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);
      const compras = l.flatMap((c) => c.dados.compras ?? []);
      return { contas: l.length, novasHoje: l.filter((c) => c.criado?.startsWith(hoje())).length, novas7: l.filter((c) => c.criado?.slice(0, 10) >= d7).length,
        ativasHoje: l.filter((c) => c.dados.visto === hoje()).length, ativas7: l.filter((c) => c.dados.visto >= d7).length, bloqueadas: l.filter((c) => c.dados.bloqueado).length,
        compras: compras.filter((x) => x.valor > 0).length, receita: compras.reduce((t, x) => t + x.valor, 0) };
    },
  };
}

export function noSupabase({ url, chave, segredo }) {
  async function rpc(fn, corpo) {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/jogatana_${fn}`, {
      method: 'POST', headers: { apikey: chave, authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_secret: segredo, ...corpo }), signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`jogatana_${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  // fotos de capa dos jogos: balde público do Storage
  const balde = `${url.replace(/\/$/, '')}/storage/v1/object`;
  async function ficheiro(caminho, metodo, corpo, tipo) {
    const r = await fetch(`${balde}/${caminho}`, { method: metodo, headers: { apikey: chave, authorization: `Bearer ${chave}`, ...(tipo ? { 'content-type': tipo, 'cache-control': 'max-age=31536000' } : {}) }, body: corpo, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`storage ${metodo} ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
  return {
    async capaGravar(nome, bytes, tipo) { await ficheiro(`jogatana-capas/${nome}`, 'POST', bytes, tipo); return `${balde}/public/jogatana-capas/${nome}`; },
    async capaApagar(endereco) {
      const nome = endereco.split('/jogatana-capas/')[1];
      if (nome) await ficheiro(`jogatana-capas/${nome}`, 'DELETE');
    },
    criar: ({ email, nome, pass }) => rpc('criar', { p_email: email, p_nome: nome, p_pass: pass }),
    porEmail: (email) => rpc('por_email', { p_email: email }),
    porSessao: (h) => rpc('por_sessao', { p_hash: h }),
    gravarPass: (id, pass) => rpc('gravar_pass', { p_id: id, p_pass: pass }),
    porId: (id) => rpc('por_id', { p_id: id }),
    porCodigo: (codigo) => rpc('por_codigo', { p_codigo: codigo }),
    procurar: async (q) => (await rpc('procurar', { p_q: q })) ?? [],
    gravarDados: (id, dados, versao) => rpc('gravar_dados', { p_id: id, p_dados: dados, p_versao: versao }),
    gravar: (id, { nome, avatar, sessoes }) => rpc('gravar', { p_id: id, p_nome: nome, p_avatar: avatar, p_sessoes: sessoes }),
    online: () => rpc('online'),
    comPush: () => rpc('com_push'),
    somar: (id, { vitoria, impostor }) => rpc('somar', { p_id: id, p_vitoria: vitoria, p_impostor: impostor }),
    apagar: (id) => rpc('apagar', { p_id: id }),
    salaLer: (codigo) => rpc('sala_ler', { p_codigo: codigo }),
    salaCriar: (codigo, estado) => rpc('sala_criar', { p_codigo: codigo, p_estado: estado }),
    salaGravar: (codigo, estado, versao) => rpc('sala_gravar', { p_codigo: codigo, p_estado: estado, p_versao: versao }),
    salaApagar: (codigo) => rpc('sala_apagar', { p_codigo: codigo }),
    salasContar: () => rpc('salas_contar', {}),
    limite: (chave, janela) => rpc('limite', { p_chave: chave, p_segundos: Math.round(janela / 1000) }),
    limiteApagar: (chave) => rpc('limite_apagar', { p_chave: chave }),
    ambienteLer: () => rpc('ambiente_ler', {}),
    configLer: () => rpc('config_ler', {}),
    mercadoLer: () => rpc('mercado_ler', {}),
    chavePush: (nova) => rpc('chave_push', { p_nova: nova }),
    codigosCriar: (lista) => rpc('codigos_criar', { p_lista: lista }),
    codigoLer: (codigo) => rpc('codigo_ler', { p_codigo: codigo }),
    codigoUsar: (codigo, conta) => rpc('codigo_usar', { p_codigo: codigo, p_conta: conta }),
    codigosListar: () => rpc('codigos_listar', {}),
    codigoApagar: (codigo) => rpc('codigo_apagar', { p_codigo: codigo }),
    mercadoGravar: (valor, versao, lista) => rpc('mercado_gravar', { p_valor: valor, p_versao: versao, p_contas: lista }),
    configGravar: (valor) => rpc('config_gravar', { p_valor: valor }),
    contar: (chave, n) => rpc('contar', { p_chave: chave, p_n: n }),
    estatLer: (desde) => rpc('estat_ler', { p_desde: desde }),
    erroJuntar: (id, dados) => rpc('erro_juntar', { p_id: id, p_dados: dados }),
    errosLer: () => rpc('erros_ler', {}),
    errosLimpar: () => rpc('erros_limpar', {}),
    carrinhaRanking: (pais, id) => rpc('carrinha_ranking', { p_pais: pais, p_id: id }),
    carrinhaSemana: (semana, id) => rpc('carrinha_semana', { p_semana: semana, p_id: id }),
    carrinhaFunil: () => rpc('carrinha_funil', {}),
    listar: (q, salto) => rpc('listar', { p_q: q, p_salto: salto }),
    totais: () => rpc('totais', {}),
    exportar: () => rpc('exportar', {}),
  };
}

export function armazemDoAmbiente(ambiente = env) {
  const { JOGATANA_SUPABASE_URL: url, JOGATANA_SUPABASE_KEY: chave, JOGATANA_DB_SECRET: segredo } = ambiente;
  if (url && chave && segredo) return noSupabase({ url, chave, segredo });
  return emMemoria(new URL('./data/contas.json', import.meta.url).pathname);
}

/* ---------- regras ---------- */
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,255}\.[^\s@<>"']{2,}$/;
const limparNome = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
const passValida = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72;
async function cifrar(pass, sal = randomBytes(16)) { return `s1$${sal.toString('hex')}$${(await scryptP(pass, sal, 32)).toString('hex')}`; }
async function confere(pass, guardada) {
  const [, sal, h] = guardada.split('$');
  const a = await scryptP(String(pass), Buffer.from(sal, 'hex'), 32), b = Buffer.from(h, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
const FALSA = `s1$${'00'.repeat(16)}$${'00'.repeat(32)}`;
// o que o próprio dono da conta vê
// administrador: o email está na lista E a pessoa provou que o lê (código de recuperação)
const admins = () => String(env.JOGATANA_ADMIN ?? '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
const eAdmin = (c) => !!c.dados?.emailOk && admins().includes(c.email);

// para as conquistas do perfil
const resumoCarrinha = (p) => p && { cheias: p.cheias ?? 0, combo: p.combo ?? 0, serie: p.serie ?? 0, niveis: Math.max(0, (p.max ?? 1) - 1), limpos: [...(p.e ?? '')].filter((x) => x === '3').length };
function publico(c) {
  const { moedas, inv, eq, caixas, pontos, seguidas, prenda, hoje, cats, compras, fixo, troc, xp, stats, tot, favoritos } = eco.estado(structuredClone(c.dados ?? {}));
  return { carrinha: resumoCarrinha(c.dados?.carrinha), desde: c.criado ?? null, fixo, troc, xp, stats, tot, favoritos, codigo: mercado.codigoDe(c.id), porAtivar: !!c.dados?.ativar, admin: eAdmin(c), nome: c.nome, email: c.email, avatar: c.avatar, jogos: c.jogos, vitorias: c.vitorias, impostor: c.impostor,
    moedas, inv, eq, caixas, pontos, seguidas, prenda, hoje, cats, comMoedas: eco.comMoedas(c.dados), priv: privacidade(c.dados), nAmigos: c.dados?.amigos?.length ?? 0, nPedidos: c.dados?.pedidos?.length ?? 0, nConvites: (c.dados?.convites ?? []).filter((x) => Date.now() - x.quando < 15 * 60_000).length, temData: !!c.dados?.nasc, temTudo: !!c.dados?.tudo, adulto: idade(c.dados?.nasc) >= 18, compras: compras.map(({ pack, valor, quando, devolvida }) => ({ pack, valor, quando, ...(devolvida !== undefined && { devolvida }) })) };
}
const erro = (msg) => ({ erro: msg });

const CODIGO_MS = 15 * 60_000;
const ATIVAR_MS = 30 * 60_000;
const DIA_MS = 24 * 60 * 60_000;
// a sessão do administrador não dura para sempre: ao fim deste tempo volta a entrar, com código
const SESSAO_ADMIN_MS = 30 * DIA_MS;
const novoCodigo = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

// email: { ligado(), enviar({ para, assunto, texto, html }) }
// adiar: trabalho que não atrasa a resposta (no Supabase é preciso avisar que ainda está a correr)
export function criarContas(armazem = emMemoria(), email = correio, { adiar = (p) => p, enviarPush } = {}) {
  // conta a tentativa e diz se já passou do limite
  const demais = async (chave, max, janela = 15 * 60_000) => (await armazem.limite(resumo(chave), janela)) > max;
  const MUITAS = erro('Muitas tentativas. Espera um pouco.');

  // o plano de email só envia 100 por dia: os pedidos de códigos ficam em 80, o resto é para compras e para o administrador
  const codigosDemais = async (ip, quem) => (await demais('mail|' + ip, 15, DIA_MS)) || demais('mail|' + quem, 5, DIA_MS);
  const semCorreio = () => demais('mail', 80, DIA_MS);
  const sessaoNoPrazo = (c, sessao) => !admins().includes(c.email) || Date.now() - (c.dados?.admEm?.[resumo(sessao)] ?? 0) < SESSAO_ADMIN_MS;

  async function abrirSessao(c) {
    const sessao = randomBytes(32).toString('hex');
    if (admins().includes(c.email)) await mutar(c.id, (d) => {
      const agora = Date.now(), vivas = Object.entries(d.admEm ?? {}).filter(([, quando]) => agora - quando < SESSAO_ADMIN_MS).slice(-4);
      d.admEm = { ...Object.fromEntries(vivas), [resumo(sessao)]: agora };
      return true;
    });
    await armazem.gravar(c.id, { nome: c.nome, avatar: c.avatar, sessoes: [...c.sessoes, resumo(sessao)].slice(-5) });
    return { sessao, conta: publico(c) };
  }
  // uma conta por ativar pode jogar (`jogador`); o mercado, os amigos, as prendas e as compras pedem o email confirmado
  const utilizador = async (sessao, mesmoPorAtivar = false) => {
    const c = typeof sessao === 'string' && /^[0-9a-f]{64}$/.test(sessao) ? await armazem.porSessao(resumo(sessao)) : null;
    return !c || c.dados?.bloqueado || (c.dados?.ativar && !mesmoPorAtivar) || !sessaoNoPrazo(c, sessao) ? null : c;
  };
  const jogador = (sessao) => utilizador(sessao, true);
  const correioLigado = () => email.ligado();
  const gestao = criarGestao(armazem, adiar);
  // sem esperar: um email que falha não estraga a operação (nem revela se a conta existe)
  const mandar = (para, modelo, dados) => {
    if (email.ligado()) adiar(email.enviar({ para, ...modelo({ vendedor: pag.vendedor(), ...dados }) }).catch((e) => console.error(e.message)));
  };
  async function mandarAtivacao(c) {
    const codigo = novoCodigo();
    const m = await mutar(c.id, (d) => (d.ativar = { h: resumo(c.id + codigo), ate: Date.now() + ATIVAR_MS, n: 0 }));
    mandar(c.email, modelos.ativacao, { nome: c.nome, lingua: c.dados?.lingua, codigo });
    return m;
  }

  // lê, altera e grava os dados; se alguém gravou entretanto, repete
  async function mutar(id, fn) {
    for (let i = 0; i < 6; i++) {
      const c = await armazem.porId(id);
      if (!c) return null;
      const d = eco.estado(c.dados ?? {});
      const r = fn(d);
      if (r === null || r === false) return { r: null, c };
      if (await armazem.gravarDados(id, d, c.versao ?? 0)) return { r, c: { ...c, dados: d } };
    }
    throw new Error('demasiadas gravações ao mesmo tempo');
  }
  async function jogo(sessao, fn, msg, quem = jogador) {
    const c = await quem(sessao);
    if (!c) return erro('Volta a entrar na tua conta.');
    const m = await mutar(c.id, fn);
    return m?.r == null ? erro(msg) : { conta: publico(m.c), premio: m.r };
  }
  const entregar = async (p) => {
    if (!p) return null;
    const m = await mutar(p.conta, (d) => eco.entregarPack(d, p));
    if (m?.r) {
      gestao.contar('compra'); gestao.contar('receita', p.valor);
      const pack = gestao.packs(await gestao.ler()).find((x) => x.id === p.pack) ?? AJUDAS_PACKS.find((x) => x.id === p.pack);
      mandar(m.c.email, modelos.compra, { nome: m.c.nome, lingua: m.c.dados?.lingua, pack: pack?.nome ?? p.pack, valor: p.valor, referencia: String(p.sessao).slice(-12), quando: new Date().toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon' }) });
    }
    return m;
  };
  // encomenda paga de um produto físico; a mesma sessão só conta uma vez
  const encomenda = async (p) => {
    if (!p) return null;
    const m = await mutar(p.conta, (d) => {
      if ((d.encomendas ??= []).some((x) => x.sessao === p.sessao)) return false;
      d.encomendas.push({ sessao: p.sessao, produto: p.produto, nome: p.nome, valor: p.valor, quando: Date.now(), estado: 'por enviar' });
      return true;
    });
    if (m?.r) {
      gestao.contar('encomenda'); gestao.contar('receita', p.valor);
      const dados = { produto: p.nome, valor: p.valor, referencia: String(p.sessao).slice(-12) };
      mandar(m.c.email, modelos.encomenda, { nome: m.c.nome, lingua: m.c.dados?.lingua, ...dados });
      mandar(pag.vendedor().contacto, modelos.encomendaNova, { nome: m.c.nome, ...dados });
    }
    return m;
  };
  const devolver = async (pagamento) => {
    const p = await pag.sessaoDoPagamento(pagamento);
    if (!p) return; // não é da Jogatana
    if (p.produto) {
      // a Stripe pode repetir o aviso: só desconta uma vez
      const m = await mutar(p.conta, (d) => { const e = d.encomendas?.find((x) => x.sessao === p.sessao); if (!e || e.estado === 'devolvida') return false; e.estado = 'devolvida'; return e.valor; });
      if (m?.r) { gestao.contar('encomenda', -1); gestao.contar('receita', -m.r); }
      return;
    }
    const m = await mutar(p.conta, (d) => eco.retirarPack(d, p));
    if (m?.r?.valor) { gestao.contar('compra', -1); gestao.contar('receita', -m.r.valor); }
  };
  // lê o mercado, aplica a operação e grava tudo junto; se alguém mexeu entretanto, repete
  async function negociar(fn, eu, args) {
    for (let i = 0; i < 8; i++) {
      const guardado = await armazem.mercadoLer(), m = mercado.vazio(guardado.valor), lidas = new Map();
      const pegar = async (id) => {
        if (!lidas.has(id)) {
          const c = await armazem.porId(id);
          lidas.set(id, c ? { id, versao: c.versao ?? 0, dados: eco.estado(c.dados ?? {}) } : null);
        }
        return lidas.get(id)?.dados ?? null;
      };
      const r = await fn(m, pegar, eu, args);
      if (r.erro) return r;
      if (await armazem.mercadoGravar(m, guardado.versao, [...lidas.values()].filter(Boolean))) return r;
    }
    return erro('O mercado está muito concorrido. Tenta outra vez.');
  }
  const verMercado = async (c) => {
    const [g, atual] = [await armazem.mercadoLer(), await armazem.porId(c.id)];
    return { conta: publico(atual), ...mercado.vista(mercado.vazio(g.valor), c) };
  };
  const noMercado = (fn) => async (args) => {
    const c = await utilizador(args.sessao);
    if (!c) return erro('Volta a entrar na tua conta.');
    if (await demais('merc|' + c.id, 60, 60_000)) return MUITAS;
    const r = await negociar(fn, c, args);
    return r.erro ? r : verMercado(c);
  };
  const esquecer = (c) => negociar(mercado.esquecer, c, {});

  const notificacoes = criarNotificacoes({ armazem, utilizador, mutar, demais, gestao, adiar, enviar: enviarPush });
  const { notificar } = notificacoes;
  const amigos = criarAmigos({ armazem, utilizador, mutar, demais, gestao, publico, notificar, moderacao: { denunciar: (...a) => moderacao.denunciar(...a), bloquear: (...a) => moderacao.bloquear(...a) } });
  // um aviso no telemóvel do dono, no máximo um de 10 em 10 minutos por assunto
  async function avisarDonos(chave, aviso) {
    if (await demais(chave, 1, 10 * 60_000)) return;
    for (const para of admins()) {
      const dono = await armazem.porEmail(para);
      if (dono) notificar(dono.id, 'admin', aviso);
    }
  }
  const moderacao = criarModeracao({ armazem, utilizador: jogador, mutar, demais, codigoDe: mercado.codigoDe, avisarDonos });
  const sugestoes = criarSugestoes({ utilizador: jogador, mutar, demais, avisarDonos });

  // trocas e vendas: além de fazer a operação, avisa a outra pessoa
  const proporNoMercado = noMercado(mercado.propor), aceitarNoMercado = noMercado(mercado.aceitar), comprarNoMercado = noMercado(mercado.comprar);
  async function propor(args) {
    const c = await utilizador(args.sessao);
    if (!c) return erro('Volta a entrar na tua conta.');
    const codigo = String(args.para ?? '').trim().toUpperCase(), valido = /^[0-9A-F]{8}$/.test(codigo) && codigo !== mercado.codigoDe(c.id);
    const alvo = valido ? await armazem.porCodigo(codigo) : null;
    if (valido && (!alvo || alvo.dados?.bloqueado)) return erro('Não há ninguém com esse código.');
    if (alvo && haBloqueio(c, alvo)) return erro('Não podes trocar com essa pessoa.');
    if (alvo && privacidade(alvo.dados).soAmigos && !(alvo.dados?.amigos ?? []).includes(c.id)) return erro('Essa pessoa só aceita trocas de amigos.');
    const r = await proporNoMercado({ ...args, paraNome: alvo?.nome });
    if (!r.erro && alvo) notificar(alvo.id, 'trocas', { titulo: 'Proposta de troca', corpo: `${c.nome} quer trocar contigo.`, abrir: 'trocas' });
    return r;
  }
  async function aceitar(args) {
    const t = mercado.vazio((await armazem.mercadoLer()).valor).trocas.find((x) => x.id === args.troca);
    const r = await aceitarNoMercado(args);
    if (!r.erro && t) notificar(t.de, 'trocas', { titulo: 'Troca feita!', corpo: `Recebeste: ${[].concat(t.quero).map((id) => ITEM[id]?.nome).join(', ')}.`, abrir: 'trocas' });
    return r;
  }
  async function comprar(args) {
    const a = mercado.vazio((await armazem.mercadoLer()).valor).anuncios.find((x) => x.id === args.anuncio);
    const r = await comprarNoMercado(args);
    if (!r.erro && a) notificar(a.vendedor, 'trocas', { titulo: 'Vendeste um item!', corpo: `${ITEM[a.item]?.nome ?? 'O teu item'} foi comprado.`, abrir: 'mercado' });
    return r;
  }

  // avisa no telemóvel quem escolheu receber (de 20 em 20, sem atrasar o painel)
  async function avisarTodos(ids, aviso) {
    const lista = ids ?? (await armazem.comPush());
    adiar((async () => {
      for (let i = 0; i < lista.length; i += 20) {
        await Promise.all(lista.slice(i, i + 20).map(async (id) => {
          const c = await armazem.porId(id);
          if (c && privacidade(c.dados).n_avisos) await notificacoes.mandar(id, aviso);
        }));
      }
    })().catch((e) => console.error('push:', e.message)));
  }
  const administracao = criarAdministracao({ armazem, gestao, mutar, esquecer, avisarTodos, abertas: () => armazem.salasContar() });

  const erros = criarErros({ armazem, demais });
  const OPS = {
    ...erros.OPS,
    ...sugestoes.OPS,
    ...criarProdutos({ armazem, gestao, pag, utilizador, eAdmin, mutar, demais, publico }),
    ...criarCarrinha({ armazem, gestao, utilizador, eAdmin, mutar, demais }),
    ...criarPapoes({ armazem, gestao, utilizador, eAdmin, mutar, demais }),
    ...criarDuelo({ armazem, gestao, utilizador, eAdmin, demais }),
    ...amigos.OPS,
    ...moderacao.OPS,
    ...notificacoes.OPS,
    ...criarMensagens({ gestao, utilizador, mutar, demais, publico }).OPS,
    // responde sempre o mesmo, exista a conta ou não
    async recuperar({ email: para }, ip) {
      if (!email.ligado()) return erro('A recuperação por email ainda não está ligada.');
      para = String(para ?? '').trim().toLowerCase().slice(0, 120);
      if (!EMAIL.test(para)) return erro('Esse email não parece válido.');
      if (await demais('rec|' + ip, 10, 60 * 60_000) || await demais('rec|' + para, 3, 60 * 60_000) || await codigosDemais(ip, para)) return MUITAS;
      const c = await armazem.porEmail(para);
      if (c && !(await semCorreio())) {
        const codigo = novoCodigo();
        await mutar(c.id, (d) => (d.recup = { h: resumo(c.id + codigo), ate: Date.now() + CODIGO_MS, n: 0 }));
        mandar(para, modelos.recuperacao, { nome: c.nome, lingua: c.dados?.lingua, codigo });
      }
      return { ok: true };
    },
    async redefinir({ email: para, codigo, pass }, ip) {
      para = String(para ?? '').trim().toLowerCase().slice(0, 120);
      if (!passValida(pass)) return erro('A palavra-passe tem de ter entre 8 e 72 caracteres.');
      if (await demais('red|' + ip, 20) || await demais('red|' + para, 10)) return MUITAS;
      const mau = erro('Código errado ou fora de prazo. Pede um novo.');
      const c = await armazem.porEmail(para);
      if (!c) return mau;
      // conta a tentativa antes de comparar: 5 por código
      const m = await mutar(c.id, (d) => {
        const r = d.recup;
        if (!r || r.ate < Date.now() || r.n >= 5) return null;
        r.n++;
        const certo = r.h === resumo(c.id + String(codigo ?? '').trim());
        if (certo) { delete d.recup; delete d.ativar; d.emailOk = true; }
        return { certo };
      });
      if (!m?.r?.certo) return mau;
      await armazem.gravarPass(c.id, await cifrar(pass));
      await armazem.limiteApagar(resumo(`${ip}|${para}`));
      if (m.c.dados?.bloqueado) return erro('Esta conta está bloqueada.');
      mandar(para, modelos.passeMudada, { nome: m.c.nome, lingua: m.c.dados?.lingua });
      return abrirSessao({ ...m.c, sessoes: [] });
    },
    async ativar({ sessao, codigo }, ip) {
      const c = await utilizador(sessao, true);
      if (!c) return erro('Volta a entrar na tua conta.');
      if (!c.dados?.ativar) return { conta: publico(c) };
      if (await demais('atv|' + ip, 20) || await demais('atv|' + c.id, 15)) return MUITAS;
      // conta a tentativa antes de comparar: 5 por código
      const m = await mutar(c.id, (d) => {
        const r = d.ativar;
        if (!r || r.ate < Date.now() || r.n >= 5) return null;
        r.n++;
        const certo = r.h === resumo(c.id + String(codigo ?? '').trim());
        if (certo) { delete d.ativar; d.emailOk = true; }
        return { certo };
      });
      if (!m?.r?.certo) return erro('Código errado ou fora de prazo. Pede um novo.');
      mandar(c.email, modelos.boasVindas, { nome: c.nome, lingua: c.dados?.lingua });
      return { conta: publico(m.c) };
    },
    async reenviar({ sessao }, ip) {
      const c = await utilizador(sessao, true);
      if (!c?.dados?.ativar) return erro('Volta a entrar na tua conta.');
      if (await demais('ree|' + ip, 20, 60 * 60_000) || await demais('ree|' + c.id, 3, 60 * 60_000) || await codigosDemais(ip, c.id) || await semCorreio()) return MUITAS;
      await mandarAtivacao(c);
      return { ok: true };
    },
    prenda: ({ sessao }) => jogo(sessao, (d) => eco.prenda(d), 'Já recebeste a prenda de hoje.', utilizador),
    missao: ({ sessao, id }) => jogo(sessao, (d) => eco.missao(d, id), 'Essa missão ainda não está feita.'),
    abrir: ({ sessao, tipo }) => jogo(sessao, (d) => eco.abrirCaixa(d, tipo), 'Não tens caixas desse tipo.'),
    async mercado({ sessao }) {
      const c = await utilizador(sessao);
      return c ? verMercado(c) : erro('Volta a entrar na tua conta.');
    },
    anunciar: noMercado(mercado.anunciar),
    retirar: noMercado(mercado.retirar),
    comprar,
    propor,
    aceitar,
    recusar: noMercado(mercado.recusar),
    colecao: ({ sessao, id }) => jogo(sessao, (d) => eco.reclamar(d, id), 'Ainda não completaste essa coleção.'),
    vender: ({ sessao, id }) => jogo(sessao, (d) => eco.vender(d, id), 'Não tens nenhuma cópia que possas vender.'),
    favorito: ({ sessao, id }) => jogo(sessao, (d) => eco.favorito(d, id, MAX_FAVORITOS) || null, `Só podes ter ${MAX_FAVORITOS} favoritos.`),
    equipar: ({ sessao, tipo, id }) => jogo(sessao, (d) => eco.equipar(d, tipo, id) || null, 'Ainda não tens esse item.'),
    // moedas por um baralho pago ou por uma ajuda da Carrinha Cheia
    async trocar({ sessao, tipo, id }) {
      const c = await utilizador(sessao);
      if (!c) return erro('Volta a entrar na tua conta.');
      const cfg = await gestao.ler();
      if (tipo === 'ajuda') { if (!podeJogar(cfg, c, eAdmin(c))) return erro('Ainda não está disponível.'); }
      else if (tipo === 'cat') { if (!CATS_PREMIUM.some((x) => x.id === id)) return erro('Não existe.'); }
      else if (tipo !== 'baralho' || !gestao.visiveis(cfg, 'pago').some((b) => b.id === id)) return erro('Não existe.');
      let falha = null;
      const m = await mutar(c.id, (d) => {
        falha = tipo === 'ajuda' ? eco.trocarAjuda(d, id) : eco.trocarBaralho(d, tipo, id);
        return !falha;
      });
      return falha ? erro(falha) : { conta: publico({ ...c, ...m.c }) };
    },
    // ronda jogada num só telemóvel (o servidor não a vê, por isso há intervalo mínimo e limite diário)
    async atividade({ sessao, jogo: qual }) {
      const c = await utilizador(sessao);
      if (!c || !COM_REGISTO.includes(qual)) return { ok: false };
      if (await demais('ativ|' + c.id, 200, 60 * 60_000)) return { ok: false };
      await mutar(c.id, (d) => anotar(d, qual, 'abriu'));
      gestao.contar(`abriu_${qual}`);
      return { ok: true };
    },
    ronda: async ({ sessao, vitoria, jogo: qual, impostor }) => {
      const quem = await utilizador(sessao);
      if (quem && !(await demais('acab|' + quem.id, 200, 60 * 60_000))) await mutar(quem.id, (d) => anotar(d, COM_REGISTO.includes(qual) ? qual : 'farsante', 'acabou'));
      const r = await jogo(sessao, (d) => {
      if (Date.now() - (d.ultima ?? 0) < eco.INTERVALO_MS) return null;
      d.ultima = Date.now();
      gestao.contar(`ronda_${['testa', 'nunca', 'provavel'].includes(qual) ? qual : 'farsante'}`);
      return eco.premiarRonda(d, vitoria === true, Date.now(), { jogo: ['testa', 'nunca', 'provavel'].includes(qual) ? qual : 'farsante', impostor: impostor === true });
      }, 'Ronda demasiado rápida para dar prémio.');
      if (r.erro) return r;
      const c = await jogador(sessao), boasVindas = await amigos.primeiraRonda(c.id);
      return boasVindas ? { conta: publico(await armazem.porId(c.id)), premio: { ...r.premio, caixas: [...r.premio.caixas, boasVindas.caixa] } } : r;
    },
    // contas antigas sem data: indica-se uma vez, no perfil, e não se muda
    nascimento: ({ sessao, nasc }) => jogo(sessao, (d) => (d.nasc || idade(nasc) === null ? null : (d.nasc = nasc)), 'Essa data não é válida.'),
    async palavras({ sessao, loja, lingua }) {
      const c = await jogador(sessao);
      const cats = c?.dados?.cats ?? [], cfg = await gestao.ler(), todas = eco.catsDe(c?.dados), soltos = eco.comMoedas(c?.dados).baralhos;
      const pagos = gestao.visiveis(cfg, 'pago').filter((b) => cats.length || soltos.includes(b.id));
      return {
        categorias: PREMIUM.filter((x) => todas.includes(x.id)).map((x) => traduzido(x, TRADUCOES[lingua]?.farsante)),
        testa: traduzirBaralhos([...(!loja && idade(c?.dados?.nasc) >= 18 ? gestao.adultos(cfg) : []), ...pagos], cfg, lingua),
        trancados: c ? traduzirBaralhos(gestao.trancados(cfg, cats.length > 0).filter((b) => !soltos.includes(b.id)).map((b) => ({ ...b })), cfg, lingua) : [],
      };
    },
    async loja() { return { aberta: pag.ligados() && (await gestao.ler()).loja, vendedor: pag.vendedor() }; },
    config: () => gestao.publica(),
    async admin({ sessao, acao, ...dados }) {
      const c = await utilizador(sessao);
      if (!c || !eAdmin(c)) return erro('Sem acesso.');
      if (!Object.hasOwn(administracao, acao)) return erro('Não existe.');
      return administracao[acao](dados, c);
    },
    async checkout({ sessao, pack, aceito, lingua }, ip) {
      const c = await utilizador(sessao);
      if (!c) return erro('Volta a entrar na tua conta.');
      const cfg = await gestao.ler();
      if (!pag.ligados() || !cfg.loja) return erro('A loja está fechada.');
      const ajudas = AJUDAS_PACKS.find((x) => x.id === pack);
      if (ajudas) {
        // só quem pode jogar a Carrinha Cheia as pode comprar
        if (!podeJogar(cfg, c, eAdmin(c))) return erro('Esse pack não está à venda.');
        if (aceito !== true) return erro('Confirma que aceitas as condições de compra.');
        if (await demais('compra|' + c.id, 10, 60 * 60_000)) return MUITAS;
        gestao.contar('checkout');
        return { url: await pag.criarCompra(c.id, { ...ajudas, volta: 'carrinha/' }, undefined, lingua) };
      }
      const escolhido = gestao.packs(cfg).find((x) => x.id === pack && x.ativo);
      if (!escolhido) return erro('Esse pack não está à venda.');
      if (aceito !== true) return erro('Confirma que aceitas as condições de compra.');
      const q = conteudoDoPack(pack), d = eco.estado(structuredClone(c.dados ?? {}));
      if (q.itens.every((i) => d.inv.includes(i)) && q.cats.every((i) => d.cats.includes(i))) return erro('Já tens este pack.');
      if (await demais('compra|' + c.id, 10, 60 * 60_000)) return MUITAS;
      gestao.contar('checkout');
      return { url: await pag.criarCompra(c.id, { ...escolhido, preco: precoPara(escolhido, d.tudo) }, undefined, lingua) };
    },
    async confirmar({ sessao, compra }) {
      const c = await utilizador(sessao);
      if (!c || !pag.ligados()) return erro('Volta a entrar na tua conta.');
      if (await demais('conf|' + c.id, 20)) return MUITAS;
      const s = await pag.procurarSessao(String(compra)), fisico = pag.encomendaPaga(s);
      if (fisico?.conta === c.id) { await encomenda(fisico); return { conta: publico(await armazem.porId(c.id)), encomenda: true }; }
      const p = pag.paga(s);
      if (!p || p.conta !== c.id) return erro('O pagamento ainda não está confirmado.');
      await entregar(p);
      return { conta: publico(await armazem.porId(c.id)) };
    },
    async registar({ nome, email, pass, consentimento, nasc, convite, lingua }, ip) {
      nome = limparNome(nome); email = String(email ?? '').trim().toLowerCase();
      if (!nome) return erro('Escreve o teu nome.');
      if (temPalavrao(nome)) return erro('Escolhe outro nome.');
      if (email.length > 120 || !EMAIL.test(email)) return erro('Esse email não parece válido.');
      if (!passValida(pass)) return erro('A palavra-passe tem de ter entre 8 e 72 caracteres.');
      if (consentimento !== true) return erro('Tens de aceitar as condições e a política de privacidade.');
      const anos = idade(nasc);
      if (anos === null) return erro('Indica a tua data de nascimento.');
      if (anos < 13) return erro('Para criar conta é preciso ter 13 anos ou mais.');
      if (!(await gestao.ler()).registos && !admins().includes(email)) return erro('Os registos estão fechados de momento.');
      if (await demais('reg|' + ip, 20, 60 * 60_000) || await demais('reg', 200, 60 * 60_000)) return MUITAS;
      const c = await armazem.criar({ email, nome, pass: await cifrar(pass) });
      if (!c) return erro('Já existe uma conta com esse email.');
      gestao.contar('registo');
      const quem = await amigos.convidante(convite);
      let m = await mutar(c.id, (d) => { d.nasc = nasc; d.visto = new Date().toISOString().slice(0, 10); if (LINGUAS_CONTA.includes(lingua)) d.lingua = lingua; if (quem && quem !== c.id) d.convidadoPor = quem; return true; });
      if (correioLigado()) m = await mutar(c.id, (d) => (d.ativar = { h: '', ate: 0, n: 0 }));
      return abrirSessao({ ...c, ...m.c });
    },
    async entrar({ email, pass, codigo }, ip) {
      email = String(email ?? '').trim().toLowerCase().slice(0, 120);
      if (await demais(`${ip}|${email}`, 5) || await demais('email|' + email, 25)) return MUITAS;
      const c = await armazem.porEmail(email);
      // calcula sempre, para o tempo de resposta não revelar se o email existe
      const certa = await confere(String(pass ?? '').slice(0, 72), c?.pass ?? FALSA);
      if (!c || !certa) return erro('Email ou palavra-passe errados.');
      await armazem.limiteApagar(resumo(`${ip}|${email}`));
      if (c.dados?.bloqueado) return erro('Esta conta está bloqueada.');
      if (!admins().includes(email) || !correioLigado()) return abrirSessao(c);
      // administrador: a palavra-passe não chega, é preciso o código enviado para o email
      if (!codigo) {
        if (await demais('adm|' + c.id, 6, 60 * 60_000)) return MUITAS;
        const novo = novoCodigo();
        await mutar(c.id, (d) => (d.adm = { h: resumo(c.id + novo), ate: Date.now() + CODIGO_MS, n: 0 }));
        mandar(email, modelos.entradaAdmin, { nome: c.nome, codigo: novo });
        return { pedirCodigo: true };
      }
      const m = await mutar(c.id, (d) => {
        const r = d.adm;
        if (!r || r.ate < Date.now() || r.n >= 5) return null;
        r.n++;
        const certo = r.h === resumo(c.id + String(codigo).trim());
        if (certo) { delete d.adm; delete d.ativar; d.emailOk = true; }
        return { certo };
      });
      return m?.r?.certo ? abrirSessao({ ...c, ...m.c }) : erro('Código errado ou fora de prazo. Volta a entrar para receberes outro.');
    },
    async eu({ sessao, lingua }) {
      let c = await utilizador(sessao, true);
      // a língua em que usa a aplicação: é nela que seguem os emails e as notificações
      if (c && LINGUAS_CONTA.includes(lingua) && (c.dados?.lingua ?? 'pt') !== lingua) c = (await mutar(c.id, (d) => (d.lingua = lingua))).c;
      const hoje = new Date().toISOString().slice(0, 10);
      if (c && c.dados?.visto !== hoje) c = (await mutar(c.id, (d) => (d.visto = hoje))).c;
      return c ? { conta: publico(c) } : { conta: null };
    },
    async perfil({ sessao, nome, avatar }) {
      const c = await jogador(sessao);
      if (!c) return erro('Volta a entrar na tua conta.');
      if (temPalavrao(limparNome(nome))) return erro('Escolhe outro nome.');
      c.nome = limparNome(nome) || c.nome;
      if (Number.isInteger(avatar) && avatar >= 0 && avatar < 8) c.avatar = avatar;
      await armazem.gravar(c.id, c);
      return { conta: publico(c) };
    },
    async sair({ sessao }) {
      const c = await utilizador(sessao, true);
      if (c) await armazem.gravar(c.id, { ...c, sessoes: c.sessoes.filter((h) => h !== resumo(sessao)) });
      return { ok: true };
    },
    async apagar({ sessao, pass }, ip) {
      const c = await utilizador(sessao, true);
      if (!c) return erro('Volta a entrar na tua conta.');
      if (await demais(`apagar|${ip}|${c.id}`, 5)) return MUITAS;
      if (!(await confere(String(pass ?? '').slice(0, 72), c.pass))) return erro('Palavra-passe errada.');
      await esquecer(c);
      await amigos.esquecer(c);
      await armazem.apagar(c.id);
      // só a quem confirmou que o email é seu
      if (!c.dados?.ativar) mandar(c.email, modelos.contaApagada, { nome: c.nome, lingua: c.dados?.lingua });
      return { ok: true };
    },
  };

  return {
    utilizador,
    jogador,
    gestao,
    demais,
    moderacao,
    erros,
    porId: (id) => armazem.porId(id),
    existe: (op) => Object.hasOwn(OPS, op),
    executar: async (op, corpo, ip) => {
      // em manutenção só passa o essencial; o administrador continua a poder usar tudo
      if (!SEM_MANUTENCAO.includes(op) && emManutencao(await gestao.ler())) {
        const c = await utilizador(corpo.sessao);
        if (!c || !eAdmin(c)) return { erro: 'A Jogatana está em manutenção. Volta daqui a pouco.', manutencao: true };
      }
      return OPS[op](corpo, ip);
    },
    eAdmin,
    emManutencao: async () => emManutencao(await gestao.ler()),
    premiar: async (id, vitoria, extra) => {
      const r = (await mutar(id, (d) => eco.premiarRonda(d, vitoria, Date.now(), extra)))?.r, extraCaixa = await amigos.primeiraRonda(id);
      return r && extraCaixa ? { ...r, caixas: [...r.caixas, extraCaixa.caixa] } : r;
    },
    somar: (id, r) => armazem.somar(id, r).catch((e) => console.error('estatísticas:', e.message)),
    anotar: (id, qual) => mutar(id, (d) => anotar(d, qual, 'acabou')).catch((e) => console.error('atividade:', e.message)),
    // aviso da Stripe: devolve o código HTTP
    async aviso(corpo, assinatura) {
      if (corpo.length > 200_000) return 413;
      const ev = pag.verificarAviso(corpo, assinatura, env.JOGATANA_STRIPE_WEBHOOK ?? env.STRIPE_WEBHOOK_SECRET);
      if (!ev) return 400;
      try {
        if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') { await entregar(pag.paga(ev.data.object)); await encomenda(pag.encomendaPaga(ev.data.object)); }
        // só conta o reembolso por inteiro
        if (ev.type === 'charge.dispute.created' || (ev.type === 'charge.refunded' && ev.data.object.refunded)) await devolver(ev.data.object.payment_intent);
        return 200;
      } catch (e) { console.error('stripe:', e.message); return 500; }
    },
  };
}
