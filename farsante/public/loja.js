// Ecrãs de caixas, loja e armário (tudo o que é personalização e compras).
import { tocar } from './sons.js';
import { NA_LOJA } from './lojas.js';
import { IMG } from './images.js';
import { criarMercado, abasLoja, mostrarProdutos, mostrarPacks } from './mercado.js';
import { criarFisica, verFisica } from './fisica.js';
import { ITENS, ITEM, TIPOS, RARIDADES, CAIXAS, MISSOES, PACKS, CATS_PREMIUM, conteudoDoPack, precoPara, PRECO_BARALHO, PRECO_AJUDA, AJUDA_TIPOS } from './catalogo.js';

export const figura = (avatar, eq) => IMG.extras[eq?.boneco] ?? IMG.avatares[avatar ?? 0];
export const nomeTitulo = (eq) => ITEM[eq?.titulo]?.nome ?? '';
const euros = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;

export function previa(item) {
  if (item.tipo === 'boneco') return `<img src="${IMG.extras[item.id]}" alt="" loading="lazy">`;
  if (item.tipo === 'moldura') return `<span class="pv-moldura ${item.id}"><img src="${IMG.avatares[0]}" alt="" loading="lazy"></span>`;
  if (item.tipo === 'cortina') return `<span class="pv-cortina ${item.id}"></span>`;
  if (item.tipo === 'titulo') return `<span class="pv-titulo">${item.nome}</span>`;
  return `<span class="pv-festa">${item.imagem ? `<img class="festa-img" src="${item.imagem.replace(/"/g, '&quot;')}" alt="">` : item.emoji}</span>`;
}

