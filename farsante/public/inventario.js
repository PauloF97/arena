// A grelha de itens, ao estilo do inventário da Steam: casas com a cor da raridade,
// pesquisa, filtros e ordem. Usada no inventário, no perfil de um amigo e na troca.
import { RARIDADES, TIPOS } from './catalogo.js';

const ORDEM = Object.keys(RARIDADES);
export const filtroNovo = () => ({ tipo: '', raridade: '', ordem: 'raridade', procura: '' });
const simples = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// lista: [{ item, n }] · devolve a lista filtrada e ordenada
export function filtrar(lista, f) {
  const q = simples(f.procura.trim());
  return lista.filter(({ item }) => (!f.tipo || item.tipo === f.tipo) && (!f.raridade || item.r === f.raridade) && (!q || simples(item.nome).includes(q)))
    .sort((a, b) => (f.ordem === 'nome' ? 0 : f.ordem === 'copias' ? b.n - a.n : ORDEM.indexOf(b.item.r) - ORDEM.indexOf(a.item.r)) || a.item.nome.localeCompare(b.item.nome, 'pt'));
}

export function casa(previa, { item, n = 1, marca = '', falta = false }, atributos = '') {
  return `<button class="casa r-${item.r} ${falta ? 'falta' : ''}" ${atributos} aria-label="${item.nome}, ${RARIDADES[item.r]}${n > 1 ? `, ${n} cópias` : ''}"><span class="pv">${previa(item)}</span>${n > 1 ? `<span class="qtd">×${n}</span>` : ''}${marca ? `<em>${marca}</em>` : ''}<small>${item.nome}</small></button>`;
}
export const grelha = (previa, lista, atributos, vazio) => (lista.length ? `<div class="casas">${lista.map((x) => casa(previa, x, atributos(x))).join('')}</div>` : `<p class="centro nota">${vazio}</p>`);

const opcoes = (l, atual) => l.map(([v, n]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`).join('');
export const barra = (f) => `<div class="inv-barra">
  <input type="search" data-inv="procura" value="${f.procura.replace(/"/g, '&quot;')}" placeholder="Procurar item" aria-label="Procurar item" autocomplete="off">
  <select data-inv="tipo" aria-label="Tipo">${opcoes([['', 'Tipos'], ...Object.entries(TIPOS)], f.tipo)}</select>
  <select data-inv="raridade" aria-label="Raridade">${opcoes([['', 'Raridades'], ...Object.entries(RARIDADES)], f.raridade)}</select>
  <select data-inv="ordem" aria-label="Ordenar">${opcoes([['raridade', 'Mais raros'], ['nome', 'Por nome'], ['copias', 'Mais cópias']], f.ordem)}</select></div>`;
// a pesquisa redesenha só a grelha, para o teclado não fechar
export function ligarBarra(f, redesenharGrelha) {
  document.querySelectorAll('#app [data-inv]').forEach((c) => c.addEventListener(c.tagName === 'INPUT' ? 'input' : 'change', () => { f[c.dataset.inv] = c.value; redesenharGrelha(); }));
}
