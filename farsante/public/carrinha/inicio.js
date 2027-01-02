// O menu que abre com o jogo: jogar, desafios, recompensa diária, eventos e o resto.
// Corre depois do jogo.js e do amigos.js e usa o que eles já têm ($, S, dados, painel…).
// os cenários podem ser trocados no painel: um ao alto por estação e um horizontal para PC e tablet
const fundo = (id, ficheiro) => { try { return JSON.parse(localStorage.getItem('jogatana.cfg')).capas[id] ?? ficheiro; } catch { return ficheiro; } };

// ---------- recompensa de cada dia: sete dias; quem falha um continua onde estava ----------
// cada semana de prémios é diferente; ao fim de quatro volta à primeira
const SEMANAS = [
  [['desfazer', 1], ['ordenar', 1], ['remix', 1], ['desfazer', 1], ['heli', 1], ['ordenar', 1], ['todas', 1]],
  [['remix', 1], ['desfazer', 1], ['heli', 1], ['ordenar', 1], ['remix', 1], ['desfazer', 2], ['todas', 1]],
  [['ordenar', 1], ['heli', 1], ['desfazer', 1], ['remix', 1], ['ordenar', 1], ['heli', 1], ['todas', 1]],
  [['heli', 1], ['remix', 1], ['ordenar', 1], ['desfazer', 1], ['remix', 1], ['heli', 2], ['todas', 2]],
];
const semanaDePremios = (n) => SEMANAS[Math.floor(n / 7) % SEMANAS.length];
const recompensa = () => (dados.recompensa ??= { dia: 0, n: 0 });
const porReceber = () => recompensa().dia !== hoje();
const textoPremio = (ajuda, n) => (ajuda === 'todas' ? `<span>+${n} de cada ajuda</span>` : `+${n} <span>${AJUDA_NOME[ajuda]}</span>`);
function darAjuda(ajuda, n) { for (const q in dados.ajudas) if (ajuda === 'todas' || q === ajuda) dados.ajudas[q] += n; }

function janela(html) {
  const p = $('#painel');
  p.innerHTML = `<div class="jan">${html}</div>`;
  p.classList.add('on');
  p.querySelector('.x').onclick = () => p.classList.remove('on');
  return p;
}
function abrirRecompensa() {
  const r = recompensa(), falta = porReceber(), n = falta ? r.n : Math.max(0, r.n - 1), atual = n % 7;
  const dia = ([ajuda, n], i) => {
    const classe = `dia${i < atual || (!falta && i === atual) ? ' ok' : ''}${falta && i === atual ? ' hoje' : ''}`;
    if (i === 6) return `<div class="${classe} sete"><span>Dia 7</span><img src="${ICONE('bau')}" alt=""><b>${textoPremio(ajuda, n)}</b></div>`;
    return `<div class="${classe}"><span>Dia ${i + 1}</span><b translate="no">+${n}</b><span>${AJUDA_NOME[ajuda]}</span></div>`;
  };
  const p = janela(`<h2>Recompensa diária</h2><button class="x" aria-label="Fechar">✕</button><div class="dias">${semanaDePremios(n).map(dia).join('')}</div><button class="amarelo">${falta ? 'Receber' : 'Volta amanhã'}</button>`);
  p.querySelector('.amarelo').onclick = () => {
    p.classList.remove('on');
    if (!porReceber()) return;
    const [ajuda, n] = semanaDePremios(r.n)[r.n % 7];
    r.dia = hoje(); r.n++;
    darAjuda(ajuda, n); guardar(); pintarBarra(); pintarInicio();
    avisoDesafio('Recompensa diária', textoPremio(ajuda, n));
    // a seguir aparecem os desafios do dia
    if (!desafios().visto) setTimeout(abrirMissoes, 900);
  };
}

