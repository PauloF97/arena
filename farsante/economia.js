// Regras de moedas, caixas, missões e compras. Funções puras sobre os "dados" de uma conta.
import { randomInt } from 'node:crypto';
import { ITENS, ITEM, TIPOS, CAIXAS, VENDA, MISSOES, CATS_PREMIUM, COLECOES, conteudoDoPack, AJUDAS_PACKS, AJUDA_TIPOS, PRECO_BARALHO, PRECO_AJUDA } from './public/catalogo.js';

export const PONTOS_CAIXA = 6;       // ronda = 1 ponto, vitória = 2
export const RONDAS_DIA = 20;        // rondas por dia que contam para as caixas
export const RONDAS_MOEDAS = 10;     // e que dão moedas
export const INTERVALO_MS = 45_000;  // mínimo entre rondas premiadas num só telemóvel
const dia = (agora) => new Date(agora).toISOString().slice(0, 10);
const ontem = (agora) => dia(agora - 86_400_000);

export function estado(d = {}, agora = Date.now()) {
  d.moedas ??= 0; d.inv ??= []; d.eq ??= {}; d.cats ??= []; d.compras ??= [];
  d.caixas ??= { bronze: 0, prata: 0, ouro: 0 };
  d.pontos ??= 0; d.seguidas ??= 0; d.prenda ??= { dia: '', serie: 0 };
  if (d.hoje?.dia !== dia(agora)) d.hoje = { dia: dia(agora), rondas: 0, vitorias: 0, caixas: 0, feitas: [] };
  // inv = o que se tem. fixo = não muda de dono (packs e o que já existia); troc = cópias de caixas/mercado
  if (!d.troc) { d.troc = {}; d.fixo = [...d.inv]; }
  d.xp ??= 0; d.stats ??= {}; d.favoritos ??= [];
  d.tot ??= { rondas: 0, vitorias: 0, caixas: 0, vendas: 0, trocas: 0, impostor: 0 };
  return d;
}

export function fixar(d, id) {
  if (!d.fixo.includes(id)) d.fixo.push(id);
  if (!d.inv.includes(id)) d.inv.push(id);
}
export function dar(d, id) {
  d.troc[id] = (d.troc[id] ?? 0) + 1;
  if (!d.inv.includes(id)) d.inv.push(id);
}
// tira uma cópia que possa mudar de dono; sem mais nenhuma, deixa de a ter (e de a usar)
export function tirar(d, id) {
  if (!Object.hasOwn(ITEM, id) || !ITEM[id].caixa || !(d.troc[id] > 0)) return false;
  if (--d.troc[id] === 0) delete d.troc[id];
  if (!d.troc[id] && !d.fixo.includes(id)) {
    d.inv = d.inv.filter((x) => x !== id);
    d.favoritos = d.favoritos.filter((x) => x !== id);
    if (d.eq[ITEM[id].tipo] === id) delete d.eq[ITEM[id].tipo];
  }
  return true;
}
export function vender(d, id) {
  estado(d);
  if (!tirar(d, id)) return null;
  const moedas = VENDA[ITEM[id].r];
  d.moedas += moedas; d.tot.vendas++;
  return { id, moedas };
}
export function favorito(d, id, max) {
  estado(d);
  if (d.favoritos.includes(id)) d.favoritos = d.favoritos.filter((x) => x !== id);
  else if (d.inv.includes(id) && d.favoritos.length < max) d.favoritos.push(id);
  else return false;
  return true;
}

export function premiarRonda(d, vitoria, agora = Date.now(), { jogo = 'farsante', impostor = false } = {}) {
  estado(d, agora);
  d.tot.rondas++; if (vitoria) d.tot.vitorias++; if (impostor) d.tot.impostor++;
  const s = (d.stats[jogo] ??= { rondas: 0, vitorias: 0 }); s.rondas++; if (vitoria) s.vitorias++;
  if (d.hoje.rondas < RONDAS_DIA) d.xp += vitoria ? 20 : 10;
  d.hoje.rondas++; if (vitoria) d.hoje.vitorias++;
  d.seguidas = vitoria ? d.seguidas + 1 : 0;
  if (vitoria && impostor) d.tot.escapou = (d.tot.escapou ?? 0) + 1;
  d.tot.melhor = Math.max(d.tot.melhor ?? 0, d.seguidas);
  if (d.hoje.rondas > RONDAS_DIA) return { moedas: 0, caixas: [] };
  const moedas = d.hoje.rondas > RONDAS_MOEDAS ? 0 : vitoria ? 5 : 2, caixas = [];
  d.moedas += moedas;
  d.pontos += vitoria ? 2 : 1;
  if (d.pontos >= PONTOS_CAIXA) { d.pontos -= PONTOS_CAIXA; caixas.push('bronze'); }
  if (vitoria && d.seguidas % 3 === 0) caixas.push('prata');
  if (vitoria && d.seguidas % 7 === 0) caixas.push('ouro');
  caixas.forEach((c) => d.caixas[c]++);
  return { moedas, caixas };
}

