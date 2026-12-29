// Liga a Carrinha Cheia à conta da Jogatana: confirma quem pode jogar, traz e guarda o progresso.
import { API, CABECALHOS } from '../config.js';
import { semSom, mudarSom } from '../sons.js';
import { iniciar } from '../i18n.js';

await iniciar().catch(() => {});

const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const escrever = (k, v) => { try { localStorage.setItem('jogatana.' + k, JSON.stringify(v)); } catch { /* sem espaço */ } };
const sessao = ler('sessao'), quem = ler('conta')?.codigo ?? 'eu', CHAVE = `carrinha.${quem}`;
const AJUDAS = { desfazer: 3, ordenar: 3, heli: 3 };

async function api(corpo, extra) {
  try {
    const r = await fetch(`${API}/carrinha`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ sessao, ...corpo }), ...extra });
    return await r.json();
  } catch { return null; }
}
// do telemóvel para a conta: as estrelas vão numa só linha, uma por nível
function paraConta(d) {
  const e = Array.from({ length: Math.max(0, d.max - 1) }, (_, i) => d.estrelas?.[i + 1] ?? 0).join('');
  return { max: d.max, e, t: d.t ?? 0, ajudas: d.ajudas, diario: d.diario, feitios: d.feitios, vistos: Object.keys(d.vistos ?? {}) };
}
function daConta(d, p) {
  if (!p) return d;
  const estrelas = { ...d.estrelas };
  [...p.e].forEach((n, i) => { if (+n > (estrelas[i + 1] ?? 0)) estrelas[i + 1] = +n; });
  const novo = p.t > (d.t ?? 0);
  return {
    ...d, estrelas, max: Math.max(d.max, p.max), nivel: p.max > d.max ? p.max : d.nivel,
    ...(novo && { ajudas: p.ajudas, feitios: p.feitios, t: p.t }),
    diario: p.diario.dia > d.diario.dia ? p.diario : d.diario,
    vistos: { ...d.vistos, ...Object.fromEntries(p.vistos.map((k) => [k, true])) },
  };
}

let dados = { max: 1, nivel: 1, estrelas: {}, tempos: {}, ajudas: { ...AJUDAS }, diario: { dia: 0, serie: 0 }, feitios: [0, 1], vistos: {}, t: 0, ...ler(CHAVE) };
let porEnviar = null, vitoria = false, relogio = 0;
async function enviar(extra) {
  clearTimeout(relogio);
  if (!porEnviar) return null;
  const prog = porEnviar, ganhou = vitoria;
  porEnviar = null; vitoria = false;
  const r = await api({ prog, ganhou }, extra);
  if (!r) { porEnviar ??= prog; vitoria ||= ganhou; }
  return r;
}
function fora(para) { location.replace(new URL(para, new URL('../', location.href))); }

async function arrancar() {
  if (!sessao) return fora('./?jogo=carrinha');
  const r = await api({ prog: paraConta(dados), abriu: true });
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
  window.CARRINHA = {
    dados, mudo: semSom(), mudarSom,
    guardar(d, ganhou) {
      escrever(CHAVE, d);
      porEnviar = paraConta(d); vitoria ||= ganhou;
      clearTimeout(relogio); relogio = setTimeout(enviar, 1500);
    },
    async classificacao() {
      porEnviar ??= paraConta(ler(CHAVE) ?? dados);
      return (await enviar())?.classificacao ?? null;
    },
    async sair(para) { await Promise.race([enviar({ keepalive: true }), new Promise((f) => setTimeout(f, 1200))]); fora(para); },
  };
  const s = document.createElement('script');
  s.src = 'jogo.js';
  s.onload = () => document.querySelector('#carregar').remove();
  s.onerror = () => { document.querySelector('#recado').innerHTML = 'Não consegui carregar o jogo.<br><a href="../">Voltar</a>'; };
  document.body.append(s);
}
addEventListener('pagehide', () => enviar({ keepalive: true }));
// abre em ecrã inteiro no telemóvel, sem deixar o ecrã virar (como os outros jogos)
addEventListener('pointerup', () => {
  if (document.fullscreenElement || matchMedia('(pointer: fine)').matches || matchMedia('(display-mode: fullscreen)').matches) return;
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('portrait')?.catch(() => {})).catch(() => {});
}, { once: true });
arrancar();
