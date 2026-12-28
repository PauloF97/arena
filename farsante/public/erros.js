// Quando a aplicação falha, avisa o painel: o que foi e em que ecrã. Não vai o nome nem a conta.
import { API, CABECALHOS, VERSAO } from './config.js';

let ecraAtual = () => '';
export const dizerEcra = (fn) => { ecraAtual = fn; };

const RUIDO = /^Script error\.?$|ResizeObserver|AbortError|Failed to fetch|NetworkError|Load failed|extension:\/\//i;
const vistos = new Set();

function aparelho() {
  const a = navigator.userAgent;
  const sistema = /iPhone|iPad/.test(a) ? 'iPhone' : /Android/.test(a) ? 'Android' : 'Computador';
  const nav = /SamsungBrowser/.test(a) ? 'Samsung' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Edg/.test(a) ? 'Edge' : /Chrome|CriOS/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : 'outro';
  return `${sistema} · ${nav}`;
}

function contar(erro, ondeFoi) {
  const msg = String(erro?.message ?? erro ?? '');
  // no máximo cinco por visita, e cada um só uma vez
  if (!msg || RUIDO.test(msg) || RUIDO.test(erro?.stack ?? '') || vistos.has(msg) || vistos.size >= 5) return;
  vistos.add(msg);
  const pilha = String(erro?.stack ?? ondeFoi ?? '').split('\n').slice(0, 6).join('\n');
  fetch(`${API}/erro`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', ...CABECALHOS },
    body: JSON.stringify({ msg: msg.slice(0, 300), pilha: pilha.slice(0, 700), onde: ecraAtual() || 'arranque', versao: VERSAO, aparelho: aparelho() }) }).catch(() => {});
}

addEventListener('error', (e) => contar(e.error ?? e.message, `\n${e.filename}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => contar(e.reason));