export function prenda(d, agora = Date.now()) {
  estado(d, agora);
  if (d.prenda.dia === dia(agora)) return null;
  const serie = d.prenda.dia === ontem(agora) ? d.prenda.serie + 1 : 1;
  d.prenda = { dia: dia(agora), serie };
  const moedas = 5 + 2 * Math.min(serie - 1, 6);
  const caixa = serie % 7 === 0 ? 'ouro' : serie % 3 === 0 ? 'prata' : 'bronze';
  d.moedas += moedas; d.caixas[caixa]++;
  return { moedas, caixas: [caixa], serie };
}

export function missao(d, id, agora = Date.now()) {
  estado(d, agora);
  const m = MISSOES.find((x) => x.id === id);
  if (!m || d.hoje.feitas.includes(id) || d.hoje[m.conta] < m.meta) return null;
  d.hoje.feitas.push(id); d.moedas += m.moedas;
  return { moedas: m.moedas, caixas: [] };
}

// prémio de uma coleção completa: fica para sempre
export function reclamar(d, id) {
  estado(d);
  const c = COLECOES.find((x) => x.id === id);
  if (!c || d.inv.includes(c.premio) || !c.itens.every((i) => d.inv.includes(i))) return null;
  fixar(d, c.premio);
  return { id: c.premio };
}

const acaso = () => randomInt(0, 1_000_000) / 1_000_000;
export function abrirCaixa(d, tipo, rng = acaso) {
  estado(d);
  if (!Object.hasOwn(CAIXAS, tipo) || d.caixas[tipo] < 1) return null;
  let x = rng() * 100, raridade = 'com';
  for (const [r, p] of Object.entries(CAIXAS[tipo].odds)) { if (p <= 0) continue; raridade = r; if (x < p) break; x -= p; }
  const saco = ITENS.filter((i) => i.caixa && i.r === raridade);
  const item = saco[Math.floor(rng() * saco.length)];
  d.caixas[tipo]--; d.hoje.caixas++; d.tot.caixas++;
  // os repetidos ficam guardados, para vender ou trocar
  const repetido = d.inv.includes(item.id);
  dar(d, item.id);
  return { id: item.id, repetido };
}

export function equipar(d, tipo, id) {
  estado(d);
  if (!Object.hasOwn(TIPOS, tipo)) return false;
  if (id == null) { delete d.eq[tipo]; return true; }
  if (ITEM[id]?.tipo !== tipo || !d.inv.includes(id)) return false;
  d.eq[tipo] = id;
  return true;
}

// desbloqueado com o código de um produto físico: fica para sempre
export function desbloquear(d, id) {
  estado(d);
  fixar(d, id);
  if (!(d.resgatados ??= []).includes(id)) d.resgatados.push(id);
}

