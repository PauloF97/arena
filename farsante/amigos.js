// Amigos, convites para salas e o prémio de quem traz gente nova.
// Na conta: d.amigos = [ids], d.pedidos = [ids de quem pediu], d.convites = [convites para salas].
import * as eco from './economia.js';
import { haBloqueio } from './moderacao.js';
import { codigoDe } from './mercado.js';
import { privacidade, presenca, semAcentos, PRIVACIDADE, JOGOS_PRESENCA } from './privacidade.js';
import { ITEM, nivel } from './public/catalogo.js';

export const MAX_AMIGOS = 50, MAX_PEDIDOS = 30, CONVITE_MS = 15 * 60_000;
export const PREMIOS_CONVITE = 10, PREMIOS_CONVITE_DIA = 2;
const erro = (msg) => ({ erro: msg });
const limparCodigo = (x) => String(x ?? '').trim().toUpperCase();

export function criarAmigos({ armazem, utilizador, mutar, demais, gestao, publico, notificar = () => {}, moderacao }) {
  const MUITAS = erro('Muitas tentativas. Espera um pouco.');
  const SEM = erro('Volta a entrar na tua conta.');

  const porCodigo = async (codigo) => (/^[0-9A-F]{8}$/.test(limparCodigo(codigo)) ? armazem.porCodigo(limparCodigo(codigo)) : null);
  // o que um amigo pode saber de outro: nome, boneco e código (nunca o email)
  const cartao = (c) => ({ codigo: codigoDe(c.id), nome: c.nome, avatar: c.avatar, eq: c.dados?.eq ?? {} });
  const cartoes = async (ids) => (await Promise.all(ids.map((id) => armazem.porId(id)))).filter((c) => c && !c.dados?.bloqueado);

  async function juntar(a, b) {
    await mutar(a, (d) => { d.amigos = [...new Set([...(d.amigos ?? []), b])].slice(-MAX_AMIGOS); d.pedidos = (d.pedidos ?? []).filter((x) => x !== b); return true; });
    await mutar(b, (d) => { d.amigos = [...new Set([...(d.amigos ?? []), a])].slice(-MAX_AMIGOS); d.pedidos = (d.pedidos ?? []).filter((x) => x !== a); return true; });
  }

  // os convites que ainda valem: dentro do prazo e com a sala aberta (o anfitrião pode ter mudado de jogo)
  async function convitesDe(d, agora) {
    const l = (d.convites ?? []).filter((x) => agora - x.quando < CONVITE_MS);
    const salas = await Promise.all(l.map((x) => armazem.salaLer(x.sala)));
    return l.flatMap((x, i) => { const jogo = salas[i]?.estado.jogo ?? x.jogo; return salas[i] ? [{ de: x.de, nome: x.nome, sala: x.sala, ...(jogo && { jogo }) }] : []; });
  }
  const recusasDe = (d, agora) => (d.recusas ?? []).filter((x) => agora - x.quando < CONVITE_MS);

  // a sala onde estou, se estou mesmo lá
  async function minhaSala(c, sala) {
    const g = /^\d{4}$/.test(String(sala)) ? await armazem.salaLer(String(sala)) : null;
    return g?.estado.jogadores.some((j) => j.conta === c.id) ? g.estado : null;
  }
  // o que cada jogador da sala é para mim
  function relacao(eu, outro) {
    if (!outro || outro.id === eu.id || outro.dados?.bloqueado || haBloqueio(eu, outro)) return null;
    if (eu.dados?.amigos?.includes(outro.id)) return 'amigo';
    if (eu.dados?.pedidos?.includes(outro.id)) return 'recebido';
    if (outro.dados?.pedidos?.includes(eu.id)) return 'pedido';
    return privacidade(outro.dados).pedidos ? 'pode' : null;
  }
  async function estadosDaSala(id, s) {
    const eu = await armazem.porId(id);
    return Promise.all(s.jogadores.map(async (j) => ({ nome: j.nome, estado: j.conta ? relacao(eu, await armazem.porId(j.conta)) : null })));
  }

  async function vista(id) {
    const c = await armazem.porId(id), d = c?.dados ?? {};
    const [amigos, pedidos] = await Promise.all([cartoes(d.amigos ?? []), cartoes(d.pedidos ?? [])]);
    const agora = Date.now();
    return {
      conta: publico(c), codigo: codigoDe(id),
      // quem está online primeiro
      amigos: amigos.map((x) => ({ ...cartao(x), ...presenca(x.dados, agora) })).sort((x, y) => y.online - x.online || x.nome.localeCompare(y.nome, 'pt')),
      pedidos: pedidos.map(cartao),
      convites: await convitesDe(d, agora),
      recusas: recusasDe(d, agora).map(({ de, nome, sala }) => ({ de, nome, sala })),
      trazidos: d.trazidos ?? 0,
    };
  }

  async function pedir(eu, alvo) {
    if (!alvo || alvo.dados?.bloqueado || alvo.dados?.ativar) return erro('Não há ninguém com esse código.');
    if (alvo.id === eu.id) return erro('Esse é o teu próprio código.');
    if (haBloqueio(eu, alvo)) return erro('Não há ninguém com esse código.');
    const meus = eu.dados?.amigos ?? [];
    if (meus.includes(alvo.id)) return erro('Já são amigos.');
    if (meus.length >= MAX_AMIGOS) return erro(`Só podes ter ${MAX_AMIGOS} amigos.`);
    // se a outra pessoa já tinha pedido, ficam logo amigos
    if ((eu.dados?.pedidos ?? []).includes(alvo.id)) { await juntar(eu.id, alvo.id); avisarAceite(eu, alvo.id); return { ok: true, amigos: true }; }
    if (!privacidade(alvo.dados).pedidos) return erro('Essa pessoa não está a aceitar pedidos de amizade.');
    const novo = await mutar(alvo.id, (d) => { if ((d.pedidos ?? []).includes(eu.id) || (d.pedidos?.length ?? 0) >= MAX_PEDIDOS) return null; (d.pedidos ??= []).push(eu.id); return true; });
    // pedir, tirar e voltar a pedir não pode encher o telemóvel de ninguém
    if (novo?.r && !(await demais(`pp|${eu.id}|${alvo.id}`, 2, 60 * 60_000))) notificar(alvo.id, 'amigos', { titulo: 'Pedido de amizade', corpo: `${eu.nome} quer ser teu amigo.`, abrir: 'amigos' });
    return { ok: true };
  }

  const avisarAceite = (eu, outro) => notificar(outro, 'amigos', { titulo: 'Novo amigo', corpo: `Tu e ${eu.nome} já são amigos.`, abrir: 'amigos' });
  const comConta = (fn) => async (args, ip) => {
    const c = await utilizador(args.sessao);
    return c ? fn(c, args, ip) : SEM;
  };

  // procurar pelo nome: nunca saem códigos nem ids, só a posição na lista que ficou guardada
  async function achados(eu, ids) {
    const l = await Promise.all((ids ?? []).map((id) => armazem.porId(id)));
    return l.map((x, n) => {
      const estado = relacao(eu, x);
      return x && estado && { n, nome: x.nome, avatar: x.avatar, eq: x.dados?.eq ?? {}, nivel: nivel(x.dados?.xp), estado };
    }).filter(Boolean);
  }

  const OPS = {
    amigoprocurar: comConta(async (c, { nome }) => {
      const q = semAcentos(nome).slice(0, 14);
      if (q.length < 3) return erro('Escreve pelo menos 3 letras.');
      if (await demais('procurar|' + c.id, 40, 60 * 60_000)) return MUITAS;
      const ordem = (x) => (semAcentos(x.nome) === q ? 0 : semAcentos(x.nome).startsWith(q) ? 1 : 2);
      const ids = (await armazem.procurar(q))
        .filter((x) => x.id !== c.id && !x.dados?.bloqueado && !x.dados?.ativar && privacidade(x.dados).pesquisa && !haBloqueio(c, x) && (privacidade(x.dados).pedidos || c.dados?.amigos?.includes(x.id)))
        .sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, 'pt'))
        .slice(0, 10).map((x) => x.id);
      await mutar(c.id, (d) => { d.achados = ids; return true; });
      return { achados: await achados(await armazem.porId(c.id), ids) };
    }),
    // o que se faz a quem apareceu na pesquisa: pedir amizade, denunciar ou bloquear
    amigoachado: comConta(async (c, { n, acao, motivo }) => {
      const id = c.dados?.achados?.[n], alvo = id && await armazem.porId(id);
      if (!alvo) return erro('Procura outra vez.');
      if (acao === 'denunciar') return moderacao.denunciar(c, id, { motivo });
      if (acao === 'bloquear') { const r = await moderacao.bloquear(c, id); return r.erro ? r : { ...(await vista(c.id)), achados: await achados(await armazem.porId(c.id), c.dados.achados) }; }
      if (await demais('amigo|' + c.id, 30, 60 * 60_000)) return MUITAS;
      const r = await pedir(c, alvo);
      return r.erro ? r : { ...(await vista(c.id)), achados: await achados(await armazem.porId(c.id), c.dados.achados), aviso: r.amigos ? 'Agora são amigos!' : 'Pedido enviado.' };
    }),
    // o aviso de que alguém recusou só se mostra uma vez
    amigos: comConta(async (c) => {
      const v = await vista(c.id);
      if (v.recusas.length) await mutar(c.id, (d) => { d.recusas = []; return true; });
      return v;
    }),
    // quem está na sala comigo: a quem posso pedir amizade
    salaamigos: comConta(async (c, { sala }) => {
      const s = await minhaSala(c, sala);
      return s ? { jogadores: await estadosDaSala(c.id, s) } : erro('Essa sala já não existe.');
    }),
    amigosala: comConta(async (c, { sala, n }) => {
      if (await demais('amigo|' + c.id, 30, 60 * 60_000)) return MUITAS;
      const s = await minhaSala(c, sala);
      if (!s) return erro('Essa sala já não existe.');
      const j = s.jogadores[n];
      if (!j?.conta) return erro('Esse jogador já não está na sala.');
      const r = await pedir(c, await armazem.porId(j.conta));
      return r.erro ? r : { jogadores: await estadosDaSala(c.id, s), aviso: r.amigos ? 'Agora são amigos!' : 'Pedido enviado.' };
    }),
    conviterecusar: comConta(async (c, { de }) => {
      const codigo = limparCodigo(de), convite = (c.dados?.convites ?? []).find((x) => x.de === codigo);
      await mutar(c.id, (d) => { d.convites = (d.convites ?? []).filter((x) => x.de !== codigo); return true; });
      const outro = convite && Date.now() - convite.quando < CONVITE_MS ? await porCodigo(codigo) : null;
      if (!outro || !(outro.dados?.amigos ?? []).includes(c.id) || haBloqueio(c, outro)) return { ok: true };
      const meu = codigoDe(c.id);
      await mutar(outro.id, (d) => { d.recusas = [...(d.recusas ?? []).filter((x) => x.de !== meu), { de: meu, nome: c.nome, sala: convite.sala, quando: Date.now() }].slice(-5); return true; });
      if (!(await demais(`pr|${c.id}|${outro.id}`, 1, 60_000))) notificar(outro.id, 'convites', { titulo: 'Convite recusado', corpo: `${c.nome} recusou o teu convite.`, abrir: 'amigos', validade: 900 });
      return { ok: true };
    }),
    amigopedir: comConta(async (c, { codigo }) => {
      if (await demais('amigo|' + c.id, 30, 60 * 60_000)) return MUITAS;
      const r = await pedir(c, await porCodigo(codigo));
      return r.erro ? r : { ...(await vista(c.id)), aviso: r.amigos ? 'Agora são amigos!' : 'Pedido enviado.' };
    }),
    amigoresponder: comConta(async (c, { codigo, aceito }) => {
      const outro = await porCodigo(codigo);
      if (!outro || !(c.dados?.pedidos ?? []).includes(outro.id)) return erro('Esse pedido já não existe.');
      if (aceito === true) { await juntar(c.id, outro.id); avisarAceite(c, outro.id); }
      else await mutar(c.id, (d) => { d.pedidos = (d.pedidos ?? []).filter((x) => x !== outro.id); return true; });
      return vista(c.id);
    }),
    amigoremover: comConta(async (c, { codigo }) => {
      const outro = await porCodigo(codigo);
      if (!outro) return vista(c.id);
      for (const [a, b] of [[c.id, outro.id], [outro.id, c.id]]) await mutar(a, (d) => { d.amigos = (d.amigos ?? []).filter((x) => x !== b); d.convites = (d.convites ?? []).filter((x) => x.de !== codigoDe(b)); return true; });
      return vista(c.id);
    }),
    // convite para a sala onde se está; só chega a amigos
    convitesala: comConta(async (c, { codigo, sala }) => {
      if (await demais('convite|' + c.id, 60, 10 * 60_000)) return MUITAS;
      const outro = await porCodigo(codigo);
      if (!outro || !(c.dados?.amigos ?? []).includes(outro.id) || !(outro.dados?.amigos ?? []).includes(c.id)) return erro('Só podes convidar amigos.');
      const g = /^\d{4}$/.test(String(sala)) ? await armazem.salaLer(String(sala)) : null;
      if (!g?.estado.jogadores.some((j) => j.conta === c.id)) return erro('Essa sala já não existe.');
      const de = codigoDe(c.id);
      await mutar(outro.id, (d) => { d.convites = [...(d.convites ?? []).filter((x) => x.de !== de), { de, nome: c.nome, sala: String(sala), jogo: g.estado.jogo, quando: Date.now() }].slice(-5); return true; });
      if (!(await demais(`pc|${c.id}|${outro.id}`, 1, 60_000))) notificar(outro.id, 'convites', { titulo: `${c.nome} convidou-te`, corpo: `Para jogar ${JOGOS_PRESENCA[g.estado.jogo] ?? 'Jogatana'}. Entra na sala ${sala}.`, abrir: 'sala', sala: String(sala), validade: 900 });
      return { ok: true };
    }),
    // o perfil de um amigo: o inventário só se ele o deixar ver
    amigover: comConta(async (c, { codigo }) => {
      const outro = await porCodigo(codigo);
      if (!outro || !(c.dados?.amigos ?? []).includes(outro.id) || !(outro.dados?.amigos ?? []).includes(c.id) || outro.dados.bloqueado) return erro('Já não são amigos.');
      const d = eco.estado(structuredClone(outro.dados));
      const itens = privacidade(d).inventario ? d.inv.filter((id) => Object.hasOwn(ITEM, id)).map((id) => ({ id, troc: d.troc[id] ?? 0 })) : null;
      const favoritos = itens ? d.favoritos.filter((id) => d.inv.includes(id)) : [];
      return { amigo: { ...cartao(outro), ...presenca(d), nivel: nivel(d.xp), itens, favoritos } };
    }),
    // sinal de que a aplicação está aberta (e em que jogo); responde com o que há de novo
    presente: comConta(async (c, { jogo }) => {
      const j = Object.hasOwn(JOGOS_PRESENCA, jogo) ? jogo : null, d = c.dados ?? {}, agora = Date.now();
      if (agora - (d.online ?? 0) > 40_000 || (d.jogo ?? null) !== j) await mutar(c.id, (x) => { x.online = agora; x.jogo = j; return true; });
      return {
        ok: true, amigos: d.amigos?.length ?? 0, pedidos: d.pedidos?.length ?? 0,
        convites: (d.convites ?? []).filter((x) => agora - x.quando < CONVITE_MS).map((x) => `${x.de}${x.quando}`), recusas: recusasDe(d, agora).length,
      };
    }),
    definicoes: comConta(async (c, { priv }) => {
      const novas = Object.entries(priv && typeof priv === 'object' ? priv : {}).filter(([k, v]) => Object.hasOwn(PRIVACIDADE, k) && typeof v === 'boolean');
      const m = await mutar(c.id, (d) => { d.priv = { ...d.priv, ...Object.fromEntries(novas) }; return true; });
      return { conta: publico(m.c) };
    }),
    convitefechar: comConta(async (c, { de }) => {
      await mutar(c.id, (d) => { d.convites = (d.convites ?? []).filter((x) => x.de !== limparCodigo(de)); return true; });
      return { ok: true };
    }),
    // quem já tinha conta e abre a ligação de alguém: fica um pedido de amizade
    amigoligacao: comConta(async (c, { codigo }) => {
      if (await demais('amigo|' + c.id, 30, 60 * 60_000)) return MUITAS;
      const alvo = await porCodigo(codigo);
      const r = await pedir(c, alvo);
      return r.erro ? r : { ok: true, nome: alvo.nome, amigos: !!r.amigos };
    }),
  };

  return {
    OPS,
    // no registo: fica apontado quem convidou (o prémio só vem quando a pessoa jogar)
    async convidante(codigo) {
      const c = await porCodigo(codigo);
      return c && !c.dados?.bloqueado ? c.id : null;
    },
    // primeira ronda de uma pessoa convidada: ficam amigos, ela ganha uma caixa de bronze e quem convidou uma de prata
    async primeiraRonda(id) {
      const c = await armazem.porId(id);
      const quem = c?.dados?.convidadoPor;
      if (!quem || c.dados.convidadoPago || c.dados.ativar) return null;
      const m = await mutar(id, (d) => { if (d.convidadoPago) return null; d.convidadoPago = true; d.caixas.bronze++; return true; });
      if (!m?.r) return null;
      const hoje = new Date().toISOString().slice(0, 10);
      const pago = await mutar(quem, (d) => {
        eco.estado(d);
        d.premiosDia = d.premiosDia?.dia === hoje ? d.premiosDia : { dia: hoje, n: 0 };
        d.trazidos = (d.trazidos ?? 0) + 1;
        // com limite, para ninguém fazer contas falsas para ganhar caixas
        if (d.trazidos > PREMIOS_CONVITE || d.premiosDia.n >= PREMIOS_CONVITE_DIA) return true;
        d.premiosDia.n++; d.caixas.prata++;
        return true;
      });
      if (pago) {
        await juntar(quem, id); gestao.contar('convite');
        notificar(quem, 'amigos', { titulo: 'O teu amigo já joga!', corpo: `${c.nome} entrou pela tua ligação.`, abrir: 'amigos' });
      }
      return { caixa: 'bronze' };
    },
    // conta apagada: sai das listas dos amigos
    async esquecer(c) {
      for (const id of c.dados?.amigos ?? []) await mutar(id, (d) => { d.amigos = (d.amigos ?? []).filter((x) => x !== c.id); d.convites = (d.convites ?? []).filter((x) => x.de !== codigoDe(c.id)); return true; });
    },
  };
}
