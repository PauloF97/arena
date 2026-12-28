import { API, CABECALHOS } from './config.js';
// Página principal com os jogos, conta, perfil e navegação.
// Para acrescentar um jogo: junta uma entrada a JOGOS e trata o seu id em abrirJogo (app.js).
import { IMG, desenhoBaralho } from './images.js';
import { aplicarProprios } from './proprios.js';
import { CATEGORIAS } from './words.js';
import { criarLoja, figura, nomeTitulo } from './loja.js';
import { PACKS } from './catalogo.js';
import { criarAmigos } from './amigos.js';
import { BARALHOS } from './testa-palavras.js';
import { CARTAS } from './grupo-cartas.js';

export const JOGOS = [
  { id: 'farsante', nome: 'Farsante', lema: 'Descobre o impostor', capa: IMG.jogos.farsante, etiquetas: ['3 a 20 jogadores', '3 modos'] },
  { id: 'testa', nome: 'Na Testa', lema: 'Adivinha a palavra que só os outros veem', capa: IMG.jogos.testa, etiquetas: ['2 ou mais', 'mímica e pistas'] },
  { id: 'nunca', nome: 'Eu Nunca', lema: 'Confessa… ou perde uma vida', capa: IMG.jogos.nunca, etiquetas: ['2 a 20', 'confissões'] },
  { id: 'provavel', nome: 'Quem É Mais Provável', lema: 'O grupo vota e ninguém escapa', capa: IMG.jogos.provavel, etiquetas: ['3 a 20', 'votação'] },
  { id: 'numero', nome: 'Adivinha o Número', lema: 'Pergunta e descobre o teu número', capa: IMG.jogos.numero, etiquetas: ['2 jogadores', 'duelo'] },
];

