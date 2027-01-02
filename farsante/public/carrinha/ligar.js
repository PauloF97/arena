// Liga a Carrinha Cheia à conta da Jogatana: confirma quem pode jogar, traz e guarda o progresso.
import { API, CABECALHOS } from '../config.js';
import { semSom, mudarSom } from '../sons.js';
import { iniciar, lingua, t as traduzir } from '../i18n.js';
import { NA_LOJA } from '../lojas.js';
import { IMG } from '../images.js';
import { aplicarProprios } from '../proprios.js';

await iniciar().catch(() => {});

const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const escrever = (k, v) => { try { localStorage.setItem('jogatana.' + k, JSON.stringify(v)); } catch { /* sem espaço */ } };
const sessao = ler('sessao'), quem = ler('conta')?.codigo ?? 'eu', CHAVE = `carrinha.${quem}`, SALDO = `${CHAVE}.saldo`;
const TIPOS = ['desfazer', 'ordenar', 'heli', 'remix'];
const AJUDAS = { desfazer: 3, ordenar: 3, heli: 3, remix: 3 };
let aspeto = null;

async function api(corpo, extra, op = 'carrinha') {
  try {
    const r = await fetch(`${API}/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao, ...corpo }), ...extra });
    return await r.json();
  } catch { return null; }
}
// do telemóvel para a conta: as estrelas vão numa só linha, uma por nível
function paraConta(d) {
  const e = Array.from({ length: Math.max(0, d.max - 1) }, (_, i) => d.estrelas?.[i + 1] ?? 0).join('');
  return { max: d.max, e, t: d.t ?? 0, ajudas: d.ajudas, diario: d.diario, feitios: d.feitios, cenario: d.cenario ?? -1, vistos: Object.keys(d.vistos ?? {}), cheias: d.cheias ?? 0, combo: d.combo ?? 0, serie: d.serie ?? 0, falhas: d.falhas ?? {},
    desafios: d.desafios, recompensa: d.recompensa, evento: d.evento };
}
// desafios, recompensa e evento: ganha o dia (ou mês) mais recente; no mesmo, o que estiver mais adiantado
function desafiosDe(a, b) {
  if (!a || !b || a.dia !== b.dia) return (b?.dia ?? 0) > (a?.dia ?? 0) ? b : a;
  const p = { ...a.p };
  for (const [k, n] of Object.entries(b.p)) p[k] = Math.max(n, p[k] ?? 0);
  return { dia: a.dia, bau: a.bau || b.bau, visto: a.visto || b.visto, p };
}
const eventoDe = (a, b) => (!a || !b || a.mes !== b.mes ? ((b?.mes ?? 0) > (a?.mes ?? 0) ? b : a) : { mes: a.mes, pontos: Math.max(a.pontos, b.pontos), dados: Math.max(a.dados, b.dados) });
const recompensaDe = (a, b) => ({ dia: Math.max(a?.dia ?? 0, b?.dia ?? 0), n: Math.max(a?.n ?? 0, b?.n ?? 0) });
function daConta(d, p) {
  if (!p) return d;
  const estrelas = { ...d.estrelas };
  [...p.e].forEach((n, i) => { if (+n > (estrelas[i + 1] ?? 0)) estrelas[i + 1] = +n; });
  const novo = p.t > (d.t ?? 0);
  return {
    ...d, estrelas, max: Math.max(d.max, p.max), nivel: p.max > d.max ? p.max : d.nivel,
    ...(novo && { ajudas: p.ajudas, feitios: p.feitios, cenario: p.cenario ?? -1, t: p.t }),
    diario: p.diario.dia > d.diario.dia ? p.diario : d.diario,
    desafios: desafiosDe(d.desafios, p.desafios), evento: eventoDe(d.evento, p.evento), recompensa: recompensaDe(d.recompensa, p.recompensa),
    serie: Math.max(d.serie ?? 0, p.serie ?? 0),
    cheias: Math.max(d.cheias ?? 0, p.cheias ?? 0), combo: Math.max(d.combo ?? 0, p.combo ?? 0),
    falhas: Object.fromEntries([...new Set([...Object.keys(d.falhas ?? {}), ...Object.keys(p.falhas ?? {})])].map((n) => [n, Math.max(d.falhas?.[n] ?? 0, p.falhas?.[n] ?? 0)])),
    vistos: { ...d.vistos, ...Object.fromEntries(p.vistos.map((k) => [k, true])) },
  };
}

let dados = { max: 1, nivel: 1, estrelas: {}, tempos: {}, ajudas: { ...AJUDAS }, diario: { dia: 0, serie: 0 }, feitios: [0, 1], vistos: {}, t: 0, ...ler(CHAVE) };
dados.ajudas = { ...AJUDAS, ...dados.ajudas };
let porEnviar = null, vitoria = false, relogio = 0;
// ajudas compradas: o que se comprou vem do servidor, o que se gastou junta-se aqui e lá
let saldo = { compradas: {}, usadas: {}, ...ler(SALDO) }, venda = null, recado = '';
// a hora certa é a do servidor: conta-se a partir da resposta, e mexer no relógio não adianta nada.
// Sem internet fica o dia da última vez que houve resposta.
let relogioCerto = null;
const agora = () => (relogioCerto ? relogioCerto.servidor + performance.now() - relogioCerto.desde : ler(`${CHAVE}.agora`) ?? Date.now());
function receber(r) {
  if (r?.agora) { relogioCerto = { servidor: r.agora, desde: performance.now() }; escrever(`${CHAVE}.agora`, r.agora); }
  if (!r?.saldo) return;
  saldo = { compradas: r.saldo.compradas, usadas: Object.fromEntries(TIPOS.map((k) => [k, Math.max(r.saldo.usadas[k] ?? 0, saldo.usadas[k] ?? 0)])) };
  escrever(SALDO, saldo);
  venda = NA_LOJA ? null : r.venda;
}
async function enviar(extra) {
  clearTimeout(relogio);
  if (!porEnviar) return null;
  const prog = porEnviar, ganhou = vitoria;
  porEnviar = null; vitoria = false;
  const r = await api({ prog, ganhou, usadas: saldo.usadas }, extra);
  if (!r) { porEnviar ??= prog; vitoria ||= ganhou; }
  receber(r);
  return r;
}
function fora(para) { location.replace(new URL(para, new URL('../', location.href))); }

// o que o jogar com amigos precisa do servidor
const comAmigos = () => ({
  duelo: (corpo) => api(corpo, undefined, 'duelo'),
  desafio: (de) => api({ de }, undefined, 'desafio'),
  traduzir: (x) => traduzir(x),
});
function carregarJogo() {
  const juntar = (src, depois) => {
    const s = document.createElement('script');
    s.src = src; s.onload = depois;
    s.onerror = () => { document.querySelector('#recado').innerHTML = 'Não consegui carregar o jogo.<br><a href="../">Voltar</a>'; };
    document.body.append(s);
  };
  window.CARRINHA.capa = document.querySelector('#carregar .capa')?.src;
  // a capa vê-se sempre um instante, mesmo quando o jogo carrega depressa
  juntar('jogo.js', () => juntar('amigos.js', () => juntar('inicio.js', () => setTimeout(() => document.querySelector('#carregar').remove(), Math.max(0, 1800 - performance.now())))));
}
// quem abre um desafio sem conta joga só esse nível: nada se guarda
async function arrancarConvidado() {
  const c = await api({}, undefined, 'config');
  if (c && !c.erro) {
    aplicarProprios(c);
    const capa = (lingua !== 'pt' && c.capas?.['carrinha@' + lingua]) || c.capas?.carrinha;
    if (capa) for (const i of document.querySelectorAll('#carregar img')) i.src = capa;
  }
  window.CARRINHA = {
    ...comAmigos(), convidado: true, lingua, mudo: semSom(), mudarSom, recado: '',
    dados: { max: 1, nivel: 1, estrelas: {}, ajudas: { ...AJUDAS }, diario: { dia: 0, serie: 0 }, feitios: [0, 1], vistos: {} },
    loja: () => null, pagas: () => 0, usar() {}, guardar() {}, moderar: async () => null, classificacao: async () => null,
    retrato, async sair(para) { fora(para); },
  };
  carregarJogo();
}
function retrato(avatar, eq) {
  const src = IMG.extras[eq?.boneco] ?? IMG.avatares[avatar ?? 0] ?? IMG.avatares[0];
  return src.startsWith('img/') ? `../${src}` : src;
}

// os amigos veem que estou aqui (a Carrinha é uma página à parte)
function presente() { if (sessao && document.visibilityState === 'visible') api({ jogo: 'carrinha' }, undefined, 'presente'); }
setInterval(presente, 60_000);
document.addEventListener('visibilitychange', presente);
presente();

async function arrancar() {
  if (!sessao) return new URLSearchParams(location.search).has('desafio') ? arrancarConvidado() : fora('./?jogo=carrinha');
  const compra = new URLSearchParams(location.search).get('compra');
  if (compra) {
    history.replaceState(null, '', location.pathname);
    if (compra === 'cancelada') recado = 'Compra cancelada.';
    else {
      const c = await api({ compra }, undefined, 'confirmar');
      recado = c && !c.erro ? 'Obrigado! As ajudas já são tuas.' : 'O pagamento ainda não está confirmado. Volta a abrir o jogo daqui a pouco.';
    }
  }
  const r = await api({ prog: paraConta(dados), abriu: true, usadas: saldo.usadas });
  if (r?.erro) {
    // fechado pelo administrador, ou a sessão acabou: volta à página principal
    escrever('carrinha-ok', null);
    document.querySelector('#recado').textContent = r.erro;
    return setTimeout(() => fora('./'), 1800);
  }
  // sem internet só joga quem já cá tinha entrado
  if (!r && ler('carrinha-ok') !== quem) {
    document.querySelector('#recado').innerHTML = 'Sem ligação à internet.<br><a href="../">Voltar</a>';
    return;
  }
  if (r) { escrever('carrinha-ok', quem); dados = daConta(dados, r.prog); escrever(CHAVE, dados); }
  receber(r);
  window.CARRINHA = {
    dados, mudo: semSom(), mudarSom, recado, lingua, agora,
    loja: () => venda,
    pagas: (q) => Math.max(0, (saldo.compradas[q] ?? 0) - (saldo.usadas[q] ?? 0)),
    usar(q) {
      saldo.usadas[q] = (saldo.usadas[q] ?? 0) + 1; escrever(SALDO, saldo);
      porEnviar ??= paraConta(ler(CHAVE) ?? dados);
      clearTimeout(relogio); relogio = setTimeout(enviar, 1500);
    },
    async comprar(pack) {
      await enviar();
      const c = await api({ pack, aceito: true, lingua }, undefined, 'checkout');
      if (c?.url) location.href = c.url;
      return c?.erro ?? (c ? '' : 'Sem ligação à internet.');
    },
    guardar(d, ganhou) {
      escrever(CHAVE, d);
      porEnviar = paraConta(d); vitoria ||= ganhou;
      clearTimeout(relogio); relogio = setTimeout(enviar, 1500);
    },
    // aba: mundo, pais ou amigos; mudar leva o país escolhido ou se quero aparecer
    async classificacao(aba = 'mundo', mudar) {
      porEnviar ??= paraConta(ler(CHAVE) ?? dados);
      await enviar();
      // as imagens que o administrador trocou (bonecos e molduras)
      aspeto ??= api({}, undefined, 'config').then((c) => (c && !c.erro ? aplicarProprios(c) : (aspeto = null)));
      await aspeto;
      const regiao = (navigator.languages ?? [navigator.language]).map((l) => l.split('-')[1]).find((x) => /^[A-Z]{2}$/i.test(x ?? ''))?.toUpperCase();
      const r = await api({ aba, regiao, ...mudar });
      return r?.erro ? null : r;
    },
    retrato,
    ...comAmigos(),
    nome: ler('conta')?.nome, eu: ler('conta') && { avatar: ler('conta').avatar, eq: ler('conta').eq },
    moderar: (op, codigo, motivo) => api({ codigo, motivo }, undefined, op),
    async sair(para) { await Promise.race([enviar({ keepalive: true }), new Promise((f) => setTimeout(f, 1200))]); fora(para); },
  };
  carregarJogo();
}
addEventListener('pagehide', () => enviar({ keepalive: true }));
// ao voltar ao jogo pede-se outra vez a hora (o telemóvel pode ter estado parado horas)
document.addEventListener('visibilitychange', () => { if (sessao && window.CARRINHA && !window.CARRINHA.convidado && document.visibilityState === 'visible') api({}).then(receber); });
// abre em ecrã inteiro no telemóvel, sem deixar o ecrã virar (como os outros jogos)
addEventListener('pointerup', () => {
  if (document.fullscreenElement || matchMedia('(pointer: fine)').matches || matchMedia('(display-mode: fullscreen)').matches) return;
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('portrait')?.catch(() => {})).catch(() => {});
}, { once: true });
arrancar();
