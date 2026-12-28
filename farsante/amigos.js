// Amigos, convites para salas e o prémio de quem traz gente nova.
// Na conta: d.amigos = [ids], d.pedidos = [ids de quem pediu], d.convites = [convites para salas].
import * as eco from './economia.js';
import { codigoDe } from './mercado.js';

export const MAX_AMIGOS = 50, MAX_PEDIDOS = 30, CONVITE_MS = 15 * 60_000;
export const PREMIOS_CONVITE = 10, PREMIOS_CONVITE_DIA = 2;
const erro = (msg) => ({ erro: msg });
const limparCodigo = (x) => String(x ?? '').trim().toUpperCase();

export function criarAmigos({ armazem, utilizador, mutar, demais, gestao, publico }) {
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

  async function vista(id) {
    const c = await armazem.porId(id), d = c?.dados ?? {};
    const [amigos, pedidos] = await Promise.all([cartoes(d.amigos ?? []), cartoes(d.pedidos ?? [])]);
    const agora = Date.now();
    return {
      conta: publico(c), codigo: codigoDe(id),
      amigos: amigos.map(cartao).sort((x, y) => x.nome.localeCompare(y.nome, 'pt')),
      pedidos: pedidos.map(cartao),
      convites: (d.convites ?? []).filter((x) => agora - x.quando < CONVITE_MS).map(({ de, nome, sala }) => ({ de, nome, sala })),
      trazidos: d.trazidos ?? 0,
    };
  }

  async function pedir(eu, alvo) {
    if (!alvo || alvo.dados?.bloqueado || alvo.dados?.ativar) return erro('Não há ninguém com esse código.');
    if (alvo.id === eu.id) return erro('Esse é o teu próprio código.');
    const meus = eu.dados?.amigos ?? [];
    if (meus.includes(alvo.id)) return erro('Já são amigos.');
    if (meus.length >= MAX_AMIGOS) return erro(`Só podes ter ${MAX_AMIGOS} amigos.`);
    // se a outra pessoa já tinha pedido, ficam logo amigos
    if ((eu.dados?.pedidos ?? []).includes(alvo.id)) { await juntar(eu.id, alvo.id); return { ok: true, amigos: true }; }
    await mutar(alvo.id, (d) => { if ((d.pedidos ?? []).includes(eu.id) || (d.pedidos?.length ?? 0) >= MAX_PEDIDOS) return null; (d.pedidos ??= []).push(eu.id); return true; });
    return { ok: true };
  }

  const comConta = (fn) => async (args, ip) => {
    const c = await utilizador(args.sessao);
    return c ? fn(c, args, ip) : SEM;
  };

  const OPS = {
    amigos: comConta(async (c) => vista(c.id)),
    amigopedir: comConta(async (c, { codigo }) => {
      if (await demais('amigo|' + c.id, 30, 60 * 60_000)) return MUITAS;
      const r = await pedir(c, await porCodigo(codigo));
      return r.erro ? r : { ...(await vista(c.id)), aviso: r.amigos ? 'Agora são amigos!' : 'Pedido enviado.' };
    }),
    amigoresponder: comConta(async (c, { codigo, aceito }) => {
      const outro = await porCodigo(codigo);
      if (!outro || !(c.dados?.pedidos ?? []).includes(outro.id)) return erro('Esse pedido já não existe.');
      if (aceito === true) await juntar(c.id, outro.id);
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
      await mutar(outro.id, (d) => { d.convites = [...(d.convites ?? []).filter((x) => x.de !== de), { de, nome: c.nome, sala: String(sala), quando: Date.now() }].slice(-5); return true; });
      return { ok: true };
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
      if (pago) { await juntar(quem, id); gestao.contar('convite'); }
      return { caixa: 'bronze' };
    },
    // conta apagada: sai das listas dos amigos
    async esquecer(c) {
      for (const id of c.dados?.amigos ?? []) await mutar(id, (d) => { d.amigos = (d.amigos ?? []).filter((x) => x !== c.id); d.convites = (d.convites ?? []).filter((x) => x.de !== codigoDe(c.id)); return true; });
    },
  };
}
