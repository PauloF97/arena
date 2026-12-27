// Regras de moedas, caixas, missões e compras. Funções puras sobre os "dados" de uma conta.
import { randomInt } from 'node:crypto';
import { ITENS, ITEM, TIPOS, CAIXAS, REPETIDO, MISSOES, CATS_PREMIUM, conteudoDoPack } from './public/catalogo.js';

export const PONTOS_CAIXA = 6;       // ronda = 1 ponto, vitória = 2
export const RONDAS_DIA = 20;        // rondas por dia que dão prémio
export const INTERVALO_MS = 45_000;  // mínimo entre rondas premiadas num só telemóvel
const dia = (agora) => new Date(agora).toISOString().slice(0, 10);
const ontem = (agora) => dia(agora - 86_400_000);

export function estado(d = {}, agora = Date.now()) {
  d.moedas ??= 0; d.inv ??= []; d.eq ??= {}; d.cats ??= []; d.compras ??= [];
  d.caixas ??= { bronze: 0, prata: 0, ouro: 0 };
  d.pontos ??= 0; d.seguidas ??= 0; d.prenda ??= { dia: '', serie: 0 };
  if (d.hoje?.dia !== dia(agora)) d.hoje = { dia: dia(agora), rondas: 0, vitorias: 0, caixas: 0, feitas: [] };
  // quem tem o Pack Tudo recebe também o que for acrescentado depois
  if (d.tudo) {
    for (const i of ITENS) if (!d.inv.includes(i.id)) d.inv.push(i.id);
    for (const c of CATS_PREMIUM) if (!d.cats.includes(c.id)) d.cats.push(c.id);
  }
  return d;
}

export function premiarRonda(d, vitoria, agora = Date.now()) {
  estado(d, agora);
  d.hoje.rondas++; if (vitoria) d.hoje.vitorias++;
  d.seguidas = vitoria ? d.seguidas + 1 : 0;
  if (d.hoje.rondas > RONDAS_DIA) return { moedas: 0, caixas: [] };
  const moedas = vitoria ? 20 : 10, caixas = [];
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
  const moedas = 30 + 10 * Math.min(serie - 1, 6);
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

const acaso = () => randomInt(0, 1_000_000) / 1_000_000;
export function abrirCaixa(d, tipo, rng = acaso) {
  estado(d);
  if (!Object.hasOwn(CAIXAS, tipo) || d.caixas[tipo] < 1) return null;
  let x = rng() * 100, raridade = 'com';
  for (const [r, p] of Object.entries(CAIXAS[tipo].odds)) { if (p <= 0) continue; raridade = r; if (x < p) break; x -= p; }
  const saco = ITENS.filter((i) => i.caixa && i.r === raridade);
  const item = saco[Math.floor(rng() * saco.length)];
  d.caixas[tipo]--; d.hoje.caixas++;
  const repetido = d.inv.includes(item.id);
  if (repetido) d.moedas += REPETIDO[item.r]; else d.inv.push(item.id);
  return { id: item.id, repetido, moedas: repetido ? REPETIDO[item.r] : 0 };
}

export function comprar(d, id) {
  estado(d);
  const i = ITEM[id];
  if (!i?.preco || d.inv.includes(id) || d.moedas < i.preco) return false;
  d.moedas -= i.preco; d.inv.push(id);
  return true;
}

export function equipar(d, tipo, id) {
  estado(d);
  if (!Object.hasOwn(TIPOS, tipo)) return false;
  if (id == null) { delete d.eq[tipo]; return true; }
  if (ITEM[id]?.tipo !== tipo || !d.inv.includes(id)) return false;
  d.eq[tipo] = id;
  return true;
}

// pagamento confirmado pela Stripe; a mesma sessão só conta uma vez
export function entregarPack(d, { sessao, pack, valor }, agora = Date.now()) {
  estado(d, agora);
  const c = conteudoDoPack(pack);
  if (!c || d.compras.some((x) => x.sessao === sessao)) return false;
  d.compras.push({ sessao, pack, valor, quando: agora });
  for (const id of c.itens) if (!d.inv.includes(id)) d.inv.push(id);
  for (const id of c.cats) if (!d.cats.includes(id)) d.cats.push(id);
  if (c.tudo) d.tudo = true;
  return true;
}
