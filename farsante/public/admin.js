// Painel de administração. O servidor confirma em cada pedido que a conta é a do administrador.
import { SKINS } from './papoes/skins.js';
import { SONS, tocar, trocarSons, semSom } from './sons.js';
import { IMG, BONECOS_ORIGEM } from './images.js';
import { STOP_CATS } from './stop.js';
import { CATEGORIAS } from './words.js';
import { ITEM, ITENS, TIPOS, PACKS, CATS_PREMIUM, COLECOES, CAIXAS } from './catalogo.js';
import { textoOferta } from './mensagens.js';
import { NOMES_ORIGEM } from './proprios.js';
const euros = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;
const MOTIVOS = { insultos: 'Insultos', sexual: 'Conteúdo sexual', nome: 'Nome impróprio', outro: 'Outro' };
const GRUPOS = [
  ['Início', [['resumo', 'Resumo'], ['partilhar', 'Partilhar']]],
  ['Pessoas', [['jogadores', 'Jogadores'], ['mensagens', 'Mensagens'], ['sugestoes', 'Sugestões'], ['denuncias', 'Denúncias']]],
  ['Loja', [['loja', 'Packs'], ['produtos', 'Produtos']]],
  ['Jogos', [['jogos', 'Jogos'], ['itens', 'Itens'], ['baralhos', 'Baralhos'], ['sons', 'Sons']]],
  ['Sistema', [['manutencao', 'Manutenção'], ['erros', 'Erros']]],
];
const NOMES_JOGOS = { farsante: 'Farsante', testa: 'Na Testa', nunca: 'Eu Nunca', provavel: 'Mais Provável', numero: 'Adivinha o Número', stop: 'Stop', noite: 'Noite de Jogos', carrinha: 'Carrinha Cheia' };
const porJogo = (prefixo, ids) => ids.map((id) => [`${prefixo}_${id}`, NOMES_JOGOS[id]]);
// o resumo por assuntos, para se ler de uma vez
const CHAVES = [
  ['Visitas e contas', [['visitante', 'Visitantes'], ['visitante_novo', 'Visitantes pela 1.ª vez'], ['abertura', 'Aberturas do site'], ['registo', 'Contas novas'], ['convite', 'Pessoas trazidas por convite']]],
  ['Jogos abertos', porJogo('abriu', Object.keys(NOMES_JOGOS))],
  ['Jogos acabados', [...porJogo('ronda', ['farsante', 'testa', 'nunca', 'provavel', 'numero', 'stop', 'carrinha']), ['sala', 'Salas criadas']]],
  ['Vendas', [['checkout', 'Idas ao pagamento'], ['compra', 'Compras']]],
];
const JOGO = { testa: 'Na Testa', nunca: 'Eu Nunca', provavel: 'Quem É Mais Provável' };
const ACESSO = { gratis: 'Grátis', pago: 'Pack Palavras', adultos: '+18' };

// põe a foto inteira no formato pedido (sem cortar nada), reduz e comprime.
// As capas levam fundo; as caixas ficam com o fundo transparente.
export async function ajustarFoto(ficheiro, largura = 900, altura = 560, fundo = true) {
  const endereco = URL.createObjectURL(ficheiro);
  try {
    const img = new Image();
    img.src = endereco;
    await img.decode();
    const nova = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const tela = nova(largura, altura), x = tela.getContext('2d');
    x.imageSmoothingQuality = 'high';
    if (fundo) {
      // fundo: a própria foto desfocada (encolhida e voltada a esticar, que todos os telemóveis sabem fazer)
      const encher = Math.max(largura / img.naturalWidth, altura / img.naturalHeight);
      const mini = nova(24, 15), meio = nova(96, 60);
      const fw = largura / encher, fh = altura / encher;
      mini.getContext('2d').drawImage(img, (img.naturalWidth - fw) / 2, (img.naturalHeight - fh) / 2, fw, fh, 0, 0, mini.width, mini.height);
      meio.getContext('2d').drawImage(mini, 0, 0, meio.width, meio.height);
      x.drawImage(meio, 0, 0, largura, altura);
      x.fillStyle = '#1d153866';
      x.fillRect(0, 0, largura, altura);
    }
    // por cima, a foto toda
    const caber = Math.min(largura / img.naturalWidth, altura / img.naturalHeight);
    const w = img.naturalWidth * caber, h = img.naturalHeight * caber;
    x.drawImage(img, (largura - w) / 2, (altura - h) / 2, w, h);
    for (const q of [0.85, 0.7, 0.55, 0.4]) {
      let dados = tela.toDataURL('image/webp', q);
      // há telemóveis que não sabem gravar webp
      // (o jpeg não guarda transparência: as caixas vão em png)
      if (!dados.startsWith('data:image/webp')) dados = tela.toDataURL(fundo ? 'image/jpeg' : 'image/png', q);
      if (dados.length < 350_000) return dados;
    }
    throw new Error('foto demasiado pesada');
  } finally { URL.revokeObjectURL(endereco); }
}

