// Ecrãs de caixas, loja e armário (tudo o que é personalização e compras).
import { IMG } from './images.js';
import { ITENS, ITEM, TIPOS, RARIDADES, CAIXAS, REPETIDO, MISSOES, PACKS, CATS_PREMIUM, conteudoDoPack } from './catalogo.js';

export const figura = (avatar, eq) => IMG.extras[eq?.boneco] ?? IMG.avatares[avatar ?? 0];
export const nomeTitulo = (eq) => ITEM[eq?.titulo]?.nome ?? '';
const euros = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;

export function previa(item) {
  if (item.tipo === 'boneco') return `<img src="${IMG.extras[item.id]}" alt="" loading="lazy">`;
  if (item.tipo === 'moldura') return `<span class="pv-moldura ${item.id}"><img src="${IMG.avatares[0]}" alt="" loading="lazy"></span>`;
  if (item.tipo === 'cortina') return `<span class="pv-cortina ${item.id}"></span>`;
  if (item.tipo === 'titulo') return `<span class="pv-titulo">${item.nome}</span>`;
  return `<span class="pv-festa">${item.emoji}</span>`;
}

export function criarLoja({ $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas }) {
  let filtro = 'boneco', loja = null, aAbrir = false;

  const aplicar = (r) => { if (r.erro) { aviso(r.erro); return false; } if (r.conta) definir(r.conta); return true; };
  const redesenhar = (n) => { const y = scrollY; ir(n); scrollTo(0, y); };

  function cartao(i, c) {
    const tem = c.inv.includes(i.id), usa = c.eq[i.tipo] === i.id;
    let acao;
    if (usa) acao = `<button class="mini on" data-a="equipar" data-tipo="${i.tipo}">Em uso ✓</button>`;
    else if (tem) acao = `<button class="mini" data-a="equipar" data-tipo="${i.tipo}" data-id="${i.id}">Usar</button>`;
    else if (i.preco) acao = `<button class="mini ouro" data-a="comprar" data-id="${i.id}" ${c.moedas < i.preco ? 'disabled' : ''}>🪙 ${i.preco}</button>`;
    else acao = `<small>${i.pack ? PACKS.find((p) => p.id === i.pack).nome : 'Nas caixas'}</small>`;
    return `<div class="item r-${i.r} ${tem ? '' : 'falta'}"><em>${RARIDADES[i.r]}</em><div class="pv">${previa(i)}</div><b>${i.nome}</b>${acao}</div>`;
  }

  const ECRAS = {
    caixas() {
      const c = conta();
      const caixas = Object.entries(CAIXAS).map(([id, x]) => `<div class="caixa3d ${id}"><span class="bau"><i></i></span><b>${x.nome.replace('Caixa de ', '')}</b><small>× ${c.caixas[id]}</small><button class="mini ${c.caixas[id] ? 'ouro' : ''}" data-a="abrirCaixa" data-v="${id}" ${c.caixas[id] ? '' : 'disabled'}>Abrir</button></div>`).join('');
      const missoes = MISSOES.map((m) => {
        const n = Math.min(c.hoje[m.conta], m.meta), feita = c.hoje.feitas.includes(m.id);
        return `<div class="missao"><div><b>${m.nome}</b><span class="barra"><i style="width:${(100 * n) / m.meta}%"></i></span></div><button class="mini ${n >= m.meta && !feita ? 'ouro' : ''}" data-a="missao" data-v="${m.id}" ${n >= m.meta && !feita ? '' : 'disabled'}>${feita ? '✓' : `🪙 ${m.moedas}`}</button></div>`;
      }).join('');
      const odds = `<table class="odds"><tr><th></th>${Object.values(RARIDADES).map((r) => `<th>${r}</th>`).join('')}</tr>${Object.values(CAIXAS).map((x) => `<tr><th>${x.nome.replace('Caixa de ', '')}</th>${Object.keys(RARIDADES).map((r) => `<td>${x.odds[r] ? x.odds[r] + '%' : '–'}</td>`).join('')}</tr>`).join('')}</table>`;
      ecra(null, 'hub com-nav', `${cabecalho('Caixas', moedas())}
        <div class="caixas">${caixas}</div>
        <div class="painel"><b>Próxima caixa de bronze</b><span class="barra"><i style="width:${(100 * c.pontos) / 6}%"></i></span><small>Cada ronda vale 1 ponto e cada vitória 2. Três vitórias seguidas dão prata, sete dão ouro.</small></div>
        <h2>Missões de hoje</h2>${missoes}
        <details class="painel"><summary>O que pode sair</summary>${odds}<small>As caixas ganham-se a jogar e nunca se compram. Um item repetido vale moedas (${Object.values(REPETIDO).join(' / ')}).</small></details>
        ${nav('caixas')}`);
    },
    loja() {
      const c = conta();
      if (!loja) api('loja').then((r) => { if (!r.erro) { loja = r; redesenhar('loja'); } });
      const cartaoPack = (id) => {
        const p = PACKS.find((x) => x.id === id);
        if (p.ativo === false || (p.adulto && !c.adulto)) return '';
        const q = conteudoDoPack(p.id), tem = q.itens.every((i) => c.inv.includes(i)) && q.cats.every((i) => c.cats.includes(i)) && (!q.picante || c.picante || !c.adulto);
        const amostra = q.itens.slice(0, 5).map((i) => `<span>${previa(ITEM[i])}</span>`).join('');
        return `<div class="pack ${p.id}"><b>${p.nome.replace(/[<>&"]/g, '')}</b><small>${p.lema}</small>${amostra ? `<div class="amostra">${amostra}</div>` : ''}${q.cats.length ? `<small>${CATS_PREMIUM.map((x) => x.nome).join(' · ')}</small>` : ''}${p.id === 'tudo' && c.adulto ? '<small>🔥 Inclui o +18 Sem filtros</small>' : ''}
          <button class="btn ${tem ? 'fantasma' : 'ouro'}" data-a="pack" data-v="${p.id}" ${tem || !loja?.aberta ? 'disabled' : ''}>${tem ? 'Já tens ✓' : loja?.aberta ? euros(p.preco) : `${euros(p.preco)} · em breve`}</button></div>`;
      };
      const linha = (t, x) => `<li><b>${t}</b><span>${x}</span></li>`;
      const guia = `<details class="painel guia"><summary>O que é grátis e o que é pago</summary>
        <b>Grátis para sempre</b><ul>${linha('Jogos', 'os 4 completos')}${linha('Farsante', '12 categorias')}${linha('Na Testa', '12 baralhos')}${linha('Eu Nunca', `3 baralhos${c.adulto ? ' e o +18' : ''}`)}${linha('Mais Provável', `2 baralhos${c.adulto ? ' e o +18' : ''}`)}${linha('Os vossos', 'criem baralhos à vontade')}${linha('Prémios', 'moedas, caixas e missões')}</ul>
        <b>Pago (uma vez, sem mensalidades)</b><ul>${linha('Pack Palavras', 'mais temas nos 4 jogos')}${c.adulto ? linha('+18 Sem filtros', 'o mais atrevido') : ''}${linha('Aspeto', 'bonecos, molduras, cortinas e títulos exclusivos')}</ul></details>`;
      const itens = ITENS.filter((i) => i.preco).map((i) => cartao(i, c)).join('');
      ecra(null, 'hub com-nav', `${cabecalho('Loja', moedas())}${guia}${cartaoPack('tudo')}
        <h2>Mais jogo</h2>${cartaoPack('palavras')}${cartaoPack('picante')}
        <h2>O teu aspeto</h2>${cartaoPack('arranque')}${cartaoPack('noite')}
        <h2>Com moedas</h2><div class="itens">${itens}</div>
        <p class="centro nota">As moedas ganham-se a jogar; não se vendem.</p>
        <button class="ligacao" data-a="termos">Condições de compra</button>${nav('loja')}`);
    },
    armario() {
      const c = conta();
      const abas = Object.entries(TIPOS).map(([id, n]) => `<button class="${filtro === id ? 'on' : ''}" data-a="filtro" data-v="${id}">${n}</button>`).join('');
      ecra(null, 'hub', `${cabecalho('O meu armário', moedas())}<div class="filtros">${abas}</div>
        <div class="itens">${ITENS.filter((i) => i.tipo === filtro).map((i) => cartao(i, c)).join('')}</div>`);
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
    f.innerHTML = `<div class="abertura r-${ganho.r}"><h2>${CAIXAS[tipo].nome}</h2><div class="janela"><i class="marca"></i><div class="rolo">${rolo.map((i) => `<div class="item r-${i.r}"><div class="pv">${previa(i)}</div></div>`).join('')}</div></div>
      <div class="resultado" hidden><em>${RARIDADES[ganho.r]}</em><h3>${ganho.nome}</h3><p>${r.premio.repetido ? `Repetido: +${r.premio.moedas} 🪙` : 'Novo no teu armário!'}</p>
        ${r.premio.repetido ? '' : botao('equiparNovo', 'Usar já', 'ouro', `data-tipo="${ganho.tipo}" data-id="${ganho.id}"`)}${botao('fecharCaixa', 'Fechar', 'claro')}</div></div>`;
    const el = f.querySelector('.rolo');
    requestAnimationFrame(() => requestAnimationFrame(() => (el.style.transform = `translate3d(${-(26 * 120)}px,0,0)`)));
    setTimeout(() => { const res = f.querySelector('.resultado'); if (res) { res.hidden = false; f.querySelector('.abertura').classList.add('fim'); navigator.vibrate?.(80); } aAbrir = false; }, 4200);
  }
  const fecharCaixa = () => { $('#folha').innerHTML = ''; aAbrir = false; redesenhar('caixas'); };

  const ACOES = {
    abrirCaixa: (d) => abrir(d.v),
    fecharCaixa,
    equiparNovo: async (d) => { aplicar(await api('equipar', { tipo: d.tipo, id: d.id })); fecharCaixa(); },
    missao: async (d) => { const r = await api('missao', { id: d.v }); if (aplicar(r)) { aviso(`+${r.premio.moedas} moedas`); redesenhar('caixas'); } },
    prenda: async () => { const r = await api('prenda'); if (aplicar(r)) { aviso(`Prenda: +${r.premio.moedas} moedas e uma caixa de ${r.premio.caixas[0]}`); redesenhar('hub'); } },
    comprar: async (d) => { const i = ITEM[d.id]; if (!(await confirmar(`Comprar "${i.nome}" por ${i.preco} moedas?`))) return; if (aplicar(await api('comprar', { id: d.id }))) redesenharAtual(); },
    filtro: (d) => { filtro = d.v; redesenhar('armario'); },
    pack: async (d) => {
      const p = PACKS.find((x) => x.id === d.v);
      if (!(await confirmar(`${p.nome}, ${euros(p.preco)} (IVA incluído). Pedes a entrega imediata e perdes o direito de devolução de 14 dias. Se tens menos de 18 anos, pede primeiro aos teus pais. Continuar para o pagamento?`))) return;
      const r = await api('checkout', { pack: d.v, aceito: true });
      if (r.erro) return aviso(r.erro);
      location.href = r.url;
    },
  };
  let ultimo = 'loja';
  const redesenharAtual = () => redesenhar(ultimo);
  for (const k of Object.keys(ECRAS)) { const f = ECRAS[k]; ECRAS[k] = () => { ultimo = k; f(); }; }
  ACOES.equipar = async (d) => { if (aplicar(await api('equipar', { tipo: d.tipo, id: d.id ?? null }))) redesenharAtual(); };
  return { ECRAS, ACOES, aplicar, vendedor: () => loja?.vendedor };
}