// dinheiro devolvido (reembolso ou contestação): sai o que só aquele pack dava
// a compra fica registada, para a mesma sessão nunca voltar a entregar
export function retirarPack(d, { sessao, pack }, agora = Date.now()) {
  estado(d, agora);
  let compra = d.compras.find((x) => x.sessao === sessao);
  if (compra?.devolvida !== undefined) return null;
  if (!compra) d.compras.push(compra = { sessao, pack, valor: 0, quando: agora });
  const valor = compra.valor, c = conteudoDoPack(compra.pack), ajudas = AJUDAS_PACKS.find((x) => x.id === compra.pack);
  compra.devolvida = valor; compra.valor = 0;
  if (ajudas) {
    // só se tira o que chegou a ser entregue
    // e nunca abaixo do que já foi gasto, senão a compra seguinte pagava as que foram gastas
    if (compra.entregue) for (const k of AJUDA_TIPOS) d.compradas[k] = Math.max(Math.min(d.usadas?.[k] ?? 0, d.compradas?.[k] ?? 0), (d.compradas?.[k] ?? 0) - ajudas.n);
    return { valor };
  }
  const ficam = d.compras.filter((x) => x.devolvida === undefined).map((x) => conteudoDoPack(x.pack)).filter(Boolean);
  for (const id of c?.itens ?? []) {
    if (ficam.some((o) => o.itens.includes(id)) || d.resgatados?.includes(id)) continue;
    d.fixo = d.fixo.filter((x) => x !== id);
    if (d.troc[id]) continue; // também saiu numa caixa: essa cópia continua a ser da pessoa
    d.inv = d.inv.filter((x) => x !== id);
    d.favoritos = d.favoritos.filter((x) => x !== id);
    for (const [tipo, usado] of Object.entries(d.eq)) if (usado === id) delete d.eq[tipo];
  }
  // um prémio de coleção que só se completou com o que foi devolvido também sai
  const sairam = (c?.itens ?? []).filter((id) => !d.inv.includes(id));
  for (const col of COLECOES) {
    if (!col.itens.some((i) => sairam.includes(i)) || !d.inv.includes(col.premio)) continue;
    const p = col.premio;
    sairam.push(p);
    d.fixo = d.fixo.filter((x) => x !== p);
    d.inv = d.inv.filter((x) => x !== p);
    d.favoritos = d.favoritos.filter((x) => x !== p);
    for (const [tipo, usado] of Object.entries(d.eq)) if (usado === p) delete d.eq[tipo];
  }
  d.cats = d.cats.filter((id) => !c?.cats.includes(id) || ficam.some((o) => o.cats.includes(id)));
  if (!ficam.some((o) => o.tudo)) delete d.tudo;
  return { valor };
}

// O que se troca por moedas fica à parte do que foi pago com dinheiro: uma categoria
// trocada não abre os baralhos do Pack Palavras nem impede de o comprar.
export const comMoedas = (d) => ({ cats: d?.comMoedas?.cats ?? [], baralhos: d?.comMoedas?.baralhos ?? [] });
export const catsDe = (d) => [...new Set([...(d?.cats ?? []), ...comMoedas(d).cats])];

// devolve a mensagem de erro, ou null se a troca se fez
export function trocarBaralho(d, tipo, id, agora = Date.now()) {
  estado(d, agora);
  const meus = comMoedas(d), lista = tipo === 'cat' ? meus.cats : meus.baralhos;
  if (lista.includes(id) || (tipo === 'cat' ? d.cats.includes(id) : d.cats.length)) return 'Já tens este baralho.';
  if (d.moedas < PRECO_BARALHO) return 'Não tens moedas suficientes.';
  d.moedas -= PRECO_BARALHO; lista.push(id); d.comMoedas = meus;
  return null;
}
export function trocarAjuda(d, tipo, agora = Date.now()) {
  estado(d, agora);
  if (!AJUDA_TIPOS.includes(tipo)) return 'Não existe.';
  if (d.hoje.ajuda) return 'Já trocaste uma ajuda hoje. Amanhã há mais.';
  if (d.moedas < PRECO_AJUDA) return 'Não tens moedas suficientes.';
  d.moedas -= PRECO_AJUDA; d.hoje.ajuda = true;
  d.compradas ??= {}; d.compradas[tipo] = (d.compradas[tipo] ?? 0) + 1;
  return null;
}

// pagamento confirmado pela Stripe; a mesma sessão só conta uma vez
export function entregarPack(d, { sessao, pack, valor }, agora = Date.now()) {
  estado(d, agora);
  if (d.compras.some((x) => x.sessao === sessao)) return false;
  const ajudas = AJUDAS_PACKS.find((x) => x.id === pack);
  if (ajudas) {
    d.compras.push({ sessao, pack, valor, quando: agora, entregue: true });
    d.compradas ??= {};
    for (const k of AJUDA_TIPOS) d.compradas[k] = (d.compradas[k] ?? 0) + ajudas.n;
    return true;
  }
  const c = conteudoDoPack(pack);
  if (!c) return false;
  d.compras.push({ sessao, pack, valor, quando: agora });
  for (const id of c.itens) fixar(d, id);
  for (const id of c.cats) if (!d.cats.includes(id)) d.cats.push(id);
  if (c.tudo) d.tudo = true;
  return true;
}
