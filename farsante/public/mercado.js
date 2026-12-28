// Inventário, mercado, trocas e o perfil completo. Tudo em moedas; o servidor é que decide.
import { ITENS, ITEM, TIPOS, RARIDADES, VENDA, PRECOS, TAXA, PACKS, CONQUISTAS, MAX_FAVORITOS, nivel, xpDoNivel } from './catalogo.js';

const NOMES_JOGOS = { farsante: 'Farsante', testa: 'Na Testa', nunca: 'Eu Nunca', provavel: 'Mais Provável' };
const copias = (c, id) => (c.troc[id] ?? 0) + (c.fixo.includes(id) ? 1 : 0);
export const abasLoja = (on) => `<div class="abas">${[['loja', 'Packs'], ['mercado', 'Mercado'], ['trocas', 'Trocas']].map(([v, n]) => `<button class="${on === v ? 'on' : ''}" data-a="irLoja" data-v="${v}">${n}</button>`).join('')}</div>`;

export function criarMercado({ $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, previa }) {
  let dados = null, filtro = 'boneco', tipoMercado = '', troca = { dou: null, tipo: 'boneco' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
  const redesenhar = (n) => { const y = scrollY; ir(n); scrollTo(0, y); };
  const fecharFolha = () => { $('#folha').innerHTML = ''; document.body.classList.remove('preso'); };
  const folha = (html) => {
    document.body.classList.add('preso');
    $('#folha').innerHTML = `<div class="veu" data-a="fecharItem"></div><div class="folha">${html}${botao('fecharItem', 'Fechar', 'fantasma')}</div>`;
  };
  async function pedir(op, corpo, ecraDepois, bom) {
    const r = await api(op, corpo);
    if (r.erro) return aviso(r.erro), false;
    if (r.conta) definir(r.conta);
    if (r.anuncios) dados = r;
    fecharFolha();
    if (bom) aviso(bom);
    redesenhar(ecraDepois);
    return true;
  }
  // o mercado muda com os outros jogadores: volta a pedir ao entrar
  const carregar = (nome) => api('mercado').then((r) => { if (r.erro) return aviso(r.erro); dados = r; definir(r.conta); redesenhar(nome); });

  function cartaoItem(i, c, dentro = '', classe = '') {
    const n = copias(c, i.id);
    return `<div class="item r-${i.r} ${classe}"><em>${RARIDADES[i.r]}</em>${n > 1 ? `<span class="qtd">×${n}</span>` : ''}<div class="pv">${previa(i)}</div><b>${i.nome}</b>${dentro}</div>`;
  }
  const origem = (i) => (i.pack ? PACKS.find((p) => p.id === i.pack).nome : 'Nas caixas ou no mercado');

  function folhaItem(id) {
    const c = conta(), i = ITEM[id], usa = c.eq[i.tipo] === id, troc = c.troc[id] ?? 0, [min, max] = PRECOS[i.r];
    folha(`<div class="item grande r-${i.r}"><em>${RARIDADES[i.r]}</em><div class="pv">${previa(i)}</div></div><h2>${i.nome}</h2>
      <p>${copias(c, id) > 1 ? `Tens ${copias(c, id)}` : 'Tens 1'}${c.fixo.includes(id) && troc ? ` · ${troc} para vender ou trocar` : ''}</p>
      ${botao('equipar', usa ? 'Tirar' : 'Usar', 'ouro', `data-tipo="${i.tipo}" ${usa ? '' : `data-id="${id}"`}`)}
      ${botao('favorito', c.favoritos.includes(id) ? '★ Tirar dos favoritos' : '☆ Pôr nos favoritos', 'fantasma', `data-id="${id}"`)}
      ${troc ? `<div class="pilula nome"><input id="preco" type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="Preço (${min} a ${max})" aria-label="Preço"><button class="ligacao" data-a="anunciar" data-id="${id}">Pôr à venda</button></div>
        <p class="nota">No mercado recebes o preço menos ${TAXA * 100}% de taxa.</p>
        ${botao('proporTroca', 'Trocar com um amigo', 'claro', `data-id="${id}"`)}
        ${botao('vender', `Vender à loja por 🪙 ${VENDA[i.r]}`, 'fantasma', `data-id="${id}"`)}`
    : `<p class="nota">${i.pack ? 'Os itens dos packs não se vendem nem trocam.' : 'Esta cópia não se pode vender nem trocar. As próximas que te saírem sim.'}</p>`}`);
  }

  const lista = (id) => Object.entries(TIPOS).map(([v, n]) => `<button class="${id.on === v ? 'on' : ''}" data-a="${id.a}" data-v="${v}">${n}</button>`).join('');

  const ECRAS = {
    armario() {
      const c = conta();
      const itens = ITENS.filter((i) => i.tipo === filtro).map((i) => (c.inv.includes(i.id)
        ? cartaoItem(i, c, `<button class="mini ${c.eq[i.tipo] === i.id ? 'on' : ''}" data-a="item" data-id="${i.id}">${c.eq[i.tipo] === i.id ? 'Em uso ✓' : 'Ver'}</button>`)
        : cartaoItem(i, c, `<small>${origem(i)}</small>`, 'falta'))).join('');
      ecra(null, 'hub', `${cabecalho('Inventário', moedas())}<p class="centro">Coleção: <b>${ITENS.filter((i) => c.inv.includes(i.id)).length} de ${ITENS.length}</b></p>
        <div class="filtros">${lista({ a: 'filtro', on: filtro })}</div><div class="itens">${itens}</div>`);
    },
    mercado() {
      const c = conta();
      if (!dados) carregar('mercado');
      const filtros = [['', 'Tudo'], ...Object.entries(TIPOS)].map(([v, n]) => `<button class="${tipoMercado === v ? 'on' : ''}" data-a="filtroMercado" data-v="${v}">${n}</button>`).join('');
      const anuncios = (dados?.anuncios ?? []).filter((a) => ITEM[a.item] && (!tipoMercado || ITEM[a.item].tipo === tipoMercado));
      const cartoes = anuncios.map((a) => cartaoItem(ITEM[a.item], { troc: {}, fixo: [] }, `<small>${a.meu ? 'O teu anúncio' : `de ${esc(a.nome)}`}</small>
        ${a.meu ? `<button class="mini" data-a="retirar" data-v="${a.id}">Retirar<br>🪙 ${a.preco}</button>` : `<button class="mini ouro" data-a="comprarAnuncio" data-v="${a.id}" data-item="${a.item}" data-preco="${a.preco}" ${c.moedas < a.preco ? 'disabled' : ''}>🪙 ${a.preco}</button>`}`, c.inv.includes(a.item) ? 'tenho' : '')).join('');
      ecra(null, 'hub com-nav', `${cabecalho('Mercado', moedas())}${abasLoja('mercado')}<div class="filtros">${filtros}</div>
        ${!dados ? '<p class="centro">A abrir o mercado…</p>' : cartoes ? `<div class="itens">${cartoes}</div>` : '<p class="centro">Ainda não há nada à venda. Põe um item teu a partir do inventário.</p>'}
        <p class="centro nota">Só com moedas. As moedas não se compram nem valem dinheiro.</p>${botao('armario', 'O meu inventário', 'fantasma')}${nav('loja')}`);
    },
    trocas() {
      const c = conta();
      if (!dados) carregar('trocas');
      const linha = (t) => `<div class="painel troca"><b>${t.minha ? `Para o código ${t.para}` : `${esc(t.nome)} quer trocar`}</b>
        <div class="lados"><figure>${previa(ITEM[t.minha ? t.dou : t.quero])}<figcaption>Dás: <b>${ITEM[t.minha ? t.dou : t.quero].nome}</b></figcaption></figure><span>⇄</span><figure>${previa(ITEM[t.minha ? t.quero : t.dou])}<figcaption>Recebes: <b>${ITEM[t.minha ? t.quero : t.dou].nome}</b></figcaption></figure></div>
        ${t.minha ? `<button class="mini" data-a="recusar" data-v="${t.id}">Cancelar</button>` : `<div class="linha duas"><button class="mini ouro" data-a="aceitar" data-v="${t.id}" ${c.troc[t.quero] ? '' : 'disabled'}>${c.troc[t.quero] ? 'Aceitar' : 'Não tens para dar'}</button><button class="mini" data-a="recusar" data-v="${t.id}">Recusar</button></div>`}</div>`;
      const trocas = (dados?.trocas ?? []).filter((t) => ITEM[t.dou] && ITEM[t.quero]).map(linha).join('');
      ecra(null, 'hub com-nav', `${cabecalho('Trocas', moedas())}${abasLoja('trocas')}
        <div class="painel centro"><small>O teu código de jogador</small><b class="codigo">${c.codigo}</b><button class="mini" data-a="copiarCodigo">Copiar</button><small>Dá-o a um amigo para ele te propor uma troca.</small></div>
        ${!dados ? '<p class="centro">A abrir…</p>' : trocas || '<p class="centro">Não há propostas. Para propor uma, abre um item no inventário.</p>'}
        ${botao('armario', 'Propor uma troca', 'claro')}${nav('loja')}`);
    },
    propor() {
      const c = conta(), dou = ITEM[troca.dou];
      if (!dou) return ECRAS.armario();
      const opcoes = ITENS.filter((i) => i.caixa && i.tipo === troca.tipo && i.id !== dou.id)
        .map((i) => cartaoItem(i, c, `<button class="mini ${troca.quero === i.id ? 'on' : ''}" data-a="querer" data-id="${i.id}">${troca.quero === i.id ? 'Escolhido ✓' : 'Quero este'}</button>`)).join('');
      ecra(null, 'hub', `${cabecalho('Propor troca', moedas())}<p class="centro">Dás: <b>${dou.nome}</b></p>
        <input class="campo" id="codigoAmigo" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="Código do amigo" value="${esc(troca.para ?? '')}">
        <p class="centro">O que queres receber?</p><div class="filtros">${lista({ a: 'filtroTroca', on: troca.tipo })}</div><div class="itens">${opcoes}</div>
        <footer class="fixo">${botao('enviarTroca', 'Enviar proposta', 'claro', troca.quero ? '' : 'disabled')}</footer>`);
      $('#codigoAmigo').addEventListener('input', (e) => (troca.para = e.target.value));
    },
  };

  const ACOES = {
    irLoja: (d) => { if (d.v !== 'loja') dados = null; ir(d.v); },
    item: (d) => folhaItem(d.id),
    fecharItem: fecharFolha,
    filtro: (d) => { filtro = d.v; redesenhar('armario'); },
    filtroMercado: (d) => { tipoMercado = d.v; redesenhar('mercado'); },
    equipar: async (d) => { await pedir('equipar', { tipo: d.tipo, id: d.id ?? null }, 'armario'); },
    favorito: async (d) => { await pedir('favorito', { id: d.id }, 'armario'); if (conta().inv.includes(d.id)) folhaItem(d.id); },
    vender: async (d) => {
      const i = ITEM[d.id];
      if (await confirmar(`Vender "${i.nome}" à loja por ${VENDA[i.r]} moedas? Não dá para voltar atrás.`)) await pedir('vender', { id: d.id }, 'armario', `+${VENDA[i.r]} moedas`);
    },
    anunciar: async (d) => {
      const preco = Number($('#preco').value), i = ITEM[d.id], [min, max] = PRECOS[i.r];
      if (!Number.isInteger(preco) || preco < min || preco > max) return aviso(`O preço tem de estar entre ${min} e ${max}.`);
      dados = null;
      await pedir('anunciar', { id: d.id, preco }, 'mercado', 'Está à venda.');
    },
    retirar: async (d) => { await pedir('retirar', { anuncio: d.v }, 'mercado', 'Voltou ao teu inventário.'); },
    comprarAnuncio: async (d) => {
      if (await confirmar(`Comprar "${ITEM[d.item].nome}" por ${d.preco} moedas?`)) await pedir('comprar', { anuncio: d.v }, 'mercado', 'É teu!');
    },
    proporTroca: (d) => { fecharFolha(); troca = { dou: d.id, tipo: ITEM[d.id].tipo, quero: null, para: troca.para }; ir('propor'); },
    filtroTroca: (d) => { troca.tipo = d.v; redesenhar('propor'); },
    querer: (d) => { troca.quero = d.id; redesenhar('propor'); },
    enviarTroca: async () => { dados = null; await pedir('propor', { para: troca.para, dou: troca.dou, quero: troca.quero }, 'trocas', 'Proposta enviada.'); },
    aceitar: async (d) => { if (await confirmar('Aceitar esta troca?')) await pedir('aceitar', { troca: d.v }, 'trocas', 'Troca feita!'); },
    recusar: async (d) => { await pedir('recusar', { troca: d.v }, 'trocas'); },
    copiarCodigo: async () => { try { await navigator.clipboard.writeText(conta().codigo); aviso('Código copiado.'); } catch { aviso(conta().codigo); } },
  };

  // o que aparece no perfil: nível, coleção, favoritos, estatísticas e conquistas
  function resumoPerfil(c) {
    const n = nivel(c.xp), de = xpDoNivel(n), ate = xpDoNivel(n + 1);
    const feitas = CONQUISTAS.filter((q) => q.conta(c) >= q.meta).length;
    const favoritos = c.favoritos.filter((id) => c.inv.includes(id)).map((id) => cartaoItem(ITEM[id], c)).join('');
    const jogos = Object.entries(NOMES_JOGOS).filter(([id]) => c.stats[id]).map(([id, nome]) => `<li><b>${nome}</b><span>${c.stats[id].rondas} rondas${id === 'farsante' || id === 'testa' ? ` · ${c.stats[id].vitorias} ganhas` : ''}</span></li>`).join('');
    return `<div class="painel"><b>Nível ${n}</b><span class="barra"><i style="width:${(100 * (c.xp - de)) / (ate - de)}%"></i></span><small>${c.xp - de} de ${ate - de} XP para o nível ${n + 1}</small></div>
      <div class="numeros"><div><b>${c.tot.rondas}</b><small>rondas</small></div><div><b>${c.tot.vitorias}</b><small>vitórias</small></div><div><b>${c.tot.impostor}</b><small>vezes impostor</small></div></div>
      ${botao('armario', `Inventário · ${ITENS.filter((i) => c.inv.includes(i.id)).length} de ${ITENS.length}`, 'claro')}
      <h2 class="centro">Favoritos</h2>${favoritos ? `<div class="itens">${favoritos}</div>` : `<p class="centro nota">Escolhe até ${MAX_FAVORITOS} no inventário.</p>`}
      ${jogos ? `<h2 class="centro">Os teus jogos</h2><ul class="respostas">${jogos}</ul>` : ''}
      <h2 class="centro">Conquistas ${feitas}/${CONQUISTAS.length}</h2><div class="conquistas">${CONQUISTAS.map((q) => { const v = Math.min(q.conta(c), q.meta); return `<div class="${v >= q.meta ? 'feita' : ''}"><i>${q.emoji}</i><b>${q.nome}</b><small>${q.texto}</small><span class="barra"><i style="width:${(100 * v) / q.meta}%"></i></span></div>`; }).join('')}</div>`;
  }

  return { ECRAS, ACOES, resumoPerfil, esquecer: () => { dados = null; } };
}
