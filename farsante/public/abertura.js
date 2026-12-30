// Animação de entrada, só dentro da aplicação da loja e uma vez por abertura. Um toque salta-a.
// Usa o logótipo e os bonecos escolhidos no painel.
import { NA_LOJA } from './lojas.js';
import { IMG, BONECOS_ORIGEM } from './images.js';
import { escolher } from './i18n.js';
import { API, CABECALHOS } from './config.js';

const BONECOS = ['pirata', 'rei', 'astro'];
const ler = (k) => { try { return JSON.parse(localStorage.getItem('jogatana.' + k)); } catch { return null; } };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `
#abertura{position:fixed;inset:0;z-index:9999;overflow:hidden;background:#241b3a;touch-action:none}
#abertura.ab-sai{animation:ab-sair .5s cubic-bezier(.6,0,.4,1) forwards}
@keyframes ab-sair{to{opacity:0;transform:scale(1.25)}}
#abertura .ab-palco-ab{position:absolute;left:50%;top:50%;width:390px;height:844px;margin:-422px 0 0 -195px}
#abertura img{position:absolute;max-width:none}
#abertura .ab-fundo{position:absolute;left:195px;top:330px;width:1900px;height:1900px;margin:-950px;border-radius:50%;background:radial-gradient(circle,#8b4ad8 0,#5b3fd1 22%,#3a2a78 45%,#241b3a 70%);animation:ab-abrir .8s cubic-bezier(.2,.7,.2,1) both}
@keyframes ab-abrir{from{transform:scale(0);opacity:0}}
#abertura .ab-raios{position:absolute;left:195px;top:330px;width:900px;height:900px;margin:-450px;border-radius:50%;background:repeating-conic-gradient(#ffffff14 0 9deg,#0000 9deg 24deg);-webkit-mask:radial-gradient(circle,#000 10%,#0000 65%);mask:radial-gradient(circle,#000 10%,#0000 65%);animation:ab-rodar 3s linear both,ab-aparecer .5s .35s both}
@keyframes ab-rodar{to{transform:rotate(50deg)}}
@keyframes ab-aparecer{from{opacity:0}}
#abertura .ab-marca{left:20px;width:350px;top:235px;filter:drop-shadow(0 14px 18px #0007);animation:ab-cair .85s .25s both}
@keyframes ab-cair{0%{transform:translateY(-520px) scale(.6) rotate(-8deg);opacity:0}55%{transform:translateY(18px) scale(1.08,.9);opacity:1}72%{transform:translateY(-12px) scale(.96,1.05) rotate(2deg)}100%{transform:none}}
#abertura .ab-boneco{bottom:80px;width:150px;height:auto;filter:drop-shadow(0 12px 12px #0008);transform-origin:bottom;animation:ab-saltar .75s cubic-bezier(.2,1.5,.4,1) both}
@keyframes ab-saltar{from{transform:translateY(420px) scale(.5);opacity:0}}
#abertura .ab-b0{left:8px;animation-delay:.85s}
#abertura .ab-b1{left:105px;width:180px;bottom:105px;z-index:2;animation-delay:1s}
#abertura .ab-b2{right:8px;animation-delay:1.15s}
#abertura i{position:absolute;left:181px;top:316px;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#ffc61a 55%,#d98d00);border:2px solid #ffe27a;animation:ab-voar 1.3s cubic-bezier(.15,.6,.4,1) both}
#abertura i.ab-q{border-radius:4px;border:0;width:12px;height:18px}
@keyframes ab-voar{0%{transform:translate(0,0) scale(0);opacity:0}8%{opacity:1}70%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--g));opacity:0}}
#abertura p{position:absolute;top:428px;left:0;width:100%;margin:0;text-align:center;color:#fff;font:700 21px Fredoka,system-ui,sans-serif;animation:ab-sobe .5s 1.35s both}
@keyframes ab-sobe{from{opacity:0;transform:translateY(20px)}}`;

