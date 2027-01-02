// Jogar com amigos: melhor tempo (um telemóvel), corrida (cada um no seu) e desafio por ligação.
// Corre depois do jogo.js e usa o que ele já tem ($, S, montar, abrirMapa…). Nos duelos não há ajudas.
const NIVEL_DUELO = 9;
const sairDoJogo = $('#sair').onclick;
let duelo = null, corrida = null, velAntes = null, ecraDuelo = 0;

const caixaAmigos = document.body.appendChild(document.createElement('div')); caixaAmigos.id = 'amigos';
const barrasDuelo = document.body.appendChild(document.createElement('aside')); barrasDuelo.id = 'barras';
const relogioDuelo = document.body.appendChild(document.createElement('span')); relogioDuelo.id = 'relogio';

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const nomeDe = (n) => `<b translate="no">${limpar(n)}</b>`;
const caraDe = (j) => `<img src="${window.CARRINHA.retrato(j.avatar, j.eq)}" alt="">`;
const semente = () => 1000 + Math.floor(Math.random() * 899_000);
function capaAtual() { return window.CARRINHA.capa || '../img/jogo-carrinha.webp'; }

// um ecrã por cima de tudo; os botões levam data-a="ação"
function ecraAmigos(html, acoes = {}, cheio) {
  ecraDuelo++;
  caixaAmigos.className = cheio ? 'on cheio' : 'on';
  caixaAmigos.innerHTML = html;
  caixaAmigos.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { try { ctxAudio().resume(); } catch {} acoes[b.dataset.a]?.(b); } };
}
const fecharAmigos = () => { ecraDuelo++; caixaAmigos.className = ''; caixaAmigos.innerHTML = ''; };

function velocidadeIgual(sim) {
  // todos à mesma velocidade, para o tempo ser comparável
  if (sim && velAntes === null) { velAntes = rapidez; rapidez = 2; }
  if (!sim && velAntes !== null) { rapidez = velAntes; velAntes = null; }
}
function limparDuelo() {
  if (duelo?.parar) duelo.parar();
  if (corrida) { clearInterval(corrida.relogio); window.CARRINHA.duelo({ t: 'sair', codigo: corrida.codigo }); corrida = null; }
  duelo = null; barrasDuelo.innerHTML = ''; barrasDuelo.className = ''; relogioDuelo.textContent = ''; velocidadeIgual(false);
  document.body.classList.remove('duelo');
}
// volta ao jogo normal
function sairAmigos() {
  limparDuelo(); fecharAmigos();
  if (window.CARRINHA.convidado) return window.CARRINHA.sair('./');
  montar({ n: nivel }); abrirMapa();
}
$('#sair').onclick = () => (duelo || corrida ? sairAmigos() : sairDoJogo());

// monta o parque, conta 3-2-1 e começa o relógio
function jogarDuelo({ n, semente: sem, titulo, quem, emMs = 3000, acabou }) {
  duelo?.parar?.();
  fecharAmigos(); fecharEcra(); velocidadeIgual(true);
  const d = duelo = { titulo, quem, espera: true, t0: 0 };
  montar({ n, semente: sem, duelo: d });
  const inicio = performance.now() + Math.max(0, emMs);
  let relogio = 0;
  d.parar = () => clearInterval(relogio);
  d.acabou = () => {
    d.parar(); const seg = Math.max(1, Math.round((performance.now() - d.t0) / 1000));
    relogioDuelo.textContent = `⏱️ ${mmss(seg)}`;
    setTimeout(() => duelo === d && acabou(seg), 900);
  };
  const passo = () => {
    if (duelo !== d) return d.parar();
    if (d.espera) {
      const falta = Math.ceil((inicio - performance.now()) / 1000);
      if (falta > 0) { if (relogioDuelo.textContent !== String(falta)) { relogioDuelo.textContent = falta; tom(520, .12); } relogioDuelo.className = 'conta'; return; }
      d.espera = false; d.t0 = S.inicio = performance.now(); relogioDuelo.className = ''; tom(880, .25);
    }
    relogioDuelo.innerHTML = `⏱️ ${d.quem ? nomeDe(d.quem) + ' · ' : ''}${mmss(Math.floor((performance.now() - d.t0) / 1000))}`;
  };
  relogio = setInterval(passo, 200); passo();
}

