// Amigos: ecrã, convites para salas e a ligação para trazer gente nova.
import { figura } from './loja.js';

const ligacaoDe = (codigo) => `${location.origin}/?amigo=${codigo}`;

export function criarAmigos({ E, $, ecra, ir, esc, botao, aviso, confirmar, api, conta, definir, cabecalho, aoMudar, entrarNaSala }) {
  let dados = null, convidados = new Set();
  const boneco = (p) => `<span class="moldura ${p.eq?.moldura ?? ''}"><img src="${figura(p.avatar, p.eq)}" alt=""></span>`;
  const convites = () => dados?.convites ?? [];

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
    const y = scrollY;
    ecra(null, 'hub', `${cabecalho('Amigos')}
      <div class="painel trazer"><b>🎁 Traz um amigo</b><p>Quando ele criar conta pela tua ligação e jogar a primeira vez, ganhas uma <b>caixa de prata</b> e ele uma de bronze. Ficam logo amigos.</p>
        ${botao('amigoPartilhar', 'Partilhar a minha ligação', 'ouro')}<small>O teu código: <b>${esc(dados?.codigo ?? c.codigo)}</b>${dados?.trazidos ? ` · já trouxeste ${dados.trazidos}` : ''}</small></div>
      <div class="linha"><input class="campo codigo-amigo" id="codigoAmigo" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="Código do amigo">${botao('amigoAdicionar', 'Adicionar', 'claro')}</div>
      ${dados?.pedidos.length ? `<h2>Pedidos</h2><ul class="amigos">${dados.pedidos.map((p) => linha(p, `<button class="mini ouro" data-a="amigoAceitar" data-v="${p.codigo}">Aceitar</button><button class="mini" data-a="amigoRecusar" data-v="${p.codigo}">Não</button>`)).join('')}</ul>` : ''}
      <h2>Os teus amigos</h2>
      ${!dados ? '<p class="centro">A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map((p) => linha(p, `<button class="mini" data-a="amigoTirar" data-v="${p.codigo}" data-n="${esc(p.nome)}" aria-label="Remover ${esc(p.nome)}">✕</button>`)).join('')}</ul>` : '<p class="centro nota">Ainda não tens amigos aqui. Partilha a tua ligação ou pede o código a alguém.</p>'}
      <p class="centro nota">Para os convidares, cria uma sala de Farsante e toca em «Convidar um amigo».</p>`);
    scrollTo(0, y);
  }

  let folhaSala = null;
  function folhaConvidar(sala) {
    folhaSala = sala;
    document.body.classList.add('preso');
    $('#folha').innerHTML = `<div class="veu" data-a="fecharRegras"></div><div class="folha regras convidar"><h2>Convidar um amigo</h2>
      ${!dados ? '<p>A carregar…</p>' : dados.amigos.length ? `<ul class="amigos">${dados.amigos.map((p) => `<li>${boneco(p)}<b>${esc(p.nome)}</b><span><button class="mini ${convidados.has(sala + p.codigo) ? '' : 'ouro'}" data-a="amigoConvidar" data-v="${p.codigo}" ${convidados.has(sala + p.codigo) ? 'disabled' : ''}>${convidados.has(sala + p.codigo) ? 'Enviado ✓' : 'Convidar'}</button></span></li>`).join('')}</ul><p>O convite aparece na página principal da aplicação dele, durante 15 minutos.</p>` : '<p>Ainda não tens amigos. Adiciona-os no teu perfil, em «Amigos», ou partilha o código da sala.</p>'}
      ${botao('fecharRegras', 'Fechar', 'claro')}</div>`;
  }

  // aviso na página principal quando um amigo nos chama
  const faixa = () => convites().map((c) => `<div class="chamada"><span>🎮 <b>${esc(c.nome)}</b> convida-te para a sala <b>${c.sala}</b></span><button class="mini ouro" data-a="chamadaEntrar" data-v="${c.sala}" data-de="${c.de}">Entrar</button><button class="mini" data-a="chamadaFechar" data-de="${c.de}" aria-label="Recusar">✕</button></div>`).join('');

  const fechar = async (de) => { if (dados) dados.convites = convites().filter((c) => c.de !== de); await api('convitefechar', { de }); };

  async function partilharLigacao() {
    const url = ligacaoDe(dados?.codigo ?? conta().codigo);
    try {
      if (navigator.share) await navigator.share({ title: 'Jogatana', text: 'Anda jogar comigo na Jogatana!', url });
      else { await navigator.clipboard.writeText(url); aviso('Ligação copiada.'); }
    } catch (e) { if (e.name !== 'AbortError') aviso(url); }
  }

  const ACOES = {
    amigos: () => { ir('amigos'); carregar(); },
    amigoPartilhar: partilharLigacao,
    amigoAdicionar: async () => { const v = $('#codigoAmigo').value.trim(); if (!/^[0-9a-f]{8}$/i.test(v)) return aviso('O código tem 8 letras e números.'); if (receber(await api('amigopedir', { codigo: v }))) desenhar(); },
    amigoAceitar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: true }))) desenhar(); },
    amigoRecusar: async (d) => { if (receber(await api('amigoresponder', { codigo: d.v, aceito: false }))) desenhar(); },
    amigoTirar: async (d) => { if (await confirmar(`Deixar de ser amigo de ${d.n}?`) && receber(await api('amigoremover', { codigo: d.v }))) desenhar(); },
    amigoConvidar: async (d) => { if (receber(await api('convitesala', { codigo: d.v, sala: folhaSala }))) { convidados.add(folhaSala + d.v); folhaConvidar(folhaSala); } },
    chamadaEntrar: (d) => { fechar(d.de); entrarNaSala(d.v); },
    chamadaFechar: async (d) => { await fechar(d.de); aoMudar(); },
  };

  return {
    ECRAS: { amigos: desenhar }, ACOES, faixa,
    convidarPara: (sala) => { folhaConvidar(sala); carregar(); },
    esquecer: () => { dados = null; convidados = new Set(); },
    // chegou por uma ligação de alguém e já tem conta
    async chegou(codigo) {
      const r = await api('amigoligacao', { codigo });
      if (!r.erro) aviso(r.amigos ? `Tu e ${r.nome} já são amigos!` : `Pedido de amizade enviado a ${r.nome}.`);
      else aviso(r.erro);
    },
  };
}
