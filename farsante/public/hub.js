// Página principal com os jogos, conta e perfil.
// Para acrescentar um jogo: junta uma entrada a JOGOS e trata o seu id em abrirJogo (app.js).
import { IMG } from './images.js';

export const JOGOS = [
  { id: 'farsante', nome: 'Farsante', lema: 'Descobre o impostor', capa: IMG.jogos.farsante, etiquetas: ['3 a 20 jogadores', '3 modos'] },
];

const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem('jogatana.' + k) : localStorage.setItem('jogatana.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };

export function criarHub({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, abrirJogo }) {
  let sessao = ler('sessao'), conta = ler('conta'), instalar = null, aba = 'entrar';

  async function api(op, corpo) {
    try {
      const r = await fetch(`/api/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessao, ...corpo }) });
      return await r.json();
    } catch { return { erro: 'Sem ligação à internet.' }; }
  }
  const definir = (c, s = sessao) => { conta = c; sessao = c ? s : null; guardar('conta', conta); guardar('sessao', sessao); };
  async function atualizar() {
    if (!sessao) return;
    const r = await api('eu');
    if (r.erro) return;
    definir(r.conta);
    if (E.ecra === 'hub' || E.ecra === 'perfil') ir(E.ecra);
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if (E.ecra === 'hub') ir('hub'); });

  const boneco = (i) => `<img src="${IMG.avatares[i]}" alt="">`;
  const cabecalho = (t) => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1><span class="icb"></span></header>`;
  const instalada = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;

  const ECRAS = {
    hub() {
      const cartoes = JOGOS.map((j) => `<button class="jogo" data-a="jogar" data-id="${j.id}"><span class="palco"><img src="${j.capa}" alt=""></span><b>${j.nome}</b><small>${j.lema}</small><span class="etiquetas">${j.etiquetas.map((t) => `<i>${t}</i>`).join('')}</span><span class="jogar">Jogar</span></button>`).join('');
      const ios = /iphone|ipad/i.test(navigator.userAgent);
      const dica = instalada() ? '' : instalar ? botao('instalar', 'Instalar no telemóvel', 'fantasma') : ios ? '<p class="centro nota">Para ficar em ecrã inteiro: Partilhar → "Adicionar ao ecrã principal".</p>' : '';
      ecra(null, 'hub', `<header class="topo hub-topo"><h1 class="logo">Jogatana</h1>
          <button class="eu" data-a="conta" aria-label="A minha conta">${conta ? `<span>${boneco(conta.avatar)}</span>${esc(conta.nome)}` : 'Entrar'}</button></header>
        <p class="lema">Jogos para jogar com amigos</p>${cartoes}
        <div class="jogo breve"><b>Mais jogos a caminho</b><small>Em breve</small></div>
        <footer>${dica}<button class="ligacao" data-a="privacidade">Privacidade</button></footer>`);
    },
    conta() {
      if (conta) return ECRAS.perfil();
      const novo = aba === 'criar';
      ecra(null, 'hub', `${cabecalho('A tua conta')}
        <div class="abas"><button class="${novo ? '' : 'on'}" data-a="abaConta" data-v="entrar">Entrar</button><button class="${novo ? 'on' : ''}" data-a="abaConta" data-v="criar">Criar conta</button></div>
        <form class="lista" id="form">
          ${novo ? '<input class="campo" name="nome" maxlength="14" autocomplete="nickname" placeholder="Nome de jogador">' : ''}
          <input class="campo" name="email" type="email" maxlength="120" autocomplete="email" placeholder="Email">
          <input class="campo" name="pass" type="password" maxlength="72" autocomplete="${novo ? 'new-password' : 'current-password'}" placeholder="Palavra-passe${novo ? ' (8 ou mais)' : ''}">
          ${novo ? '<label class="aceito"><input type="checkbox" name="consentimento"><span>Aceito a <button type="button" class="ligacao" data-a="privacidade">política de privacidade</button></span></label>' : ''}
          <button class="btn claro" type="submit">${novo ? 'Criar conta' : 'Entrar'}</button>
        </form>
        <p class="centro nota">Podes jogar sem conta. Com conta guardas o teu boneco e as tuas vitórias.</p>`);
      $('#form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target, b = f.querySelector('[type=submit]');
        b.disabled = true;
        const r = await api(novo ? 'registar' : 'entrar', { nome: f.nome?.value, email: f.email.value, pass: f.pass.value, consentimento: f.consentimento?.checked });
        b.disabled = false;
        if (r.erro) return aviso(r.erro);
        definir(r.conta, r.sessao);
        ir('perfil');
      });
    },
    perfil() {
      if (!conta) return ECRAS.conta();
      const n = (v, t) => `<div><b>${v}</b><small>${t}</small></div>`;
      ecra(null, 'hub', `${cabecalho('O meu perfil')}
        <img class="boneco medio vivo" src="${IMG.avatares[conta.avatar]}" alt="">
        <div class="escolha">${IMG.avatares.map((_, i) => `<button class="${i === conta.avatar ? 'on' : ''}" data-a="boneco" data-v="${i}" aria-label="Boneco ${i + 1}">${boneco(i)}</button>`).join('')}</div>
        <div class="pilula nome"><input id="nomePerfil" maxlength="14" value="${esc(conta.nome)}" aria-label="Nome de jogador"><button class="ligacao" data-a="gravarNome">Guardar</button></div>
        <div class="numeros">${n(conta.jogos, 'jogos')}${n(conta.vitorias, 'vitórias')}${n(conta.impostor, 'vezes impostor')}</div>
        <p class="centro nota">As estatísticas contam os jogos em vários telemóveis.<br>${esc(conta.email)}</p>
        <footer>${botao('terminarSessao', 'Terminar sessão', 'fantasma')}<button class="ligacao" data-a="apagarConta">Apagar a minha conta</button></footer>`);
    },
    apagar() {
      ecra(null, 'hub', `${cabecalho('Apagar conta')}<p class="centro">A conta e as estatísticas são apagadas de vez. Escreve a tua palavra-passe para confirmar.</p>
        <input class="campo" id="passApagar" type="password" autocomplete="current-password" placeholder="Palavra-passe"><footer>${botao('confirmarApagar', 'Apagar de vez', 'claro')}</footer>`);
    },
    privacidade() {
      ecra(null, 'hub texto', `${cabecalho('Privacidade')}
        <p>Podes jogar sem conta. Os nomes que escreves para jogar num só telemóvel ficam apenas nesse telemóvel.</p>
        <p>Nas salas com vários telemóveis, o nome, os desenhos e as respostas passam pelo nosso servidor para os outros os verem, e desaparecem com a sala.</p>
        <p>Se criares conta, guardamos o teu email, o nome de jogador, o boneco escolhido, a palavra-passe cifrada (nunca em texto) e o número de jogos e vitórias. Não vendemos nem partilhamos estes dados e não há publicidade.</p>
        <p>Os dados ficam no Supabase (União Europeia) e o servidor no Render (Frankfurt).</p>
        <p>Podes apagar a conta e tudo o que lá está no teu perfil, a qualquer momento.</p>`);
    },
  };

  const ACOES = {
    jogar: (d) => abrirJogo(d.id),
    conta: () => ir(conta ? 'perfil' : 'conta'),
    abaConta: (d) => { aba = d.v; ir('conta'); },
    privacidade: () => ir('privacidade', { antes: E.ecra }),
    instalar: async () => { instalar?.prompt(); instalar = null; ir('hub'); },
    boneco: async (d) => { const r = await api('perfil', { avatar: Number(d.v) }); if (r.erro) return aviso(r.erro); definir(r.conta); ir('perfil'); },
    gravarNome: async () => { const r = await api('perfil', { nome: $('#nomePerfil').value }); if (r.erro) return aviso(r.erro); definir(r.conta); aviso('Nome guardado.'); ir('perfil'); },
    terminarSessao: async () => { if (!(await confirmar('Terminar a sessão?'))) return; await api('sair'); definir(null); ir('hub'); },
    apagarConta: () => ir('apagar'),
    confirmarApagar: async () => { const r = await api('apagar', { pass: $('#passApagar').value }); if (r.erro) return aviso(r.erro); definir(null); aviso('Conta apagada.'); ir('hub'); },
  };

  const voltar = () => {
    if (E.ecra === 'apagar') ir('perfil');
    else if (E.ecra === 'privacidade') ir(E.antes === 'conta' ? 'conta' : 'hub');
    else ir('hub');
  };

  atualizar();
  return { ECRAS, ACOES, voltar, atualizar, conta: () => conta, sessao: () => sessao };
}