function menuAmigos() {
  const op = (classe, acao, icone, nome, sub) => `<button class="op ${classe}" data-a="${acao}"><img src="${ICONE(icone)}" alt=""><span><b>${nome}</b><small>${sub}</small></span></button>`;
  ecraAmigos(`<section class="jan"><h2>Jogar com amigos</h2><button class="x2" data-a="voltar">✕</button>${op('g', 'tempo', 'relogio', 'Melhor tempo', 'um telemóvel')}${op('b', 'corrida', 'bandeira', 'Corrida', 'cada um no seu')}${op('r', 'desafio', 'elo', 'Desafiar por ligação', 'o teu amigo joga quando quiser')}</section>`,
  { tempo: () => juntarNomes(), corrida: () => menuCorrida(), desafio: () => desafiar(dados.max, 0), voltar: fecharAmigos });
}

// ---------- melhor tempo, no mesmo telemóvel ----------
let nomes = null;
function juntarNomes(recado = '') {
  nomes ??= [window.CARRINHA.nome ?? '', ''];
  const guardar = () => caixaAmigos.querySelectorAll('input').forEach((i, k) => (nomes[k] = i.value.trim().slice(0, 14)));
  ecraAmigos(`<section><h2>⏱️ Melhor tempo</h2><p>Todos jogam o mesmo parque, um de cada vez. Ganha o mais rápido.</p>
    <ul>${nomes.map((n, i) => `<li><img src="${window.CARRINHA.retrato(i % 6)}" alt=""><input maxlength="14" value="${limpar(n)}" placeholder="Nome">${nomes.length > 2 ? `<button class="x" data-a="tirar" data-i="${i}" aria-label="Tirar">✕</button>` : ''}</li>`).join('')}</ul>
    ${recado ? `<p class="mau">${recado}</p>` : ''}
    ${nomes.length < 6 ? '<button class="f" data-a="mais">+ Juntar jogador</button>' : ''}
    <button class="v" data-a="comecar">Começar</button><button class="f" data-a="voltar">Voltar</button></section>`,
  {
    mais: () => { guardar(); nomes.push(''); juntarNomes(); },
    tirar: (b) => { guardar(); nomes.splice(+b.dataset.i, 1); juntarNomes(); },
    comecar: () => { guardar(); if (nomes.some((n) => !n)) return juntarNomes('Falta o nome de alguém.'); vezDe(semente(), 0, []); },
    voltar: menuAmigos,
  });
}
function vezDe(sem, i, tempos) {
  const nome = nomes[i], antes = tempos.at(-1);
  ecraAmigos(`<section><h2>Passa o telemóvel a ${nomeDe(nome)}</h2>
    ${antes ? `<p>${nomeDe(antes.nome)} fez <b translate="no">${mmss(antes.seg)}</b>. Consegues melhor?</p>` : '<p>Quem começa és tu.</p>'}
    <span class="t">📱👉</span><button class="v" data-a="ja">Começar</button><button class="f" data-a="sair">Sair do duelo</button></section>`,
  {
    ja: () => jogarDuelo({ n: NIVEL_DUELO, semente: sem, titulo: 'Melhor tempo', quem: nome, acabou: (seg) => {
      tempos.push({ nome, seg, avatar: i % 6 });
      if (i + 1 < nomes.length) vezDe(sem, i + 1, tempos); else podio(tempos);
    } }),
    sair: sairAmigos,
  });
}
function podio(tempos) {
  const ordem = [...tempos].sort((a, b) => a.seg - b.seg);
  confetes(); tom(523, .15); tom(784, .3, .24);
  ecraAmigos(`<section><h2>🏆 Ganhou ${nomeDe(ordem[0].nome)}!</h2>
    <ul>${ordem.map((j, i) => `<li class="${i ? '' : 'g'}">${caraDe(j)}<span class="n">${['🥇', '🥈', '🥉'][i] ?? i + 1} ${nomeDe(j.nome)}</span><span translate="no">${mmss(j.seg)}</span></li>`).join('')}</ul>
    <button class="v" data-a="outra">Desforra, outro parque</button><button class="f" data-a="sair">Sair</button></section>`,
  { outra: () => vezDe(semente(), 0, []), sair: sairAmigos });
}