// ---------- eventos: um por mês, com o tema da estação ----------
const ESTACOES = { inverno: ['Evento de Inverno', 'floco', 'Passa níveis e junta flocos.'], primavera: ['Evento da Primavera', 'flor', 'Passa níveis e junta flores.'], verao: ['Evento de Verão', 'concha', 'Passa níveis e junta conchas.'], outono: ['Evento de Outono', 'folha', 'Passa níveis e junta folhas.'] };
// os prémios do evento mudam todos os meses: roda a ordem das ajudas e as quantidades (12 meses diferentes)
const QUANTOS = [[1, 1, 2, 2], [1, 2, 1, 2], [2, 1, 2, 2]];
function marcosDoMes(mes = esteMes()) {
  const m = (mes - 1) % 12, ordem = ['desfazer', 'ordenar', 'remix', 'heli'], q = QUANTOS[Math.floor(m / 4)];
  return [10, 25, 45, 70].map((meta, i) => [meta, i === 3 ? 'todas' : ordem[(m + i) % 4], q[i]]);
}
const estacaoDoAno = (mes = new Date(agora()).getMonth() + 1) => (mes === 12 || mes < 3 ? 'inverno' : mes < 6 ? 'primavera' : mes < 9 ? 'verao' : 'outono');
const esteMes = () => { const d = new Date(agora()); return d.getFullYear() * 12 + d.getMonth() + 1; };
function evento() {
  if (dados.evento?.mes !== esteMes()) dados.evento = { mes: esteMes(), pontos: 0, dados: 0 };
  return dados.evento;
}
function acabaEm() {
  const d = new Date(agora()), fim = new Date(d.getFullYear(), d.getMonth() + 1, 1), h = Math.max(1, Math.ceil((fim - d) / 3_600_000));
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}
// chamado quando se passa um nível
function pontosEvento(estrelas) {
  const e = evento(), [nome] = ESTACOES[estacaoDoAno()];
  e.pontos = Math.min(999, e.pontos + (estrelas === 3 ? 2 : 1));
  const marcos = marcosDoMes(e.mes);
  while (e.dados < marcos.length && e.pontos >= marcos[e.dados][0]) {
    const [, ajuda, n] = marcos[e.dados++];
    darAjuda(ajuda, n); avisoDesafio(nome, textoPremio(ajuda, n));
  }
}
function abrirEvento() {
  const e = evento(), qual = estacaoDoAno(), [nome, marca, texto] = ESTACOES[qual];
  const marco = ([meta, ajuda, n], i) => `<li class="${i < e.dados ? 'ok' : ''}"><span translate="no">${miniIcone(marca)} ${meta}</span><em>${textoPremio(ajuda, n)}</em><i>${i < e.dados ? '✓' : miniIcone(i === 3 ? 'prenda' : 'cadeado')}</i></li>`;
  const p = janela(`<h2>${nome}</h2><button class="x" aria-label="Fechar">✕</button><div class="ev-topo"><img src="${ICONE(qual)}" alt=""><span><span>${texto}</span><br><span>1 por nível, 2 com 3 estrelas.</span><br><b>⏱️ <span>Acaba em</span> <span translate="no">${acabaEm()}</span></b></span></div><div class="bar-ev"><i style="width:${Math.min(100, e.pontos / 70 * 100)}%"></i></div><p class="tenho" translate="no">${miniIcone(marca)} ${e.pontos}</p><ul class="marcos">${marcosDoMes(e.mes).map(marco).join('')}</ul><button class="amarelo">Jogar ▶</button>`);
  p.querySelector('.amarelo').onclick = () => { p.classList.remove('on'); jogarDoMenu(); };
}

