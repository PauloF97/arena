// Mercado e trocas entre jogadores, só com moedas. Cada operação mexe no documento do mercado e em
// uma ou duas contas, e é gravada toda de uma vez (ver contas.js): ou acontece tudo, ou nada.
// m = { anuncios, trocas } · pegar(id) devolve os dados dessa conta (para alterar) ou null.
import { randomUUID } from 'node:crypto';
import { ITEM, PRECOS, TAXA, MAX_ANUNCIOS, RONDAS_MERCADO } from './public/catalogo.js';
import { dar, tirar } from './economia.js';

const erro = (msg) => ({ erro: msg });
const MAX_NO_MERCADO = 500, MAX_TROCAS = 5, COMPRAS_DIA = 10;
export const codigoDe = (id) => String(id).replace(/-/g, '').slice(0, 8).toUpperCase();
export const vazio = (m) => ({ anuncios: m?.anuncios ?? [], trocas: m?.trocas ?? [] });

const podeNegociar = (d) => (d.tot.rondas >= RONDAS_MERCADO ? null : erro(`Joga ${RONDAS_MERCADO} rondas para usares o mercado e as trocas (faltam ${RONDAS_MERCADO - d.tot.rondas}).`));
const trocavel = (id) => Object.hasOwn(ITEM, id) && ITEM[id].caixa;

export async function anunciar(m, pegar, eu, { id, preco }) {
  const d = await pegar(eu.id), nao = podeNegociar(d);
  if (nao) return nao;
  if (!trocavel(id)) return erro('Esse item não se pode vender.');
  const [min, max] = PRECOS[ITEM[id].r];
  if (!Number.isInteger(preco) || preco < min || preco > max) return erro(`O preço tem de estar entre ${min} e ${max} moedas.`);
  if (m.anuncios.filter((a) => a.vendedor === eu.id).length >= MAX_ANUNCIOS) return erro(`Só podes ter ${MAX_ANUNCIOS} anúncios de cada vez.`);
  if (m.anuncios.length >= MAX_NO_MERCADO) return erro('O mercado está cheio. Tenta mais tarde.');
  // o item sai da conta enquanto está à venda
  if (!tirar(d, id)) return erro('Não tens nenhuma cópia que possas vender.');
  m.anuncios.push({ id: randomUUID(), vendedor: eu.id, nome: eu.nome, item: id, preco, quando: Date.now() });
  return { ok: true };
}

export async function retirar(m, pegar, eu, { anuncio }) {
  const a = m.anuncios.find((x) => x.id === anuncio && x.vendedor === eu.id);
  if (!a) return erro('Esse anúncio já não existe.');
  dar(await pegar(eu.id), a.item);
  m.anuncios.splice(m.anuncios.indexOf(a), 1);
  return { ok: true };
}

export async function comprar(m, pegar, eu, { anuncio }) {
  const a = m.anuncios.find((x) => x.id === anuncio);
  if (!a) return erro('Alguém comprou primeiro.');
  if (a.vendedor === eu.id) return erro('Esse anúncio é teu.');
  const d = await pegar(eu.id), nao = podeNegociar(d);
  if (nao) return nao;
  if ((d.hoje.compras ?? 0) >= COMPRAS_DIA) return erro('Chegaste ao limite de compras de hoje.');
  if (d.moedas < a.preco) return erro('Não tens moedas suficientes.');
  const v = await pegar(a.vendedor);
  if (!v || v.bloqueado) return erro('Esse anúncio já não está disponível.');
  d.moedas -= a.preco; d.hoje.compras = (d.hoje.compras ?? 0) + 1; dar(d, a.item);
  v.moedas += a.preco - Math.max(1, Math.round(a.preco * TAXA)); v.tot.vendas++;
  m.anuncios.splice(m.anuncios.indexOf(a), 1);
  return { ok: true, item: a.item };
}

// uma troca leva até 6 itens de cada lado; as antigas guardavam só um
export const MAX_ITENS_TROCA = 6;
const lista = (x) => [].concat(x ?? []).filter((id) => typeof id === 'string');
const devolver = (d, ids) => lista(ids).forEach((id) => dar(d, id));