// ---------- corrida, cada um no seu telemóvel ----------
function menuCorrida(recado = '') {
  ecraAmigos(`<section><h2>🏁 Corrida</h2><p>Cada um no seu telemóvel, o mesmo parque, ao mesmo tempo.</p>
    ${recado ? `<p class="mau">${limpar(recado)}</p>` : ''}
    <button class="v" data-a="criar">Criar sala</button><button data-a="codigo">Entrar com código</button><button class="f" data-a="voltar">Voltar</button></section>`,
  { criar: () => entrarSala({ t: 'criar' }), codigo: () => pedirCodigo(), voltar: menuAmigos });
}
function pedirCodigo(valor = '') {
  ecraAmigos(`<section><h2>Entrar com código</h2><input class="cod" maxlength="4" autocapitalize="characters" autocomplete="off" value="${limpar(valor)}" placeholder="----">
    <button class="v" data-a="ir">Entrar</button><button class="f" data-a="voltar">Voltar</button></section>`,
  { ir: () => entrarSala({ t: 'entrar', codigo: caixaAmigos.querySelector('input').value }), voltar: () => menuCorrida() });
}
async function entrarSala(pedido) {
  const eu = ecraDuelo;
  caixaAmigos.querySelectorAll('button').forEach((b) => (b.disabled = true));
  const r = await window.CARRINHA.duelo(pedido);
  if (eu !== ecraDuelo) return;
  if (!r?.sala) return menuCorrida(r?.erro ?? 'Sem ligação à internet.');
  const c = corrida = { codigo: r.sala.codigo, numero: r.sala.fase === 'corrida' ? r.sala.numero - 1 : r.sala.numero, jogo: 0, seg: 0, acabei: false, falhas: 0, pedindo: false, vista: '' };
  c.relogio = setInterval(() => perguntar(c), 1500);
  receberSala(c, r.sala);
}
async function perguntar(c) {
  if (c !== corrida || c.pedindo) return;
  c.pedindo = true;
  const aJogar = c.jogo && duelo && S;
  const r = await window.CARRINHA.duelo({ t: 'ver', codigo: c.codigo, pc: aJogar ? Math.round((1 - S.fila.length / S.total) * 100) : 0, fim: c.acabei });
  c.pedindo = false;
  if (c !== corrida) return;
  if (r?.sala) { c.falhas = 0; return receberSala(c, r.sala); }
  if (r?.erro || ++c.falhas > 8) { clearInterval(c.relogio); corrida = null; limparDuelo(); montar({ n: nivel }); menuCorrida(r?.erro ?? 'Sem ligação à internet.'); }
}
const linhaCorrida = (j, direita, cls = '') => `<li class="${cls}" ${j.eu ? '' : `data-a="quem" data-c="${j.codigo}"`}>${caraDe(j)}<span class="n">${nomeDe(j.nome)}${j.eu ? ' <small>(tu)</small>' : ''}</span><span>${direita}</span></li>`;
const moderarNaSala = (c) => (li) => moderarJogador(li.dataset.c, li.querySelector('.n b').textContent, '', () => { c.vista = ''; perguntar(c); });
function receberSala(c, s) {
  c.sala = s;
  const corro = s.jogadores.find((j) => j.eu)?.corre;
  if (corro && s.fase === 'corrida' && s.numero > c.numero) {
    // começou uma corrida
    Object.assign(c, { numero: s.numero, jogo: s.numero, acabei: false, vista: '' });
    jogarDuelo({ n: s.nivel, semente: s.semente, titulo: 'Corrida', emMs: s.faltam, acabou: () => { c.acabei = true; perguntar(c); mostrarChegada(c); } });
  }
  if (s.fase === 'sala' || !corro) return salaEspera(c);
  if (s.fase === 'fim') return mostrarChegada(c, true);
  if (c.acabei) return mostrarChegada(c);
  barrasDuelo.className = 'on';
  barrasDuelo.innerHTML = s.jogadores.filter((j) => j.corre).map((j, i) => `<span><em translate="no">${j.eu ? '⭐' : ''}${limpar(j.nome)}</em><i><b style="width:${j.eu && duelo && S ? Math.round((1 - S.fila.length / S.total) * 100) : j.pc}%;background:${['#45d67e', '#ff4f8b', '#35c3f0', '#ffc531', '#b277ff', '#ff9a3d'][i % 6]}"></b></i><u>${j.seg !== null ? '🏁' : j.fora ? '💤' : `${j.pc}%`}</u></span>`).join('');
}
function salaEspera(c) {
  const s = c.sala, chave = 'sala' + JSON.stringify([s.dono, s.jogadores.map((j) => [j.codigo, j.fora])]);
  if (c.vista === chave) return;
  c.vista = chave;
  ecraAmigos(`<section><h2>Sala da corrida</h2><p>Diz este código aos teus amigos:</p><span class="cod" translate="no">${s.codigo}</span>
    <button class="z" data-a="partilhar">Partilhar no WhatsApp</button>
    <ul>${s.jogadores.map((j) => linhaCorrida(j, j.fora ? '💤' : '✔')).join('')}</ul>
    ${s.dono ? '<button class="v" data-a="comecar">Começar a corrida</button>' : '<p>À espera que a corrida comece…</p>'}
    <button class="f" data-a="sair">Sair da sala</button></section>`,
  {
    partilhar: () => partilharTexto(`🏁 ${window.CARRINHA.traduzir('Corrida na Carrinha Cheia! Entra com o código')} ${s.codigo}: ${location.origin}/carrinha/?corrida=${s.codigo}`),
    comecar: () => comecarCorrida(c), sair: sairAmigos, quem: moderarNaSala(c),
  });
}
async function comecarCorrida(c) {
  const r = await window.CARRINHA.duelo({ t: 'comecar', codigo: c.codigo });
  if (c !== corrida) return;
  if (r?.sala) return receberSala(c, r.sala);
  aviso(r?.erro ?? 'Sem ligação à internet.', 2500);
}
function mostrarChegada(c, acabou) {
  const s = c.sala;
  if (c.acabei && !acabou && s.fase === 'corrida' && !s.jogadores.some((j) => j.seg !== null)) return;
  const ordem = s.jogadores.filter((j) => j.corre).sort((a, b) => (a.seg ?? 1e9) - (b.seg ?? 1e9) || b.pc - a.pc);
  const chave = 'fim' + JSON.stringify([acabou, s.dono, ordem.map((j) => [j.codigo, j.seg, j.pc])]);
  if (c.vista === chave) return;
  c.vista = chave;
  if (acabou) { duelo?.parar?.(); duelo = null; document.body.classList.add('duelo'); relogioDuelo.textContent = ''; }
  barrasDuelo.className = ''; barrasDuelo.innerHTML = '';
  const primeiro = ordem[0];
  ecraAmigos(`<section><h2>${primeiro.seg === null ? '🏁 Acabou o tempo' : primeiro.eu ? '🏁 Chegaste primeiro!' : `🏁 ${nomeDe(primeiro.nome)} chegou primeiro!`}</h2>
    <ul>${ordem.map((j, i) => linhaCorrida(j, j.seg !== null ? `<span translate="no">${mmss(j.seg)}</span>` : acabou ? `<small>ficou a</small> ${j.pc}%` : '…', i || j.seg === null ? '' : 'g').replace('<span class="n">', `<span class="n">${['🥇', '🥈', '🥉'][i] ?? ''} `)).join('')}</ul>
    ${acabou ? (s.dono ? '<button class="v" data-a="outra">Outra corrida</button>' : '<p>Quem criou a sala pode começar outra.</p>') : '<p>Os outros ainda estão a caminho…</p>'}
    <button class="f" data-a="sair">Sair</button></section>`,
  { outra: () => comecarCorrida(c), sair: sairAmigos, quem: moderarNaSala(c) });
}

