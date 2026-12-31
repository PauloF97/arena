// Inventário, mercado, trocas e o perfil completo. Tudo em moedas; o servidor é que decide.
import { lingua, LOCAIS } from './i18n.js';
import { ITENS, ITEM, TIPOS, RARIDADES, VENDA, PRECOS, TAXA, PACKS, CONQUISTAS, CONQUISTAS_CARRINHA, COLECOES, MAX_FAVORITOS, nivel, xpDoNivel } from './catalogo.js';
import { IMG } from './images.js';
import { filtroNovo, filtrar, grelha, barra, ligarBarra, casa } from './inventario.js';

const NOMES_JOGOS = { farsante: 'Farsante', testa: 'Na Testa', nunca: 'Eu Nunca', provavel: 'Mais Provável', numero: 'Adivinha o Número', stop: 'Stop' };
// jogos em que há quem ganhe
const COM_VITORIAS = ['farsante', 'testa', 'numero', 'stop'];
const MAX_LADO = 6;
const copias = (c, id) => (c.troc[id] ?? 0) + (c.fixo.includes(id) ? 1 : 0);
// o separador dos produtos físicos só aparece a quem os pode ver
let comProdutos = () => false;
export const mostrarProdutos = (fn) => (comProdutos = fn);
let comPacks = () => true;
export const mostrarPacks = (fn) => (comPacks = fn);
export const abasLoja = (on) => `<div class="abas">${[...(comPacks() ? [['loja', 'Packs']] : []), ...(comProdutos() ? [['produtos', 'Produtos']] : []), ['mercado', 'Mercado'], ['trocas', 'Trocas']].map(([v, n]) => `<button class="${on === v ? 'on' : ''}" data-a="irLoja" data-v="${v}">${n}</button>`).join('')}</div>`;

