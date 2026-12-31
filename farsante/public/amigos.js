// Amigos: ecrã, convites para salas e a ligação para trazer gente nova.
import { moderar } from './lojas.js';
import { figura, previa } from './loja.js';
import { ITEM, ITENS } from './catalogo.js';
import { filtroNovo, filtrar, grelha, barra, ligarBarra, casa } from './inventario.js';
import * as push from './notificacoes.js';

const ligacaoDe = (codigo) => `${location.origin}/?amigo=${codigo}`;

export function criarAmigos({ E, $, ecra, ir, esc, botao, aviso, confirmar, api, conta, definir, cabecalho, aoMudar, entrarNaSala, trocar, nomeTitulo }) {
  let dados = null, convidados = new Set(), amigo = null, estadoPush = null, renovado = false;
  const filtro = filtroNovo();
  const boneco = (p) => `<span class="moldura ${p.eq?.moldura ?? ''}"><img src="${figura(p.avatar, p.eq)}" alt=""></span>`;
  const convites = () => dados?.convites ?? [];
  const visto = (p) => (p.online ? 'online' : p.ha === null || p.ha === undefined ? 'offline' : p.ha < 60 ? `visto há ${p.ha} min` : p.ha < 1440 ? `visto há ${Math.floor(p.ha / 60)} h` : `visto há ${Math.floor(p.ha / 1440)} dias`);
  const sinal = (p) => `<i class="bola ${p.online ? 'on' : ''}"></i>`;

  // sinal de «estou aqui», para os amigos verem quem está online
  const presente = () => { if (conta() && document.visibilityState === 'visible') api('presente'); };
  setInterval(presente, 60_000);
  setTimeout(presente, 1500);
  document.addEventListener('visibilitychange', presente);
  const verPush = async () => {
    estadoPush = await push.estado().catch(() => 'sem');
    if (estadoPush === 'ligado' && !renovado && conta()) { renovado = true; push.renovar(api); }
  };
  setTimeout(verPush, 2500);

  function receber(r) {
    if (r.erro) { aviso(r.erro); return false; }
    if (r.conta) definir(r.conta);
    if (r.amigos) dados = r;
    if (r.aviso) aviso(r.aviso);
    return true;
  }
  async function carregar() {
    const antes = JSON.stringify(convites());
    const r = await api('amigos');
    if (r.erro) return;
    receber(r);
    if (JSON.stringify(convites()) !== antes) aoMudar();
    if (E.ecra === 'amigos' && !$('#folha').innerHTML && document.activeElement?.id !== 'codigoAmigo') desenhar();
    if ($('.folha.convidar')) folhaConvidar(folhaSala);
  }
  // convites para salas: pergunta de vez em quando, só a quem tem amigos e está na aplicação
  setInterval(() => { if (conta()?.nAmigos && document.visibilityState === 'visible' && ['hub', 'amigos'].includes(E.ecra)) carregar(); }, 15_000);
  setTimeout(() => { if (conta()?.nConvites || conta()?.nPedidos) carregar(); }, 800);

  function desenhar() {
    const c = conta();
    if (!c) return ir('hub');
    const linha = (p, botoes) => `<li>${boneco(p)}<b>${esc(p.nome)}</b><span>${botoes}</span></li>`;
    const amigoLinha = (p) => `<li class="ver"><button data-a="amigoVer" data-v="${p.codigo}">${boneco(p)}<b>${esc(p.nome)}<small>${sinal(p)}${visto(p)}</small></b><em>›</em></button></li>`;
    const ligados = dados?.amigos.filter((p) => p.online).length ?? 0;
    const y = scrollY;
    ecra(null, 'hub', `${cabecalho('Amigos')}
      ${estadoPush === 'desligado' ? `<div class="painel trazer"><b>🔔 Notificações</b><p>Sabe logo quando um amigo te chama para jogar ou te propõe uma troca.</p>${botao('pushLigar', 'Ligar notificações', 'claro')}</div>` : ''}
      <div class="painel trazer"><b>🎁 Traz um amigo</b><p>Quando ele criar conta pela tua ligação e jogar a primeira vez, ganhas uma <b>caixa de prata</b> e ele uma de bronze. Ficam logo amigos.</p>
        ${botao('amigoPartilhar', 'Partilhar a minha ligação', 'ouro')}<small>O teu código: <b>${esc(dados?.codigo ?? c.codigo)}</b>${dados?.trazidos ? ` · já trouxeste ${dados.trazidos}` : ''}</small></div>
      <div class="linha"><input class="campo codigo-amigo" id="codigoAmigo" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="Código do amigo">${botao('amigoAdicionar', 'Adicionar', 'claro')}</div>
      ${dados?.pedidos.length ? `<h2>Pedidos</h2><ul class="amigos">${dados.pedidos.map((p) => linha(p, `<button class="mini ouro" data-a="amigoAceitar" data-v="${p.codigo}">Aceitar</button><button class="mini" data-a="amigoRecusar" data-v="${p.codigo}">Não</button><button class="mini" data-a="denunciar" data-v="${p.codigo}" data-n="${esc(p.nome)}" aria-label="Denunciar ${esc(p.nome)}">🚩</button>`)).join('')}</ul>` : ''}
      <h2>Os teus amigos${dados?.amigos.length ? ` <small>(${ligados} online)</small>` : ''}</h2>
      ${!dados ? '<p class="centro">A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map(amigoLinha).join('')}</ul>` : '<p class="centro nota">Ainda não tens amigos aqui. Partilha a tua ligação ou pede o código a alguém.</p>'}
      <p class="centro nota">Para os convidares, cria uma sala (em qualquer jogo) e toca em «Convidar um amigo».</p>
      ${botao('definicoes', '⚙️ Privacidade e notificações', 'fantasma')}`);
    scrollTo(0, y);
  }

  let folhaSala = null;
  function folhaConvidar(sala) {
    folhaSala = sala;
    document.body.classList.add('preso');
    $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha regras convidar"><h2>Convidar um amigo</h2>
      ${!dados ? '<p>A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map((p) => `<li>${boneco(p)}<b>${esc(p.nome)}<small>${sinal(p)}${visto(p)}</small></b><span><button class="mini ${convidados.has(sala + p.codigo) ? '' : 'ouro'}" data-a="amigoConvidar" data-v="${p.codigo}" ${convidados.has(sala + p.codigo) ? 'disabled' : ''}>${convidados.has(sala + p.codigo) ? 'Enviado ✓' : 'Convidar'}</button></span></li>`).join('')}</ul><p>O convite aparece na página principal da aplicação dele, durante 15 minutos.</p>` : '<p>Ainda não tens amigos. Adiciona-os no teu perfil, em «Amigos», ou partilha o código da sala.</p>'}
      ${botao('fecharRegras', 'Fechar', 'claro')}</div>`;
  }

  // o perfil de um amigo: montra, inventário e trocas
  async function ver(codigo) {
    amigo = { codigo, ...dados?.amigos.find((x) => x.codigo === codigo), aCarregar: true };
    Object.assign(filtro, filtroNovo());
    ir('amigo');
    const r = await api('amigover', { codigo });
    if (r.erro) { aviso(r.erro); return ir('amigos'); }
    amigo = r.amigo;
    if (E.ecra === 'amigo') ecraAmigo();
  }
  const meus = () => new Set(conta()?.inv ?? []);
  const doAmigo = (quais) => {
    const tenho = meus();
    return filtrar(amigo.itens.filter((x) => ITEM[x.id] && quais(x)).map((x) => ({ item: ITEM[x.id], n: x.troc || 1, marca: tenho.has(x.id) ? '' : 'falta-te' })), filtro);
  };
  const grelhasDoAmigo = () => {
    const paraTrocar = doAmigo((x) => x.troc > 0), resto = doAmigo((x) => !x.troc);
    return `<h2 class="centro">Para trocar (${paraTrocar.length})</h2>${grelha(previa, paraTrocar, ({ item }) => `data-a="amigoPedirItem" data-id="${item.id}"`, 'Não há nada para trocar com estes filtros.')}
      ${resto.length ? `<h2 class="centro">Resto da coleção (${resto.length})</h2>${grelha(previa, resto, () => 'disabled', '')}` : ''}`;
  };
  function ecraAmigo() {
    if (!amigo || !conta()) return ir('hub');
    const a = amigo, titulo = nomeTitulo(a.eq ?? {});
    const montra = (a.favoritos ?? []).filter((id) => ITEM[id]);
    ecra(null, 'hub', `${cabecalho(esc(a.nome ?? 'Amigo'))}
      ${a.eq ? `<span class="retrato moldura ${a.eq.moldura ?? ''}"><img src="${figura(a.avatar, a.eq)}" alt=""></span>` : ''}
      ${titulo ? `<p class="centro titulo">${titulo}</p>` : ''}
      <p class="centro">${sinal(a)}${visto(a)}${a.nivel ? ` · Nível ${a.nivel}` : ''}</p>
      ${a.aCarregar ? '<p class="centro">A carregar…</p>' : `${botao('amigoTroca', '⇄ Propor uma troca', 'claro')}
        ${a.itens === null ? `<p class="centro nota">🔒 ${esc(a.nome)} tem o inventário privado. Ainda podes propor uma troca.</p>`
    : `${montra.length ? `<h2 class="centro">Montra</h2><div class="casas">${montra.map((id) => casa(previa, { item: ITEM[id] }, 'disabled')).join('')}</div>` : ''}
          <p class="centro nota">${a.itens.length} de ${ITENS.length} itens · toca num item para o pedir em troca</p>${barra(filtro)}<div id="grelha">${grelhasDoAmigo()}</div>`}
        <button class="ligacao" data-a="amigoTirar" data-v="${a.codigo}" data-n="${esc(a.nome)}">Deixar de ser amigo</button>
        <button class="ligacao" data-a="denunciar" data-v="${a.codigo}" data-n="${esc(a.nome)}">🚩 Denunciar ou bloquear</button>`}`);
    ligarBarra(filtro, () => { $('#grelha').innerHTML = grelhasDoAmigo(); });
  }

  // privacidade e notificações
  const interruptor = (ligado, acao, chave, titulo, texto) => `<button class="linha-chave ${ligado ? 'on' : ''}" role="switch" aria-checked="${ligado}" data-a="${acao}" data-v="${chave}"><span><b>${titulo}</b><small>${texto}</small></span><i></i></button>`;
  function ecraDefinicoes() {
    const c = conta();
    if (!c) return ir('hub');
    const p = c.priv ?? {}, s = (k, t, x) => interruptor(p[k], 'privMudar', k, t, x);
    const aparelho = {
      ligado: `${interruptor(true, 'pushDesligar', '', 'Notificações neste telemóvel', 'Ligadas')}${botao('pushTestar', 'Enviar uma de teste', 'fantasma')}`,
      desligado: interruptor(false, 'pushLigar', '', 'Notificações neste telemóvel', 'Desligadas. Toca para ligar.'),
      bloqueado: '<p class="nota centro">As notificações estão bloqueadas. Abre as definições do telemóvel (ou do site no navegador) e autoriza-as.</p>',
      ios: '<p class="nota centro">No iPhone, primeiro adiciona a Jogatana ao ecrã principal (Partilhar → «Adicionar ao ecrã principal») e abre-a por lá.</p>',
      sem: '<p class="nota centro">Este navegador não dá para receber notificações.</p>',
    }[estadoPush] ?? '<p class="centro">A ver…</p>';
    ecra(null, 'hub', `${cabecalho('Privacidade')}
      <h2>Quem vê o quê</h2><div class="opcoes-lista">
        ${s('inventario', 'Inventário visível', 'Os amigos veem os teus itens e a tua montra.')}
        ${s('online', 'Mostrar quando estou online', 'Os amigos veem se estás na aplicação.')}
        ${s('soAmigos', 'Trocas só de amigos', 'Quem só tem o teu código não te pode propor trocas.')}
        ${s('pedidos', 'Aceitar pedidos de amizade', 'Desligado, ninguém te pode pedir.')}</div>
      <h2>Notificações</h2><div class="opcoes-lista">${aparelho}
        ${s('n_convites', 'Convites para jogar', 'Quando um amigo te chama para uma sala.')}
        ${s('n_amigos', 'Amigos', 'Pedidos de amizade e amigos novos.')}
        ${s('n_trocas', 'Trocas e mercado', 'Propostas, trocas feitas e vendas.')}
        ${s('n_avisos', 'Avisos e ofertas da Jogatana', 'Novidades e prendas enviadas pela equipa.')}</div>
      <h2>Pessoas bloqueadas</h2><div id="bloqueados"><p class="centro nota">A ver…</p></div>`);
    pintarBloqueados();
  }
  let bloqueados = null;
  function mostrarBloqueados() {
    const el = $('#bloqueados');
    if (el && bloqueados) el.innerHTML = bloqueados.length ? `<ul class="amigos">${bloqueados.map((p) => `<li><b>${esc(p.nome)}</b><span><button class="mini" data-a="desbloquear" data-v="${p.codigo}">Desbloquear</button></span></li>`).join('')}</ul>` : '<p class="centro nota">Não bloqueaste ninguém.</p>';
  }
  async function pintarBloqueados() {
    mostrarBloqueados();
    const r = await api('bloqueados');
    if (r.bloqueados) { bloqueados = r.bloqueados; mostrarBloqueados(); }
  }
  const redesenharDefinicoes = () => { if (E.ecra === 'definicoes') { const y = scrollY; ecraDefinicoes(); scrollTo(0, y); } };
  async function mudarPush(fazer) {
    const erro = await fazer(api);
    if (erro) aviso(erro);
    await verPush();
    redesenharDefinicoes();
    if (E.ecra === 'amigos') desenhar();
  }

  // aviso na página principal quando um amigo nos chama
  const faixa = () => convites().map((c) => `<div class="chamada"><span>🎮 <b>${esc(c.nome)}</b> convida-te para a sala <b>${c.sala}</b></span><button class="mini ouro" data-a="chamadaEntrar" data-v="${c.sala}" data-de="${c.de}">Entrar</button><button class="mini" data-a="chamadaFechar" data-de="${c.de}" aria-label="Recusar">✕</button></div>`).join('');

  const fechar = async (de) => { if (dados) dados.convites = convites().filter((c) => c.de !== de); await api('convitefechar', { de }); };

  async function partilharLigacao() {
    const codigo = dados?.codigo ?? conta()?.codigo;
    const url = codigo ? ligacaoDe(codigo) : `${location.origin}/`;
    try {
      if (navigator.share) await navigator.share({ title: 'Jogatana', text: t('Anda jogar comigo na Jogatana! Jogos para jogar com amigos, no telemóvel:'), url });
      else { await navigator.clipboard.writeText(url); aviso('Ligação copiada.'); }
    } catch (e) { if (e.name !== 'AbortError') aviso(url); }
  }

  const ACOES = {
    amigos: () => { ir('amigos'); carregar(); verPush().then(() => { if (E.ecra === 'amigos') desenhar(); }); },
    amigoVer: (d) => ver(d.v),
    amigoTroca: () => trocar({ para: amigo.codigo, nome: amigo.nome, deles: amigo.itens, volta: 'amigo' }),
    amigoPedirItem: (d) => trocar({ para: amigo.codigo, nome: amigo.nome, deles: amigo.itens, quero: [d.id], volta: 'amigo' }),
    definicoes: () => { ir('definicoes'); verPush().then(redesenharDefinicoes); },
    privMudar: async (d) => { if (receber(await api('definicoes', { priv: { [d.v]: !conta().priv?.[d.v] } }))) redesenharDefinicoes(); },
    pushLigar: () => mudarPush(push.ligar),
    denunciar: (d) => moderar({ nome: d.n, aviso, denunciar: (motivo) => api('denunciar', { codigo: d.v, motivo }),
      bloquear: async () => { const r = await api('bloquear', { codigo: d.v }); if (!r.erro) { if (E.ecra === 'amigo') { amigo = null; ir('amigos'); } else carregar(); } return r; } }),
    desbloquear: async (d) => { const r = await api('desbloquear', { codigo: d.v }); if (r.bloqueados) { bloqueados = r.bloqueados; mostrarBloqueados(); } },
    pushDesligar: () => mudarPush(push.desligar),
    pushTestar: async () => { const r = await api('pushtestar'); aviso(r.erro ?? 'Enviada. Deve aparecer daqui a uns segundos.'); },
    amigoPartilhar: partilharLigacao,
    amigoAdicionar: async () => { const v = $('#codigoAmigo').value.trim(); if (!/^[0-9a-f]{8}$/i.test(v)) return aviso('O código tem 8 letras e números.'); if (receber(await api('amigopedir', { codigo: v }))) desenhar(); },
    amigoAceitar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: true }))) desenhar(); },
    amigoRecusar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: false }))) desenhar(); },
    amigoTirar: async (d) => { if (await confirmar(`Deixar de ser amigo de ${d.n}?`) && receber(await api('amigoremover', { codigo: d.v }))) { amigo = null; ir('amigos'); } },
    amigoConvidar: async (d) => { if (receber(await api('convitesala', { codigo: d.v, sala: folhaSala }))) { convidados.add(folhaSala + d.v); folhaConvidar(folhaSala); } },
    chamadaEntrar: (d) => { fechar(d.de); entrarNaSala(d.v); },
    chamadaFechar: async (d) => { await fechar(d.de); aoMudar(); },
  };

  return {
    ECRAS: { amigos: desenhar, amigo: ecraAmigo, definicoes: ecraDefinicoes }, ACOES, faixa,
    desligarAparelho: () => push.desligar(api).catch(() => {}),
    convidarPara: (sala) => { folhaConvidar(sala); carregar(); },
    esquecer: () => { dados = null; amigo = null; renovado = false; convidados = new Set(); },
    // chegou por uma ligação de alguém e já tem conta
    async chegou(codigo) {
      const r = await api('amigoligacao', { codigo });
      if (!r.erro) aviso(r.amigos ? `Tu e ${r.nome} já são amigos!` : `Pedido de amizade enviado a ${r.nome}.`);
      else aviso(r.erro);
    },
  };
}
