// Faz uma imagem bonita com o resultado, para partilhar no WhatsApp, Instagram e afins.
import { IMG } from './images.js';

const L = 1080, A = 1350;
const carregar = (src) => new Promise((ok) => {
  if (!src) return ok(null);
  const i = new Image();
  i.crossOrigin = 'anonymous';
  i.onload = () => ok(i);
  i.onerror = () => ok(null);
  i.src = src;
});
// põe a imagem toda dentro da caixa, sem a esticar
function caber(x, img, cx, baixo, largura, altura) {
  if (!img) return;
  const k = Math.min(largura / img.naturalWidth, altura / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  x.drawImage(img, cx - w / 2, baixo - h, w, h);
}
// corta o texto para caber na largura
function texto(x, t, cx, y, largura, tamanho, cor = '#fff', peso = 700) {
  let n = tamanho;
  do x.font = `${peso} ${n}px Fredoka, system-ui, sans-serif`; while (x.measureText(t).width > largura && (n -= 2) > 22);
  let s = String(t);
  while (s.length > 1 && x.measureText(s).width > largura) s = s.slice(0, -2) + '…';
  x.fillStyle = cor; x.textAlign = 'center'; x.fillText(s, cx, y);
}
const redondo = (x, px, py, w, h, r, cor) => { x.fillStyle = cor; x.beginPath(); x.roundRect(px, py, w, h, r); x.fill(); };

// lista: [{ nome, valor, img }] já ordenada; o primeiro é quem ganhou
export async function desenharCartao({ titulo, subtitulo = '', lista }) {
  await document.fonts?.load('700 60px Fredoka').catch(() => {});
  const tela = Object.assign(document.createElement('canvas'), { width: L, height: A }), x = tela.getContext('2d');
  const fundo = await carregar(IMG.cartao);
  if (fundo) {
    const k = Math.max(L / fundo.naturalWidth, A / fundo.naturalHeight), w = fundo.naturalWidth * k, h = fundo.naturalHeight * k;
    x.drawImage(fundo, (L - w) / 2, (A - h) / 2, w, h);
    x.fillStyle = '#1d153855'; x.fillRect(0, 0, L, A);
  } else {
    const g = x.createLinearGradient(0, 0, 0, A);
    g.addColorStop(0, '#6a4be0'); g.addColorStop(0.55, '#4a2b9c'); g.addColorStop(1, '#1d1538');
    x.fillStyle = g; x.fillRect(0, 0, L, A);
    for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffc21c', '#ff5d8f', '#3ad0ff', '#2ecc71'][i % 4] + '88'; x.fillRect((i * 397) % L, (i * 233) % A, 12, 22); }
  }
  const [logo, ...figuras] = await Promise.all([carregar(IMG.logo), ...lista.slice(0, 3).map((p) => carregar(p.img))]);
  caber(x, logo, L / 2, 250, 640, 220);
  texto(x, titulo, L / 2, 340, 980, 68);
  if (subtitulo) texto(x, subtitulo, L / 2, 398, 980, 38, '#ffc21c', 600);

  // pódio: o primeiro ao meio e mais alto
  const lugares = [{ cx: 540, topo: 830, cor: ['#ffe27a', '#c98a0a'] }, { cx: 220, topo: 900, cor: ['#e8ecf5', '#8d93a8'] }, { cx: 860, topo: 950, cor: ['#e0955a', '#8a4a22'] }];
  [1, 0, 2].forEach((i) => {
    const p = lista[i];
    if (!p) return;
    const { cx, topo, cor } = lugares[i];
    caber(x, figuras[i], cx, topo + 6, 260, i === 0 ? 360 : 300);
    const g = x.createLinearGradient(0, topo, 0, 1040);
    g.addColorStop(0, cor[0]); g.addColorStop(1, cor[1]);
    redondo(x, cx - 140, topo, 280, 1040 - topo, 28, g);
    texto(x, `${i + 1}.º`, cx, topo + 70, 240, 58, '#241b3a');
    texto(x, p.nome, cx, 1095, 300, 48);
    if (p.valor) texto(x, p.valor, cx, 1143, 300, 34, '#ffc21c', 600);
  });
  const resto = lista.slice(3, 9).map((p, i) => `${i + 4}.º ${p.nome}${p.valor ? ` (${p.valor})` : ''}`);
  for (let i = 0; i < resto.length; i += 3) texto(x, resto.slice(i, i + 3).join('   ·   '), L / 2, 1198 + (i / 3) * 44, 1000, 30, '#ffffffcc', 500);
  redondo(x, 240, 1268, 600, 62, 31, '#ffc21c');
  texto(x, 'Joga grátis em jogatana.com', L / 2, 1310, 560, 34, '#241b3a');
  return tela;
}

export async function partilharResultado(dados, aviso) {
  aviso('A preparar a imagem…');
  let blob;
  try { blob = await new Promise(async (ok, falha) => (await desenharCartao(dados)).toBlob((b) => (b ? ok(b) : falha(new Error('vazio'))), 'image/png')); }
  catch { return aviso('Não consegui fazer a imagem.'); }
  const ficheiro = new File([blob], 'jogatana.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [ficheiro] })) return await navigator.share({ files: [ficheiro], text: t('Joga comigo na Jogatana: https://jogatana.com') });
  } catch (e) { if (e.name === 'AbortError') return; }
  // sem partilha direta: descarrega a imagem
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'jogatana.png' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  aviso('Imagem guardada nas transferências.');
}