const pedaços = () => Array.from({ length: 34 }, (_, i) => {
  const a = Math.random() * 6.283, d = 150 + Math.random() * 230;
  const cor = i % 3 ? `;background:${['#ff5fa2', '#4fd1ff', '#ffc61a', '#7ee787'][i % 4]}` : '';
  return `<i class="${i % 3 ? 'ab-q' : ''}" style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d * 1.2 + 60}px;--g:${Math.random() * 720 - 360}deg;animation-delay:${0.7 + Math.random() * 0.25}s${cor}"></i>`;
}).join('');

// as imagens do painel; na primeira vez ainda não estão guardadas no telemóvel e pedem-se ao servidor
async function capas() {
  const guardada = ler('cfg')?.capas;
  const todas = guardada ?? await Promise.race([
    fetch(`${API}/config`, { method: 'POST', headers: { 'content-type': 'application/json', ...CABECALHOS }, body: '{}' }).then((r) => r.json()).then((r) => r.capas),
    esperar(1500),
  ]).catch(() => null) ?? {};
  const lingua = escolher(navigator.languages ?? [navigator.language], localStorage.getItem('jogatana.lingua'));
  return (k) => (lingua !== 'pt' && todas[`${k}@${lingua}`]) || todas[k];
}

async function abrir() {
  const estilo = document.createElement('style');
  estilo.textContent = CSS;
  const el = document.createElement('div');
  el.id = 'abertura';
  el.setAttribute('aria-hidden', 'true');
  document.head.append(estilo);
  document.body.append(el);
  const destapar = () => document.documentElement.classList.remove('a-arrancar');
  const tirar = () => { destapar(); el.remove(); estilo.remove(); try { sessionStorage.setItem('jogatana.abertura', '1'); } catch { /* sem armazenamento */ } };
  let aSair = false;
  const sair = () => { if (aSair) return; aSair = true; destapar(); el.classList.add('ab-sai'); setTimeout(tirar, 500); };
  el.addEventListener('pointerdown', sair);
  setTimeout(sair, 5000);   // nunca fica presa
  try {
    const capa = await capas();
    const fontes = [capa('logo') ?? IMG.logo, ...BONECOS.map((b) => capa(`boneco-b-${b}`) ?? BONECOS_ORIGEM[`boneco-b-${b}`])];
    const imagens = fontes.map((src) => { const i = new Image(); i.src = src; return i; });
    await Promise.race([Promise.all(imagens.map((i) => i.decode().catch(() => {}))), esperar(1200)]);
    if (aSair) return;
    imagens[0].className = 'ab-marca';
    imagens.slice(1).forEach((i, n) => (i.className = `ab-boneco ab-b${n}`));
    el.innerHTML = '<div class="ab-fundo"></div><div class="ab-raios"></div><div class="ab-palco-ab"><p>Jogos para jogar com amigos</p></div>';
    const palco = el.lastChild;
    palco.insertAdjacentHTML('afterbegin', pedaços());
    palco.append(...imagens);
    destapar();
    // o desenho foi feito para 390×844: cresce ou encolhe para o ecrã de cada telemóvel
    palco.style.transform = `scale(${Math.min(innerWidth / 390, innerHeight / 844)})`;
    for (const x of el.querySelectorAll('.ab-fundo,.ab-raios')) Object.assign(x.style, { left: '50%', top: '39%' });
    setTimeout(sair, 2400);
  } catch { sair(); }
}

// quem abre um convite para uma sala vai direto para lá
const q = new URLSearchParams(location.search);
let visto = false;
try { visto = !!sessionStorage.getItem('jogatana.abertura'); } catch { /* sem armazenamento */ }
if (NA_LOJA && !visto && !q.has('sala') && !q.has('abrir') && !matchMedia('(prefers-reduced-motion: reduce)').matches) abrir();
else document.documentElement.classList.remove('a-arrancar');
