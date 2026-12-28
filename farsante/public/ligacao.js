// Ligação a uma sala: os pedidos vão por HTTP, um de cada vez; as novidades chegam pelo
// Supabase Realtime, num canal secreto só deste telemóvel.
import { API, CABECALHOS, TEMPO_REAL } from './config.js';

const SINAL_MS = 15_000, MUDO_MS = 60_000;
// a sala em que se está fica apontada, para se poder voltar se a aplicação fechar sem querer
const GUARDADA = 'jogatana.sala', VALE_MS = 30 * 60_000;
function apontar(a) { try { localStorage.setItem(GUARDADA, JSON.stringify({ codigo: a.codigo, chave: a.chave, quando: Date.now() })); } catch { /* sem espaço */ } }
const esquecer = () => { try { localStorage.removeItem(GUARDADA); } catch { /* sem acesso */ } };
export function salaGuardada() {
  try {
    const s = JSON.parse(localStorage.getItem(GUARDADA));
    return s?.chave && Date.now() - s.quando < VALE_MS ? s : null;
  } catch { return null; }
}

export function criarLigacao({ receber, semSala, falhou }) {
  let atual = null;   // { codigo, chave, fila, ocupado, n, ws, ... }

  async function pedir(corpo) {
    const r = await fetch(`${API}/sala`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(15000) });
    return r.json();
  }

  function fechar() {
    if (!atual) return;
    const a = atual;
    atual = null;
    clearInterval(a.sinal); clearInterval(a.batida); clearTimeout(a.tique); clearTimeout(a.religar);
    a.ws?.close();
  }

  // novidades vindas do canal ou da resposta a um pedido
  function tratar(a, m) {
    if (a !== atual) return;
    if (m.t === 'risco') return receber(m);
    if (m.t === 'premio') return receber(m);
    // uma resposta atrasada não pode andar para trás
    if (m.n < a.n) return;
    a.n = m.n;
    if (a.chave) apontar(a);
    clearTimeout(a.tique);
    const s = m.sala, falta = s.falta ?? s.m?.falta;
    // quando o prazo acaba, um telemóvel avisa o servidor (o anfitrião primeiro, os outros se ele falhar)
    if (falta != null) a.tique = setTimeout(() => enviar({ t: 'vivo' }), falta + (s.eu === s.anfitriao ? 250 : 1500 + Math.random() * 1500));
    receber(m);
  }

  function escutar(a) {
    if (a !== atual) return;
    const ws = new WebSocket(TEMPO_REAL);
    a.ws = ws;
    a.ouviu = Date.now();
    let ref = 0;
    const falar = (topic, event, payload) => ws.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) }));
    ws.onopen = () => {
      falar(`realtime:${a.chave}`, 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, private: false } });
      clearInterval(a.batida);
      a.batida = setInterval(() => {
        // o canal pode morrer calado (mudança de rede): se não responde, abre-se outro
        if (Date.now() - a.ouviu > MUDO_MS) return religarJa(a);
        falar('phoenix', 'heartbeat', {});
      }, 25_000);
      // o que aconteceu enquanto não havia canal
      enviar({ t: 'vivo' });
    };
    ws.onmessage = (ev) => {
      a.ouviu = Date.now();
      const m = JSON.parse(ev.data);
      if (m.event === 'broadcast' && m.topic === `realtime:${a.chave}`) tratar(a, m.payload.payload);
    };
    ws.onclose = () => {
      clearInterval(a.batida);
      if (a === atual && a.ws === ws) a.religar = setTimeout(() => escutar(a), 1500);
    };
  }

  function religarJa(a) {
    const velho = a.ws;
    a.ws = null;
    clearInterval(a.batida); clearTimeout(a.religar);
    velho?.close();
    escutar(a);
  }

  async function despachar(a) {
    if (a.ocupado) return;
    a.ocupado = true;
    while (a === atual && a.fila.length) {
      const m = a.fila[0];
      a.aEnviar = m;
      try {
        const r = await pedir({ ...m, codigo: a.codigo, chave: a.chave });
        if (a !== atual) break;
        // o servidor não conseguiu: tenta-se outra vez, como numa falha de rede
        if (!r.sala && r.erro === 'Sem ligação à sala. Tenta outra vez.') throw new Error(r.erro);
        a.fila.shift();
        if (a.falhas >= 2) falhou('Ligação recuperada.');
        a.falhas = 0;
        if (r.fora) { fechar(); esquecer(); semSala(r.erro); break; }
        if (r.erro) falhou(r.erro);
        if (r.premio) tratar(a, r.premio);
        if (r.sala) tratar(a, { t: 'sala', n: r.n, sala: r.sala });
      } catch {
        if (a !== atual) break;
        // sem rede: tenta outra vez, sem perder o que se fez
        if (++a.falhas === 2) falhou('Sem ligação. A tentar de novo…');
        if (m.t === 'vivo') a.fila.shift();
        await new Promise((ok) => setTimeout(ok, Math.min(5000, 800 * a.falhas)));
      }
    }
    a.aEnviar = null;
    a.ocupado = false;
  }

  function enviar(m) {
    const a = atual;
    if (!a) return;
    const ultimo = a.fila.at(-1);
    const parado = ultimo && ultimo !== a.aEnviar;
    if (m.t === 'vivo' && a.fila.length) return;
    // os bocados de um traço juntam-se enquanto o pedido anterior não chega
    if (m.t === 'risco' && parado && ultimo.t === 'risco' && !m.novo && ultimo.pts.length + m.pts.length <= 100) ultimo.pts.push(...m.pts);
    else a.fila.push(m.t === 'risco' ? { ...m, pts: [...m.pts] } : m);
    despachar(a);
  }

  // um pedido à parte, com resposta (denunciar e bloquear)
  async function perguntar(corpo) {
    const a = atual;
    if (!a?.chave) return { erro: 'Saíste desta sala.' };
    try {
      const r = await pedir({ ...corpo, codigo: a.codigo, chave: a.chave });
      if (r.sala) tratar(a, { t: 'sala', n: r.n, sala: r.sala });
      return r;
    } catch { return { erro: 'Sem ligação à internet.' }; }
  }

  // criar uma sala ou entrar numa que existe
  async function entrar(pedido) {
    fechar();
    const a = (atual = { fila: [], n: -1, falhas: 0, ocupado: false });
    let r;
    try { r = await pedir(pedido); } catch { r = { erro: 'Sem ligação à internet.' }; }
    if (a !== atual) return;
    if (r.erro || !r.chave) { fechar(); return falhou(r.erro ?? 'Não foi possível entrar.'); }
    Object.assign(a, { chave: r.chave, codigo: r.sala.codigo });
    seguir(a, r);
  }

  function seguir(a, r) {
    tratar(a, { t: 'sala', n: r.n, sala: r.sala });
    escutar(a);
    a.sinal = setInterval(() => enviar({ t: 'vivo' }), SINAL_MS);
  }

  // regressar à sala apontada, com o mesmo lugar e os mesmos pontos
  async function voltar({ codigo, chave }) {
    fechar();
    const a = (atual = { fila: [], n: -1, falhas: 0, ocupado: false, codigo, chave });
    let r;
    try { r = await pedir({ t: 'vivo', codigo, chave }); } catch { r = { erro: 'Sem ligação à internet.' }; }
    if (a !== atual) return false;
    if (!r.sala) {
      fechar();
      if (r.fora) esquecer();
      falhou(r.erro ?? 'Já não estás nessa sala.');
      return false;
    }
    seguir(a, r);
    return true;
  }

  // avisa que saiu mesmo que a página esteja a fechar
  const avisar = (t) => atual?.chave && fetch(`${API}/sala`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', ...CABECALHOS }, body: JSON.stringify({ t, codigo: atual.codigo, chave: atual.chave }) }).catch(() => {});
  addEventListener('pagehide', () => avisar('ausente'));
  // voltou ao jogo (ecrã desbloqueado, outra aplicação): põe-se a par
  const voltou = () => {
    if (document.visibilityState !== 'visible' || !atual?.chave) return;
    if (atual.ws?.readyState > 1 || Date.now() - atual.ouviu > 30_000) religarJa(atual);
    enviar({ t: 'vivo' });
  };
  addEventListener('online', () => { if (atual?.chave) { religarJa(atual); enviar({ t: 'vivo' }); } });
  document.addEventListener('visibilitychange', voltou);
  addEventListener('pageshow', voltou);

  // não quer voltar: sai dessa sala
  function largar({ codigo, chave }) {
    pedir({ t: 'sair', codigo, chave }).catch(() => {});
    esquecer();
  }

  return { entrar, voltar, largar, enviar, perguntar, sair: () => { avisar('sair'); fechar(); esquecer(); } };
}