const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem('jogatana.' + k) : localStorage.setItem('jogatana.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };

export function criarHub({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, abrirJogo, retomar, entrarPorConvite, juntar }) {
  let vendedor = null; // quem vende, para as condições e a privacidade
  const quemVende = () => [vendedor?.nome, vendedor?.contacto].filter(Boolean).join(' · ');
  async function lerVendedor(nomeEcra) {
    if (vendedor) return;
    const r = await api('loja');
    if (r.vendedor) { vendedor = r.vendedor; if (E.ecra === nomeEcra) ECRAS[nomeEcra](); }
  }
  let cfg = ler('cfg') ?? { v: 0, jogos: {}, packs: {}, baralhos: [], escondidos: [], categorias: [], aviso: '' };
  let painel = null;
  const aplicarPacks = () => { PACKS.forEach((p) => Object.assign(p, cfg.packs?.[p.id])); aplicarProprios(cfg); };
  aplicarPacks();
  let pedido = null;   // email para o qual se pediu o código
  let sessao = ler('sessao'), conta = ler('conta'), premium = ler('premium') ?? [], baralhos = ler('baralhos') ?? [], trancados = ler('trancados') ?? [], instalar = null, aba = 'criar', destino = null;
  if (conta && !conta.caixas) conta = null;   // guardada por uma versão antiga: volta a carregar

  async function api(op, corpo) {
    try {
      const r = await fetch(`${API}/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao, ...corpo }) });
      return await r.json();
    } catch { return { erro: 'Sem ligação à internet.' }; }
  }
  function definir(c, s = sessao) {
    conta = c; sessao = c ? s : null;
    guardar('conta', conta); guardar('sessao', sessao);
    if (!c) { loja?.esquecer(); amigos?.esquecer(); premium = []; baralhos = []; trancados = []; guardar('trancados', null); guardar('premium', null); guardar('baralhos', null); guardar('chave', null); }
    else if (ler('chave') !== chaveDe(c)) carregarPalavras();
  }
  // o último número muda quando há jogos novos, para voltar a pedir os baralhos
  const chaveDe = (c) => `${c.email}|${c.cats.length}|${!!c.adulto}|${!!c.porAtivar}|${cfg.v}|9`;
  async function carregarPalavras() {
    const r = await api('palavras');
    if (r.categorias) { premium = r.categorias; baralhos = r.testa ?? []; trancados = r.trancados ?? []; guardar('trancados', trancados); guardar('premium', premium); guardar('baralhos', baralhos); guardar('chave', chaveDe(conta)); if (E.ecra === 'testa' || E.ecra === 'grupo') ir(E.ecra); }
  }
  const HUB = ['hub', 'perfil', 'caixas', 'loja', 'mercado', 'trocas'];
  async function lerConfig() {
    const r = await api('config');
    if (r.erro || r.v === cfg.v) return;
    cfg = r; guardar('cfg', cfg); aplicarPacks();
    if (conta && ler('chave') !== chaveDe(conta)) carregarPalavras();
    if (HUB.includes(E.ecra) && !$('#folha').innerHTML) { const y = scrollY; ir(E.ecra); scrollTo(0, y); }
  }
  async function atualizar() {
    lerConfig();
    if (!sessao) return;
    const r = await api('eu');
    if (r.erro) return;
    definir(r.conta);
    if (HUB.includes(E.ecra) && !$('#folha').innerHTML) { const y = scrollY; ir(E.ecra); scrollTo(0, y); }
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if (E.ecra === 'hub') ir('hub'); });

  const cabecalho = (t, direita = '<span class="icb"></span>') => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1>${direita}</header>`;
  const moedas = () => `<span class="moedas">🪙 ${conta?.moedas ?? 0}</span>`;
  const NAV = [['hub', '🎮', 'Jogos'], ['caixas', '🎁', 'Caixas'], ['loja', '🛍️', 'Loja'], ['perfil', '🙂', 'Perfil']];
  const nav = (atual) => `<nav class="barra-nav">${NAV.map(([id, ic, n]) => {
    const marca = id === 'caixas' && conta && Object.values(conta.caixas).some(Boolean) ? '<u></u>' : '';
    return `<button class="${id === atual ? 'on' : ''}" data-a="nav" data-v="${id}"><span>${ic}${marca}</span>${n}</button>`;
  }).join('')}</nav>`;
  const instalada = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const loja = criarLoja({ E, fotoCaixa: (id) => cfg.capas?.[`caixa-${id}`], $, ecra, ir, aviso, confirmar, botao, api, conta: () => conta, definir, nav, cabecalho, moedas });

  const amigos = criarAmigos({ E, $, ecra, ir, esc, botao, aviso, confirmar, api, cabecalho, definir, conta: () => (conta?.porAtivar ? null : conta),
    aoMudar: () => { if (E.ecra === 'hub' && !$('#folha').innerHTML) { const y = scrollY; ir('hub'); scrollTo(0, y); } }, entrarNaSala: entrarPorConvite, nomeTitulo, trocar: (t) => loja.abrirTroca(t) });

  const ECRAS = {
    ...loja.ECRAS,
    ...amigos.ECRAS,
    hub() {
      const grelha = cfg.disposicao !== 'lista';
      // a capa escolhida no painel já traz o nome e a frase: fica só a imagem, maior, e o botão
      const cartoes = JOGOS.filter((j) => cfg.jogos[j.id] !== false).map((j) => {
        const foto = cfg.capas?.[j.id];
        const texto = foto ? '' : `<b>${j.nome}</b><small>${j.lema}</small><span class="etiquetas">${j.etiquetas.map((t) => `<i>${t}</i>`).join('')}</span>`;
        return `<button class="jogo ${foto ? 'com-foto' : ''}" data-a="jogar" data-id="${j.id}"><span class="palco"><img src="${esc(foto ?? j.capa)}" alt="${j.nome}"></span>${texto}<span class="jogar">${conta || grelha ? 'Jogar' : 'Criar conta e jogar'}</span></button>`;
      }).join('');
      const hoje = new Date().toISOString().slice(0, 10);
      const prenda = conta && conta.prenda.dia !== hoje ? '<button class="prenda" data-a="prenda">🎁 <b>Prenda de hoje</b><span>Abrir</span></button>' : '';
      const ios = /iphone|ipad/i.test(navigator.userAgent);
      const dica = instalada() ? '' : instalar ? botao('instalar', 'Instalar no telemóvel', 'fantasma') : ios ? '<p class="centro nota">Para ficar em ecrã inteiro: Partilhar → "Adicionar ao ecrã principal".</p>' : '';
      const recado = cfg.aviso ? `<p class="recado">📣 ${esc(cfg.aviso)}</p>` : '';
      ecra(null, `hub ${conta ? 'com-nav' : ''}`, `<header class="topo hub-topo"><h1 class="logo"><img src="${IMG.logo}" alt="Jogatana"></h1>
          ${conta ? `<button class="eu" data-a="nav" data-v="perfil" aria-label="A minha conta"><span class="moldura ${conta.eq.moldura ?? ''}"><img src="${figura(conta.avatar, conta.eq)}" alt=""></span>🪙 ${conta.moedas}</button>` : '<button class="eu" data-a="entrarConta">Entrar</button>'}</header>
        <p class="lema">Jogos para jogar com amigos</p>${amigos.faixa()}${recado}${prenda}${cfg.jogos.noite === false ? '' : `<button class="noite-cartao ${cfg.capas?.noite ? 'com-foto' : ''}" data-a="jogar" data-id="noite">${cfg.capas?.noite ? `<img src="${esc(cfg.capas.noite)}" alt="Noite de Jogos">` : '<span>🌙</span><div><b>Noite de Jogos</b><small>Vários jogos, um campeão</small></div><i>Jogar</i>'}</button>`}<button class="btn fantasma entrar-sala" data-a="entrarSalaHub">🌍 Jogar à distância</button><div class="jogos ${grelha ? 'grelha-jogos' : ''}">${cartoes}
        <div class="jogo breve"><b>Mais jogos a caminho</b><small>Em breve</small></div></div>
        <footer>${dica}<p class="centro nota saber">Como se joga: <a href="/jogos/farsante/">Farsante</a> · <a href="/jogos/na-testa/">Na Testa</a> · <a href="/jogos/eu-nunca/">Eu Nunca</a> · <a href="/jogos/quem-e-mais-provavel/">Mais Provável</a> · <a href="/jogos/adivinha-o-numero/">Adivinha o Número</a></p><button class="ligacao" data-a="privacidade">Privacidade e condições</button></footer>${conta ? nav('hub') : ''}`);
    },
    conta() {
      if (conta) return ECRAS.perfil();
      const novo = aba === 'criar';
      ecra(null, 'hub', `${cabecalho(novo ? 'Criar conta' : 'Entrar')}
        <div class="abas"><button class="${novo ? 'on' : ''}" data-a="abaConta" data-v="criar">Criar conta</button><button class="${novo ? '' : 'on'}" data-a="abaConta" data-v="entrar">Já tenho conta</button></div>
        ${destino ? '<p class="centro">Para jogar precisas de uma conta. É grátis.</p>' : ''}
        <form class="lista" id="form">
          ${novo ? '<input class="campo" name="nome" maxlength="14" autocomplete="nickname" placeholder="Nome de jogador">' : ''}
          <input class="campo" name="email" type="email" maxlength="120" autocomplete="email" placeholder="Email">
          <input class="campo" name="pass" type="password" maxlength="72" autocomplete="${novo ? 'new-password' : 'current-password'}" placeholder="Palavra-passe${novo ? ' (8 ou mais)' : ''}">
          ${novo ? '<label class="data">Data de nascimento<input class="campo" name="nasc" type="date" min="1900-01-01" autocomplete="bday" required></label>' : ''}
          ${novo ? '<label class="aceito"><input type="checkbox" name="consentimento"><span>Tenho 13 anos ou mais e aceito a <button type="button" class="ligacao" data-a="privacidade">política de privacidade</button></span></label>' : ''}
          <button class="btn claro" type="submit">${novo ? 'Criar conta' : 'Entrar'}</button>
        </form>
        ${novo ? '<p class="centro nota">Ganhas moedas e caixas a jogar, e uma prenda todos os dias.</p>' : '<button class="ligacao" data-a="esqueci">Esqueci-me da palavra-passe</button>'}`);
      $('#form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target, b = f.querySelector('[type=submit]');
        b.disabled = true; b.textContent = 'Um momento…';
        const r = await api(novo ? 'registar' : 'entrar', { nome: f.nome?.value, email: f.email.value, pass: f.pass.value, codigo: f.codigo?.value, consentimento: f.consentimento?.checked, nasc: f.nasc?.value, convite: ler('convidado') });
        b.disabled = false; b.textContent = novo ? 'Criar conta' : 'Entrar';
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
        if (conta.porAtivar) return ir('hub');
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
      ecra(null, 'hub com-nav', `${cabecalho('O meu perfil', moedas())}
        <span class="retrato moldura ${conta.eq.moldura ?? ''}"><img src="${figura(conta.avatar, conta.eq)}" alt=""></span>
        ${nomeTitulo(conta.eq) ? `<p class="centro titulo">${nomeTitulo(conta.eq)}</p>` : ''}
        <div class="escolha">${IMG.avatares.map((src, i) => `<button class="${!conta.eq.boneco && i === conta.avatar ? 'on' : ''}" data-a="boneco" data-v="${i}" aria-label="Boneco ${i + 1}"><img src="${src}" alt=""></button>`).join('')}</div>
        <div class="pilula nome"><input id="nomePerfil" maxlength="14" value="${esc(conta.nome)}" aria-label="Nome de jogador"><button class="ligacao" data-a="gravarNome">Guardar</button></div>
        ${conta.temData ? '' : '<label class="data">Data de nascimento (só se indica uma vez)<input class="campo" id="nasc" type="date" min="1900-01-01"></label><button class="btn fantasma" data-a="gravarData">Guardar data</button>'}
        <button class="btn claro" data-a="amigos">👥 Amigos${conta.nAmigos ? ` (${conta.nAmigos})` : ''}${conta.nPedidos ? ` <span class="bolha">${conta.nPedidos}</span>` : ''}</button>
        ${loja.resumoPerfil(conta)}
        ${botao('definicoes', '⚙️ Privacidade e notificações', 'fantasma')}
        <p class="centro nota">${esc(conta.email)}</p>
        ${conta.admin ? botao('admin', 'Painel de administração', 'ouro') : ''}
        ${botao('terminarSessao', 'Terminar sessão', 'fantasma')}<button class="ligacao" data-a="apagarConta">Apagar a minha conta</button>${nav('perfil')}`);
    },
    apagar() {
      ecra(null, 'hub', `${cabecalho('Apagar conta')}<p class="centro">A conta, as moedas, os itens e as compras são apagados de vez. Escreve a tua palavra-passe para confirmar.</p>
        <input class="campo" id="passApagar" type="password" autocomplete="current-password" placeholder="Palavra-passe"><footer>${botao('confirmarApagar', 'Apagar de vez', 'claro')}</footer>`);
    },
    privacidade() {
      ecra(null, 'hub texto', `${cabecalho('Privacidade')}
        <p><b>Responsável pelos dados:</b> ${esc(quemVende())}</p>
        <p>Para jogar precisas de uma conta. Guardamos o teu email, o nome de jogador, o boneco, a data de nascimento (para confirmar que tens 13 anos ou mais e só mostrar conteúdo para adultos a maiores de 18), a palavra-passe cifrada (nunca em texto), moedas, itens, compras, o número de jogos e vitórias, nível e conquistas, os anúncios e propostas de troca, o último dia e a última hora em que usaste a aplicação e as tuas escolhas de privacidade. Contamos também, sem nomes, quantas rondas e compras se fazem por dia. O administrador pode ver os dados das contas para dar apoio e travar abusos, e pode bloquear ou apagar contas.</p>
        <p>No mercado e nas trocas, os outros jogadores veem o teu nome de jogador e o item. Os teus amigos na aplicação veem o teu nome, o boneco, o nível, se estás online e o teu inventário (estes dois podes desligar em «Privacidade e notificações»); só fica teu amigo quem tu aceitares ou quem entrar pela tua ligação (e tu pela ligação de quem te convidou). Nas salas com vários telemóveis, o nome, os desenhos, as respostas e o que escreves na conversa passam pelo nosso servidor para os outros os verem, e desaparecem com a sala.</p>
        <p>Se ligares as notificações, guardamos o endereço que o teu telemóvel nos dá para as receber; passam, cifradas, pelo serviço de notificações do telemóvel (Google, Apple, Mozilla ou Microsoft). Desligam-se a qualquer momento.</p>
        <p>O email serve para entrar, ativar a conta, recuperar a palavra-passe e enviar avisos sobre a conta e as compras; não enviamos publicidade. Não vendemos nem partilhamos estes dados. Os pagamentos são feitos na Stripe: nunca vemos o teu cartão.</p>
        <p>Os dados e o servidor estão no Supabase (União Europeia) e o site na Hostinger.</p>
        <p>Guardamos estes dados enquanto a conta existir. Podes apagar a conta no teu perfil, a qualquer momento. Para não se perder nada numa avaria, fazemos cópias de segurança: uma conta apagada pode ficar nelas até 14 dias (mais nas cópias guardadas pelo responsável, que só servem para recuperar o serviço).</p>
        <p>Tens direito a aceder, corrigir, apagar e receber os teus dados, e a opor-te ao seu uso: fala connosco pelo contacto acima. Podes também reclamar na <a href="https://www.cnpd.pt" target="_blank" rel="noopener">CNPD</a>.</p>
        <button class="ligacao" data-a="termos">Condições de compra</button>`);
      lerVendedor('privacidade');
    },
    termos() {
      ecra(null, 'hub texto', `${cabecalho('Condições')}
        <p><b>Vendedor:</b> ${esc(quemVende())}</p>
        <p>Os packs são conteúdo digital (aparência e categorias de palavras), com preço fixo em euros e IVA incluído. Não dão vantagem no jogo e não são convertíveis em dinheiro.</p>
        <p>O Pack Tudo inclui o conteúdo que existe no jogo na data da compra. Não garante atualizações futuras: novos packs e expansões são vendidos à parte, e quem tem o Pack Tudo compra as expansões a metade do preço.</p>
        <p>São entregues na tua conta logo após o pagamento. Ao comprar pedes essa entrega imediata e reconheces que perdes o direito de livre resolução de 14 dias. Se algo não chegar ou não funcionar, contacta o vendedor.</p>
        <p>As caixas e as moedas ganham-se a jogar. Não se compram, não se vendem e não valem dinheiro. No mercado e nas trocas só se usam moedas e itens saídos das caixas; é proibido vendê-los por dinheiro, e podemos fechar contas que o façam ou que usem contas falsas para acumular itens.</p>
        <p>Menores de 18 anos só podem comprar com autorização de quem tem a sua guarda.</p>
        <p>Cada pessoa usa a sua conta. Não uses o jogo para insultar ou assediar outras pessoas: podemos fechar contas que o façam.</p>
        <p>Aplica-se a lei portuguesa. Podes reclamar no <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener">Livro de Reclamações eletrónico</a> ou recorrer a uma entidade de resolução de litígios de consumo (lista em <a href="https://www.consumidor.gov.pt" target="_blank" rel="noopener">consumidor.gov.pt</a>).</p>`);
      lerVendedor('termos');
    },
  };

  // o painel só é descarregado pelo administrador (e o servidor confirma cada pedido)
  ECRAS.admin = () => {
    if (!conta?.admin) return ECRAS.hub();
    if (painel) return painel.desenhar();
    ecra(null, 'hub', `${cabecalho('Administração')}<p class="centro">A abrir…</p>`);
    import('./admin.js').then((m) => {
      painel = m.criarPainel({ $, ecra, ir, esc, aviso, confirmar, api, cabecalho, mudou: () => { cfg.v = -1; lerConfig(); } });
      juntar(painel.ACOES);
      if (E.ecra === 'admin') painel.desenhar();
    }).catch(() => aviso('Sem ligação à internet.'));
  };

  // enquanto a conta não estiver ativada, qualquer ecrã leva ao código
  function ecraAtivar() {
    ecra(null, 'hub', `<header class="topo hub-topo"><h1 class="logo"><img src="${IMG.logo}" alt="Jogatana"></h1></header>
      <h2 class="centro">Ativa a tua conta</h2>
      <p class="centro">Enviámos um código de 6 números para <b>${esc(conta.email)}</b>. Vê também o lixo do email.</p>
      <form class="lista" id="form"><input class="campo" name="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Código"><button class="btn claro" type="submit">Ativar</button></form>
      <button class="ligacao" data-a="reenviar">Enviar outro código</button>
      <button class="ligacao" data-a="terminarSessao">Sair desta conta</button>`);
    $('#form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await api('ativar', { codigo: e.target.codigo.value });
      if (r.erro) return aviso(r.erro);
      definir(r.conta); aviso('Conta ativada!');
      const d = destino; destino = null;
      if (d) retomar(d); else ir('hub');
    });
  }
  for (const k of Object.keys(ECRAS)) {
    const f = ECRAS[k];
    if (k !== 'privacidade' && k !== 'termos') ECRAS[k] = (...a) => (conta?.porAtivar ? ecraAtivar() : f(...a));
  }

  const ACOES = {
    ...loja.ACOES,
    ...amigos.ACOES,
    reenviar: async () => { const r = await api('reenviar'); aviso(r.erro ?? 'Enviámos outro código.'); },
    admin: () => ir('admin'),
    jogar: (d) => (conta && !conta.porAtivar ? abrirJogo(d.id) : pedirConta(d.id)),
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
      if (loja.aplicar(await api('perfil', { avatar: Number(d.v) }))) ir('perfil');
    },
    gravarNome: async () => { if (loja.aplicar(await api('perfil', { nome: $('#nomePerfil').value }))) { aviso('Nome guardado.'); ir('perfil'); } },
    gravarData: async () => { if (loja.aplicar(await api('nascimento', { nasc: $('#nasc').value }))) { aviso('Data guardada.'); ir('perfil'); } },
    terminarSessao: async () => { if (!(await confirmar('Terminar a sessão?'))) return; await amigos.desligarAparelho(); await api('sair'); definir(null); ir('hub'); },
    apagarConta: () => ir('apagar'),
    confirmarApagar: async () => { const r = await api('apagar', { pass: $('#passApagar').value }); if (r.erro) return aviso(r.erro); definir(null); aviso('Conta apagada.'); ir('hub'); },
  };

  function pedirConta(para) { destino = para; aba = 'criar'; ir('conta'); }
  const voltar = () => {
    if (E.ecra === 'admin') { if (!painel?.voltar()) ir('perfil'); return; }
    if (E.ecra === 'apagar' || E.ecra === 'armario' || E.ecra === 'amigos' || E.ecra === 'definicoes') ir('perfil');
    else if (E.ecra === 'amigo') ir('amigos');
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
    definir(r.conta); aviso('Obrigado! O pack já é teu.'); ir('armario');
  }

  atualizar();
  return {
    amigos,
    ligado: (j) => cfg.jogos[j] !== false,
    // abriu a ligação de alguém: sem conta, fica guardada para o registo
    ligacaoDeAmigo: (codigo) => { if (conta) return amigos.chegou(codigo); guardar('convidado', codigo); pedirConta(null); },
    ECRAS, ACOES, voltar, atualizar, ronda, anunciar, retornoDaCompra, pedirConta,
    conta: () => (conta?.porAtivar ? null : conta), sessao: () => sessao, baralhos: (j) => baralhos.filter((b) => (b.jogo ?? 'testa') === j),
    // cartas com cadeado, com o preço do pack que as abre
    trancados: (j) => trancados.filter((b) => b.jogo === j).map((b) => {
      const p = PACKS.find((x) => x.id === b.pack);
      return `<button class="baralho trancado" data-a="verLoja">${desenhoBaralho(b.id, esc(b.emoji))}<b>${esc(b.nome)}</b><small>🔒 ${p.ativo === false ? 'Em breve' : `${(p.preco / 100).toFixed(2).replace('.', ',')} €`}</small></button>`;
    }).join(''), categorias: () => [...CATEGORIAS, ...premium].filter((c) => !cfg.categorias.includes(c.id)),
    // baralhos grátis como o painel os deixou
    gratis: (j = 'testa') => {
      const base = j === 'testa' ? BARALHOS : CARTAS.filter((b) => b.jogo === j), doPainel = cfg.baralhos.filter((b) => (b.jogo ?? 'testa') === j), meus = new Map(doPainel.map((b) => [b.id, b]));
      return [...base.map((b) => meus.get(b.id) ?? b), ...doPainel.filter((b) => !base.some((o) => o.id === b.id))].filter((b) => !cfg.escondidos.includes(b.id));
    },
    escondidos: () => cfg.escondidos,
  };
}