export async function propor(m, pegar, eu, { para, dou, quero, paraNome, contra }) {
  const d = await pegar(eu.id), nao = podeNegociar(d);
  if (nao) return nao;
  para = String(para ?? '').trim().toUpperCase();
  if (!/^[0-9A-F]{8}$/.test(para)) return erro('O código do amigo tem 8 letras e números.');
  if (para === codigoDe(eu.id)) return erro('Esse é o teu próprio código.');
  dou = lista(dou); quero = lista(quero);
  if (!dou.length || !quero.length || dou.length > MAX_ITENS_TROCA || quero.length > MAX_ITENS_TROCA) return erro(`Escolhe entre 1 e ${MAX_ITENS_TROCA} itens de cada lado.`);
  if (![...dou, ...quero].every(trocavel) || dou.some((id) => quero.includes(id))) return erro('Escolhe itens de caixas, diferentes de cada lado.');
  // contraproposta: a proposta recebida desfaz-se (o item volta ao dono) e segue a nova
  if (contra) {
    const t = m.trocas.find((x) => x.id === contra && x.para === codigoDe(eu.id));
    if (!t || codigoDe(t.de) !== para) return erro('Essa proposta já não existe.');
    const dono = await pegar(t.de);
    if (dono) devolver(dono, t.dou);
    m.trocas.splice(m.trocas.indexOf(t), 1);
  }
  if (m.trocas.filter((t) => t.de === eu.id).length >= MAX_TROCAS) return erro(`Só podes ter ${MAX_TROCAS} trocas à espera.`);
  if (m.trocas.length >= MAX_NO_MERCADO) return erro('Há demasiadas trocas à espera. Tenta mais tarde.');
  for (const id of dou) if (!tirar(d, id)) return erro(`Não tens cópias de ${ITEM[id].nome} para trocar.`);
  m.trocas.push({ id: randomUUID(), de: eu.id, nome: eu.nome, para, paraNome, dou, quero, quando: Date.now() });
  return { ok: true };
}

export async function aceitar(m, pegar, eu, { troca }) {
  const t = m.trocas.find((x) => x.id === troca && x.para === codigoDe(eu.id));
  if (!t) return erro('Essa proposta já não existe.');
  const d = await pegar(eu.id), nao = podeNegociar(d);
  if (nao) return nao;
  const outro = await pegar(t.de);
  if (!outro || outro.bloqueado) return erro('Essa proposta já não está disponível.');
  for (const id of lista(t.quero)) if (!tirar(d, id)) return erro(`Não tens ${ITEM[id]?.nome ?? 'o item pedido'} para dar.`);
  devolver(d, t.dou); devolver(outro, t.quero); d.tot.trocas++; outro.tot.trocas++;
  m.trocas.splice(m.trocas.indexOf(t), 1);
  return { ok: true };
}

// quem propôs pode desistir e quem recebeu pode recusar; os itens voltam a quem os deu
export async function recusar(m, pegar, eu, { troca }) {
  const t = m.trocas.find((x) => x.id === troca && (x.de === eu.id || x.para === codigoDe(eu.id)));
  if (!t) return erro('Essa proposta já não existe.');
  const dono = await pegar(t.de);
  if (dono) devolver(dono, t.dou);
  m.trocas.splice(m.trocas.indexOf(t), 1);
  return { ok: true };
}

// conta apagada: saem os anúncios e as propostas dela, e devolve-se o que lhe tinham proposto
export async function esquecer(m, pegar, eu) {
  for (const t of m.trocas.filter((x) => x.para === codigoDe(eu.id) && x.de !== eu.id)) { const dono = await pegar(t.de); if (dono) devolver(dono, t.dou); }
  m.anuncios = m.anuncios.filter((a) => a.vendedor !== eu.id);
  m.trocas = m.trocas.filter((t) => t.de !== eu.id && t.para !== codigoDe(eu.id));
  return { ok: true };
}

// o que este jogador vê
export function vista(m, eu) {
  const meu = codigoDe(eu.id);
  return {
    anuncios: m.anuncios.map((a) => ({ id: a.id, item: a.item, preco: a.preco, nome: a.nome, meu: a.vendedor === eu.id })).reverse(),
    trocas: m.trocas.filter((t) => t.de === eu.id || t.para === meu).map((t) => ({ id: t.id, dou: lista(t.dou), quero: lista(t.quero), nome: t.nome, codigo: codigoDe(t.de), para: t.para, paraNome: t.paraNome, quando: t.quando, minha: t.de === eu.id })).reverse(),
  };
}
