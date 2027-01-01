// O menu dos Papões: entrada, skins e classificação. Os dados vêm sempre do servidor.
import { SKINS, SKIN } from './skins.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function criarMenu({ imagens, dados, pedir, jogar, avisar }) {
  const el = document.querySelector('#menu'), fechar = document.querySelector('#fechar');
  let d = dados, ecra = 'entrada', aba = 'moedas', ocupado = false;
  const fotos = new Map(), urls = new Map();

  // cada skin: a fotografada em 3D, ou a que foi posta no painel (recortada em bola)
  const carregar = (src) => new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const redonda = (i) => { const q = document.createElement('canvas'); q.width = q.height = 512; const g = q.getContext('2d'), m = 512 * .03; g.beginPath(); g.arc(256, 256, 256 - m, 0, 7); g.clip(); const l = Math.min(i.width, i.height); g.drawImage(i, (i.width - l) / 2, (i.height - l) / 2, l, l, m, m, 512 - 2 * m, 512 - 2 * m); return q; };
  const pronto = Promise.all(Object.entries(d.capas ?? {}).map(async ([id, src]) => {
    const i = await carregar(/^(data:|https?:)/.test(src) ? src : `../${src}`);
    if (i && SKIN[id]) fotos.set(id, [redonda(i), redonda(i)]);
  }));
  const foto = (id) => { if (!fotos.has(id)) fotos.set(id, imagens.skin(id)); return fotos.get(id); };
  const url = (id) => { if (!urls.has(id)) urls.set(id, foto(id)[0].toDataURL()); return urls.get(id); };
  const minha = () => (SKIN[d.skin] ? d.skin : 'amarelo');

  const moedas = () => `<div class="pill moedas">🪙 ${d.moedas.toLocaleString('pt-PT')}</div>`;
  function entrada() {
    return `<div class="pill rec">🏆 Recorde: ${d.recorde}</div>${moedas()}
      <div class="entrada">
        <h1>Papões</h1>
        <div class="eu"><img src="${url(minha())}" alt=""><button type="button" class="b roxo" data-m="skins">Mudar skin</button></div>
        <div class="acoes">
          <form class="nome"><input maxlength="14" value="${esc(d.nome)}" aria-label="O teu nome no jogo" enterkeyhint="done"><span>✏️</span></form>
          <button type="button" class="b jogar" data-m="jogar">▶ Jogar</button>
          <div class="par"><button type="button" class="b azul" data-m="classificacao">🏅 Classificação</button><a class="b verde" href="../?abrir=amigos">👥 Amigos</a></div>
          <p class="virar">📱↻ Joga-se melhor com o telemóvel deitado.</p>
        </div>
      </div>`;
  }
  function skins() {
    const lista = SKINS.filter((s) => (aba === 'moedas' ? !s.caixa : aba === 'caixas' ? s.caixa : d.minhas.includes(s.id)));
    const botao = (s) => (minha() === s.id ? '<span class="p usar">✓ A usar</span>'
      : d.minhas.includes(s.id) ? `<button type="button" class="p usar2" data-usar="${s.id}">Usar</button>`
        : s.caixa ? '<span class="p caixa">🎁 Só em caixas</span>' : `<button type="button" class="p" data-comprar="${s.id}">🪙 ${s.preco}</button>`);
    return `${moedas()}<h2>Skins</h2>
      <div class="abas">${[['moedas', 'Com moedas'], ['caixas', 'Das caixas'], ['minhas', 'As minhas']].map(([v, n]) => `<button type="button" class="${aba === v ? 'on' : ''}" data-aba="${v}">${n}</button>`).join('')}</div>
      <div class="cartas">${lista.map((s) => `<div class="carta"><img src="${url(s.id)}" alt=""><b>${s.nome}</b><small>${s.nota}</small>${botao(s)}</div>`).join('')}</div>
      ${aba === 'caixas' ? '<p class="nota">Vão sair nas caixas quando o jogo abrir a toda a gente.</p>' : ''}`;
  }
  function classificacao() {
    return `${moedas()}<h2>Classificação</h2><p class="nota">Tu e os teus amigos, pelo maior tamanho.</p>
      <ol class="lista">${d.classificacao.map((j, i) => `<li class="${j.eu ? 'eu' : ''}"><i>${i + 1}.º</i><img src="${url(SKIN[j.skin] ? j.skin : 'amarelo')}" alt=""><span>${esc(j.nome)}</span><b>${j.recorde}</b></li>`).join('')}</ol>`;
  }
  function pintar() {
    el.className = `m-${ecra}`;
    el.innerHTML = { entrada, skins, classificacao }[ecra]();
  }
  function abrir(qual = 'entrada') { ecra = qual; el.hidden = false; pintar(); }

  async function mandar(corpo) {
    if (ocupado) return;
    ocupado = true;
    const r = await pedir(corpo);
    ocupado = false;
    if (!r || r.fechado || r.moedas === undefined) return avisar(r?.erro ?? 'Sem ligação. Tenta outra vez.');
    d = r;
    if (r.erro) avisar(r.erro);
    if (!el.hidden && !el.contains(document.activeElement?.closest?.('input'))) pintar();
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m === 'jogar') { el.querySelector('input')?.blur(); return jogar(); }
    if (b.dataset.m) return abrir(b.dataset.m);
    if (b.dataset.aba) { aba = b.dataset.aba; return pintar(); }
    if (b.dataset.usar) return mandar({ usar: b.dataset.usar });
    // compra: o primeiro toque pergunta, o segundo confirma
    if (b.dataset.comprar) {
      if (d.moedas < SKIN[b.dataset.comprar].preco) return avisar('Não tens moedas suficientes.');
      if (!b.dataset.certeza) { b.dataset.certeza = '1'; b.textContent = 'Comprar?'; return; }
      return mandar({ comprar: b.dataset.comprar });
    }
  });
  el.addEventListener('submit', (e) => { e.preventDefault(); e.target.querySelector('input').blur(); });
  el.addEventListener('change', (e) => { if (e.target.matches('input')) { const n = e.target.value.trim(); if (n.length >= 2) { d.nome = n; mandar({ nome: n }); } else e.target.value = d.nome; } });
  // o ✕ volta atrás dentro do menu; na entrada sai do jogo
  fechar.addEventListener('click', (e) => { if (!el.hidden && ecra !== 'entrada') { e.preventDefault(); abrir(); } });

  return {
    pronto, abrir,
    fechar: () => (el.hidden = true),
    meu: () => foto(minha()),
    nome: () => d.nome,
    recorde: () => d.recorde,
    bateu: (m) => { d.recorde = m; mandar({ recorde: m }); },
  };
}