export function criarMercado({ E, $, ecra, ir, aviso, confirmar, botao, api, conta, definir, nav, cabecalho, moedas, previa }) {
  let dados = null, tipoMercado = '', troca = null;
  const inv = filtroNovo(), filtroTroca = filtroNovo();
  let faltam = false, soTrocaveis = false;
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
  const origem = (i) => (i.premio ? `Prémio da coleção ${COLECOES.find((x) => x.id === i.premio).nome}` : i.pack ? PACKS.find((p) => p.id === i.pack).nome : 'Nas caixas ou no mercado');

  function folhaItem(id) {
    const c = conta(), i = ITEM[id], usa = c.eq[i.tipo] === id, troc = c.troc[id] ?? 0, [min, max] = PRECOS[i.r];
    if (!c.inv.includes(id)) return folha(`<div class="item grande r-${i.r}"><em>${RARIDADES[i.r]}</em><div class="pv">${previa(i)}</div></div><h2>${i.nome}</h2><p>${TIPOS[i.tipo]} · ainda não tens</p><p class="nota">${origem(i)}</p>`);
    folha(`<div class="item grande r-${i.r}"><em>${RARIDADES[i.r]}</em><div class="pv">${previa(i)}</div></div><h2>${i.nome}</h2>
      <p><span>${TIPOS[i.tipo]}</span> · <span>${copias(c, id) > 1 ? `tens ${copias(c, id)}` : 'tens 1'}</span>${c.fixo.includes(id) && troc ? ` · <span>${troc} para vender ou trocar</span>` : ''}</p>
      ${botao('equipar', usa ? 'Tirar' : 'Usar', 'ouro', `data-tipo="${i.tipo}" ${usa ? '' : `data-id="${id}"`}`)}
      ${botao('favorito', c.favoritos.includes(id) ? '★ Tirar da montra' : '☆ Pôr na montra', 'fantasma', `data-id="${id}"`)}
      ${troc ? `<div class="pilula nome"><input id="preco" type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="Preço (${min} a ${max})" aria-label="Preço"><button class="ligacao" data-a="anunciar" data-id="${id}">Pôr à venda</button></div>
        <p class="nota">No mercado recebes o preço menos ${TAXA * 100}% de taxa.</p>
        ${botao('proporTroca', 'Trocar com um amigo', 'claro', `data-id="${id}"`)}
        ${botao('vender', `Vender à loja por 🪙 ${VENDA[i.r]}`, 'fantasma', `data-id="${id}"`)}`
    : `<p class="nota">${i.premio ? 'Os prémios das coleções não se vendem nem trocam.' : i.pack ? 'Os itens dos packs não se vendem nem trocam.' : 'Esta cópia não se pode vender nem trocar. As próximas que te saírem sim.'}</p>`}`);
  }

  // o meu inventário
  function grelhaMinha() {
    const c = conta();
    const todos = ITENS.filter((i) => (faltam ? !c.inv.includes(i.id) : c.inv.includes(i.id) && (!soTrocaveis || c.troc[i.id])))
      .map((item) => ({ item, n: copias(c, item.id), falta: faltam, marca: c.eq[item.tipo] === item.id ? '✓ em uso' : c.troc[item.id] ? '⇄' : '' }));
    return grelha(previa, filtrar(todos, inv), ({ item }) => `data-a="item" data-id="${item.id}"`, faltam ? 'Não te falta nada com estes filtros.' : 'Nada aqui. Abre caixas para ganhar itens.');
  }
  const redesenharMinha = () => { $('#grelha').innerHTML = grelhaMinha(); };

  // ---------- janela de troca ----------
  const contar = (l) => l.reduce((m, id) => m.set(id, (m.get(id) ?? 0) + 1), new Map());
  // o que dá para pôr de cada lado, já sem o que está escolhido
  function disponiveis() {
    const c = conta(), meu = troca.lado === 'dou', escolhidos = contar(troca[troca.lado]), outro = troca[meu ? 'quero' : 'dou'];
    const tem = troca.deles ? contar(troca.deles.flatMap((x) => Array(x.troc).fill(x.id))) : null;
    const base = meu ? ITENS.filter((i) => c.troc[i.id]).map((item) => ({ item, n: c.troc[item.id] }))
      : tem ? [...tem].filter(([id]) => ITEM[id]).map(([id, n]) => ({ item: ITEM[id], n }))
        : ITENS.filter((i) => i.caixa).map((item) => ({ item, n: MAX_LADO }));
    return base.filter((x) => x.item.caixa && !outro.includes(x.item.id)).map((x) => ({ ...x, n: x.n - (escolhidos.get(x.item.id) ?? 0) })).filter((x) => x.n > 0)
      .map((x) => ({ ...x, marca: meu ? (tem && !tem.has(x.item.id) ? 'falta-lhe' : '') : (c.inv.includes(x.item.id) ? '' : 'falta-te'), semConta: !meu && !tem }));
  }
  const grelhaTroca = () => grelha(previa, filtrar(disponiveis(), filtroTroca).map((x) => (x.semConta ? { ...x, n: 1 } : x)), ({ item }) => `data-a="trocaPor" data-id="${item.id}"`,
    troca.lado === 'dou' ? 'Não tens itens que dê para trocar. Só os repetidos e os saídos em caixas.' : `${troca.nome ?? 'O teu amigo'} não tem itens para trocar com estes filtros.`);
  const tabuleiro = (lado, titulo) => `<div class="tabuleiro ${troca.lado === lado ? 'on' : ''}"><button class="t-titulo" data-a="trocaLado" data-v="${lado}">${titulo} <b>${troca[lado].length}/${MAX_LADO}</b></button>
    <div class="t-casas">${troca[lado].map((id, k) => casa(previa, { item: ITEM[id] }, `data-a="trocaTira" data-lado="${lado}" data-k="${k}"`)).join('')}${troca[lado].length < MAX_LADO ? `<button class="casa vazia" data-a="trocaLado" data-v="${lado}" aria-label="Juntar item">＋</button>` : ''}</div></div>`;

  // abre a janela de troca; o que não vier fica vazio
  function abrirTroca(novo) {
    troca = { para: '', nome: null, dou: [], quero: [], deles: null, contra: null, lado: 'dou', volta: 'armario', ...novo };
    Object.assign(filtroTroca, filtroNovo());
    ir('propor');
  }
  async function verAmigos() {
    const r = await api('amigos');
    if (!r.erro && troca) { troca.amigos = r.amigos; if (!troca.nome) redesenhar('propor'); }
  }
  async function escolherAmigo(codigo) {
    const r = await api('amigover', { codigo });
    if (r.erro) return aviso(r.erro);
    if (!troca) return;
    Object.assign(troca, { para: codigo, nome: r.amigo.nome, deles: r.amigo.itens });
    redesenhar('propor');
  }

  const ECRAS = {
    armario() {
      const c = conta(), meus = ITENS.filter((i) => c.inv.includes(i.id)), n = nivel(c.xp);
      ecra(null, 'hub', `${cabecalho('Inventário', moedas())}
        <div class="painel colecao"><b>Nível ${n} · ${meus.length} de ${ITENS.length} itens</b><span class="barra"><i style="width:${(100 * meus.length) / ITENS.length}%"></i></span>
          <div class="por-raridade">${Object.entries(RARIDADES).map(([r, nome]) => `<span class="r-${r}"><b>${meus.filter((i) => i.r === r).length}</b><small>${nome}</small></span>`).join('')}</div></div>
        ${botaoColecoes(c)}
        ${barra(inv)}
        <div class="filtros"><button class="${!faltam && !soTrocaveis ? 'on' : ''}" data-a="invVer" data-v="">Os meus</button><button class="${soTrocaveis ? 'on' : ''}" data-a="invVer" data-v="troca">Para trocar ⇄</button><button class="${faltam ? 'on' : ''}" data-a="invVer" data-v="faltam">Que me faltam</button></div>
        <div id="grelha">${grelhaMinha()}</div>
        ${botao('trocaNova', 'Propor uma troca', 'claro')}`);
      ligarBarra(inv, redesenharMinha);
    },
    colecoes() {
      const c = conta();
      const cartoes = COLECOES.map((col) => {
        const tenho = col.itens.filter((i) => c.inv.includes(i)).length, completa = tenho === col.itens.length, recebido = c.inv.includes(col.premio), premio = ITEM[col.premio];
        const desenho = IMG.colecoes[col.id] ? `<img src="${esc(IMG.colecoes[col.id])}" alt="">` : col.emoji;
        const casas = col.itens.map((id) => casa(previa, { item: ITEM[id], falta: !c.inv.includes(id) }, `data-a="item" data-id="${id}"`)).join('');
        return `<div class="painel conjunto ${recebido ? 'feito' : ''}"><div class="c-topo"><i>${desenho}</i><div><b>${col.nome}</b><small>${tenho} de ${col.itens.length}</small><span class="barra"><i style="width:${(100 * tenho) / col.itens.length}%"></i></span></div></div>
          <div class="casas">${casas}</div>
          <div class="c-premio"><small>Prémio</small>${casa(previa, { item: premio, falta: !recebido }, `data-a="item" data-id="${premio.id}"`)}
          ${recebido ? '<span>Recebido ✓</span>' : `<button class="mini ${completa ? 'ouro' : ''}" data-a="receberColecao" data-v="${col.id}" ${completa ? '' : 'disabled'}>${completa ? 'Receber' : `Faltam ${col.itens.length - tenho}`}</button>`}</div></div>`;
      }).join('');
      ecra(null, 'hub', `${cabecalho('Coleções', moedas())}<p class="centro nota">Completa uma coleção para receberes o prémio. Os itens saem nas caixas ou arranjam-se no mercado e nas trocas. O prémio fica teu para sempre.</p>${cartoes}`);
    },
    propor() {
      if (!troca) return ECRAS.armario();
      const quem = troca.nome ? esc(troca.nome) : 'o teu amigo';
      ecra(null, 'hub', `${cabecalho(troca.contra ? 'Contraproposta' : 'Troca', moedas())}
        ${troca.nome ? `<p class="centro">Troca com <b>${quem}</b>${troca.contra ? '' : ' · <button class="ligacao" data-a="trocaOutro">mudar</button>'}${troca.deles ? '' : '<br><small>O inventário é privado: escolhe o que gostavas de receber.</small>'}</p>`
    : `${troca.amigos?.length ? `<div class="filtros">${troca.amigos.map((a) => `<button data-a="trocaAmigo" data-v="${a.codigo}">${a.online ? '<i class="bola on"></i>' : ''}${esc(a.nome)}</button>`).join('')}</div>` : ''}
          <input class="campo" id="codigoTroca" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="Ou o código de jogador" value="${esc(troca.para)}">`}
        ${tabuleiro('dou', 'Dás')}<p class="troca-seta">⇅</p>${tabuleiro('quero', 'Recebes')}
        <h2 class="centro">${troca.lado === 'dou' ? 'O teu inventário' : troca.deles ? `Inventário de ${quem}` : 'Todos os itens'}</h2>
        ${barra(filtroTroca)}<div id="grelha">${grelhaTroca()}</div>
        <footer class="fixo enviar-troca">${botao('enviarTroca', troca.contra ? 'Enviar contraproposta' : 'Enviar proposta', 'claro', troca.dou.length && troca.quero.length ? '' : 'disabled')}</footer>`);
      ligarBarra(filtroTroca, () => { $('#grelha').innerHTML = grelhaTroca(); });
      $('#codigoTroca')?.addEventListener('input', (e) => (troca.para = e.target.value));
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
      const lado = (titulo, ids) => `<div class="t-lado"><small>${titulo}</small><div class="t-casas">${ids.filter((id) => ITEM[id]).map((id) => casa(previa, { item: ITEM[id] }, `data-a="item" data-id="${id}"`)).join('')}</div></div>`;
      const podeDar = (ids) => [...contar(ids)].every(([id, n]) => (c.troc[id] ?? 0) >= n);
      const carta = (t) => `<div class="painel troca"><b>${t.minha ? `Para ${esc(t.paraNome ?? `o código ${t.para}`)}` : `${esc(t.nome)} quer trocar`}</b>
        ${lado('Dás', t.minha ? t.dou : t.quero)}<p class="troca-seta">⇅</p>${lado('Recebes', t.minha ? t.quero : t.dou)}
        ${t.minha ? `<button class="mini" data-a="recusar" data-v="${t.id}">Cancelar proposta</button>` : `<div class="linha"><button class="mini ouro" data-a="aceitar" data-v="${t.id}" ${podeDar(t.quero) ? '' : 'disabled'}>${podeDar(t.quero) ? 'Aceitar' : 'Não tens para dar'}</button><button class="mini" data-a="contraTroca" data-v="${t.id}">Contraproposta</button><button class="mini" data-a="recusar" data-v="${t.id}">Recusar</button></div><button class="ligacao" data-a="denunciar" data-v="${t.codigo}" data-n="${esc(t.nome)}">🚩 Denunciar ou bloquear</button>`}</div>`;
      const todas = dados?.trocas ?? [], recebidas = todas.filter((t) => !t.minha), enviadas = todas.filter((t) => t.minha);
      ecra(null, 'hub com-nav', `${cabecalho('Trocas', moedas())}${abasLoja('trocas')}
        ${botao('trocaNova', 'Nova troca', 'claro')}
        ${!dados ? '<p class="centro">A abrir…</p>' : `${recebidas.length ? `<h2 class="centro">Recebidas (${recebidas.length})</h2>${recebidas.map(carta).join('')}` : ''}${enviadas.length ? `<h2 class="centro">Enviadas (${enviadas.length})</h2>${enviadas.map(carta).join('')}` : ''}${todas.length ? '' : '<p class="centro">Não há trocas à espera.</p>'}`}
        <div class="painel centro"><small>O teu código de jogador</small><b class="codigo">${c.codigo}</b><button class="mini" data-a="copiarCodigo">Copiar</button></div>
        ${nav('loja')}`);
    },
  };

  const ACOES = {
    colecoes: () => ir('colecoes', { antes: E.ecra }),
    receberColecao: async (d) => { await pedir('colecao', { id: d.v }, 'colecoes', 'Prémio recebido! Está no teu inventário.'); },
    irLoja: (d) => { if (d.v !== 'loja') dados = null; ir(d.v); },
    item: (d) => folhaItem(d.id),
    fecharItem: fecharFolha,
    invVer: (d) => { faltam = d.v === 'faltam'; soTrocaveis = d.v === 'troca'; redesenhar('armario'); },
    filtroMercado: (d) => { tipoMercado = d.v; redesenhar('mercado'); },
    equipar: async (d) => { await pedir('equipar', { tipo: d.tipo, id: d.id ?? null }, E.ecra); },
    favorito: async (d) => { await pedir('favorito', { id: d.id }, E.ecra); if (conta().inv.includes(d.id)) folhaItem(d.id); },
    vender: async (d) => {
      const i = ITEM[d.id];
      if (await confirmar(`Vender "${i.nome}" à loja por ${VENDA[i.r]} moedas? Não dá para voltar atrás.`)) await pedir('vender', { id: d.id }, E.ecra, `+${VENDA[i.r]} moedas`);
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
    proporTroca: (d) => { fecharFolha(); abrirTroca({ dou: [d.id], lado: 'quero' }); verAmigos(); },
    trocaNova: () => { abrirTroca({ volta: E.ecra === 'trocas' ? 'trocas' : 'armario' }); verAmigos(); },
    trocaAmigo: (d) => escolherAmigo(d.v),
    trocaOutro: () => { Object.assign(troca, { para: '', nome: null, deles: null, quero: [] }); redesenhar('propor'); verAmigos(); },
    trocaLado: (d) => { troca.lado = d.v; redesenhar('propor'); },
    trocaPor: (d) => { if (troca[troca.lado].length >= MAX_LADO) return aviso(`No máximo ${MAX_LADO} itens de cada lado.`); troca[troca.lado].push(d.id); redesenhar('propor'); },
    trocaTira: (d) => { troca[d.lado].splice(Number(d.k), 1); troca.lado = d.lado; redesenhar('propor'); },
    contraTroca: async (d) => {
      const t = dados?.trocas.find((x) => x.id === d.v);
      if (!t) return;
      // os itens que a outra pessoa pôs na proposta contam como dela
      const r = await api('amigover', { codigo: t.codigo });
      const deles = r.amigo?.itens ? [...r.amigo.itens, ...t.dou.map((id) => ({ id, troc: 1 }))] : null;
      const meus = contar([]);
      const dou = t.quero.filter((id) => { meus.set(id, (meus.get(id) ?? 0) + 1); return meus.get(id) <= (conta().troc[id] ?? 0); });
      abrirTroca({ para: t.codigo, nome: t.nome, deles, contra: t.id, dou, quero: [...t.dou], volta: 'trocas' });
    },
    enviarTroca: async () => {
      const nomes = (l) => l.map((id) => ITEM[id].nome).join(', ');
      if (!(await confirmar(`Dás: ${nomes(troca.dou)}. Recebes: ${nomes(troca.quero)}. Enviar?`))) return;
      dados = null;
      await pedir('propor', { para: troca.para, dou: troca.dou, quero: troca.quero, contra: troca.contra }, 'trocas', 'Proposta enviada.');
    },
    aceitar: async (d) => { if (await confirmar('Aceitar esta troca?')) await pedir('aceitar', { troca: d.v }, 'trocas', 'Troca feita!'); },
    recusar: async (d) => { await pedir('recusar', { troca: d.v }, 'trocas'); },
    copiarCodigo: async () => { try { await navigator.clipboard.writeText(conta().codigo); aviso('Código copiado.'); } catch { aviso(conta().codigo); } },
  };

  const botaoColecoes = (c) => botao('colecoes', `🧩 Coleções · ${COLECOES.filter((x) => c.inv.includes(x.premio)).length} de ${COLECOES.length}`, 'fantasma');

  function numeros(c) {
    const preferido = Object.entries(c.stats).filter(([id]) => NOMES_JOGOS[id]).sort((a, b) => b[1].rondas - a[1].rondas)[0];
    const linhas = [['Jogo preferido', preferido ? NOMES_JOGOS[preferido[0]] : '–'], ['Vitórias como impostor', c.tot.escapou ?? 0], ['Melhor série de vitórias', c.tot.melhor ?? 0],
      ['Caixas abertas', c.tot.caixas], ['Vendas e trocas', c.tot.vendas + c.tot.trocas],
      ...(c.desde ? [['Na Jogatana desde', new Date(c.desde).toLocaleDateString(LOCAIS[lingua], { month: 'long', year: 'numeric' })]] : [])];
    return `<ul class="respostas">${linhas.map(([n, v]) => `<li><b>${n}</b><span>${v}</span></li>`).join('')}</ul>`;
  }
  const porJogo = (id, s) => `<i class="dito">${s.rondas} ${s.rondas === 1 ? 'ronda' : 'rondas'}</i>${COM_VITORIAS.includes(id) ? ` · <i class="dito">${s.vitorias} ${s.vitorias === 1 ? 'ganha' : 'ganhas'} (${Math.round((100 * s.vitorias) / s.rondas)}%)</i>` : ''}`;

  function partes(c) {
    const n = nivel(c.xp), de = xpDoNivel(n), ate = xpDoNivel(n + 1);
    const todas = c.carrinha ? [...CONQUISTAS, ...CONQUISTAS_CARRINHA] : CONQUISTAS;
    const feitas = todas.filter((q) => q.conta(c) >= q.meta).length;
    const jogos = Object.entries(NOMES_JOGOS).filter(([id]) => c.stats[id]).map(([id, nome]) => `<li><b>${nome}</b><span>${porJogo(id, c.stats[id])}</span></li>`).join('');
    return {
      nivel: `<span class="nivel"><b>Nível ${n}</b><span class="barra"><i style="width:${(100 * (c.xp - de)) / (ate - de)}%"></i></span></span>`,
      montra: c.favoritos.filter((id) => c.inv.includes(id)).map((id) => cartaoItem(ITEM[id], c)).join(''),
      itens: `${ITENS.filter((i) => c.inv.includes(i.id)).length}/${ITENS.length}`,
      colecoes: `${COLECOES.filter((x) => c.inv.includes(x.premio)).length}/${COLECOES.length}`,
      conquistas: `${feitas}/${todas.length}`,
      estatisticas: `<div class="numeros"><div><b>${c.tot.rondas}</b><small>rondas</small></div><div><b>${c.tot.vitorias}</b><small>vitórias</small></div><div><b>${c.tot.impostor}</b><small>vezes impostor</small></div></div>${numeros(c)}${jogos ? `<h2 class="centro">Os teus jogos</h2><ul class="respostas">${jogos}</ul>` : ''}`,
      listaConquistas: `<div class="conquistas">${todas.map((q) => { const v = Math.min(q.conta(c), q.meta); return `<div class="${v >= q.meta ? 'feita' : ''}"><i>${q.emoji}</i><b>${q.nome}</b><small>${q.texto}</small><span class="barra"><i style="width:${(100 * v) / q.meta}%"></i></span></div>`; }).join('')}</div>`,
    };
  }

  return { ECRAS, ACOES, resumoPerfil: partes, abrirTroca, voltarTroca: () => troca?.volta ?? 'armario', esquecer: () => { dados = null; troca = null; } };
}
