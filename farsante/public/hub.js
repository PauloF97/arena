import { semSom, mudarSom } from './sons.js';
import { privacidade as textoPrivacidade, termos as textoTermos } from './legal.js';
import { NA_LOJA } from './lojas.js';
import { API, CABECALHOS } from './config.js';
// Página principal com os jogos, conta, perfil e navegação.
// Para acrescentar um jogo: junta uma entrada a JOGOS e trata o seu id em abrirJogo (app.js).
import { IMG, desenhoBaralho } from './images.js';
import { aplicarProprios } from './proprios.js';
import { CATEGORIAS } from './words.js';
import { LINGUAS, lingua, mudarLingua } from './i18n.js';
import { criarLoja, figura, nomeTitulo } from './loja.js';
import { PACKS } from './catalogo.js';
import { criarAmigos } from './amigos.js';
import { criarMensagensJogador } from './mensagens.js';
import { criarEstado, emObras, janelaObras } from './estado.js';
import { BARALHOS } from './testa-palavras.js';
import { CARTAS } from './grupo-cartas.js';

export const JOGOS = [
  { id: 'farsante', nome: 'Farsante', lema: 'Descobre o impostor', capa: IMG.jogos.farsante, etiquetas: ['3 a 20 jogadores', '3 modos'] },
  { id: 'testa', nome: 'Na Testa', lema: 'Adivinha a palavra que só os outros veem', capa: IMG.jogos.testa, etiquetas: ['2 ou mais', 'mímica e pistas'] },
  { id: 'nunca', nome: 'Eu Nunca', lema: 'Confessa… ou perde uma vida', capa: IMG.jogos.nunca, etiquetas: ['2 a 20', 'confissões'] },
  { id: 'provavel', nome: 'Quem É Mais Provável', lema: 'O grupo vota e ninguém escapa', capa: IMG.jogos.provavel, etiquetas: ['3 a 20', 'votação'] },
  { id: 'numero', nome: 'Adivinha o Número', lema: 'Pergunta e descobre o teu número', capa: IMG.jogos.numero, etiquetas: ['2 jogadores', 'duelo'] },
  { id: 'stop', nome: 'Stop', lema: 'Uma letra e muitas palavras, contra o relógio', capa: IMG.jogos.stop, etiquetas: ['2 a 20', 'um telemóvel cada'] },
];

