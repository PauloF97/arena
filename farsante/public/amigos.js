// Amigos: ecrã, convites para salas e a ligação para trazer gente nova.
import { moderar } from './lojas.js';
import { figura, previa } from './loja.js';
import { ITEM, ITENS } from './catalogo.js';
import { filtroNovo, filtrar, grelha, barra, ligarBarra, casa } from './inventario.js';
import * as push from './notificacoes.js';
import { esbater } from './movimento.js';

const ligacaoDe = (codigo) => `${location.origin}/?amigo=${codigo}`;

export function criarAmigos({ E, $, ecra, ir, esc, botao, aviso, confirmar, api, conta, definir, cabecalho, aoMudar, entrarNaSala, trocar, nomeTitulo, jogoAtual, ocupado, capaDe, redesenharSala }) {
  let dados = null, convidados = new Set(), amigo = null, estadoPush = null, renovado = false;
  const filtro = filtroNovo();
  const boneco = (p) => `<span class="moldura ${p.eq?.moldura ?? ''}"><img src="${figura(p.avatar, p.eq)}" alt=""></span>`;
  const convites = () => dados?.convites ?? [];
  const NOMES = { farsante: 'Farsante', nunca: 'Eu Nunca', provavel: 'Quem É Mais Provável', testa: 'Na Testa', numero: 'Adivinha o Número', stop: 'Stop', noite: 'Noite de Jogos', carrinha: 'Carrinha Cheia' };
  const visto = (p) => (p.jogo ? `<span>a jogar</span> <strong class="a-jogar-jogo">${NOMES[p.jogo]}</strong>` : p.online ? 'online' : p.ha === null || p.ha === undefined ? 'offline' : p.ha < 60 ? `visto há ${p.ha} min` : p.ha < 1440 ? `visto há ${Math.floor(p.ha / 60)} h` : `visto há ${Math.floor(p.ha / 1440)} dias`);
  const sinal = (p) => `<i class="bola ${p.online ? 'on' : ''}"></i>`;

  // sinal de «estou aqui»: diz em que jogo estou e pergunta o que há de novo.
  // Quem tem amigos ou pedidos pergunta de 10 em 10 segundos; os outros de minuto a minuto.
  let ultimoSinal = 0, ultimoJogo = null, assinatura = '', temGente = false;
  async function presente(ja) {
    const c = conta();
    if (!c || document.visibilityState !== 'visible') return;
    const jogo = jogoAtual(), agora = Date.now();
    temGente ||= !!(c.nAmigos || c.nPedidos || c.nConvites);
    if (!ja && jogo === ultimoJogo && agora - ultimoSinal < (temGente || jogo ? 9000 : 59_000)) return;
    ultimoSinal = agora; ultimoJogo = jogo;
    const r = await api('presente', { jogo });
    if (r.erro) return;
    temGente = !!(r.amigos || r.pedidos);
    const nova = JSON.stringify([r.convites, r.amigos, r.pedidos]);
    if (r.recusas || (nova !== assinatura && (r.convites.length || assinatura))) await carregar();
    assinatura = nova;
  }
  setInterval(() => { presente(); mostrarConvite(); verSala(); }, 2000);
  setTimeout(() => presente(true), 1500);
  document.addEventListener('visibilitychange', () => presente(true));

  // o convite aparece por cima de qualquer ecrã, menos a meio de uma ronda (espera que acabe)
  const popup = document.createElement('div');
  popup.id = 'convite-pop';
  popup.hidden = true;
  document.body.append(popup);
  function mostrarConvite() {
    const c = !ocupado() && conta() ? convites().find((x) => x.sala !== E.sala?.codigo) : null;
    const chave = c ? `${c.de}${c.sala}${c.jogo}` : '';
    if (popup.dataset.chave === chave) return;
    popup.dataset.chave = chave;
    popup.hidden = !c;
    popup.innerHTML = !c ? '' : `<div role="alertdialog" aria-label="Convite">${capaDe(c.jogo) ? `<img src="${esc(capaDe(c.jogo))}" alt="">` : ''}
      <h2><b>${esc(c.nome)}</b> <span>convidou-te</span></h2><p><span>para jogar</span> <b>${NOMES[c.jogo] ?? 'Jogatana'}</b></p>
      <button class="sim" data-a="chamadaEntrar" data-v="${c.sala}" data-de="${c.de}">✓ Aceitar</button>
      <button class="nao" data-a="chamadaFechar" data-de="${c.de}">✕ Recusar</button></div>`;
  }

  // quem recusou: aviso no cimo e o botão fica «Recusou» nessa sala
  const recusados = new Set();
  function avisarRecusas(lista) {
    for (const x of lista) {
      recusados.add(x.sala + x.de); convidados.delete(x.sala + x.de);
      const el = document.createElement('div');
      el.className = 'aviso-recusa';
      el.innerHTML = `😕 <b>${esc(x.nome)}</b> <span>recusou o teu convite</span>`;
      document.body.append(el);
      setTimeout(() => el.remove(), 5000);
    }
  }

  // na sala de espera: o que cada jogador é para mim
  let naSala = { sala: null, quem: '', lista: [], quando: 0, aPedir: false };
  const quemEsta = () => E.sala.jogadores.map((j) => j.nome).join('|');
  async function verSala() {
    if (E.ecra !== 'sala' || E.sala?.fase !== 'sala' || !conta() || naSala.aPedir || document.visibilityState !== 'visible') return;
    const sala = E.sala.codigo, quem = quemEsta(), igual = naSala.sala === sala && naSala.quem === quem;
    if (igual && Date.now() - naSala.quando < 10_000) return;
    naSala.aPedir = true;
    const r = await api('salaamigos', { sala });
    naSala = { sala, quem, lista: r.jogadores ?? [], quando: Date.now(), aPedir: false };
    if (!r.erro && E.sala?.codigo === sala) redesenharSala();
  }
  function amigoNaSala(i, nome) {
    const x = naSala.sala === E.sala?.codigo ? naSala.lista[i] : null;
    return x?.nome === nome ? x.estado : null;
  }
  const verPush = async () => {
    estadoPush = await push.estado().catch(() => 'sem');
    if (estadoPush === 'ligado' && !renovado && conta()) { renovado = true; push.renovar(api); }
  };
  setTimeout(verPush, 2500);

  // pergunta por notificações a quem tem conta e ainda não as ligou; «Agora não» cala-se uma semana.
  // Só na página principal, sem jogo nem outra janela à frente.
  const VISTO = 'jogatana.avisos';
  const vistoHaPouco = () => { try { return Date.now() - Number(localStorage.getItem(VISTO) || 0) < 7 * 86400_000; } catch { return true; } };
  let quieto = 0;
  const pergunta = setInterval(async () => {
    if (vistoHaPouco()) return clearInterval(pergunta);
    if (document.hidden || !conta() || E.ecra !== 'hub' || E.noJogo || $('#folha').innerHTML || $('#dialogo').innerHTML) { quieto = 0; return; }
    if (++quieto !== 4) return;
    await verPush();
    if (estadoPush !== 'desligado') return; // ligadas, bloqueadas ou sem dar para ligar
    if (E.ecra !== 'hub' || E.noJogo || $('#folha').innerHTML || $('#dialogo').innerHTML) { quieto = 0; return; }
    try { localStorage.setItem(VISTO, String(Date.now())); } catch { return; }
    clearInterval(pergunta);
    $('#folha').innerHTML = `<div class="veu" data-a="pushDepois"></div><div class="folha instalar avisos"><div class="sino">🔔</div><h2>Ativa as notificações</h2>
      <p>Para saberes quando um amigo te convida para jogar, te pede amizade ou quer trocar contigo.</p>
      <button class="btn claro" data-a="pushPedir">Ativar notificações</button><button class="btn fantasma" data-a="pushDepois">Agora não</button></div>`;
    document.body.classList.add('preso');
  }, 1000);
  const fecharPergunta = () => { esbater($('#folha')); document.body.classList.remove('preso'); };

  function receber(r) {
    if (r.erro) { aviso(r.erro); return false; }
    if (r.conta) definir(r.conta);
    if (r.amigos) { dados = r; temGente ||= !!(r.amigos.length || r.pedidos.length); avisarRecusas(r.recusas ?? []); }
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
    mostrarConvite();
  }
  setTimeout(() => { if (conta()?.nConvites || conta()?.nPedidos) carregar(); }, 800);

  let procura = '', achados = null;
  function desenhar() {
    const c = conta();
    if (!c) return ir('hub');
    const linha = (p, botoes) => `<li>${boneco(p)}<b>${esc(p.nome)}</b><span>${botoes}</span></li>`;
    const amigoLinha = (p) => `<li class="ver"><button data-a="amigoVer" data-v="${p.codigo}">${boneco(p)}<b>${esc(p.nome)}<small>${sinal(p)}${visto(p)}</small></b><em>›</em></button></li>`;
    const ligados = dados?.amigos.filter((p) => p.online).length ?? 0;
    const achadoLinha = (p) => `<li>${boneco(p)}<b>${esc(p.nome)}<small>Nível ${p.nivel}</small></b><span>${{
      amigo: '<button class="mini" disabled>✓ Amigo</button>',
      pedido: '<button class="mini" disabled>Pedido enviado</button>',
      recebido: `<button class="mini ouro" data-a="achadoPedir" data-v="${p.n}">Aceitar amigo</button>`,
      pode: `<button class="mini ouro" data-a="achadoPedir" data-v="${p.n}">+ Amigo</button>`,
    }[p.estado]}<button class="mini" data-a="achadoDenunciar" data-v="${p.n}" data-n="${esc(p.nome)}" aria-label="Denunciar ou bloquear">⚑</button></span></li>`;
    const y = scrollY;
    ecra(null, 'hub', `${cabecalho('Amigos')}
      ${estadoPush === 'desligado' ? `<div class="painel trazer"><b>🔔 Notificações</b><p>Sabe logo quando um amigo te chama para jogar ou te propõe uma troca.</p>${botao('pushLigar', 'Ligar notificações', 'claro')}</div>` : ''}
      <div class="painel trazer"><b>🎁 Traz um amigo</b><p>Quando ele criar conta pela tua ligação e jogar a primeira vez, ganhas uma <b>caixa de prata</b> e ele uma de bronze. Ficam logo amigos.</p>
        ${botao('amigoPartilhar', 'Partilhar a minha ligação', 'ouro')}<small>O teu código: <b>${esc(dados?.codigo ?? c.codigo)}</b>${dados?.trazidos ? ` · já trouxeste ${dados.trazidos}` : ''}</small></div>
      <div class="linha procurar"><input class="campo" id="codigoAmigo" maxlength="14" autocomplete="off" enterkeyhint="search" placeholder="Nome ou código do amigo" aria-label="Nome ou código do amigo" value="${esc(procura)}"><button class="mini claro" data-a="amigoAdicionar">🔍 Procurar</button></div>
      ${achados === null ? '' : achados.length ? `<ul class="amigos achados">${achados.map(achadoLinha).join('')}</ul>` : '<p class="centro nota">Não encontrei ninguém. Podes partilhar a tua ligação.</p>'}
      ${dados?.pedidos.length ? `<h2>Pedidos</h2><ul class="amigos">${dados.pedidos.map((p) => linha(p, `<button class="mini ouro" data-a="amigoAceitar" data-v="${p.codigo}">Aceitar</button><button class="mini" data-a="amigoRecusar" data-v="${p.codigo}">Não</button><button class="mini" data-a="denunciar" data-v="${p.codigo}" data-n="${esc(p.nome)}" aria-label="Denunciar ${esc(p.nome)}">🚩</button>`)).join('')}</ul>` : ''}
      <h2>Os teus amigos${dados?.amigos.length ? ` <small>(${ligados} online)</small>` : ''}</h2>
      ${!dados ? '<p class="centro">A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map(amigoLinha).join('')}</ul>` : '<p class="centro nota">Ainda não tens amigos aqui. Partilha a tua ligação ou pede o código a alguém.</p>'}
      <p class="centro nota">Para os convidares, cria uma sala (em qualquer jogo) e toca em «Convidar um amigo».</p>
      ${botao('definicoes', '⚙️ Privacidade e notificações', 'fantasma')}`);
    scrollTo(0, y);
    const campo = $('#codigoAmigo');
    if (campo) {
      campo.oninput = () => { procura = campo.value; };
      campo.onkeydown = (e) => { if (e.key === 'Enter') ACOES.amigoAdicionar(); };
    }
  }

  let folhaSala = null;
  function folhaConvidar(sala) {
    folhaSala = sala;
    document.body.classList.add('preso');
    $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha regras convidar"><h2>Convidar um amigo</h2>
      ${!dados ? '<p>A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map((p) => `<li>${boneco(p)}<b>${esc(p.nome)}<small>${sinal(p)}${visto(p)}</small></b><span><button class="mini ${recusados.has(sala + p.codigo) ? 'recusou' : convidados.has(sala + p.codigo) ? '' : 'ouro'}" data-a="amigoConvidar" data-v="${p.codigo}" ${convidados.has(sala + p.codigo) ? 'disabled' : ''}>${recusados.has(sala + p.codigo) ? 'Recusou ✕' : convidados.has(sala + p.codigo) ? 'Enviado ✓' : 'Convidar'}</button></span></li>`).join('')}</ul><p>A pessoa recebe o convite esteja onde estiver. Vale 15 minutos.</p>` : '<p>Ainda não tens amigos. Adiciona-os no teu perfil, em «Amigos», ou partilha o código da sala.</p>'}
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
        ${s('jogo', 'Mostrar o que estou a jogar', 'Os amigos veem o jogo em que estás.')}
        ${s('pedidos', 'Aceitar pedidos de amizade', 'Desligado, ninguém te pode pedir.')}
        ${s('pesquisa', 'Aparecer na pesquisa', 'Qualquer jogador te pode encontrar pelo nome.')}</div>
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

  const tirar = (de) => { if (dados) dados.convites = convites().filter((c) => c.de !== de); mostrarConvite(); };
  const fechar = async (de) => { tirar(de); await api('convitefechar', { de }); };

  async function partilharLigacao() {
    const codigo = dados?.codigo ?? conta()?.codigo;
    const url = codigo ? ligacaoDe(codigo) : `${location.origin}/`;
    try {
      if (navigator.share) await navigator.share({ title: 'Jogatana', text: t('Anda jogar comigo na Jogatana! Jogos para jogar com amigos, no telemóvel:'), url });
      else { await navigator.clipboard.writeText(url); aviso('Ligação copiada.'); }
    } catch (e) { if (e.name !== 'AbortError') aviso(url); }
  }

  const ACOES = {
    amigos: () => { procura = ''; achados = null; ir('amigos'); carregar(); verPush().then(() => { if (E.ecra === 'amigos') desenhar(); }); },
    amigoVer: (d) => ver(d.v),
    amigoTroca: () => trocar({ para: amigo.codigo, nome: amigo.nome, deles: amigo.itens, volta: 'amigo' }),
    amigoPedirItem: (d) => trocar({ para: amigo.codigo, nome: amigo.nome, deles: amigo.itens, quero: [d.id], volta: 'amigo' }),
    definicoes: () => { ir('definicoes'); verPush().then(redesenharDefinicoes); },
    privMudar: async (d) => { if (receber(await api('definicoes', { priv: { [d.v]: !conta().priv?.[d.v] } }))) redesenharDefinicoes(); },
    pushLigar: () => mudarPush(push.ligar),
    pushDepois: fecharPergunta,
    pushPedir: () => { fecharPergunta(); return mudarPush(push.ligar); },
    denunciar: (d) => moderar({ nome: d.n, aviso, denunciar: (motivo) => api('denunciar', { codigo: d.v, motivo }),
      bloquear: async () => { const r = await api('bloquear', { codigo: d.v }); if (!r.erro) { if (E.ecra === 'amigo') { amigo = null; ir('amigos'); } else carregar(); } return r; } }),
    desbloquear: async (d) => { const r = await api('desbloquear', { codigo: d.v }); if (r.bloqueados) { bloqueados = r.bloqueados; mostrarBloqueados(); } },
    pushDesligar: () => mudarPush(push.desligar),
    pushTestar: async () => { const r = await api('pushtestar'); aviso(r.erro ?? 'Enviada. Deve aparecer daqui a uns segundos.'); },
    amigoPartilhar: partilharLigacao,
    // 8 letras e números é um código; o resto é um nome
    amigoAdicionar: async () => {
      const v = $('#codigoAmigo').value.trim();
      procura = v;
      if (/^[0-9a-f]{8}$/i.test(v)) { if (receber(await api('amigopedir', { codigo: v }))) { procura = ''; achados = null; desenhar(); } return; }
      if (v.length < 3) return aviso('Escreve pelo menos 3 letras.');
      const r = await api('amigoprocurar', { nome: v });
      if (r.erro) return aviso(r.erro);
      achados = r.achados; $('#codigoAmigo')?.blur(); desenhar();
    },
    achadoPedir: async (d) => { const r = await api('amigoachado', { n: Number(d.v) }); if (r.achados) achados = r.achados; if (receber(r)) desenhar(); },
    achadoDenunciar: (d) => moderar({ nome: d.n, aviso, denunciar: (motivo) => api('amigoachado', { n: Number(d.v), acao: 'denunciar', motivo }),
      bloquear: async () => { const r = await api('amigoachado', { n: Number(d.v), acao: 'bloquear' }); if (r.achados) { achados = r.achados; if (receber(r)) desenhar(); } return r; } }),
    amigoAceitar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: true }))) desenhar(); },
    amigoRecusar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: false }))) desenhar(); },
    amigoTirar: async (d) => { if (await confirmar(`Deixar de ser amigo de ${d.n}?`) && receber(await api('amigoremover', { codigo: d.v }))) { amigo = null; ir('amigos'); } },
    amigoConvidar: async (d) => { if (receber(await api('convitesala', { codigo: d.v, sala: folhaSala }))) { recusados.delete(folhaSala + d.v); convidados.add(folhaSala + d.v); folhaConvidar(folhaSala); } },
    chamadaEntrar: (d) => { fechar(d.de); entrarNaSala(d.v); },
    chamadaFechar: async (d) => { tirar(d.de); aoMudar(); await api('conviterecusar', { de: d.de }); },
    salaAmigo: async (d) => {
      const sala = E.sala.codigo, r = await api('amigosala', { sala, n: Number(d.i) });
      if (r.erro) return aviso(r.erro);
      aviso(r.aviso);
      naSala = { sala, quem: quemEsta(), lista: r.jogadores, quando: Date.now(), aPedir: false };
      redesenharSala();
      temGente = true;
    },
  };

  return {
    ECRAS: { amigos: desenhar, amigo: ecraAmigo, definicoes: ecraDefinicoes }, ACOES, faixa, amigoNaSala,
    desligarAparelho: () => push.desligar(api).catch(() => {}),
    convidarPara: (sala) => { folhaConvidar(sala); carregar(); },
    esquecer: () => { naSala = { sala: null, quem: '', lista: [], quando: 0, aPedir: false }; assinatura = ''; temGente = false; recusados.clear(); popup.hidden = true; popup.dataset.chave = ''; dados = null; amigo = null; renovado = false; convidados = new Set(); },
    // chegou por uma ligação de alguém e já tem conta
    async chegou(codigo) {
      const r = await api('amigoligacao', { codigo });
      if (!r.erro) aviso(r.amigos ? `Tu e ${r.nome} já são amigos!` : `Pedido de amizade enviado a ${r.nome}.`);
      else aviso(r.erro);
    },
  };
}