// ---------- o menu ----------
const noMenu = () => $('#inicio').classList.contains('on');
// o nível que está a meio; se já foi passado, o próximo
const nivelAJogar = () => (S && !S.fim && S.modo.n && !S.modo.duelo && !S.modo.semente ? S.modo.n : dados.max);
function jogarDoMenu() {
  const n = nivelAJogar();
  if (S && !S.fim && S.modo.n === n && !S.modo.duelo && !S.modo.semente) { fecharEcra(); montarMundo(cenarioDe(S)); novidades(); }
  else jogarNivel(n);
}
function pintarInicio() {
  const m = $('#inicio');
  if (!noMenu()) return;
  const botao = (classe, icone, nome, extra = '') => `<button class="${classe}" data-ir="${classe.split(' ')[0]}"><img src="${ICONE(icone)}" alt="">${extra}<span>${nome}</span></button>`;
  const marca = (v) => (v ? `<u>${v}</u>` : ''), [nomeEvento] = ESTACOES[estacaoDoAno()], faltam = 3 - feitos();
  m.innerHTML = `<div class="fundo-i ${estacaoDoAno()}"><picture><source media="(min-width:760px) and (min-aspect-ratio:1/1)" srcset="${estacaoDoAno() === 'inverno' ? fundo('largo-inverno', 'menu-largo-inverno.webp') : fundo('largo-inicio', 'menu-largo.webp')}"><img src="${fundo(`inicio-${estacaoDoAno()}`, `menu-${estacaoDoAno()}.webp`)}" alt=""></picture><svg viewBox="0 0 150 60" aria-hidden="true"><path id="arco" d="M12 44 Q75 16 138 44" fill="none"/><text><textPath href="#arco" startOffset="50%" text-anchor="middle">ESTAÇÃO</textPath></text></svg></div>
    <div class="topo-i"><button class="perfil" data-ir="podio"><span class="av"><img src="${window.CARRINHA.retrato(1)}" alt=""><b>${dados.max}</b></span><span class="nm"><strong translate="no">${limpar(window.CARRINHA.nome ?? '')}</strong><em translate="no">⭐ ${totalEstrelas()}</em></span></button><button class="rd" data-ir="sair" aria-label="Fechar">✕</button><button class="rd" data-ir="defs" aria-label="Definições"><img src="${ICONE('roda')}" alt=""></button></div>
    <div class="col e">${botao('recompensa', 'calendario', 'Recompensa diária', marca(porReceber() ? '!' : ''))}${botao('missoes', 'missoes', 'Missões', marca(faltam || ''))}${botao('eventos', 'evento', 'Eventos', `<i translate="no">⏱ ${acabaEm()}</i>`)}</div>
    <div class="col d">${botao('garagem', 'van', 'Garagem')}${window.CARRINHA.loja() ? botao('loja', 'loja', 'Loja') : ''}${botao('comamigos', 'amigos', 'Amigos')}</div>
    <button class="jog" data-ir="jogar"><span><b>Jogar</b><small>Nível ${nivelAJogar()}</small></span><em>▶</em></button>
    <div class="doca"><nav>${botao('mapa', 'mapa', 'Mapa')}${botao('podio', 'taca', 'Classificação')}${botao('dia', 'desafios', 'Desafio do dia', marca(dados.diario.dia === hoje() ? '✓' : ''))}</nav>
    <button class="faixa" data-ir="eventos"><img src="${ICONE(estacaoDoAno())}" alt=""><span><b>${nomeEvento}</b><small>Passa níveis e ganha ajudas!</small></span><em>Participar</em></button></div>`;
  const ir = {
    jogar: jogarDoMenu, sair: () => $('#sair').click(), defs: () => abrirDefinicoes(true),
    recompensa: abrirRecompensa, missoes: abrirMissoes, eventos: abrirEvento, loja: lojaAjudas, comamigos: menuAmigos,
    mapa: () => passagem(abrirMapa), dia: () => (dados.diario.dia === hoje() ? abrirMissoes() : jogarDiario()),
    garagem: () => { deMenu = true; passagem(() => { m.classList.remove('on'); abrirGaragem('v'); }); },
    podio: () => { deMenu = true; m.classList.remove('on'); abrirClassificacao(); },
  };
  m.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = ir[b.dataset.ir]));
}
function abrirInicio() {
  deMenu = true;
  $('#painel').classList.remove('on'); $('#mapa').classList.remove('on');
  $('#inicio').classList.add('on'); pintarInicio();
}
document.body.insertAdjacentHTML('beforeend', '<section id="inicio"></section>');
// fechar uma janela atualiza os avisos do menu
new MutationObserver(() => { if (!$('#painel').classList.contains('on')) pintarInicio(); }).observe($('#painel'), { attributes: true, attributeFilter: ['class'] });
$('#menu').onclick = () => { if (!S?.modo.duelo) passagem(abrirInicio); };
if (comMenu) {
  abrirInicio();
  // uma vez por dia: primeiro a recompensa, depois os desafios
  if (porReceber()) abrirRecompensa(); else if (!desafios().visto) abrirMissoes();
}