// tira as margens vazias de uma imagem transparente e põe-na numa tela do tamanho certo.
// base = onde assenta o fundo do desenho (sem base, fica ao centro); oco = o meio tem de ser transparente
export async function recortar(ficheiro, { largura, altura, caixaL, caixaA, base, oco = false, esticar = false }) {
  const endereco = URL.createObjectURL(ficheiro);
  try {
    const img = new Image();
    img.src = endereco;
    await img.decode();
    const nova = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const origem = nova(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)), o = origem.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, origem.width, origem.height);
    const { data } = o.getImageData(0, 0, origem.width, origem.height);
    const opaco = (x, y) => data[(y * origem.width + x) * 4 + 3] > 24;
    let x0 = origem.width, y0 = origem.height, x1 = -1, y1 = -1;
    for (let y = 0; y < origem.height; y++) for (let x = 0; x < origem.width; x++) {
      if (opaco(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const d = origem.width - 1, f = origem.height - 1;
    if (x1 < 0 || (opaco(0, 0) && opaco(d, 0) && opaco(0, f) && opaco(d, f))) throw new Error('fundo');
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (oco && opaco(x0 + (w >> 1), y0 + (h >> 1))) throw new Error('meio');
    const e = Math.min(caixaL / w, caixaA / h), dw = esticar ? caixaL : w * e, dh = esticar ? caixaA : h * e;
    const tela = nova(largura, altura), t = tela.getContext('2d');
    t.imageSmoothingQuality = 'high';
    t.drawImage(origem, x0, y0, w, h, (largura - dw) / 2, base ? base - dh : (altura - dh) / 2, dw, dh);
    for (const q of [0.9, 0.75, 0.6, 0.45]) {
      let dados = tela.toDataURL('image/webp', q);
      if (!dados.startsWith('data:image/webp')) dados = tela.toDataURL('image/png');
      if (dados.length < 350_000) return dados;
    }
    throw new Error('foto demasiado pesada');
  } finally { URL.revokeObjectURL(endereco); }
}

// como se ajusta cada tipo de imagem, conforme o que se está a trocar
const AJUSTES = {
  passagem: (f) => ajustarFoto(f, 900, 660, false),
  inicio: (f) => ajustarFoto(f, 1024, 1536, false),
  largo: (f) => ajustarFoto(f, 1536, 1024, false),
  icone: (f) => ajustarFoto(f, 240, 240, false),
  // os sons vão como estão; só se confirma o tamanho
  som: (f) => new Promise((ok, mal) => {
    if (f.size > 300_000) return mal(new Error('grande'));
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => mal(r.error);
    r.readAsDataURL(f);
  }),
  boneco: (f) => recortar(f, { largura: 400, altura: 600, caixaL: 360, caixaA: 500, base: 550 }),
  moldura: (f) => recortar(f, { largura: 300, altura: 300, caixaL: 300, caixaA: 300, oco: true, esticar: true }),
  festa: (f) => recortar(f, { largura: 128, altura: 128, caixaL: 128, caixaA: 128 }),
  caixa: (f) => ajustarFoto(f, 400, 400, false),
  logo: (f) => recortar(f, { largura: 720, altura: 274, caixaL: 720, caixaA: 274 }),
  intro: (f) => ajustarFoto(f, 900, 700, false),
  modo: (f) => recortar(f, { largura: 480, altura: 440, caixaL: 470, caixaA: 430 }),
  cat: (f) => recortar(f, { largura: 390, altura: 330, caixaL: 384, caixaA: 324 }),
  baralho: (f) => recortar(f, { largura: 256, altura: 256, caixaL: 248, caixaA: 248 }),
  cartao: (f) => ajustarFoto(f, 720, 900, true),
  notificacao: (f) => ajustarFoto(f, 192, 192, true),
  mao: (f) => recortar(f, { largura: 200, altura: 200, caixaL: 196, caixaA: 196 }),
  pack: (f) => ajustarFoto(f, 600, 360, false),
  cortina: async (f) => {
    // enche o ecrã todo: corta o que sobrar dos lados
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const L = 600, A = 1100, e = Math.max(L / img.width, A / img.height);
    const tela = Object.assign(document.createElement('canvas'), { width: L, height: A });
    tela.getContext('2d').drawImage(img, (img.width - L / e) / 2, (img.height - A / e) / 2, L / e, A / e, 0, 0, L, A);
    for (const q of [0.82, 0.65, 0.5, 0.35]) {
      let dados = tela.toDataURL('image/webp', q);
      if (!dados.startsWith('data:image/webp')) dados = tela.toDataURL('image/jpeg', q);
      if (dados.length < 350_000) return dados;
    }
    throw new Error('foto demasiado pesada');
  },
};

export function criarPainel({ $, ecra, ir, esc, aviso, confirmar, api, cabecalho, mudou }) {
  const abertos = new Set();
  let para = '';
  // o bloco «Dar ajudas»: o que está marcado fica guardado enquanto se procura
  const AJ = { aberto: false, tipos: [], n: 5, todos: false, q: '', achados: null, total: 0, quem: new Map() };
  const AJUDAS_NOMES = [['desfazer', '↩️ Desfazer'], ['ordenar', '🗂️ Ordenar'], ['remix', '🔀 Remix'], ['heli', '🚁 Levar']];
  const chip = (a, v, t, on) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${v}">${t}</button>`;
  const resultados = () => (AJ.achados === null ? '' : AJ.achados.length
    ? AJ.achados.slice(0, 5).map((c) => `<button class="achado" data-a="adminAjJuntar" data-v="${esc(c.id)}"><span><b>${esc(c.nome)}</b><small>${esc(c.email)}</small></span><i>${AJ.quem.has(c.id) ? '✓' : '+'}</i></button>`).join('') + (AJ.total > 5 ? `<p class="nota">Há mais ${AJ.total - 5}. Escreve mais letras.</p>` : '')
    : '<p class="nota">Ninguém com esse nome ou email.</p>');
  const botaoDar = () => botao('adminAjDar', AJ.todos ? 'Dar a toda a gente' : AJ.quem.size === 1 ? 'Dar a 1 pessoa' : `Dar a ${AJ.quem.size} pessoas`, 'ouro', AJ.tipos.length && (AJ.todos || AJ.quem.size) ? '' : 'disabled');
  const corpoAjudas = () => `<b>Que ajudas?</b><div class="filtros">${chip('adminAjTipo', '', 'Todas', AJ.tipos.length === 4)}${AJUDAS_NOMES.map(([k, n]) => chip('adminAjTipo', k, n, AJ.tipos.includes(k))).join('')}</div>
    <label class="linha"><span>Quantas de cada</span><input class="campo curto" id="aj-n" inputmode="numeric" maxlength="2" value="${AJ.n}"></label>
    <b>A quem?</b><div class="filtros">${chip('adminAjModo', '', 'Escolher pessoas', !AJ.todos)}${chip('adminAjModo', '1', 'Toda a gente', AJ.todos)}</div>
    ${AJ.todos ? '' : `${AJ.quem.size ? `<div class="escolhidos">${[...AJ.quem].map(([id, nome]) => `<button data-a="adminAjTirar" data-v="${esc(id)}" aria-label="Tirar ${esc(nome)}">${esc(nome)} ✕</button>`).join('')}</div>` : ''}
    <input class="campo" id="aj-q" type="search" placeholder="Procurar por nome ou email" autocomplete="off" value="${esc(AJ.q)}"><div id="aj-achados">${resultados()}</div>`}
    <div id="aj-dar">${botaoDar()}</div><p class="nota">Chega como oferta nas mensagens: a pessoa toca em «Receber».</p>`;
  const blocoAjudas = () => `<details class="bloco" id="ajudas" ${AJ.aberto ? 'open' : ''}><summary>🎁 Dar ajudas · Carrinha Cheia</summary><div id="aj-corpo">${corpoAjudas()}</div></details>`;
  let espera = 0;
  function ligarAjudas() {
    $('#aj-n')?.addEventListener('input', (e) => { AJ.n = Number(e.target.value) || 0; });
    $('#aj-q')?.addEventListener('input', (e) => {
      AJ.q = e.target.value.trim();
      clearTimeout(espera);
      espera = setTimeout(async () => {
        const q = AJ.q, r = q.length >= 2 ? await pedir('jogadores', { q }) : null;
        if (q !== AJ.q || !$('#aj-achados')) return;
        AJ.achados = r ? r.contas : null; AJ.total = r?.total ?? 0;
        $('#aj-achados').innerHTML = resultados();
      }, 300);
    });
  }
  const redesenharAjudas = () => { if (!$('#aj-corpo')) return; $('#aj-corpo').innerHTML = corpoAjudas(); ligarAjudas(); };
  const paraCampo = (t) => (t ? new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : '');
  const doCampo = (id) => ($(id).value ? new Date($(id).value).getTime() : null);
  const mensagem = () => `${$('#p-texto').value.trim()} ${$('#p-link').value}`;
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); aviso('Copiado.'); } catch { aviso('Não deu para copiar.'); } };
  const comDados = async (acao, corpo, feito) => { const r = await pedir(acao, corpo); if (r) { dados = { aba, r }; mudou(); aviso(feito); desenhar(); } };
  let aba = 'resumo', dados = null, busca = '', salto = 0, ficha = null, editar = null, pedido = 0;

  async function pedir(acao, corpo) {
    const r = await api('admin', { acao, ...corpo });
    if (r.erro) { aviso(r.erro); return null; }
    return r;
  }
  const botao = (a, t, cls = '', extra = '') => `<button class="mini ${cls}" data-a="${a}" ${extra}>${t}</button>`;
  // ligado, em manutenção (com prazo ou sem) ou desligado
  const dataHora = (ms) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000); return d.toISOString().slice(0, 16); };
  const emObras = (r, id) => { const m = r.manut?.[id]; return m && (!m.ate || m.ate > Date.now()) ? m : null; };
  function estados(r, id, opcoes = ['ligado', 'manut', 'desligado']) {
    const m = emObras(r, id), atual = m ? 'manut' : r.jogos[id] === false ? 'desligado' : 'ligado';
    const NOMES = { ligado: '🟢 Ligado', manut: '🛠️ Manutenção', desligado: '⚫ Desligado' };
    return `<div class="estados">${opcoes.map((e) => `<button class="${e === atual ? `on ${e}` : ''}" data-a="adminEstado" data-v="${id}" data-e="${e}">${NOMES[e]}</button>`).join('')}</div>${m ? `
      <small>${m.ate ? `Volta sozinho a ${new Date(m.ate).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}. Só tu entras.` : 'Sem prazo. Só tu entras.'}</small>
      <b>Volta daqui a:</b><div class="linha">${[[30, '30 min'], [60, '1 hora'], [120, '2 horas'], [1440, '1 dia'], [0, 'Sem prazo']].map(([min, n]) => botao('adminPrazo', n, !min && !m.ate ? 'on' : '', `data-v="${id}" data-min="${min}"`)).join('')}</div>
      <div class="linha"><input class="campo" type="datetime-local" id="ate-${id}" value="${m.ate ? dataHora(m.ate) : ''}" aria-label="Dia e hora em que volta">${botao('adminAte', 'Guardar', 'ouro', `data-v="${id}"`)}</div>` : ''}`;
  }
  const moldura = (corpo) => ecra(null, 'hub painel-admin', `${cabecalho('Administração')}<div class="grupos">${GRUPOS.map(([g, l]) => `<button class="${l.some(([id]) => id === aba) ? 'on' : ''}" data-a="adminAba" data-v="${l[0][0]}">${g}</button>`).join('')}</div><div class="filtros">${GRUPOS.find(([, l]) => l.some(([id]) => id === aba))[1].map(([id, n]) => `<button class="${aba === id ? 'on' : ''}" data-a="adminAba" data-v="${id}">${n}</button>`).join('')}</div>${corpo}`);
  const caixaNumero = (v, t) => `<div><b>${v}</b><small>${t}</small></div>`;

  // cada separador: o que pedir e como mostrar
  const VISTAS = {
    resumo: {
      pedir: () => pedir('resumo'),
      html: (r) => {
        const t = r.totais, max = Math.max(1, ...r.dias.map((d) => d.rondas));
        const maxV = Math.max(1, ...r.dias.map((d) => d.visitantes));
        return `<div class="numeros">${caixaNumero(r.hoje.visitante ?? 0, 'visitantes hoje')}${caixaNumero(r.semana.visitante ?? 0, 'em 7 dias*')}${caixaNumero(r.online, 'online agora')}</div>
          <b>Visitantes por dia (14 dias)</b><div class="grafico">${r.dias.map((d) => `<i style="height:${Math.round((100 * d.visitantes) / maxV)}%" title="${d.dia}: ${d.visitantes}"></i>`).join('')}</div>
          <p class="nota centro">Máximo num dia: ${Math.max(...r.dias.map((d) => d.visitantes))}. *Quem volta em dias diferentes conta uma vez por dia. «Online agora» são só os que têm sessão iniciada. A tua conta não conta.</p>
          <div class="numeros">${caixaNumero(t.contas, 'contas')}${caixaNumero(t.ativasHoje, 'ativas hoje')}${caixaNumero(t.ativas7, 'ativas 7 dias')}</div>
          <div class="numeros">${caixaNumero(euros(t.receita), 'vendido')}${caixaNumero(t.compras, 'compras')}${caixaNumero(r.salas, 'salas abertas')}</div>
          ${CHAVES.map(([titulo, linhas]) => `<b>${titulo}</b><table class="odds"><tr><th></th><th>Hoje</th><th>7 dias</th><th>30 dias</th></tr>${linhas.map(([k, n]) => `<tr><th>${n}</th><td>${r.hoje[k] ?? 0}</td><td>${r.semana[k] ?? 0}</td><td>${r.mes[k] ?? 0}</td></tr>`).join('')}</table>`).join('')}
          <b>Rondas por dia (14 dias)</b><div class="grafico">${r.dias.map((d) => `<i style="height:${Math.round((100 * d.rondas) / max)}%" title="${d.dia}: ${d.rondas}"></i>`).join('')}</div>
          <p class="nota centro">Máximo num dia: ${Math.max(...r.dias.map((d) => d.rondas))}</p>
          ${botao('adminAtualizar', 'Atualizar')}
          ${botao('adminCopia', '💾 Descarregar cópia de segurança', 'ouro')}
          <p class="nota centro">Guarda o ficheiro num sítio teu (tem os emails dos jogadores, não o partilhes). Faz uma de vez em quando.</p>`;
      },
    },
    mensagens: {
      pedir: () => pedir('mensagens'),
      html: (r) => `<div class="linha-admin"><b>Nova mensagem</b>
          <input class="campo" id="m-para" type="email" placeholder="Para quem? (vazio = toda a gente)" value="${esc(para)}">
          <input class="campo" id="m-titulo" maxlength="50" placeholder="Título">
          <textarea class="campo area" id="m-texto" rows="4" maxlength="500" placeholder="Mensagem"></textarea>
          <small>Oferta (opcional)</small>
          <input class="campo" id="m-moedas" inputmode="numeric" placeholder="Moedas">
          <select class="campo" id="m-caixa"><option value="">Sem caixa</option>${Object.entries(CAIXAS).map(([id, c]) => `<option value="${id}">${esc(c.nome)}</option>`).join('')}</select>
          <select class="campo" id="m-item"><option value="">Sem item</option>${ITENS.filter((i) => !i.premio).map((i) => `<option value="${i.id}">${esc(i.nome)}</option>`).join('')}</select>
          <label class="linha"><span>Fica durante</span><input class="campo curto" id="m-dias" inputmode="numeric" value="14"><span>dias</span></label>
          <label class="linha"><input type="checkbox" id="m-push" checked> Avisar também no telemóvel (quem ligou as notificações)</label>
          ${botao('adminEnviarMensagem', 'Enviar', 'ouro')}</div>
        ${r.mensagens.map((m) => `<div class="linha-admin"><b>${esc(m.titulo)}</b><small>${new Date(m.quando).toLocaleDateString('pt-PT')} · ${m.destino ? esc(m.destino) : 'toda a gente'}${m.expira < Date.now() ? ' · terminou' : ''}</small><p>${esc(m.texto)}</p>
          ${m.oferta ? `<small>${esc(textoOferta(m.oferta))} · ${m.recebidas} receberam</small>` : ''}<small>${m.lidas} leram</small>${botao('adminApagarMensagem', 'Apagar', '', `data-v="${esc(m.id)}"`)}</div>`).join('')}
        <p class="nota">«Toda a gente» são as contas que já existem no momento do envio. Apagar uma mensagem não tira o que já foi recebido.</p>`,
    },
    manutencao: {
      pedir: () => pedir('manutencao'),
      html: ({ manutencao: m }) => `<div class="linha-admin"><b>${m.ligada ? '🔴 Em manutenção agora' : m.de && m.ate > Date.now() ? (m.de <= Date.now() ? '🔴 Em manutenção (marcada)' : '🟡 Marcada') : '🟢 Site a funcionar'}</b>
          <input class="campo" id="man-texto" maxlength="200" placeholder="O que dizer às pessoas (opcional)" value="${esc(m.texto)}">
          <small>Marcar para mais tarde (avisa com até 48 horas de antecedência)</small>
          <label class="data">Começa<input class="campo" id="man-de" type="datetime-local" value="${paraCampo(m.de)}"></label>
          <label class="data">Acaba<input class="campo" id="man-ate" type="datetime-local" value="${paraCampo(m.ate)}"></label>
          ${botao('adminMarcarManutencao', 'Guardar marcação', 'ouro')}
          ${m.ligada ? botao('adminManutencao', 'Desligar manutenção', 'ouro', 'data-on=""') : botao('adminManutencao', 'Pôr em manutenção agora', '', 'data-on="1"')}
          ${m.de ? botao('adminDesmarcar', 'Cancelar a marcação') : ''}</div>
        <p class="nota">Em manutenção, só tu consegues usar o site. Quem o tiver aberto vê o aviso em cerca de 2 minutos. A imagem do ecrã troca-se em Itens.</p>`,
    },
    partilhar: {
      pedir: () => pedir('resumo'),
      html: (r) => `<div class="linha-admin"><b>Link para partilhar</b><input class="campo" id="p-link" readonly value="https://jogatana.com">
          <textarea class="campo area" id="p-texto" rows="3">Jogos para jogar com amigos, no telemóvel e de graça 🎉 Experimentem:</textarea>
          ${botao('adminCopiarLink', '📋 Copiar o link', 'ouro')}${botao('adminCopiarTexto', 'Copiar texto e link')}${botao('adminWhatsApp', 'Enviar no WhatsApp')}${navigator.share ? botao('adminPartilharOutro', 'Partilhar noutra aplicação') : ''}</div>
        <p class="nota centro">Visitantes de hoje: ${r.hoje.visitante ?? 0} · em 7 dias: ${r.semana.visitante ?? 0}</p>`,
    },
    denuncias: {
      pedir: () => pedir('denuncias'),
      html: (r) => (r.lista.length ? r.lista.map((c) => `<div class="linha-admin"><b>${esc(c.nome)}${c.bloqueado ? ' 🚫 bloqueado' : ''}</b><small>${esc(c.email)}</small>
          ${c.denuncias.map((d) => `<small>${new Date(d.quando).toLocaleDateString('pt-PT')} · <b>${MOTIVOS[d.motivo] ?? 'Outro'}</b> · por ${esc(d.nome)}${d.texto ? ` · ${esc(d.texto)}` : ''}</small>`).join('')}
          <div class="linha">${botao('adminJogador', 'Ver a conta', 'ouro', `data-v="${esc(c.id)}"`)}${botao('adminArquivar', 'Resolvida', '', `data-v="${esc(c.id)}"`)}</div></div>`).join('')
        : '<p class="centro nota">Não há denúncias. 🎉</p>') + '<p class="nota">Trata-as em menos de 24 horas: as lojas exigem resposta rápida. Na conta podes mudar o nome, bloquear ou apagar.</p>',
    },
    sugestoes: {
      pedir: () => pedir('sugestoes'),
      html: (r) => (r.lista.length ? r.lista.map((s) => `<div class="linha-admin sugestao"><b>${s.tipo === 'problema' ? '🐞 Problema' : '💡 Ideia'} · ${esc(s.nome)}</b>
          <p>${esc(s.texto)}</p><small>${esc(s.email)} · ${new Date(s.quando).toLocaleDateString('pt-PT')}</small>
          <div class="linha">${botao('adminSugestaoFeita', 'Arquivar', '', `data-v="${esc(s.conta)}" data-s="${esc(s.id)}"`)}</div></div>`).join('')
        : '<p class="centro nota">Ainda não há sugestões.</p>') + '<p class="nota">Para os jogadores: Perfil → Enviar sugestão.</p>',
    },
    erros: {
      pedir: () => pedir('erros'),
      html: (r) => (r.lista.length ? r.lista.map((e) => `<div class="linha-admin erro-app"><b>${esc(e.msg)}</b>
          <small>${e.n}× · ecrã «${esc(e.onde)}» · ${esc(e.aparelho)}</small><small>última vez ${new Date(e.ultimo).toLocaleString('pt-PT')}${e.versao ? ` · versão ${esc(e.versao)}` : ''}</small>
          <details><summary>Detalhes técnicos</summary><pre>${esc(e.pilha)}</pre></details></div>`).join('') + botao('adminLimparErros', 'Limpar a lista')
        : '<p class="centro nota">Sem erros. 🎉</p>') + '<p class="nota">São erros que aconteceram nos telemóveis e no servidor, sem dizer de quem. Se aparecer algum, copia ou faz uma captura e envia-ma.</p>',
    },
    jogadores: {
      pedir: () => pedir('jogadores', { q: busca, salto }),
      html: (r) => `${blocoAjudas()}<form class="linha" id="procurar"><input class="campo" name="q" placeholder="Nome ou email" value="${esc(busca)}">${botao('adminNada', 'Procurar', 'ouro', 'type="submit"')}</form>
        <p class="nota">${r.total} contas</p>
        ${[...r.contas].sort((a, b) => b.ultima - a.ultima || String(b.visto ?? '').localeCompare(String(a.visto ?? ''))).map((c) => `<button class="linha-admin" data-a="adminJogador" data-v="${esc(c.id)}"><b>${esc(c.nome)}${c.bloqueado ? ' 🚫' : ''}</b><small>${esc(c.email)}</small><small>${c.jogos} ${c.jogos === 1 ? 'jogo acabado' : 'jogos acabados'} · visto ${data(c.visto)}</small>${c.quais?.length ? `<small>${c.quais.map((j) => NOMES_JOGOS[j]).join(' · ')}</small>` : ''}</button>`).join('')}
        <div class="linha">${salto ? botao('adminPagina', '‹ Anteriores', '', 'data-v="-20"') : ''}${salto + 20 < r.total ? botao('adminPagina', 'Seguintes ›', '', 'data-v="20"') : ''}</div>`,
    },
    loja: {
      pedir: () => pedir('definicoes'),
      html: (r) => `<div class="linha-admin"><b>Loja ${r.loja ? 'aberta' : 'fechada'}</b>${botao('adminLoja', r.loja ? 'Fechar loja' : 'Abrir loja', r.loja ? '' : 'ouro')}</div>
        ${r.packs.map((p) => `<div class="linha-admin"><b>${esc(p.nome)}</b><small>${p.ativo ? 'À venda' : 'Escondido'} · ${euros(p.preco)}</small>
          <div class="linha"><input class="campo" id="nome-${p.id}" value="${esc(p.nome)}" maxlength="30" aria-label="Nome"><input class="campo curto" id="preco-${p.id}" inputmode="decimal" value="${(p.preco / 100).toFixed(2)}" aria-label="Preço em euros"></div>
          <div class="linha">${botao('adminPack', 'Guardar', 'ouro', `data-v="${p.id}"`)}${botao('adminPackAtivo', p.ativo ? 'Esconder' : 'Pôr à venda', '', `data-v="${p.id}" data-on="${p.ativo ? '' : '1'}"`)}</div></div>`).join('')}
        <p class="nota">Os preços incluem IVA. Quem já comprou não é afetado.</p>
        <b>Imagem das caixas</b><p class="nota">Ficam melhor imagens quadradas e com fundo transparente.</p>
        ${[['bronze', 'Caixa de bronze'], ['prata', 'Caixa de prata'], ['ouro', 'Caixa de ouro']].map(([id, n]) => {
          const foto = r.capas?.[`caixa-${id}`];
          return `<div class="linha-admin"><b>${n}</b><div class="caixa3d ${id} amostra-caixa">${foto ? `<img class="bau-foto" src="${esc(foto)}" alt="">` : '<span class="bau"><i></i></span>'}</div>
            <div class="linha"><label class="mini ouro">📷 Escolher imagem<input type="file" accept="image/*" data-capa="caixa-${id}" hidden></label>${foto ? botao('adminCapaOriginal', 'Imagem original', '', `data-v="caixa-${id}"`) : ''}</div></div>`;
        }).join('')}`,
    },
    produtos: {
      pedir: () => pedir('fisica'),
      html: (r) => {
        const itens = ITENS.filter((i) => !i.premio);
        const escolha = (id, atual, vazio) => `<select class="campo" id="${id}">${vazio ? `<option value="">${vazio}</option>` : ''}${itens.map((i) => `<option value="${i.id}" ${i.id === atual ? 'selected' : ''}>${TIPOS[i.tipo]}: ${esc(i.nome)}</option>`).join('')}</select>`;
        const ficha = (p) => `<div class="linha-admin"><b>${p.id ? esc(p.nome) : '➕ Produto novo'}</b>${p.id ? `<small>${p.ativo ? 'À venda' : 'Escondido'}</small>` : ''}
          ${p.id && r.capas?.[`produto-${p.id}`] ? `<img class="capa-admin" src="${esc(r.capas[`produto-${p.id}`])}" alt="">` : ''}
          <input class="campo" id="pn-${p.id}" maxlength="40" placeholder="Nome (ex.: Porta-chaves Pirata)" value="${esc(p.nome)}">
          <input class="campo" id="pd-${p.id}" maxlength="200" placeholder="Descrição (tamanho, material…)" value="${esc(p.desc)}">
          <div class="linha"><input class="campo curto" id="pp-${p.id}" inputmode="decimal" placeholder="Preço €" value="${p.preco ? (p.preco / 100).toFixed(2).replace('.', ',') : ''}">${escolha(`pi-${p.id}`, p.item, 'Sem código')}</div>
          <div class="linha">${botao('adminProduto', p.id ? 'Guardar' : 'Criar', 'ouro', `data-v="${p.id}" data-on="${p.ativo === false ? '' : '1'}"`)}${p.id ? `<label class="mini">📷 Foto<input type="file" accept="image/*" data-capa="produto-${p.id}" hidden></label>${botao('adminProduto', p.ativo ? 'Esconder' : 'Mostrar', '', `data-v="${p.id}" data-on="${p.ativo ? '' : '1'}"`)}${botao('adminProdutoApagar', 'Apagar', '', `data-v="${p.id}"`)}` : ''}</div></div>`;
        const livres = r.codigos.filter((c) => !c.usado);
        return `<b>Quem vê os produtos</b><p class="nota">Inclui a secção «Produtos» na Loja e o botão «Tenho um código». Na aplicação das lojas (Play Store, App Store) nunca aparecem.</p>
          <div class="linha">${[['off', 'Desligado'], ['admin', 'Só eu'], ['todos', 'Todos']].map(([v, n]) => botao('adminFisica', n, r.modo === v ? 'ouro' : '', `data-v="${v}"`)).join('')}</div>
          <p class="nota">Atenção: os pagamentos são a sério, mesmo em «Só eu».</p>
          <b>Portes para Portugal (€)</b><div class="linha"><input class="campo curto" id="portes" inputmode="decimal" value="${(r.portes / 100).toFixed(2).replace('.', ',')}">${botao('adminPortes', 'Guardar', 'ouro')}</div>
          <b>Produtos</b>${r.produtos.map(ficha).join('')}${ficha({ id: '', nome: '', desc: '', preco: 0, item: '', ativo: true })}
          <b>Encomendas</b>${r.encomendas.map((e) => `<div class="linha-admin"><b>${esc(e.nome)} · ${euros(e.valor)}</b><small>${esc(e.cliente)} · ${esc(e.email)}</small><small>${new Date(e.quando).toLocaleDateString('pt-PT')} · ${esc(e.estado)} · ref. ${esc(String(e.sessao).slice(-12))}</small>
            ${e.estado === 'devolvida' ? '' : botao('adminEnviada', e.estado === 'enviada' ? 'Voltar a «por enviar»' : 'Marcar como enviada', '', `data-v="${e.conta}" data-s="${esc(e.sessao)}"`)}</div>`).join('') || '<p class="nota">Ainda não há. A morada de cada uma está no painel da Stripe.</p>'}
          <b>Códigos de desbloqueio</b><p class="nota">Imprime um cartão com cada código e junta-o ao produto. Cada um só se usa uma vez.</p>
          ${escolha('cod-item', '', '')}<div class="linha"><input class="campo curto" id="cod-n" inputmode="numeric" placeholder="Quantos" value="5">${botao('adminGerar', 'Gerar', 'ouro')}${livres.length ? botao('adminCopiarCodigos', 'Copiar os livres', '') : ''}</div>
          <small class="nota">${livres.length} por usar · ${r.codigos.length - livres.length} usados</small>
          ${r.codigos.map((c) => `<div class="linha cod ${c.usado ? 'usado' : ''}"><code>${esc(c.codigo)}</code><small>${esc(ITEM[c.item]?.nome ?? c.item)}${c.usado ? ' · usado' : ''}</small>${c.usado ? '' : botao('adminCodigoApagar', '✕', '', `data-v="${esc(c.codigo)}" aria-label="Apagar o código"`)}</div>`).join('')}`;
      },
    },
    jogos: {
      pedir: () => pedir('definicoes'),
      html: (r) => `<div class="linha-admin"><b>Aviso na página principal</b><input class="campo" id="aviso-geral" maxlength="140" placeholder="Ex.: Novos baralhos de Natal!" value="${esc(r.aviso)}">${botao('adminAvisoGeral', 'Guardar aviso', 'ouro')}</div>
        <div class="linha-admin"><b>Criar contas</b><small>${r.registos ? 'Abertas' : 'Fechadas'}</small>${botao('adminRegistos', r.registos ? 'Fechar registos' : 'Abrir registos')}</div>
        <div class="linha-admin"><b>Página principal</b><div class="linha">${[['grelha', 'Grelha'], ['lista', 'Lista']].map(([v, n]) => botao('adminDisposicao', n, r.disposicao === v ? 'on' : '', `data-v="${v}"`)).join('')}</div></div>
        <p class="nota">A foto aparece inteira, sem cortes. As deitadas enchem o espaço todo.</p>
        ${[['farsante', 'Farsante'], ...Object.entries(JOGO), ['numero', 'Adivinha o Número'], ['stop', 'Stop'], ['noite', 'Noite de Jogos']].map(([id, n]) => `<div class="linha-admin"><b>${n}</b>${estados(r, id)}
          ${r.capas?.[id] || IMG.jogos[id] ? `<img class="capa-admin" src="${esc(r.capas?.[id] ?? IMG.jogos[id])}" alt="">` : ''}
          <div class="linha"><label class="mini ouro">📷 Escolher foto<input type="file" accept="image/*" data-capa="${id}" hidden></label>${r.capas?.[id] ? botao('adminCapaOriginal', 'Foto original', '', `data-v="${id}"`) : ''}</div></div>`).join('')}
        <div class="linha-admin"><b>🚐 Carrinha Cheia</b>${estados(r, 'carrinha', ['ligado', 'manut'])}<small>Quem vê o jogo na página principal e o pode jogar.</small>
          <div class="linha">${[['off', 'Desligado'], ['admin', 'Só eu'], ['alguns', 'Escolhidos'], ['todos', 'Todos']].map(([v, n]) => botao('adminCarrinha', n, r.carrinha.modo === v ? 'ouro' : '', `data-v="${v}"`)).join('')}</div>
          <textarea class="campo caixa-texto" id="carrinha-emails" rows="3" placeholder="Para «Escolhidos»: os emails das contas, um por linha" aria-label="Emails de quem pode experimentar">${esc(r.carrinha.emails.join('\n'))}</textarea>
          <img class="capa-admin" src="${esc(r.capas?.carrinha ?? 'img/jogo-carrinha.webp')}" alt="">
          <div class="linha">${botao('adminCarrinhaEmails', 'Guardar emails', 'ouro')}<label class="mini ouro">📷 Escolher foto<input type="file" accept="image/*" data-capa="carrinha" hidden></label>${r.capas?.carrinha ? botao('adminCapaOriginal', 'Foto original', '', 'data-v="carrinha"') : ''}</div>
          <a class="btn" href="papoes/">🟡 Experimentar Papões (protótipo, só tu)</a>
          <small>A carrinha que passa quando se abre o mapa (fundo transparente, virada para a direita).</small>
          <img class="capa-admin" style="object-fit:contain" src="${esc(r.capas?.passagem ?? 'carrinha/passagem.webp')}" alt="">
          <div class="linha"><label class="mini ouro">📷 Escolher imagem<input type="file" accept="image/*" data-capa="passagem" hidden></label>${r.capas?.passagem ? botao('adminCapaOriginal', 'Imagem original', '', 'data-v="passagem"') : ''}</div></div>
          <small>Os cenários do menu inicial, sem botões nem texto e com a placa vazia no mesmo sítio: um ao alto por estação do ano e um horizontal para PC e tablet.</small>
          ${[['inicio-inverno', 'menu-inverno', 'Inverno'], ['inicio-primavera', 'menu-primavera', 'Primavera'], ['inicio-verao', 'menu-verao', 'Verão'], ['inicio-outono', 'menu-outono', 'Outono'], ['largo-inicio', 'menu-largo', 'PC e tablet'], ['largo-inverno', 'menu-largo-inverno', 'PC e tablet no inverno']].map(([id, ficheiro, nome]) => `<b>${nome}</b><img class="capa-admin" style="object-fit:contain" src="${esc(r.capas?.[id] ?? `carrinha/${ficheiro}.webp`)}" alt="">
          <div class="linha"><label class="mini ouro">📷 Escolher imagem<input type="file" accept="image/*" data-capa="${id}" hidden></label>${r.capas?.[id] ? botao('adminCapaOriginal', 'Imagem original', '', `data-v="${id}"`) : ''}</div>`).join('')}
          <small>Os ícones do mapa e do menu (fundo transparente).</small>
          ${[['fogo', 'Desafio do dia'], ['van', 'Garagem'], ['taca', 'Classificação'], ['amigos', 'Amigos'], ['prenda', 'Ajudas'], ['estrela', 'Estrelas'], ['roda', 'Definições'], ['casa', 'Início'], ['pino', 'Níveis'], ['relogio', 'Melhor tempo'], ['bandeira', 'Corrida'], ['elo', 'Desafiar por ligação'], ['calendario', 'Recompensa diária'], ['missoes', 'Missões'], ['evento', 'Eventos'], ['loja', 'Loja'], ['mapa', 'Mapa'], ['desafios', 'Desafio do dia (menu)'], ['inverno', 'Evento de Inverno'], ['primavera', 'Evento da Primavera'], ['verao', 'Evento de Verão'], ['outono', 'Evento de Outono'], ['bau', 'Baú fechado'], ['bau-aberto', 'Baú aberto'], ['desfazer', 'Desfazer'], ['ordenar', 'Ordenar'], ['remix', 'Remix'], ['levar', 'Levar (helicóptero)'], ['paragem', 'Paragem extra'], ['som', 'Som'], ['musica', 'Música'], ['vibracao', 'Vibração'], ['cadeado', 'Cadeado'], ['ouro', 'Medalha de ouro'], ['prata', 'Medalha de prata'], ['bronze', 'Medalha de bronze'], ['coroa', 'Coroa'], ['mundo', 'Mundo'], ['semana', 'Semana'], ['floco', 'Floco (inverno)'], ['flor', 'Flor (primavera)'], ['concha', 'Concha (verão)'], ['folha', 'Folha (outono)'], ['saco', 'Pack pequeno'], ['tesouro', 'Pack grande']].map(([k, nome]) => `<div class="linha"><img class="capa-admin" style="width:64px;height:64px;object-fit:contain" src="${esc(r.capas?.[`icone-${k}`] ?? `carrinha/icones/${k}.webp`)}" alt=""><b>${nome}</b><label class="mini ouro">📷 Trocar<input type="file" accept="image/*" data-capa="icone-${k}" hidden></label>${r.capas?.[`icone-${k}`] ? botao('adminCapaOriginal', 'Original', '', `data-v="icone-${k}"`) : ''}</div>`).join('')}
          <div class="linha">${botao('adminFunil', '📉 Onde desistem')}</div><div id="funil"></div>
        ${[['adultos', '🔞 Só para adultos', 'Picante, mas sem exageros'], ['semFiltros', '🔥 +18 Sem filtros', 'Muito mais atrevido']].map(([id, n, t]) => `<div class="linha-admin"><b>${n}</b><small>${r[id] ? 'Ligado' : 'Desligado'} · ${t}. Grátis, só para maiores de 18.</small>${botao('adminAdulto', r[id] ? 'Desligar' : 'Ligar', '', `data-v="${id}" data-on="${r[id] ? '' : '1'}"`)}</div>`).join('')}
        <b>Categorias do Farsante</b><div class="chips">${r.categorias.map((c) => `<button class="chip ${c.ativa ? 'on' : ''}" data-a="adminCategoria" data-v="${c.id}" data-on="${c.ativa ? '' : '1'}">${esc(c.nome)}</button>`).join('')}</div>`,
    },
    itens: {
      pedir: () => pedir('definicoes'),
      html: (r) => {
        // o número é o mesmo do texto que se cola no ChatGPT (bonecos, molduras, cortinas, festejos)
        let n = 0;
        const carta = (k, nome, amostra) => `<div class="linha-admin"><b>${++n} · ${esc(nome)}</b>${amostra}
          <label class="mini ouro">📷 Trocar<input type="file" accept="image/*" data-capa="${k}" hidden></label>${r.capas?.[k] ? botao('adminCapaOriginal', 'Original', '', `data-v="${k}"`) : ''}</div>`;
        const img = (src, cls = '') => `<img class="${cls}" src="${esc(src)}" alt="">`;
        const grupo = (titulo, nota, cartas) => `<details class="grupo-img" data-g="${titulo}" ${abertos.has(titulo) ? 'open' : ''}><summary>${titulo}</summary><p class="nota">${nota}</p><div class="itens-admin">${cartas}</div></details>`;
        // os prémios das coleções vão no fim, para não mudar os números dos outros
        const de = (tipo) => ITENS.filter((i) => i.tipo === tipo && !i.premio);
        return `` + grupo('Bonecos', 'Corpo inteiro, com fundo transparente.', Object.keys(BONECOS_ORIGEM).map((k) => {
          const id = k.slice(7);
          return carta(k, ITEM[id]?.nome ?? `Boneco ${id}`, img(r.capas?.[k] ?? BONECOS_ORIGEM[k], 'am-boneco'));
        }).join(''))
          + grupo('Molduras', 'Um aro redondo, transparente por dentro e por fora. Nas listas de votação fica o brilho de origem.', de('moldura').map((i) => carta(`moldura-${i.id}`, i.nome,
            `<span class="pv-moldura ${i.id}"><img src="${esc(IMG.avatares[0])}" alt=""></span>`)).join(''))
          + grupo('Cortinas', 'O fundo que se desliza para ver o segredo. Imagem ao alto.', de('cortina').map((i) => carta(`cortina-${i.id}`, i.nome,
            r.capas?.[`cortina-${i.id}`] ? img(r.capas[`cortina-${i.id}`], 'am-cortina') : `<span class="pv-cortina ${i.id}"></span>`)).join(''))
          + grupo('Festejos', 'O que cai do ecrã quando ganhas. Um só objeto, com fundo transparente.', de('festa').map((i) => carta(`festa-${i.id}`, i.nome,
            r.capas?.[`festa-${i.id}`] ? img(r.capas[`festa-${i.id}`], 'am-festa') : `<span class="pv-festa">${i.emoji}</span>`)).join(''))
          + outras(r, carta, img, grupo)
          + grupo('Coleções', 'O desenho de cada coleção e a moldura que é prémio. Com fundo transparente.', COLECOES.map((c) => carta(`colecao-${c.id}`, c.nome,
            r.capas?.[`colecao-${c.id}`] ? img(r.capas[`colecao-${c.id}`], 'am-larga') : `<span class="am-emoji">${c.emoji}</span>`)).join('')
            + carta('moldura-m-colecao', 'Moldura Colecionador', `<span class="pv-moldura m-colecao"><img src="${esc(IMG.avatares[0])}" alt=""></span>`))
          + `<b>Títulos</b><p class="nota">São texto: escreve o nome novo. Vazio volta ao de origem.</p>${ITENS.filter((i) => i.tipo === 'titulo').map((i) => `<div class="linha"><input class="campo" id="titulo-${i.id}" maxlength="24" value="${esc(r.titulos?.[i.id] ?? '')}" placeholder="${esc(NOMES_ORIGEM[i.id])}" aria-label="${esc(NOMES_ORIGEM[i.id])}">${botao('adminTitulo', 'Guardar', 'ouro', `data-v="${i.id}"`)}</div>`).join('')}`;
      },
    },
    sons: {
      pedir: () => pedir('definicoes'),
      html: (r) => `<p class="nota">Ficheiros curtos (MP3, M4A, OGG ou WAV), até 300 KB. Sem ficheiro toca o som de origem. Usa só sons teus ou com licença livre.</p>
        ${Object.entries(SONS).map(([id, s]) => `<div class="linha-admin"><b>${s.nome}</b><small>Toca ${s.quando}. ${r.capas?.[`som-${id}`] ? 'Ficheiro teu.' : 'Som de origem.'}</small>
          <div class="linha">${botao('adminOuvir', '▶️ Ouvir', '', `data-v="${id}"`)}<label class="mini ouro">📁 Trocar<input type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" data-capa="som-${id}" hidden></label>${r.capas?.[`som-${id}`] ? botao('adminCapaOriginal', 'Original', '', `data-v="som-${id}"`) : ''}</div></div>`).join('')}`,
    },
    baralhos: {
      pedir: () => pedir('definicoes'),
      html: (r) => `${botao('adminBaralhoNovo', '➕ Novo baralho', 'ouro')}
        ${Object.entries(JOGO).map(([jogo, titulo]) => `<b>${titulo}</b>` + r.baralhos.filter((b) => b.jogo === jogo).map((b) => `<div class="linha-admin"><b>${esc(b.emoji)} ${esc(b.nome)}</b><small>${ACESSO[b.acesso]} · ${b.palavras} ${b.jogo === 'testa' ? 'palavras' : 'cartas'}${b.escondido ? ' · escondido' : ''}</small>
          <div class="linha">${botao('adminBaralho', 'Editar', '', `data-v="${b.id}"`)}${botao('adminEsconder', b.escondido ? 'Mostrar' : 'Esconder', '', `data-v="${b.id}" data-on="${b.escondido ? '' : '1'}"`)}${b.criado ? botao('adminBaralhoApagar', 'Apagar', '', `data-v="${b.id}"`) : ''}</div></div>`).join('')).join('')}`,
    },
  };

  // o resto das imagens da aplicação (a numeração continua a dos itens)
  function outras(r, carta, img, grupo) {
    const capas = r.capas ?? {};
    const cartao = (k, nome, origem, emoji) => carta(k, nome, capas[k] || origem ? img(capas[k] ?? origem, 'am-larga') : `<span class="am-emoji">${esc(emoji ?? '—')}</span>`);
    const modos = { classico: 'Clássico', desenho: 'Desenho', perguntas: 'Perguntas' };
    const cats = [...CATEGORIAS, ...CATS_PREMIUM.filter((p) => !CATEGORIAS.some((c) => c.id === p.id))];
    // imagens com palavras escritas: cada língua pode ter a sua
    const comTexto = [['farsante', 'Impostor'], ['testa', 'Na Testa'], ['nunca', 'Eu Nunca'], ['provavel', 'Quem é mais provável'], ['numero', 'Adivinha o Número'], ['stop', 'Stop'], ['noite', 'Noite de Jogos'], ['carrinha', 'Carrinha Cheia'],
      ...Object.entries(CAIXAS).map(([id, c]) => [`caixa-${id}`, `Caixa ${c.nome}`])];
    const outrasComFoto = Object.keys(capas).filter((k) => !k.includes('@') && !k.startsWith('som-') && !comTexto.some(([id]) => id === k)).map((k) => [k, k]);
    const linguas = [...comTexto, ...outrasComFoto].map(([k, n]) => ['en', 'es'].map((l) => cartao(`${k}@${l}`, `${n} · ${l === 'en' ? 'Inglês' : 'Espanhol'}`, capas[k] ?? null, l.toUpperCase())).join('')).join('');
    return grupo('Capas em inglês e espanhol', 'Para as imagens com palavras. Enquanto não trocares, aparece a portuguesa.', linguas)
      + grupo('Logótipo', 'Ao largo, com fundo transparente.', cartao('logo', 'Logótipo', 'img/logo.webp'))
      + grupo('Introdução do Farsante', 'Os três primeiros ecrãs.', [1, 2, 3].map((n) => cartao(`intro-${n}`, `Introdução ${n}`, `img/intro${n}.webp`)).join(''))
      + grupo('Modos do Farsante', 'Com fundo transparente.', Object.entries(modos).map(([id, n]) => cartao(`modo-${id}`, n, `img/modo-${id}.webp`)).join(''))
      + grupo('Categorias', 'Com fundo transparente.', cats.map((c) => cartao(`cat-${c.id}`, c.nome, IMG.categorias[c.id], '🖼️')).join(''))
      + grupo('Papões (skins)', 'As bolas do jogo Papões. Uma imagem quadrada, com a bola a encher tudo.', SKINS.map((k) => cartao(`papoes-${k.id}`, k.nome, `papoes/skins/${k.id}.webp`)).join(''))
          + grupo('Stop', 'O ícone de cada categoria. Com fundo transparente.', Object.entries({ ...STOP_CATS, outra: 'Categorias criadas' }).map(([id, n]) => cartao(`stop-${id}`, n, IMG.stop[id], '🖼️')).join(''))
      + grupo('Baralhos', 'Substituem o emoji. Com fundo transparente.', r.baralhos.map((b) => cartao(`baralho-${b.id}`, `${b.nome} (${JOGO[b.jogo]})`, null, b.emoji)).join(''))
      + grupo('Packs da loja', 'Imagem ao largo no cimo de cada pack.', PACKS.map((p) => cartao(`pack-${p.id}`, r.packs?.find((x) => x.id === p.id)?.nome ?? p.nome, null, '📦')).join(''))
      + grupo('Cartão de partilha', 'O fundo da imagem que se partilha no fim dos jogos. Imagem ao alto.', cartao('cartao', 'Fundo do cartão', null, '🖼️'))
      + grupo('Ícone das notificações', 'Quadrado. Aparece nas notificações do telemóvel.', cartao('notificacao', 'Ícone', 'img/icon-192.png'))
      + grupo('Manutenção e mensagens', 'Imagem do ecrã de manutenção e das mensagens aos jogadores.', cartao('manutencao', 'Manutenção', IMG.logo) + cartao('mensagem', 'Mensagem', 'img/icon-192.png'))
      + grupo('Mão do gesto', 'A mão que mostra como deslizar. Com fundo transparente.', cartao('mao', 'Mão', 'img/mao.svg'));
  }

  const data = (x) => (x ? new Date(x).toLocaleDateString('pt-PT') : '—');
  const quando = (x) => new Date(x).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  // uma linha por jogo e por dia, em vez de uma por cada toque
  function porDias(lista) {
    const dias = new Map(), hoje = new Date().toDateString(), ontem = new Date(Date.now() - 86_400_000).toDateString();
    for (const [q, j, fim] of lista) {
      const d = new Date(q), chave = d.toDateString();
      const nome = chave === hoje ? 'Hoje' : chave === ontem ? 'Ontem' : d.toLocaleDateString('pt-PT', { weekday: 'long', day: '2-digit', month: '2-digit' });
      const dia = dias.get(chave) ?? dias.set(chave, { nome, jogos: new Map() }).get(chave);
      const x = dia.jogos.get(j) ?? dia.jogos.set(j, { abriu: 0, acabou: 0, de: q, ate: q }).get(j);
      x[fim ? 'acabou' : 'abriu']++; x.de = Math.min(x.de, q); x.ate = Math.max(x.ate, q);
    }
    const horas = (q) => new Date(q).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    return [...dias.values()].map((d) => `<div class="dia"><b>${d.nome}</b><ul>${[...d.jogos].map(([j, x]) => `<li><span>${NOMES_JOGOS[j]}<small>${[x.abriu && `abriu ${x.abriu}×`, x.acabou && `acabou ${x.acabou}×`].filter(Boolean).join(' · ')}</small></span><i>${horas(x.de)}${x.ate > x.de ? `–${horas(x.ate)}` : ''}</i></li>`).join('')}</ul></div>`).join('');
  }

  function mostrarFicha() {
    const f = ficha;
    // o que estava aberto continua aberto depois de uma ação
    const abertos = new Set([...document.querySelectorAll('.bloco[open]')].map((x) => x.dataset.b));
    const primeira = !document.querySelector('.bloco');
    const bloco = (id, titulo, corpo, aberto = false) => `<details class="bloco" data-b="${id}" ${abertos.has(id) || (primeira && aberto) ? 'open' : ''}><summary>${titulo}</summary><div>${corpo}</div></details>`;
    const jogos = Object.entries(f.porJogo).sort((a, b) => b[1].acabou - a[1].acabou || b[1].abriu - a[1].abriu);
    moldura(`<div class="linha-admin"><b>${esc(f.nome)}${f.bloqueado ? ' 🚫 bloqueado' : ''}</b><small>${esc(f.email)}${f.porAtivar ? ' · por confirmar' : ' · confirmado'}</small></div>
      <div class="numeros"><div><b>${f.jogos}</b><small>${f.jogos === 1 ? 'jogo acabado' : 'jogos acabados'}</small></div><div><b>${f.vitorias}</b><small>vitórias em salas</small></div><div><b>🪙 ${f.moedas}</b><small>moedas</small></div></div>
      <ul class="dados">${[['Registo', data(f.criado)], ['Última visita', data(f.visto)], ['Nascimento', f.nascimento ? data(f.nascimento) : '—'], ['Itens', f.itens], ['Caixas (bronze/prata/ouro)', `${f.caixas.bronze}/${f.caixas.prata}/${f.caixas.ouro}`], ['Pack Palavras', f.packsPalavras ? 'Sim' : 'Não']].map(([n, v]) => `<li><span>${n}</span><b>${esc(String(v))}</b></li>`).join('')}</ul>
      ${bloco('jogos', '🎮 O que jogou', jogos.length ? `<ul class="dados">${jogos.map(([j, x]) => `<li><span>${NOMES_JOGOS[j]}<small>${x.abriu ? `abriu ${x.abriu}×` : ''}${x.ultima ? ` · última ${quando(x.ultima)}` : ''}</small></span><b>${x.acabou}</b></li>`).join('')}</ul><p class="nota">O número é de jogos acabados.</p>` : '<p class="nota">Ainda não jogou nada.</p>', true)}
      ${bloco('historico', '🕒 Histórico', porDias(f.atividade) || '<p class="nota">O histórico começa a contar a partir de agora.</p>', true)}
      ${bloco('oferecer', '🎁 Oferecer', `<div class="linha"><input class="campo curto" id="moedas" inputmode="numeric" placeholder="Moedas">${botao('adminMoedas', 'Dar (ou tirar com −)', 'ouro')}</div>
        <b>Carrinha Cheia</b><div class="linha">${botao('adminAjFicha', '🚚 Dar ajudas', 'ouro')}</div>
        <b>Caixa</b><div class="linha">${['bronze', 'prata', 'ouro'].map((c) => botao('adminCaixa', c, '', `data-v="${c}"`)).join('')}</div>
        <b>Desbloqueio completo</b><div class="linha">${botao('adminOferecer', 'Dar o Pack Tudo', 'ouro', 'data-v="tudo"')}</div>
        <b>Outro pack</b><div class="linha">${['arranque', 'noite', 'palavras'].map((p) => botao('adminOferecer', p, '', `data-v="${p}"`)).join('')}</div>`)}
      ${bloco('compras', `🧾 Compras (${f.compras.length})`, f.compras.length ? f.compras.map((c) => `<p class="nota">${data(c.quando)} · ${esc(c.pack)} · ${c.devolvida !== undefined ? 'devolvida' : c.valor ? euros(c.valor) : 'oferta'}</p>`).join('') : '<p class="nota">Nenhuma.</p>')}
      ${bloco('conta', '🛠️ Conta', `${botao('adminEscrever', '📬 Enviar mensagem', 'ouro')}
        <div class="linha">${botao('adminMudarNome', 'Apagar o nome')}${botao('adminBloquear', f.bloqueado ? 'Desbloquear' : 'Bloquear', '', `data-on="${f.bloqueado ? '' : '1'}"`)}${botao('adminApagar', 'Apagar conta')}${botao('adminRank', f.rankFora ? 'Voltar à classificação' : 'Tirar da classificação', '', `data-on="${f.rankFora ? '' : '1'}"`)}</div>`)}`);
  }

  function mostrarBaralho() {
    const b = editar;
    moldura(`<input class="campo" id="b-nome" maxlength="24" placeholder="Nome" value="${esc(b.nome)}">
      <div class="linha"><input class="campo curto" id="b-emoji" maxlength="4" placeholder="🃏" value="${esc(b.emoji)}"><input class="campo" id="b-lema" maxlength="40" placeholder="Frase curta" value="${esc(b.lema)}"></div>
      <b>Jogo</b><select class="campo" id="b-jogo" ${b.id ? 'disabled' : ''}>${Object.entries(JOGO).map(([id, n]) => `<option value="${id}" ${(b.jogo ?? 'testa') === id ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <b>Quem vê</b><select class="campo" id="b-acesso">${Object.entries(ACESSO).map(([id, n]) => `<option value="${id}" ${b.acesso === id ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <textarea class="campo area" id="b-palavras" rows="12" placeholder="Uma por linha. No Eu Nunca e no Mais Provável, escreve só o fim da frase.">${esc(b.palavras.join('\n'))}</textarea>
      ${botao('adminBaralhoGravar', 'Guardar baralho', 'ouro')}`);
  }

  async function desenhar() {
    if (ficha) return mostrarFicha();
    if (editar) return mostrarBaralho();
    const meu = ++pedido, qual = aba;
    moldura(dados?.aba === qual ? VISTAS[qual].html(dados.r) : '<p class="centro">A carregar…</p>');
    ligarFormulario();
    const r = await VISTAS[qual].pedir();
    // entretanto a pessoa pode ter mudado de separador ou de ecrã
    if (!r || meu !== pedido || ficha || editar || !$('#app.painel-admin')) return;
    dados = { aba: qual, r };
    const y = scrollY; moldura(VISTAS[qual].html(r)); ligarFormulario(); scrollTo(0, y);
  }
  function ligarFormulario() {
    // lembra as secções abertas quando o ecrã se volta a desenhar
    document.querySelectorAll('#app .grupo-img').forEach((d) => d.addEventListener('toggle', () => (d.open ? abertos.add(d.dataset.g) : abertos.delete(d.dataset.g))));
    $('#ajudas')?.addEventListener('toggle', (e) => { AJ.aberto = e.target.open; });
    ligarAjudas();
    $('#procurar')?.addEventListener('submit', (e) => { e.preventDefault(); busca = e.target.q.value.trim(); salto = 0; desenhar(); });
    document.querySelectorAll('#app [data-capa]').forEach((campo) => campo.addEventListener('change', async () => {
      const ficheiro = campo.files[0];
      if (!ficheiro) return;
      aviso(campo.dataset.capa.startsWith('som-') ? 'A enviar o som…' : 'A enviar a foto…');
      let imagem;
      const ajustar = AJUSTES[campo.dataset.capa.split('@')[0].split('-')[0]] ?? ajustarFoto;
      try { imagem = await ajustar(ficheiro); }
      catch (e) { return aviso({ grande: 'Esse ficheiro passa dos 300 KB. Corta-o para poucos segundos.', fundo: 'Essa imagem tem fundo. Pede ao ChatGPT fundo transparente (PNG).', meio: 'O meio da moldura tem de ser transparente.' }[e.message] ?? 'Não consegui abrir essa foto.'); }
      await mandarCapa(campo.dataset.capa, imagem);
    }));
  }
  const mandarCapa = async (jogo, imagem) => { const r = await pedir('capa', { jogo, imagem }); if (r) { dados = aba === 'produtos' ? null : { aba, r }; mudou(); aviso('Guardado.'); desenhar(); } };
  const centimos = (t) => Math.round(Number(String(t).replace(',', '.')) * 100);
  const fisica = async (acao, corpo) => { const r = await pedir(acao, corpo); if (r) { dados = { aba, r }; mudou(); aviso(r.novos ? `${r.novos.length} códigos criados.` : 'Guardado.'); desenhar(); } };
  const guardar = async (corpo) => { const r = await pedir('guardar', corpo); if (r) { dados = { aba, r }; mudou(); aviso('Guardado.'); desenhar(); } };
  const comFicha = async (acao, corpo) => { const r = await pedir(acao, { id: ficha.id, ...corpo }); if (r?.ficha) { ficha = r.ficha; aviso('Feito.'); mostrarFicha(); } };

  const ACOES = {
    adminNada: () => {},
    adminAjTipo: (d) => { AJ.tipos = !d.v ? (AJ.tipos.length === 4 ? [] : AJUDAS_NOMES.map(([k]) => k)) : AJ.tipos.includes(d.v) ? AJ.tipos.filter((k) => k !== d.v) : [...AJ.tipos, d.v]; redesenharAjudas(); },
    adminAjModo: (d) => { AJ.todos = !!d.v; redesenharAjudas(); },
    adminAjJuntar: (d) => { const c = AJ.achados?.find((x) => x.id === d.v); if (!c) return; if (AJ.quem.has(c.id)) AJ.quem.delete(c.id); else if (AJ.quem.size < 100) AJ.quem.set(c.id, c.nome); redesenharAjudas(); },
    adminAjTirar: (d) => { AJ.quem.delete(d.v); redesenharAjudas(); },
    adminAjFicha: () => { AJ.quem = new Map([[ficha.id, ficha.nome]]); AJ.todos = false; AJ.aberto = true; ficha = null; aba = 'jogadores'; desenhar(); scrollTo(0, 0); },
    adminAjDar: async () => {
      const nomes = AJUDAS_NOMES.filter(([k]) => AJ.tipos.includes(k)).map(([, n]) => n).join(', ');
      if (!(await confirmar(`Dar ${AJ.n} de cada (${nomes}) a ${AJ.todos ? 'toda a gente' : [...AJ.quem.values()].slice(0, 3).join(', ') + (AJ.quem.size > 3 ? ` e mais ${AJ.quem.size - 3}` : '')}?`))) return;
      if (!(await pedir('darajudas', { tipos: AJ.tipos, n: AJ.n, ids: [...AJ.quem.keys()], todos: AJ.todos }))) return;
      Object.assign(AJ, { tipos: [], todos: false, q: '', achados: null, total: 0, quem: new Map() });
      aviso('Oferta enviada.'); redesenharAjudas();
    },
    adminEnviarMensagem: async () => {
      const quem = $('#m-para').value.trim(), moedas = Number($('#m-moedas').value) || 0;
      if (!(await confirmar(quem ? `Enviar a ${quem}?` : 'Enviar a toda a gente?'))) return;
      const corpo = { para: quem, titulo: $('#m-titulo')?.value, texto: $('#m-texto')?.value, moedas, caixa: $('#m-caixa')?.value, item: $('#m-item')?.value, dias: Number($('#m-dias')?.value), notificar: $('#m-push')?.checked };
      para = '';
      comDados('enviarmensagem', corpo, 'Mensagem enviada.');
    },
    adminApagarMensagem: async (d) => { if (await confirmar('Apagar esta mensagem?')) comDados('apagarmensagem', { id: d.v }, 'Apagada.'); },
    adminEscrever: () => { para = ficha.email; ficha = null; aba = 'mensagens'; desenhar(); },
    adminManutencao: async (d) => {
      const texto = $('#man-texto').value, m = dados.r.manutencao;
      if (d.on && !(await confirmar('Pôr o site em manutenção agora? Só tu o consegues usar.'))) return;
      comDados('guardarmanutencao', { ligada: !!d.on, texto, de: d.on ? m.de : null, ate: d.on ? m.ate : null }, d.on ? 'Manutenção ligada.' : 'Manutenção desligada.');
    },
    adminMarcarManutencao: () => comDados('guardarmanutencao', { ligada: dados.r.manutencao.ligada, texto: $('#man-texto').value, de: doCampo('#man-de'), ate: doCampo('#man-ate') }, 'Guardado.'),
    adminDesmarcar: () => comDados('guardarmanutencao', { ligada: dados.r.manutencao.ligada, texto: $('#man-texto').value, de: null, ate: null }, 'Marcação cancelada.'),
    adminCopiarLink: () => copiar($('#p-link').value),
    adminCopiarTexto: () => copiar(mensagem()),
    adminWhatsApp: () => window.open(`https://wa.me/?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener'),
    adminPartilharOutro: () => navigator.share({ text: mensagem() }).catch(() => {}),
    adminFisica: async (d) => { if (d.v === 'todos' && !(await confirmar('Mostrar os produtos a toda a gente? As compras são a sério.'))) return; fisica('guardarfisica', { modo: d.v }); },
    adminPortes: () => fisica('guardarfisica', { portes: centimos($('#portes').value) }),
    adminProduto: (d) => fisica('guardarproduto', { id: d.v, nome: $(`#pn-${d.v}`).value, desc: $(`#pd-${d.v}`).value, preco: centimos($(`#pp-${d.v}`).value), item: $(`#pi-${d.v}`).value, ativo: !!d.on }),
    adminProdutoApagar: async (d) => { if (await confirmar('Apagar este produto?')) fisica('apagarproduto', { id: d.v }); },
    adminEnviada: (d) => fisica('encomendaenviada', { id: d.v, ref: d.s }),
    adminGerar: () => fisica('gerarcodigos', { item: $('#cod-item').value, quantos: Number($('#cod-n').value) }),
    adminCodigoApagar: async (d) => { if (await confirmar(`Apagar o código ${d.v}? Deixa de funcionar.`)) fisica('apagarcodigo', { codigo: d.v }); },
    adminCopiarCodigos: async () => {
      const texto = dados.r.codigos.filter((c) => !c.usado).map((c) => `${c.codigo}\t${ITEM[c.item]?.nome ?? c.item}`).join('\n');
      try { await navigator.clipboard.writeText(texto); aviso('Códigos copiados.'); } catch { aviso('Não deu para copiar.'); }
    },
    adminAba: (d) => { aba = d.v; ficha = editar = null; desenhar(); },
    adminAtualizar: () => desenhar(),
    adminCopia: async () => {
      const r = await pedir('copia');
      if (!r) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r.copia)], { type: 'application/json' }));
      a.download = `jogatana-copia-${r.copia.quando.slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    },
    adminPagina: (d) => { salto = Math.max(0, salto + Number(d.v)); desenhar(); },
    adminJogador: async (d) => { const r = await pedir('jogador', { id: d.v }); if (r) { ficha = r.ficha; mostrarFicha(); scrollTo(0, 0); } },
    adminMoedas: () => { const n = parseInt($('#moedas').value.replace('−', '-'), 10); if (!n) return aviso('Escreve quantas moedas.'); comFicha('dar', { moedas: n }); },
    adminCaixa: (d) => comFicha('dar', { caixa: d.v }),
    adminOferecer: async (d) => { if (await confirmar(`Oferecer o pack "${d.v}" a ${ficha.nome}?`)) comFicha('dar', { pack: d.v }); },
    adminRank: async (d) => { if (await confirmar(d.on ? `Tirar ${ficha.nome} da classificação da Carrinha?` : `Voltar a pôr ${ficha.nome} na classificação?`)) comFicha('tirarClassificacao', { fora: !!d.on }); },
    adminBloquear: async (d) => { if (await confirmar(d.on ? `Bloquear ${ficha.nome}? Deixa de conseguir entrar.` : `Desbloquear ${ficha.nome}?`)) comFicha('bloquear', { bloqueado: !!d.on }); },
    adminOuvir: (d) => { if (semSom()) return aviso('Tens os sons desligados no Perfil.'); trocarSons(dados.r.capas); tocar(d.v); },
    adminSugestaoFeita: async (d) => { const r = await pedir('arquivarsugestao', { id: d.v, sugestao: d.s }); if (r) { dados = { aba, r }; desenhar(); } },
    adminLimparErros: async () => { if (!(await confirmar('Limpar a lista de erros?'))) return; const r = await pedir('limparerros'); if (r) { dados = { aba, r }; desenhar(); } },
    adminArquivar: async (d) => { const r = await pedir('arquivar', { id: d.v }); if (r) { dados = { aba, r }; desenhar(); } },
    adminMudarNome: async () => { if (await confirmar(`Trocar o nome "${ficha.nome}" por um nome neutro?`)) comFicha('mudarnome', {}); },
    adminApagar: async () => {
      if (!(await confirmar(`Apagar a conta de ${ficha.nome}? Não há volta atrás.`))) return;
      if (await pedir('apagarJogador', { id: ficha.id })) { ficha = null; aviso('Conta apagada.'); desenhar(); }
    },
    adminLoja: async () => { const abrir = !dados.r.loja; if (await confirmar(abrir ? 'Abrir a loja?' : 'Fechar a loja? Ninguém consegue comprar.')) guardar({ loja: abrir }); },
    adminPack: (d) => guardar({ pack: d.v, nome: $(`#nome-${d.v}`).value, preco: Math.round(Number($(`#preco-${d.v}`).value.replace(',', '.')) * 100) }),
    adminPackAtivo: (d) => guardar({ pack: d.v, ativo: !!d.on }),
    adminAvisoGeral: () => guardar({ aviso: $('#aviso-geral').value }),
    adminCarrinha: async (d) => { if (d.v === 'todos' && !(await confirmar('Mostrar a Carrinha Cheia a toda a gente?'))) return; comDados('guardarcarrinha', { modo: d.v, emails: $('#carrinha-emails').value }, 'Guardado.'); },
    adminFunil: async () => {
      const r = await pedir('funilcarrinha');
      if (!r) return;
      // primeiro os níveis onde mais gente parou; no empate, onde mais se encrava
      const piores = [...r.niveis].sort((a, b) => b.pararam - a.pararam || b.falhas - a.falhas).slice(0, 15);
      $('#funil').innerHTML = `<p class="nota">${r.jogadores} ${r.jogadores === 1 ? 'jogador' : 'jogadores'}. «Pararam» são os que ficaram nesse nível e não voltam há mais de 7 dias.</p>${piores.length ? `<ul class="dados">${piores.map((l) => `<li style="display:block"><b>Nível ${l.n}</b><small style="display:block">chegaram ${l.chegaram} · ${l.pararam === 1 ? '1 parou' : `${l.pararam} pararam`} · ${l.falhas === 1 ? '1 engarrafamento' : `${l.falhas} engarrafamentos`}</small></li>`).join('')}</ul>` : '<p class="nota">Ainda não há nada para mostrar.</p>'}`;
    },
    adminCarrinhaEmails: () => comDados('guardarcarrinha', { emails: $('#carrinha-emails').value }, 'Emails guardados.'),
    adminAdulto: async (d) => {
      if (d.on && !(await confirmar('Ligar conteúdo para adultos? A Stripe não gosta deste conteúdo e pode limitar a tua conta.'))) return;
      guardar({ [d.v]: !!d.on });
    },
    adminTitulo: (d) => guardar({ titulo: d.v, nomeTitulo: $(`#titulo-${d.v}`).value }),
    adminDisposicao: (d) => guardar({ disposicao: d.v }),
    adminCapaOriginal: (d) => mandarCapa(d.v, null),
    adminRegistos: () => guardar({ registos: !dados.r.registos }),
    adminEstado: (d) => guardar({ jogo: d.v, estado: d.e }),
    adminPrazo: (d) => guardar({ jogo: d.v, estado: 'manut', ate: +d.min ? Date.now() + d.min * 60_000 : null }),
    adminAte: (d) => { const ate = doCampo(`#ate-${d.v}`); if (!ate || ate <= Date.now()) return aviso('Escolhe um dia e uma hora no futuro.'); guardar({ jogo: d.v, estado: 'manut', ate }); },
    adminCategoria: (d) => guardar({ categoria: d.v, ativo: !!d.on }),
    adminEsconder: (d) => guardar({ baralho: d.v, escondido: !!d.on }),
    adminBaralhoNovo: () => { editar = { nome: '', emoji: '', lema: '', acesso: 'gratis', cor: Math.floor(Math.random() * 8), palavras: [] }; mostrarBaralho(); scrollTo(0, 0); },
    adminBaralho: async (d) => { const r = await pedir('baralho', { id: d.v }); if (r) { editar = r.baralho; mostrarBaralho(); scrollTo(0, 0); } },
    adminBaralhoGravar: async () => {
      const b = { ...editar, nome: $('#b-nome').value, emoji: $('#b-emoji').value, lema: $('#b-lema').value, acesso: $('#b-acesso').value, jogo: $('#b-jogo').value };
      b.palavras = $('#b-palavras').value.split(b.jogo === 'testa' ? /[\n,;]+/ : /\n+/);
      const r = await pedir('guardarBaralho', { dados: b });
      if (r) { editar = null; dados = { aba, r }; mudou(); aviso('Baralho guardado.'); desenhar(); }
    },
    adminBaralhoApagar: async (d) => {
      if (!(await confirmar('Apagar este baralho?'))) return;
      const r = await pedir('apagarBaralho', { id: d.v });
      if (r) { dados = { aba, r }; mudou(); desenhar(); }
    },
  };

  // botão de voltar: sai primeiro da ficha ou do editor
  function voltar() {
    if (!ficha && !editar) return false;
    ficha = editar = null; desenhar();
    return true;
  }
  return { desenhar, voltar, ACOES };
}