export function criarLoja({ E, fotoCaixa, foto, modoFisica, $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, trancados, podeCarrinha }) {
  let loja = null, aAbrir = false;

  const aplicar = (r) => { if (r.erro) { aviso(r.erro); return false; } if (r.conta) definir(r.conta); return true; };
  const redesenhar = (n) => { const y = scrollY; ir(n); scrollTo(0, y); };

  const mercado = criarMercado({ E, $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, previa });

  mostrarPacks(() => true); // há sempre o que se compra com moedas, mesmo sem packs à venda
  const fisica = criarFisica({ E, $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, previa, abas: abasLoja, foto, modo: modoFisica });
  const verProdutos = () => verFisica(modoFisica(), conta());
  mostrarProdutos(verProdutos);

  // a imagem escolhida no painel, ou o baú desenhado
  const desenhoCaixa = (id) => (fotoCaixa(id) ? `<img class="bau-foto" src="${fotoCaixa(id).replace(/"/g, '&quot;')}" alt="${CAIXAS[id].nome}">` : '<span class="bau"><i></i></span>');

  // o que se pode trocar por um baralho: categorias do Farsante e baralhos pagos dos outros jogos que a conta não tem
  const DE_JOGO = { testa: 'Na Testa', nunca: 'Eu Nunca', provavel: 'Mais Provável' };
  const AJUDAS = { desfazer: ['↩️', 'Desfazer'], ordenar: ['🔃', 'Ordenar'], heli: ['🚁', 'Levar'], remix: ['🔀', 'Remix'] };
  const porTrocar = () => {
    const c = conta(), tenho = [...c.cats, ...(c.comMoedas?.cats ?? [])];
    return [...CATS_PREMIUM.filter((x) => !tenho.includes(x.id)).map((x) => ({ tipo: 'cat', id: x.id, nome: x.nome, jogo: 'Farsante' })),
      ...trancados().map((b) => ({ tipo: 'baralho', id: b.id, nome: b.nome, jogo: DE_JOGO[b.jogo] ?? b.jogo }))];
  };
  function comMoedas() {
    const c = conta();
    const cartao = (img, nome, texto, botaoTexto, acao, pode) => `<div class="pack troca"><img src="${img}" alt=""><div><b>${nome}</b><small>${texto}</small></div><button class="btn ${pode ? 'ouro' : 'fantasma'}" data-a="${acao}" ${pode ? '' : 'disabled'}>${botaoTexto}</button></div>`;
    const ha = porTrocar().length > 0;
    const baralho = cartao('img/jogo-farsante.webp', 'Um baralho à escolha', 'Uma categoria ou baralho pago, para sempre', ha ? `🪙 ${PRECO_BARALHO} · Escolher` : 'Já tens todos ✓', 'verBaralhos', ha);
    const ajuda = !podeCarrinha() ? '' : cartao('img/jogo-carrinha.webp', 'Uma ajuda', 'Carrinha Cheia · 1 por dia', c.hoje.ajuda ? 'Amanhã há mais' : `🪙 ${PRECO_AJUDA} · Escolher`, 'verAjudas', !c.hoje.ajuda);
    return `<h2>🪙 Comprar com moedas</h2>${baralho}${ajuda}`;
  }
  function folhaTroca(titulo, texto, linhas) {
    document.body.classList.add('preso');
    $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha duvidas"><h2>${titulo}</h2><p>${texto}</p>${linhas}${botao('fecharRegras', 'Agora não', 'fantasma')}</div>`;
  }
  const linhaTroca = (tipo, id, nome, detalhe, preco) => `<button class="pilula opc linha-troca" data-a="trocarMoedas" data-t="${tipo}" data-v="${id}" data-nome="${nome.replace(/[<>&"]/g, '')}"><span>${nome.replace(/[<>&"]/g, '')}${detalhe ? `<small>${detalhe}</small>` : ''}</span><b>🪙 ${preco}</b></button>`;
  const fecharTroca = () => { $('#folha').innerHTML = ''; document.body.classList.remove('preso'); };

  const ECRAS = {
    caixas() {
      const c = conta();
      const caixas = Object.entries(CAIXAS).map(([id, x]) => `<div class="caixa3d ${id} ${fotoCaixa(id) ? 'com-foto' : ''}">${desenhoCaixa(id)}${fotoCaixa(id) ? '' : `<b>${x.nome.replace('Caixa de ', '')}</b>`}<small>× ${c.caixas[id]}</small><button class="mini ${c.caixas[id] ? 'ouro' : ''}" data-a="abrirCaixa" data-v="${id}" ${c.caixas[id] ? '' : 'disabled'}>Abrir</button></div>`).join('');
      const missoes = MISSOES.map((m) => {
        const n = Math.min(c.hoje[m.conta], m.meta), feita = c.hoje.feitas.includes(m.id);
        return `<div class="missao"><div><b>${m.nome}</b><span class="barra"><i style="width:${(100 * n) / m.meta}%"></i></span></div><button class="mini ${n >= m.meta && !feita ? 'ouro' : ''}" data-a="missao" data-v="${m.id}" ${n >= m.meta && !feita ? '' : 'disabled'}>${feita ? '✓' : `🪙 ${m.moedas}`}</button></div>`;
      }).join('');
      const odds = `<table class="odds"><tr><th></th>${Object.values(RARIDADES).map((r) => `<th>${r}</th>`).join('')}</tr>${Object.values(CAIXAS).map((x) => `<tr><th>${x.nome.replace('Caixa de ', '')}</th>${Object.keys(RARIDADES).map((r) => `<td>${x.odds[r] ? x.odds[r] + '%' : '–'}</td>`).join('')}</tr>`).join('')}</table>`;
      ecra(null, 'hub com-nav', `${cabecalho('Caixas', moedas())}
        <div class="caixas">${caixas}</div>
        <div class="painel"><b>Próxima caixa de bronze</b><span class="barra"><i style="width:${(100 * c.pontos) / 6}%"></i></span><small>Cada ronda vale 1 ponto e cada vitória 2. Três vitórias seguidas dão prata, sete dão ouro.</small></div>
        <h2>Missões de hoje</h2>${missoes}
        <details class="painel"><summary>O que pode sair</summary>${odds}<small>As caixas ganham-se a jogar e nunca se compram. Os itens das caixas só saem em caixas. Os repetidos ficam no inventário, para venderes ou trocares.</small></details>
        ${nav('caixas')}`);
    },
    loja() {
      const c = conta();
      if (!loja) api('loja').then((r) => { if (!r.erro) { loja = r; redesenhar('loja'); } });
      const cartaoPack = (id) => {
        const p = PACKS.find((x) => x.id === id);
        if (p.ativo === false) return '';
        const q = conteudoDoPack(p.id), tem = q.itens.every((i) => c.inv.includes(i)) && q.cats.every((i) => c.cats.includes(i));
        if (NA_LOJA && !tem) return '';
        const amostra = q.itens.slice(0, 5).map((i) => `<span>${previa(ITEM[i])}</span>`).join('');
        return `<div class="pack ${p.id}">${IMG.packs[p.id] ? `<img class="pack-foto" src="${IMG.packs[p.id].replace(/"/g, '&quot;')}" alt="">` : ''}<b>${p.nome.replace(/[<>&"]/g, '')}</b><small>${p.lema}</small>${amostra ? `<div class="amostra">${amostra}</div>` : ''}${q.cats.length ? `<small>${CATS_PREMIUM.map((x) => x.nome).join(' · ')}</small>` : ''}
          <button class="btn ${tem ? 'fantasma' : 'ouro'}" data-a="pack" data-v="${p.id}" ${tem || !loja?.aberta ? 'disabled' : ''}>${tem ? 'Já tens ✓' : loja?.aberta ? euros(precoPara(p, c.temTudo)) : `${euros(precoPara(p, c.temTudo))} · em breve`}</button></div>`;
      };
      const linha = (t, x) => `<li><b>${t}</b><span>${x}</span></li>`;
      const guia = `<details class="painel guia"><summary>O que é grátis e o que é pago</summary>
        <b>Grátis para sempre</b><ul>${linha('Jogos', 'todos')}${linha('Farsante', '12 categorias')}${linha('Na Testa', '12 baralhos')}${linha('Eu Nunca', '7 baralhos')}${linha('Mais Provável', '7 baralhos')}${linha('Os vossos', 'criem baralhos à vontade')}${linha('Prémios', 'moedas, caixas e missões')}</ul>
        <b>Pago (uma vez, sem mensalidades)</b><ul>${linha('Pack Tudo', 'tudo o que há hoje (expansões futuras à parte, a metade do preço para quem o tem)')}${linha('Pack Palavras', 'mais temas nos 4 jogos')}${linha('Aspeto', 'bonecos, molduras, cortinas e títulos exclusivos')}</ul></details>`;
      if (NA_LOJA) {
        const meus = PACKS.map((p) => cartaoPack(p.id)).join('');
                return ecra(null, 'hub com-nav', `${cabecalho('Loja', moedas())}${abasLoja('loja')}${comMoedas()}<p class="centro nota">Troca e vende os teus itens no Mercado e nas Trocas, só com moedas.</p>${meus}${nav('loja')}`);
      }
      ecra(null, 'hub com-nav', `${cabecalho('Loja', moedas())}${abasLoja('loja')}${comMoedas()}<h2>Packs</h2>${guia}${cartaoPack('tudo')}
        <h2>Mais jogo</h2>${cartaoPack('palavras')}
        <h2>O teu aspeto</h2>${cartaoPack('arranque')}${cartaoPack('noite')}
        <button class="ligacao" data-a="termos">Condições de compra</button>${nav('loja')}`);
    },
  };

  // roleta: os itens passam e param no que o servidor sorteou
  async function abrir(tipo) {
    if (aAbrir) return;
    aAbrir = true;
    const r = await api('abrir', { tipo });
    if (!aplicar(r)) { aAbrir = false; return; }
    const ganho = ITEM[r.premio.id], saco = ITENS.filter((i) => i.caixa);
    const rolo = Array.from({ length: 30 }, () => saco[Math.floor(Math.random() * saco.length)]);
    rolo[26] = ganho;
    const f = $('#folha');
    f.innerHTML = `<div class="abertura r-${ganho.r}">${fotoCaixa(tipo) ? desenhoCaixa(tipo) : `<h2>${CAIXAS[tipo].nome}</h2>`}<div class="janela"><i class="marca"></i><div class="rolo">${rolo.map((i) => `<div class="item r-${i.r}"><div class="pv">${previa(i)}</div></div>`).join('')}</div></div>
      <div class="resultado" hidden><em>${RARIDADES[ganho.r]}</em><h3>${ganho.nome}</h3><p>${r.premio.repetido ? 'Repetido: guardado no inventário, para venderes ou trocares.' : 'Novo no teu inventário!'}</p>
        ${r.premio.repetido ? '' : botao('equiparNovo', 'Usar já', 'ouro', `data-tipo="${ganho.tipo}" data-id="${ganho.id}"`)}${botao('fecharCaixa', 'Fechar', 'claro')}</div></div>`;
    const el = f.querySelector('.rolo');
    tocar('caixa');
    requestAnimationFrame(() => requestAnimationFrame(() => (el.style.transform = `translate3d(${-(26 * 120)}px,0,0)`)));
    setTimeout(() => { const res = f.querySelector('.resultado'); if (res) { res.hidden = false; f.querySelector('.abertura').classList.add('fim'); navigator.vibrate?.(80); tocar('revelar'); } aAbrir = false; }, 4200);
  }
  const fecharCaixa = () => { $('#folha').innerHTML = ''; aAbrir = false; redesenhar('caixas'); };

  const ACOES = {
    abrirCaixa: (d) => abrir(d.v),
    fecharCaixa,
    equiparNovo: async (d) => { aplicar(await api('equipar', { tipo: d.tipo, id: d.id })); fecharCaixa(); },
    verBaralhos: () => folhaTroca('Escolhe um baralho', 'Fica teu para sempre.', porTrocar().map((x) => linhaTroca(x.tipo, x.id, x.nome, x.jogo, PRECO_BARALHO)).join('')),
    verAjudas: () => folhaTroca('Escolhe uma ajuda', 'Podes trocar uma por dia.', AJUDA_TIPOS.map((k) => linhaTroca('ajuda', k, `${AJUDAS[k][0]} ${AJUDAS[k][1]}`, '', PRECO_AJUDA)).join('')),
    trocarMoedas: async (d) => {
      const preco = d.t === 'ajuda' ? PRECO_AJUDA : PRECO_BARALHO;
      if (conta().moedas < preco) return aviso(`Faltam-te ${preco - conta().moedas} moedas.`);
      fecharTroca();
      if (!(await confirmar(`Trocar ${preco} moedas por «${d.nome}»?`))) return;
      if (aplicar(await api('trocar', { tipo: d.t, id: d.v }))) { tocar('caixa'); aviso('Já é teu!'); redesenhar('loja'); }
    },
    missao: async (d) => { const r = await api('missao', { id: d.v }); if (aplicar(r)) { aviso(`+${r.premio.moedas} moedas`); redesenhar('caixas'); } },
    prenda: async () => { const r = await api('prenda'); if (aplicar(r)) { aviso(`Prenda: +${r.premio.moedas} moedas e uma caixa de ${r.premio.caixas[0]}`); redesenhar('hub'); } },
    pack: async (d) => {
      const p = PACKS.find((x) => x.id === d.v);
      if (!(await confirmar(`${p.nome}, ${euros(p.preco)} (IVA incluído). Pedes a entrega imediata e perdes o direito de devolução de 14 dias. Se tens menos de 18 anos, pede primeiro aos teus pais. Continuar para o pagamento?`))) return;
      const r = await api('checkout', { pack: d.v, aceito: true });
      if (r.erro) return aviso(r.erro);
      location.href = r.url;
    },
  };
  Object.assign(ECRAS, mercado.ECRAS, fisica.ECRAS); Object.assign(ACOES, mercado.ACOES, fisica.ACOES);
  return { ECRAS, ACOES, aplicar, resumoPerfil: mercado.resumoPerfil, abrirTroca: mercado.abrirTroca, voltarTroca: mercado.voltarTroca, esquecer: () => { mercado.esquecer(); fisica.esquecer(); }, verProdutos, voltarCodigo: fisica.voltarCodigo, recarregarProdutos: fisica.recarregar, vendedor: () => loja?.vendedor };
}