// ---------- desafio por ligação ----------
async function partilharTexto(texto) {
  if (navigator.share) { try { await navigator.share({ text: texto }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}
async function mandarDesafio(n, seg) {
  const r = await window.CARRINHA.desafio();
  if (!r?.eu) return aviso(r?.erro ?? 'Sem ligação à internet.', 2500);
  const T = window.CARRINHA.traduzir;
  partilharTexto(`⚔️ ${T(`Fiz o nível ${n} da Carrinha Cheia em ${mmss(seg)}. Consegues melhor?`)} ${location.origin}/carrinha/?desafio=${n}-${seg}&de=${r.eu}`);
}
// seg = 0: primeiro joga o nível sem ajudas; esse é o tempo a bater
function desafiar(n, seg) {
  if (seg) return mandarDesafio(n, seg);
  $('#painel').classList.remove('on');
  ecraAmigos(`<section><h2>⚔️ Desafiar um amigo</h2><p>Joga o nível <b translate="no">${n}</b> sem ajudas. O teu tempo é o que o teu amigo tem de bater.</p>
    <button class="v" data-a="ja">Começar</button><button class="f" data-a="voltar">Voltar</button></section>`,
  {
    ja: () => jogarDuelo({ n, titulo: `Nível ${n}`, acabou: (t) => ecraAmigos(`<section><h2>Feito!</h2><p>O teu tempo</p><span class="t" translate="no">${mmss(t)}</span>
      <button class="z" data-a="mandar">Mandar o desafio</button><button class="v" data-a="outra">Tentar outra vez</button><button class="f" data-a="sair">Sair</button></section>`,
      { mandar: () => mandarDesafio(n, t), outra: () => desafiar(n, 0), sair: sairAmigos }) }),
    voltar: () => (duelo ? sairAmigos() : menuAmigos()),
  });
}
async function abrirDesafio(n, seg, de) {
  ecraAmigos('<section><h2>⚔️ A abrir o desafio…</h2></section>', {}, true);
  const r = await window.CARRINHA.desafio(de);
  if (!r || r.erro) return ecraAmigos(`<section><h2>⚔️ Desafio</h2><p>${limpar(r?.erro ?? 'Sem ligação à internet.')}</p><button class="v" data-a="sair">Voltar</button></section>`, { sair: sairAmigos }, true);
  const outro = r.de, dele = outro ? nomeDe(outro.nome) : 'O teu amigo', meu = r.eu && outro?.codigo === r.eu;
  const aceitar = () => jogarDuelo({ n, titulo: `Nível ${n}`, acabou: (t) => {
    const ganhei = t < seg, convidado = window.CARRINHA.convidado;
    if (ganhei) { confetes(); tom(523, .15); tom(784, .3, .24); }
    ecraAmigos(`<section><h2>${ganhei ? '🎉 Ganhaste o desafio!' : '😅 Quase! Tenta outra vez'}</h2>
      <ul><li class="${ganhei ? 'g' : ''}">${window.CARRINHA.eu ? caraDe(window.CARRINHA.eu) : '<img src="' + window.CARRINHA.retrato(1) + '" alt="">'}<span class="n">Tu</span><span translate="no">${mmss(t)}</span></li>
      <li class="${ganhei ? '' : 'g'}">${caraDe(outro ?? { avatar: 0 })}<span class="n">${outro ? nomeDe(outro.nome) : 'O teu amigo'}</span><span translate="no">${mmss(seg)}</span></li></ul>
      ${convidado ? '<p>Cria a tua conta grátis para guardares os níveis e mandares o teu tempo de volta.</p><button class="v" data-a="conta">Criar conta grátis</button>' : '<button class="z" data-a="mandar">Mandar o teu tempo de volta</button>'}
      <button class="${convidado ? 'f' : 'v'}" data-a="outra">Tentar outra vez</button><button class="f" data-a="sair">${convidado ? 'Sair' : 'Continuar a jogar'}</button></section>`,
    { conta: () => window.CARRINHA.sair('./?jogo=carrinha'), mandar: () => mandarDesafio(n, t), outra: aceitar, sair: sairAmigos });
  } });
  ecraAmigos(`<img class="capa" src="${capaAtual()}" alt="Carrinha Cheia"><section><h2>${meu ? 'O teu desafio' : `${dele} desafia-te!`}</h2><p>Nível <b translate="no">${n}</b> · tempo a bater</p><span class="t" translate="no">${mmss(seg)}</span>
    <button class="v" data-a="ja">Aceitar o desafio</button><button class="f" data-a="sair">Agora não</button></section>`, { ja: aceitar, sair: sairAmigos }, true);
}

// quem abriu uma ligação de desafio ou de corrida
(() => {
  const q = new URLSearchParams(location.search), d = /^(\d{1,3})-(\d{1,4})$/.exec(q.get('desafio') ?? ''), sala = q.get('corrida');
  if (!d && !sala) return;
  history.replaceState(null, '', location.pathname);
  if (d && +d[1] >= 1 && +d[2] >= 1) return abrirDesafio(+d[1], +d[2], q.get('de'));
  if (sala && !window.CARRINHA.convidado) entrarSala({ t: 'entrar', codigo: sala });
})();
