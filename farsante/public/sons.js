// Os sons do jogo. Os de origem são feitos aqui, sem ficheiros; no painel pode-se trocar cada um
// por um ficheiro (MP3, M4A, OGG ou WAV), que passa a tocar no lugar dele.

// cada nota: [frequência, quando começa (s), quanto dura (s), forma, volume]
export const SONS = {
  tique: { nome: 'Relógio', quando: 'nos últimos 5 segundos', notas: [[760, 0, 0.07, 'square', 0.12]] },
  tempo: { nome: 'Tempo esgotado', quando: 'quando o relógio chega ao zero', notas: [[520, 0, 0.2], [390, 0.2, 0.2], [260, 0.4, 0.35]] },
  certo: { nome: 'Certo', quando: 'quando se acerta uma palavra', notas: [[660, 0, 0.09], [990, 0.09, 0.16]] },
  passar: { nome: 'Passar', quando: 'quando se salta uma palavra ou se perde uma vida', notas: [[300, 0, 0.1], [220, 0.1, 0.16]] },
  revelar: { nome: 'Revelação', quando: 'quando aparecem as respostas ou começa a vez', notas: [[440, 0, 0.09], [587, 0.08, 0.09], [880, 0.16, 0.22]] },
  vitoria: { nome: 'Vitória', quando: 'no fim de um jogo', notas: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.45]] },
  mensagem: { nome: 'Mensagem', quando: 'quando alguém escreve na conversa da sala', notas: [[880, 0, 0.06, 'sine', 0.18], [1175, 0.07, 0.09, 'sine', 0.18]] },
  caixa: { nome: 'Abrir caixa', quando: 'enquanto os itens passam', notas: Array.from({ length: 22 }, (_, i) => [500 + (i % 2) * 120, (i * i) / 130, 0.05, 'square', 0.09]) },
};

const MUDO = 'jogatana.mudo';
const guardado = () => { try { return localStorage.getItem(MUDO) === 'true'; } catch { return false; } };
let mudo = guardado(), audio = null, proprios = {};
const carregados = new Map();

export const semSom = () => mudo;
export function mudarSom() {
  mudo = !mudo;
  try { localStorage.setItem(MUDO, String(mudo)); } catch { /* sem espaço */ }
  if (!mudo) tocar('certo');
  return mudo;
}

function ligar() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  audio ??= new Audio();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
}

// um ficheiro escolhido no painel: descarrega-se uma vez
function carregar(endereco) {
  if (!carregados.has(endereco)) {
    carregados.set(endereco, fetch(endereco).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, mal) => audio.decodeAudioData(b, ok, mal))).catch(() => null));
  }
  return carregados.get(endereco);
}

// os sons escolhidos no painel (vêm com as imagens, com o nome «som-…»)
export function trocarSons(capas = {}) {
  proprios = Object.fromEntries(Object.keys(SONS).filter((id) => capas[`som-${id}`]).map((id) => [id, capas[`som-${id}`]]));
  if (audio) Object.values(proprios).forEach(carregar);
}

function sintetizar(notas) {
  for (const [f, em, dura, forma = 'triangle', volume = 0.25] of notas) {
    const o = audio.createOscillator(), g = audio.createGain(), quando = audio.currentTime + em;
    o.type = forma; o.frequency.value = f;
    g.gain.setValueAtTime(volume, quando); g.gain.exponentialRampToValueAtTime(0.001, quando + dura);
    o.connect(g).connect(audio.destination); o.start(quando); o.stop(quando + dura);
  }
}

export async function tocar(nome) {
  if (mudo || !SONS[nome] || document.visibilityState === 'hidden') return;
  try {
    if (!ligar()) return;
    const ficheiro = proprios[nome] && (await carregar(proprios[nome]));
    if (!ficheiro) return sintetizar(SONS[nome].notas);
    const s = audio.createBufferSource();
    s.buffer = ficheiro; s.connect(audio.destination); s.start();
  } catch { /* sem som */ }
}

// os telemóveis só deixam tocar depois de um toque da pessoa
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => {
    if (!mudo && ligar()) Object.values(proprios).forEach(carregar);
  }, { capture: true });
}