const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem('jogatana.' + k) : localStorage.setItem('jogatana.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };

// «Entrar» numa sala é «Join»; na conta é «Sign in»
const INICIAR_SESSAO = () => ({ en: 'Sign in', es: 'Iniciar sesión' }[lingua] ?? 'Entrar');

export function criarHub({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, abrirJogo, retomar, entrarPorConvite, aceitarConvite, jogoAtual, ocupado, capaDe, redesenharSala, juntar }) {
  let vendedor = null; // quem vende, para as condições e a privacidade
  const quemVende = () => [vendedor?.nome, vendedor?.contacto].filter(Boolean).join(' · ');
  async function lerVendedor(nomeEcra) {
    if (vendedor) return;
    const r = await api('loja');
    if (r.vendedor) { vendedor = r.vendedor; if (E.ecra === nomeEcra) ECRAS[nomeEcra](); }
  }
  // numa língua que não o português, as imagens dessa língua passam à frente
  const localizar = (c) => (lingua === 'pt' || !c.capas ? c : { ...c, capas: { ...c.capas, ...Object.fromEntries(Object.entries(c.capas).filter(([k]) => k.endsWith(`@${lingua}`)).map(([k, v]) => [k.split('@')[0], v])) } });
  let cfg = localizar(ler('cfg') ?? { v: 0, jogos: {}, packs: {}, baralhos: [], escondidos: [], categorias: [], aviso: '' });
  let painel = null;
  const aplicarPacks = () => { PACKS.forEach((p) => Object.assign(p, cfg.packs?.[p.id])); aplicarProprios(cfg); };
  aplicarPacks();
  let pedido = null;   // email para o qual se pediu o código
  let sessao = ler('sessao'), conta = ler('conta'), premium = ler('premium') ?? [], baralhos = ler('baralhos') ?? [], trancados = ler('trancados') ?? [], instalar = null, aba = 'criar', destino = null;
  // dentro da aplicação não se reaproveita o que o navegador guardou (podia ter conteúdo para adultos)
  if (NA_LOJA && !ler('chave')?.startsWith('true|')) { premium = []; baralhos = []; }
  if (conta && !conta.caixas) conta = null;   // guardada por uma versão antiga: volta a carregar

  async function api(op, corpo) {
    try {
      const r = await fetch(`${API}/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao, lingua, ...corpo }) });
      const resposta = await r.json();
      // conta por ativar a tentar usar algo que pede o email confirmado
      if (conta?.porAtivar && resposta.erro === 'Volta a entrar na tua conta.') { ir('ativar'); return { erro: 'Confirma o teu email para usares isto.' }; }
      return resposta;
    } catch { return { erro: 'Sem ligação à internet.' }; }
  }
  function definir(c, s = sessao) {
    conta = c; sessao = c ? s : null;
    guardar('conta', conta); guardar('sessao', sessao);
    if (!c) { loja?.esquecer(); amigos?.esquecer(); caixaCorreio?.esquecer(); premium = []; baralhos = []; trancados = []; guardar('trancados', null); guardar('premium', null); guardar('baralhos', null); guardar('chave', null); }
    else if (ler('chave') !== chaveDe(c)) carregarPalavras();
  }
  // o último número muda quando há jogos novos, para voltar a pedir os baralhos
  const chaveDe = (c) => `${NA_LOJA}|${c.email}|${c.cats.length}.${c.comMoedas?.cats.length ?? 0}.${c.comMoedas?.baralhos.length ?? 0}|${!!c.adulto}|${!!c.porAtivar}|${cfg.v}|${lingua}|9`;
  async function carregarPalavras() {
    const r = await api('palavras', { loja: NA_LOJA });
    if (r.categorias) { premium = r.categorias; baralhos = r.testa ?? []; trancados = r.trancados ?? []; guardar('trancados', trancados); guardar('premium', premium); guardar('baralhos', baralhos); guardar('chave', chaveDe(conta)); if (E.ecra === 'testa' || E.ecra === 'grupo') ir(E.ecra); }
  }
  let tipoSugestao = 'ideia';
  const HUB = ['hub', 'perfil', 'caixas', 'loja', 'produtos', 'mercado', 'trocas', 'mensagens'];
  // chegaram dados novos: redesenha sem saltos e sem piscar
  function refrescar() {
    if (!HUB.includes(E.ecra) || $('#folha').innerHTML) return;
    const y = scrollY;
    E.suave = true; ir(E.ecra); E.suave = false;
    scrollTo(0, y);
  }
  const modoCarrinha = () => cfg.carrinha ?? 'admin';
  const podeCarrinha = () => modoCarrinha() !== 'off' && (modoCarrinha() === 'todos' || !!conta?.admin || (modoCarrinha() === 'alguns' && !!conta && ler('carrinha-ok') === conta.codigo));
  // com «jogadores escolhidos», só o servidor sabe se esta conta está na lista
  async function verCarrinha() {
    if (modoCarrinha() !== 'alguns' || !conta || conta.admin) return;
    const r = await api('carrinha'), antes = ler('carrinha-ok');
    if (r.erro && !r.fechado) return;
    guardar('carrinha-ok', r.fechado ? null : conta.codigo);
    if (antes !== ler('carrinha-ok')) refrescar();
  }
  // quando um prazo acaba, o jogo volta sozinho à página
  let acordar = null;
  function vigiarObras() {
    clearTimeout(acordar);
    const prazos = Object.values(cfg.manut ?? {}).map((m) => m.ate).filter((a) => a > Date.now());
    if (prazos.length) acordar = setTimeout(() => refrescar(), Math.min(Math.min(...prazos) - Date.now() + 500, 2 ** 31 - 1));
  }
  async function lerConfig() {
    const r = await api('config');
    if (r.erro) return;
    estado.aplicar(r.manutencao);
    if (r.v === cfg.v) return;
    cfg = localizar(r); guardar('cfg', r); aplicarPacks();
    if (conta && ler('chave') !== chaveDe(conta)) carregarPalavras();
    refrescar();
    verCarrinha();
  }
  async function atualizar(semConfig) {
    if (semConfig !== true) lerConfig();
    if (!sessao) return;
    const r = await api('eu');
    if (r.erro) return;
    definir(r.conta);
    refrescar();
    verCarrinha();
    caixaCorreio.atualizar();
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if (E.ecra === 'hub') ir('hub'); });

  const cabecalho = (t, direita = '<span class="icb"></span>') => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1>${direita}</header>`;
  const moedas = () => `<span class="moedas">🪙 ${conta?.moedas ?? 0}</span>`;
  const NAV = [['hub', '🎮', 'Jogos'], ['caixas', '🎁', 'Caixas'], ['loja', '🛍️', 'Loja'], ['perfil', '🙂', 'Perfil']];
  const nav = (atual) => `<nav class="barra-nav">${NAV.map(([id, ic, n]) => {
    const marca = id === 'caixas' && conta && Object.values(conta.caixas).some(Boolean) ? '<u></u>' : id === 'perfil' && caixaCorreio?.porVer() ? '<i></i>' : '';
    return `<button class="${id === atual ? 'on' : ''}" data-a="nav" data-v="${id}"><span>${ic}${marca}</span>${n}</button>`;
  }).join('')}</nav>`;
  const instalada = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const loja = criarLoja({ E, fotoCaixa: (id) => cfg.capas?.[`caixa-${id}`], foto: (k) => cfg.capas?.[k], modoFisica: () => cfg.fisica ?? 'off', $, ecra, ir, aviso, confirmar, botao, api, conta: () => conta, definir, nav, cabecalho, moedas, trancados: () => trancados, podeCarrinha: () => podeCarrinha() });

  const amigos = criarAmigos({ E, $, ecra, ir, esc, botao, aviso, confirmar, api, cabecalho, definir, conta: () => (conta?.porAtivar ? null : conta),
    aoMudar: () => { if (E.ecra === 'hub') refrescar(); }, entrarNaSala: aceitarConvite, jogoAtual, ocupado, capaDe, redesenharSala, nomeTitulo, trocar: (t) => loja.abrirTroca(t) });

  const caixaCorreio = criarMensagensJogador({ E, ecra, ir, aviso, confirmar, api, cabecalho, definir, conta: () => (conta?.porAtivar ? null : conta), aoMudar: () => { if (E.ecra === 'hub' || E.ecra === 'perfil') refrescar(); } });
  const estado = criarEstado({ api, config: () => cfg, conta: () => conta, reler: () => { lerConfig(); caixaCorreio.atualizar(); } });

  const ECRAS = {
    ...caixaCorreio.ECRAS,
    ...loja.ECRAS,
    ...amigos.ECRAS,
    hub() {
      const grelha = cfg.disposicao !== 'lista';
      // a capa escolhida no painel já traz o nome e a frase: fica só a imagem, maior, e o botão
      // em manutenção: o cartão fica à vista; só o administrador entra
      const obras = (id) => emObras(cfg, id);
      const selo = (id) => (obras(id) ? '<em class="obras-selo">🛠️ <span>Em manutenção</span></em>' : '');
      const classe = (id) => (obras(id) ? `obras ${conta?.admin ? 'so-eu' : ''}` : '');
      const dizer = (id) => (obras(id) ? (conta?.admin ? 'Jogar (só tu)' : 'Volta em breve') : conta || grelha ? 'Jogar' : 'Criar conta e jogar');
      vigiarObras();
      const cartoes = JOGOS.filter((j) => cfg.jogos[j.id] !== false).map((j) => {
        const foto = cfg.capas?.[j.id];
        const texto = foto ? '' : `<b>${j.nome}</b><small>${j.lema}</small><span class="etiquetas">${j.etiquetas.map((t) => `<i>${t}</i>`).join('')}</span>`;
        return `<button class="jogo ${foto ? 'com-foto' : ''} ${classe(j.id)}" data-a="jogar" data-id="${j.id}"><span class="palco"><img src="${esc(foto ?? j.capa)}" alt="${j.nome}">${selo(j.id)}</span>${texto}<span class="jogar">${dizer(j.id)}</span></button>`;
      }).join('');
      // a Carrinha Cheia tem página própria e o administrador escolhe quem a vê
      const foto = cfg.capas?.carrinha;
      const carrinha = podeCarrinha() ? `<button class="jogo ${foto ? 'com-foto' : ''} ${classe('carrinha')}" data-a="jogar" data-id="carrinha"><span class="palco"><img src="${esc(foto ?? 'img/jogo-carrinha.webp')}" alt="Carrinha Cheia">${selo('carrinha')}</span>${foto ? '' : '<b>Carrinha Cheia</b><small>Esvazia o parque e relaxa</small><span class="etiquetas"><i>1 jogador</i><i>para descontrair</i></span>'}<span class="jogar">${dizer('carrinha')}</span></button>` : '';
      const hoje = new Date().toISOString().slice(0, 10);
      const prenda = conta && conta.prenda.dia !== hoje ? '<button class="prenda" data-a="prenda">🎁 <b>Prenda de hoje</b><span>Abrir</span></button>' : '';
      const ios = /iphone|ipad/i.test(navigator.userAgent);
      const dica = instalada() ? '' : instalar ? botao('instalar', 'Instalar no telemóvel', 'fantasma') : ios ? '<p class="centro nota">Para ficar em ecrã inteiro: Partilhar → "Adicionar ao ecrã principal".</p>' : '';
      const recado = cfg.aviso ? `<p class="recado">📣 ${esc(cfg.aviso)}</p>` : '';
      ecra(null, `hub ${conta ? 'com-nav' : ''}`, `<header class="topo hub-topo"><h1 class="logo"><img src="${IMG.logo}" width="720" height="274" alt="Jogatana"></h1>
          ${conta ? `<button class="eu" data-a="nav" data-v="perfil" aria-label="A minha conta"><span class="moldura ${conta.eq.moldura ?? ''}"><img src="${figura(conta.avatar, conta.eq)}" alt=""></span>🪙 ${conta.moedas}</button>` : `<button class="eu" data-a="entrarConta">${INICIAR_SESSAO()}</button>`}</header>
        <p class="lema">Jogos para jogar com amigos</p>${amigos.faixa()}${recado}${prenda}${cfg.jogos.noite === false ? '' : `<button class="noite-cartao ${cfg.capas?.noite ? 'com-foto' : ''} ${classe('noite')}" data-a="jogar" data-id="noite">${cfg.capas?.noite ? `<img src="${esc(cfg.capas.noite)}" alt="Noite de Jogos">${selo('noite')}` : `<span>🌙</span><div><b>Noite de Jogos</b><small>${obras('noite') ? '🛠️ Em manutenção' : 'Vários jogos, um campeão'}</small></div><i>${obras('noite') ? (conta?.admin ? 'Só tu' : 'Em breve') : 'Jogar'}</i>`}</button>`}<div class="jogos ${grelha ? 'grelha-jogos' : ''}">${cartoes}${carrinha}
        <div class="jogo breve"><b>Mais jogos a caminho</b><small>Em breve</small></div></div>
        <footer>${dica}<p class="centro nota saber">Como se joga: <a href="/jogos/farsante/">Farsante</a> · <a href="/jogos/na-testa/">Na Testa</a> · <a href="/jogos/eu-nunca/">Eu Nunca</a> · <a href="/jogos/quem-e-mais-provavel/">Mais Provável</a> · <a href="/jogos/adivinha-o-numero/">Adivinha o Número</a> · <a href="/jogos/stop/">Stop</a></p><button class="ligacao" data-a="privacidade">Privacidade e condições</button></footer>${conta ? nav('hub') : ''}`);
    },
    conta() {
      if (conta) return ECRAS.perfil();
      const novo = aba === 'criar';
      ecra(null, 'hub', `${cabecalho(novo ? 'Criar conta' : INICIAR_SESSAO())}
        <div class="abas"><button class="${novo ? 'on' : ''}" data-a="abaConta" data-v="criar">Criar conta</button><button class="${novo ? '' : 'on'}" data-a="abaConta" data-v="entrar">Já tenho conta</button></div>
        ${destino ? '<p class="centro">Para jogar precisas de uma conta. É grátis.</p>' : ''}
        <form class="lista" id="form">
          ${novo ? '<input class="campo" name="nome" maxlength="14" autocomplete="nickname" placeholder="Nome de jogador">' : ''}
          <input class="campo" name="email" type="email" maxlength="120" autocomplete="email" placeholder="Email">
          <input class="campo" name="pass" type="password" maxlength="72" autocomplete="${novo ? 'new-password' : 'current-password'}" placeholder="Palavra-passe${novo ? ' (8 ou mais)' : ''}">
          ${novo ? '<label class="data">Data de nascimento<input class="campo" name="nasc" type="date" min="1900-01-01" autocomplete="bday" required></label>' : ''}
          ${novo ? '<label class="aceito"><input type="checkbox" name="consentimento"><span>Tenho 13 anos ou mais e aceito as <button type="button" class="ligacao" data-a="termos">condições e regras</button> e a <button type="button" class="ligacao" data-a="privacidade">política de privacidade</button></span></label>' : ''}
          <button class="btn claro" type="submit">${novo ? 'Criar conta' : INICIAR_SESSAO()}</button>
        </form>
        ${novo ? '<p class="centro nota">Ganhas moedas e caixas a jogar, e uma prenda todos os dias.</p>' : '<button class="ligacao" data-a="esqueci">Esqueci-me da palavra-passe</button>'}`);
      $('#form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target, b = f.querySelector('[type=submit]');
        b.disabled = true; b.textContent = 'Um momento…';
        const r = await api(novo ? 'registar' : 'entrar', { nome: f.nome?.value, email: f.email.value, pass: f.pass.value, codigo: f.codigo?.value, consentimento: f.consentimento?.checked, nasc: f.nasc?.value, convite: ler('convidado') });
        b.disabled = false; b.textContent = novo ? 'Criar conta' : INICIAR_SESSAO();
        if (r.erro) return aviso(r.erro);
        // administrador: falta o código que foi para o email
        if (r.pedirCodigo) {
          f.codigo?.remove();
          b.insertAdjacentHTML('beforebegin', '<input class="campo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código do email">');
          f.codigo.focus();
          return aviso('Enviámos um código para o teu email.');
        }
        definir(r.conta, r.sessao);
        guardar('convidado', null);
        const d = destino; destino = null;
        if (d) retomar(d); else ir('hub');
      });
    },
    recuperar() {
      ecra(null, 'hub', `${cabecalho('Recuperar')}
        <p class="centro">${pedido ? `Se existir uma conta com <b>${esc(pedido)}</b>, enviámos um código de 6 números. Vê também o lixo do email.` : 'Escreve o email da tua conta e enviamos um código.'}</p>
        <form class="lista" id="form">${pedido
    ? '<input class="campo" name="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Código"><input class="campo" name="pass" type="password" maxlength="72" autocomplete="new-password" placeholder="Palavra-passe nova (8 ou mais)">'
    : '<input class="campo" name="email" type="email" maxlength="120" autocomplete="email" placeholder="Email">'}
          <button class="btn claro" type="submit">${pedido ? 'Mudar palavra-passe' : 'Enviar código'}</button></form>
        ${pedido ? '<button class="ligacao" data-a="esqueci">Pedir outro código</button>' : ''}`);
      $('#form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target, b = f.querySelector('[type=submit]');
        b.disabled = true;
        const email = pedido ?? f.email.value.trim();
        const r = await api(pedido ? 'redefinir' : 'recuperar', { email, codigo: f.codigo?.value, pass: f.pass?.value });
        b.disabled = false;
        if (r.erro) return aviso(r.erro);
        if (!pedido) { pedido = email; return ir('recuperar'); }
        pedido = null; definir(r.conta, r.sessao); aviso('Palavra-passe mudada.'); ir('hub');
      });
    },
    perfil() {
      if (!conta) return ECRAS.conta();
      const p = loja.resumoPerfil(conta);
      const azulejo = (a, ic, nome, sub = '', bolha = 0) => `<button data-a="${a}"><i>${ic}${bolha ? `<u>${bolha}</u>` : ''}</i><b>${nome}</b><small>${sub}</small></button>`;
      const linha = (a, ic, nome, v = '') => `<li><button data-a="${a}"><span>${ic}</span><b>${nome}</b><em>${v}</em><s>›</s></button></li>`;
      ecra(null, 'hub com-nav perfil-novo', `${cabecalho('Perfil', moedas())}
        <button class="cartao-eu" data-a="pPersonalizar"><span class="retrato moldura ${conta.eq.moldura ?? ''}"><img src="${figura(conta.avatar, conta.eq)}" alt=""></span>
          <span class="quem"><b>${esc(conta.nome)}</b>${nomeTitulo(conta.eq) ? `<em>${nomeTitulo(conta.eq)}</em>` : ''}${p.nivel}<small>Mudar boneco e nome ›</small></span></button>
        ${conta.porAtivar ? botao('pAtivar', '✉️ Confirmar o email', 'claro') : ''}
        ${conta.temData ? '' : '<label class="data">Data de nascimento (só se indica uma vez)<input class="campo" id="nasc" type="date" min="1900-01-01"></label><button class="btn fantasma" data-a="gravarData">Guardar data</button>'}
        <div class="azulejos">${azulejo('armario', '🎒', 'Inventário', p.itens)}${azulejo('amigos', '👥', 'Amigos', conta.nAmigos || '', conta.nPedidos)}${azulejo('mensagens', '📬', 'Mensagens', '', caixaCorreio.porVer())}</div>
        ${p.montra ? `<h2 class="centro">A minha montra</h2><div class="itens">${p.montra}</div>` : ''}
        <ul class="menu">${linha('pEstatisticas', '📊', 'Estatísticas')}${linha('pConquistas', '🏆', 'Conquistas', p.conquistas)}${linha('colecoes', '🧩', 'Coleções', p.colecoes)}${loja.verProdutos() ? linha('codigo', '🎟️', 'Tenho um código') : ''}${linha('amigoPartilhar', '📣', 'Partilhar a Jogatana')}${linha('pDefinicoes', '⚙️', 'Definições')}</ul>
        ${conta.admin ? botao('admin', 'Painel de administração', 'ouro') : ''}${nav('perfil')}`);
    },
    pPersonalizar() {
      ecra(null, 'hub', `${cabecalho('Personalizar')}
        <span class="retrato moldura ${conta.eq.moldura ?? ''}"><img src="${figura(conta.avatar, conta.eq)}" alt=""></span>
        <div class="escolha">${IMG.avatares.map((src, i) => `<button class="${!conta.eq.boneco && i === conta.avatar ? 'on' : ''}" data-a="boneco" data-v="${i}"><img src="${src}" alt=""></button>`).join('')}</div>
        <div class="pilula nome"><input id="nomePerfil" maxlength="14" value="${esc(conta.nome)}"><button class="ligacao" data-a="gravarNome">Guardar</button></div>
        <p class="centro nota">Molduras, títulos e outros bonecos escolhem-se no Inventário.</p>`);
    },
    pEstatisticas() { const p = loja.resumoPerfil(conta); ecra(null, 'hub', `${cabecalho('Estatísticas')}<div class="painel">${p.nivel}</div>${p.estatisticas}`); },
    pConquistas() { const p = loja.resumoPerfil(conta); ecra(null, 'hub', `${cabecalho(`Conquistas ${p.conquistas}`)}${p.listaConquistas}`); },
    pDefinicoes() {
      const linha = (a, ic, nome) => `<li><button data-a="${a}"><span>${ic}</span><b>${nome}</b><em></em><s>›</s></button></li>`;
      ecra(null, 'hub', `${cabecalho('Definições')}<ul class="menu">${linha('definicoes', '🔒', 'Privacidade e notificações')}${linha('somMudar', semSom() ? '🔇' : '🔊', semSom() ? 'Sons desligados' : 'Sons ligados')}${linha('sugerir', '💡', 'Enviar sugestão')}</ul>
        <p class="centro nota">🌍 Idioma · Language</p><div class="linha" translate="no">${Object.entries(LINGUAS).map(([id, nome]) => botao('mudarIdioma', nome, id === lingua ? 'ouro' : 'claro', `data-v="${id}"`)).join('')}</div>
        <p class="centro nota">${esc(conta.email)}</p>${botao('terminarSessao', 'Terminar sessão', 'fantasma')}<button class="ligacao" data-a="apagarConta">Apagar a minha conta</button>`);
    },
    sugestao() {
      ecra(null, 'hub', `${cabecalho('Enviar sugestão')}<p class="centro">Uma ideia para a Jogatana ou algo que não funciona? Escreve aqui.</p>
        <div class="abas">${[['ideia', '💡 Ideia'], ['problema', '🐞 Problema']].map(([v, n]) => `<button class="${tipoSugestao === v ? 'on' : ''}" data-a="tipoSugestao" data-v="${v}">${n}</button>`).join('')}</div>
        <textarea class="campo caixa-texto" id="sugestao" maxlength="600" rows="7" placeholder="${tipoSugestao === 'problema' ? 'O que aconteceu? Em que jogo?' : 'O que gostavas que houvesse?'}" aria-label="A tua sugestão"></textarea>
        <footer>${botao('enviarSugestao', 'Enviar', 'claro')}</footer>`);
    },
    apagar() {
      ecra(null, 'hub', `${cabecalho('Apagar conta')}<p class="centro">A conta, as moedas, os itens e as compras são apagados de vez. Escreve a tua palavra-passe para confirmar.</p>
        <input class="campo" id="passApagar" type="password" autocomplete="current-password" placeholder="Palavra-passe"><footer>${botao('confirmarApagar', 'Apagar de vez', 'claro')}</footer>`);
    },
    privacidade() {
      ecra(null, 'hub texto', `${cabecalho('Privacidade')}${textoPrivacidade(quemVende(), cfg.fisica === 'todos' && !NA_LOJA, lingua)}
        <button class="ligacao" data-a="termos">Condições e regras</button>`);
      lerVendedor('privacidade');
    },
    termos() {
      ecra(null, 'hub texto', `${cabecalho('Condições')}${textoTermos(quemVende(), NA_LOJA, cfg.fisica === 'todos' && !NA_LOJA, lingua)}`);
      lerVendedor('termos');
    },
  };

  // o painel só é descarregado pelo administrador (e o servidor confirma cada pedido)
  ECRAS.admin = () => {
    if (!conta?.admin) return ECRAS.hub();
    if (painel) return painel.desenhar();
    ecra(null, 'hub', `${cabecalho('Administração')}<p class="centro">A abrir…</p>`);
    import('./admin.js').then((m) => {
      painel = m.criarPainel({ $, ecra, ir, esc, aviso, confirmar, api, cabecalho, mudou: () => { cfg.v = -1; loja.recarregarProdutos(); lerConfig(); } });
      juntar(painel.ACOES);
      if (E.ecra === 'admin') painel.desenhar();
    }).catch(() => aviso('Sem ligação à internet.'));
  };

  // o que pede o email confirmado: estes ecrãs levam ao código; o resto joga-se logo
  let enviado = false;
  ECRAS.ativar = () => {
    if (!conta?.porAtivar) return ECRAS.hub();
    ecra(null, 'hub', `${cabecalho('Confirmar email')}
      <p class="centro">Para usares o mercado, os amigos, as prendas e as compras, confirma que <b>${esc(conta.email)}</b> é teu. Podes jogar à vontade sem isso.</p>
      ${enviado ? `<p class="centro nota">Enviámos um código de 6 números. Vê também o lixo do email.</p>
      <form class="lista" id="form"><input class="campo" name="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Código"><button class="btn claro" type="submit">Confirmar</button></form>
      <button class="ligacao" data-a="reenviar">Enviar outro código</button>` : botao('reenviar', 'Enviar código', 'claro')}
      <button class="ligacao" data-a="terminarSessao">Sair desta conta</button>`);
    $('#form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await api('ativar', { codigo: e.target.codigo.value });
      if (r.erro) return aviso(r.erro);
      enviado = false; definir(r.conta); aviso('Email confirmado!'); ir('hub');
    });
  };
  for (const k of ['amigos', 'amigo', 'definicoes', 'mensagens', 'mercado', 'trocas', 'propor', 'codigo']) {
    const f = ECRAS[k];
    if (f) ECRAS[k] = (...a) => (conta?.porAtivar ? ECRAS.ativar() : f(...a));
  }

  const ACOES = {
    ...caixaCorreio.ACOES,
    ...loja.ACOES,
    ...amigos.ACOES,
    reenviar: async () => { const r = await api('reenviar'); if (r.erro) return aviso(r.erro); enviado = true; ir('ativar'); aviso('Enviámos um código.'); },
    pAtivar: () => ir('ativar'),
    admin: () => ir('admin'),
    pPersonalizar: () => ir('pPersonalizar'), pEstatisticas: () => ir('pEstatisticas'), pConquistas: () => ir('pConquistas'), pDefinicoes: () => ir('pDefinicoes'),
    // sem conta, um jogo em manutenção mostra logo a janela (não vale a pena pedir o registo)
    jogar: (d) => (conta ? abrirJogo(d.id) : hub.travado(d.id) || pedirConta(d.id)),
    nav: (d) => { ir(d.v); if (d.v !== 'hub') atualizar(); },
    armario: () => ir('armario'),
    entrarConta: () => { aba = 'entrar'; ir('conta'); },
    esqueci: () => { pedido = null; ir('recuperar'); },
    abaConta: (d) => { aba = d.v; ir('conta'); },
    privacidade: () => ir('privacidade', { antes: E.ecra }),
    termos: () => ir('termos', { antes: E.ecra }),
    instalar: async () => { instalar?.prompt(); instalar = null; ir('hub'); },
    boneco: async (d) => {
      if (conta.eq.boneco && !loja.aplicar(await api('equipar', { tipo: 'boneco', id: null }))) return;
      if (loja.aplicar(await api('perfil', { avatar: Number(d.v) }))) ir('pPersonalizar');
    },
    gravarNome: async () => { if (loja.aplicar(await api('perfil', { nome: $('#nomePerfil').value }))) { aviso('Nome guardado.'); ir('pPersonalizar'); } },
    gravarData: async () => { if (loja.aplicar(await api('nascimento', { nasc: $('#nasc').value }))) { aviso('Data guardada.'); ir('perfil'); } },
    terminarSessao: async () => { if (!(await confirmar('Terminar a sessão?'))) return; await amigos.desligarAparelho(); await api('sair'); definir(null); ir('hub'); },
    apagarConta: () => ir('apagar'),
    sugerir: () => ir('sugestao'),
    mudarIdioma: (d) => mudarLingua(d.v),
    somMudar: (d, b) => { const mudo = mudarSom(); const y = scrollY; ir('pDefinicoes'); scrollTo(0, y); aviso(mudo ? 'Sons desligados.' : 'Sons ligados.'); },
    tipoSugestao: (d) => { const escrito = $('#sugestao').value; tipoSugestao = d.v; ir('sugestao'); $('#sugestao').value = escrito; },
    enviarSugestao: async (d) => {
      const r = await api('sugestao', { tipo: tipoSugestao, texto: $('#sugestao').value });
      if (r.erro) return aviso(r.erro);
      aviso('Recebida. Obrigado!');
      ir('perfil');
    },
    confirmarApagar: async () => { const r = await api('apagar', { pass: $('#passApagar').value }); if (r.erro) return aviso(r.erro); definir(null); aviso('Conta apagada.'); ir('hub'); },
  };

  function pedirConta(para) { destino = para; aba = 'criar'; ir('conta'); }
  const voltar = () => {
    if (E.ecra === 'admin') { if (!painel?.voltar()) ir('perfil'); return; }
    if (['sugestao', 'apagar', 'definicoes'].includes(E.ecra)) ir('pDefinicoes');
    else if (['armario', 'amigos', 'mensagens', 'pPersonalizar', 'pEstatisticas', 'pConquistas', 'pDefinicoes'].includes(E.ecra)) ir('perfil');
    else if (E.ecra === 'amigo') ir('amigos');
    else if (E.ecra === 'colecoes') ir(E.antes === 'perfil' ? 'perfil' : 'armario');
    else if (E.ecra === 'codigo') ir(loja.voltarCodigo());
    else if (E.ecra === 'propor') ir(loja.voltarTroca());
    else if (E.ecra === 'recuperar') { aba = 'entrar'; ir('conta'); }
    else if (E.ecra === 'privacidade' || E.ecra === 'termos') ir(E.antes && E.antes !== E.ecra && !['privacidade', 'termos'].includes(E.antes) ? E.antes : 'hub');
    else { destino = null; ir('hub'); }
  };

  // prémio de uma ronda jogada num só telemóvel
  async function ronda(vitoria, jogo = 'farsante', impostor = false) {
    const r = await api('ronda', { vitoria, jogo, impostor });
    if (r.erro) return;
    definir(r.conta);
    anunciar(r.premio);
  }
  function anunciar(p) {
    if (p.moedas) aviso(`+${p.moedas} moedas${p.caixas.length ? ` e caixa de ${p.caixas.join(' e ')}` : ''}`);
  }
  // voltou da página de pagamento
  async function retornoDaCompra(compra) {
    if (compra === 'cancelada') return aviso('Compra cancelada.');
    const r = await api('confirmar', { compra });
    if (r.erro) return aviso(r.erro);
    definir(r.conta);
    if (r.encomenda) { loja.recarregarProdutos(); aviso('Encomenda recebida! Vamos enviar para a tua morada.'); return ir('produtos'); }
    aviso('Obrigado! O pack já é teu.'); ir('armario');
  }

  const configLida = lerConfig();
  atualizar(true);
  const hub = {
    amigos,
    abriu: (jogo) => { if (sessao) api('atividade', { jogo }); },
    ligado: (j) => cfg.jogos[j] !== false && (!!conta?.admin || !emObras(cfg, j)),
    // carregou num jogo em manutenção: mostra a janela e não deixa entrar (menos o administrador)
    travado(id) {
      if (!emObras(cfg, id) || conta?.admin) return false;
      const j = JOGOS.find((x) => x.id === id);
      janelaObras({ nome: j?.nome ?? (id === 'noite' ? 'Noite de Jogos' : 'Carrinha Cheia'), capa: esc(cfg.capas?.[id] ?? j?.capa ?? (id === 'carrinha' ? 'img/jogo-carrinha.webp' : '')), ate: cfg.manut[id].ate, locale: { en: 'en-GB', es: 'es-ES' }[lingua] ?? 'pt-PT', aoAcabar: refrescar });
      return true;
    },
    capaJogo: (j) => cfg.capas?.[j],
    // abriu a ligação de alguém: sem conta, fica guardada para o registo
    ligacaoDeAmigo: (codigo) => { if (conta) return amigos.chegou(codigo); guardar('convidado', codigo); pedirConta(null); },
    ECRAS, ACOES, voltar, atualizar, ronda, anunciar, retornoDaCompra, pedirConta,
    conta: () => conta, sessao: () => sessao, baralhos: (j) => baralhos.filter((b) => (b.jogo ?? 'testa') === j),
    // cartas com cadeado, com o preço do pack que as abre
    trancados: (j) => (NA_LOJA ? [] : trancados).filter((b) => b.jogo === j).map((b) => {
      const p = PACKS.find((x) => x.id === b.pack);
      return `<button class="baralho trancado" data-a="verLoja">${desenhoBaralho(b.id, esc(b.emoji))}<b>${esc(b.nome)}</b><small>🔒 ${p.ativo === false ? 'Em breve' : `${(p.preco / 100).toFixed(2).replace('.', ',')} €`}</small></button>`;
    }).join(''), categorias: () => [...CATEGORIAS, ...premium].filter((c) => !cfg.categorias.includes(c.id)),
    // baralhos grátis como o painel os deixou
    gratis: (j = 'testa') => {
      const base = j === 'testa' ? BARALHOS : CARTAS.filter((b) => b.jogo === j), doPainel = cfg.baralhos.filter((b) => (b.jogo ?? 'testa') === j), meus = new Map(doPainel.map((b) => [b.id, b]));
      return [...base.map((b) => meus.get(b.id) ?? b), ...doPainel.filter((b) => !base.some((o) => o.id === b.id))].filter((b) => !cfg.escondidos.includes(b.id));
    },
    escondidos: () => cfg.escondidos,
    // quem chega por uma ligação espera (pouco) por saber se o jogo está em manutenção
    configLida: () => Promise.race([configLida.catch(() => {}), new Promise((r) => setTimeout(r, 4000))]),
  };
  return hub;
}
