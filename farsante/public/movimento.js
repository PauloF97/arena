// Transições entre ecrãs e resposta ao toque. Só aspeto: nada aqui muda o jogo.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let sentido = 'frente';
export const marcarSentido = (s) => { sentido = s; };

// ecrãs em que o dedo manda: entram sem efeitos
const SEM_EFEITOS = ['revelar', 'testa-jogo'];

// guarda o ecrã antigo por um instante para ele sair enquanto o novo entra
export function sair(app, proxima) {
  document.querySelectorAll('.saida').forEach((x) => x.remove());
  if (calmo.matches || !app.firstChild || SEM_EFEITOS.some((c) => app.classList.contains(c) || proxima.includes(c))) return;
  const fora = document.createElement('div');
  fora.className = `saida ${app.className.replace('entra', '')} para-${sentido}`;
  fora.setAttribute('aria-hidden', 'true');
  const dentro = document.createElement('div');
  dentro.style.marginTop = `${-scrollY}px`;
  dentro.append(...app.childNodes);
  dentro.querySelectorAll('.barra-nav, .confetis, .abertura').forEach((x) => x.remove());
  dentro.querySelectorAll('[id], [data-a]').forEach((x) => { x.removeAttribute('id'); x.removeAttribute('data-a'); });
  fora.append(dentro);
  app.after(fora);
  setTimeout(() => fora.remove(), 230);
}

export function entrar(app) {
  if (SEM_EFEITOS.some((c) => app.classList.contains(c))) return;
  app.dataset.sentido = sentido;
  sentido = 'frente';
  void app.offsetWidth;
  app.classList.add('entra');
  // tira a classe no fim, para um redesenho do mesmo ecrã não voltar a animar
  clearTimeout(entrar.t);
  entrar.t = setTimeout(() => app.classList.remove('entra'), 520);
}

// esvazia um sítio (folha, diálogo) deixando o que lá estava desvanecer por um instante
export function esbater(el) {
  if (calmo.matches || !el.firstChild) { el.innerHTML = ''; return; }
  const fora = document.createElement('div');
  fora.className = 'a-sair';
  fora.setAttribute('aria-hidden', 'true');
  fora.append(...el.childNodes);
  fora.querySelectorAll('[id], [data-a]').forEach((x) => { x.removeAttribute('id'); x.removeAttribute('data-a'); });
  el.after(fora);
  setTimeout(() => fora.remove(), 270);
}

const INCLINAM = '.jogo:not(.breve), .pack, .caixa3d, .baralho, .modo, .cartao, .item, .cat, .voto';
let premido = null;
const largar = () => { premido?.classList.remove('inclina'); premido = null; };

export function iniciarToque() {
  // o cartão inclina-se para o lado onde o dedo carrega
  document.addEventListener('pointerdown', (e) => {
    largar();
    const el = e.target.closest(INCLINAM);
    if (!el || el.disabled || calmo.matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 7).toFixed(1)}deg`);
    el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(1)}deg`);
    el.classList.add('inclina');
    premido = el;
  }, { passive: true });
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, largar, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-a]')) navigator.vibrate?.(8); });
  // profundidade: as capas dos jogos mexem-se com a inclinação do telemóvel (no iPhone precisa de licença, fica parado)
  let pendente = false;
  addEventListener('deviceorientation', (e) => {
    if (pendente || calmo.matches || e.gamma == null) return;
    pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      const limitar = (v) => Math.max(-1, Math.min(1, v)).toFixed(2);
      document.documentElement.style.setProperty('--gx', limitar(e.gamma / 25));
      document.documentElement.style.setProperty('--gy', limitar((e.beta - 45) / 25));
    });
  });
}
