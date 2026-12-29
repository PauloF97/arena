// Eu Nunca e Quem É Mais Provável: um só telemóvel, com os nomes do grupo.
import { enumerar } from './i18n.js';
import { tocar } from './sons.js';
import { botaoRegras, botaoAjuda } from './regras.js';
import { IMG, desenhoBaralho } from './images.js';
import { baralhar, fila } from './testa.js';

const MAX = 20, MIN_CARTAS = 5;
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('jogatana.grupo.' + k)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem('jogatana.grupo.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };

export const JOGOS_GRUPO = {
  nunca: {
    nome: 'Eu Nunca', inicio: 'Eu nunca…', minimo: 2, defeito: 'n-leve', exemplo: 'adormeci no cinema',
  },
  provavel: {
    nome: 'Quem É Mais Provável', inicio: 'Quem é mais provável…', minimo: 3, defeito: 'p-amigos', exemplo: 'ficar rico',
  },
};

// quem ficou em cada lugar e que perguntas ganhou (função pura, para os testes)
export function premios(nomes, respostas) {
  const votos = nomes.map(() => 0), ganhas = nomes.map(() => []);
  for (const r of respostas) {
    r.votos.forEach((n, i) => (votos[i] += n));
    const max = Math.max(...r.votos);
    if (max > 0) r.votos.forEach((n, i) => n === max && ganhas[i].push(r.pergunta));
  }
  const maior = Math.max(...ganhas.map((g) => g.length)), menor = Math.min(...votos);
  return nomes.map((nome, i) => ({
    i, nome, votos: votos[i], ganhas: ganhas[i],
    titulo: maior > 0 && ganhas[i].length === maior ? 'Estrela do grupo' : votos[i] === menor ? 'Discrição total' : ganhas[i].length ? 'Sempre nas bocas' : 'Na sombra',
  })).sort((a, b) => b.ganhas.length - a.ganhas.length || b.votos - a.votos);
}

export function criarGrupo({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, gratis, premiados, trancados, guardarNomes, ganhar, partilhar, fimNoite }) {
  let vidas = ler('vidas', 5), rondas = ler('rondas', 10), secreto = ler('secreto', true);
  let editar = null, p = null;
  const jogo = () => JOGOS_GRUPO[E.jogo];
  const vibrar = (ms) => navigator.vibrate?.(ms);
  const proprias = () => ler('proprias', []).filter((b) => b.jogo === E.jogo);
  const todos = () => [...proprias().map((b) => ({ ...b, emoji: '✏️', cor: 5, lema: 'As vossas cartas', minha: true })), ...gratis(E.jogo), ...premiados(E.jogo)];
  const escolha = () => ler('escolha.' + E.jogo, [jogo().defeito]);
  const escolhidos = () => todos().filter((b) => escolha().includes(b.id) && b.palavras.length >= MIN_CARTAS);
  const nomes = () => E.nomes.map((n) => n.trim()).filter(Boolean);
  const retrato = (i) => `<img src="${IMG.avatares[i % IMG.avatares.length]}" alt="">`;

  const cabecalho = (t, direita = '<span class="icb"></span>') => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1>${direita}</header>`;
  const carta = (b) => { const on = escolha().includes(b.id); return `<button class="baralho cor${Number(b.cor) || 0} ${on ? 'on' : ''}" data-a="grupoBaralho" data-v="${b.id}" aria-pressed="${on}">${desenhoBaralho(b.id, esc(b.emoji))}<b>${esc(b.nome)}</b><small>${esc(b.lema)}</small></button>`; };
  const abas = (lista, atual, acao) => `<div class="abas">${lista.map(([v, t]) => `<button class="${v === atual ? 'on' : ''}" data-a="${acao}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const frase = (nova) => `<div class="frase cor${p.cor} ${nova ? 'nova' : ''}"><small>${jogo().inicio}</small><p class="${p.atual.length > 60 ? 'longa' : ''}">${esc(p.atual)}${E.jogo === 'nunca' ? '' : '?'}</p></div>`;

  function escolherNomes() {
    ecra(null, 'grelha', `${cabecalho('Quem joga?', botaoAjuda(E.jogo))}
      <div class="lista">${E.nomes.map((n, i) => `<div class="pilula nome"><span class="num">${i + 1}</span><input data-gnome="${i}" value="${esc(n)}" maxlength="14" autocomplete="off" placeholder="Nome do jogador ${i + 1}">${E.nomes.length > jogo().minimo ? `<button class="x" data-a="grupoTirar" data-i="${i}" aria-label="Remover">✕</button>` : ''}</div>`).join('')}
        ${E.nomes.length < MAX ? '<button class="pilula mais" data-a="grupoJuntar"><span>＋</span> Adicionar jogador</button>' : ''}</div>
      <footer>${botao('grupoOpcoes', 'Continuar', 'claro')}<small>Mínimo ${jogo().minimo} jogadores</small></footer>`);
    document.querySelectorAll('#app [data-gnome]').forEach((campo) => campo.addEventListener('input', () => { E.nomes[Number(campo.dataset.gnome)] = campo.value; guardarNomes(); }));
  }

  const ECRAS = {
    grupo() {
      const n = escolhidos().length;
      ecra(null, 'grelha', `${cabecalho(jogo().nome)}
        ${botaoRegras(E.jogo)}${botao('online', '🌍 Cada um no seu telemóvel', 'fantasma')}
        <p class="centro">Escolham um ou vários baralhos</p>
        <div class="baralhos">
          <button class="baralho novo" data-a="grupoNovo"><span>➕</span><b>Criar baralho</b><small>Com as vossas cartas</small></button>
          ${todos().map((b) => (b.minha ? `<div class="meu">${carta(b)}<button class="lapis" data-a="grupoEditar" data-v="${b.id}" aria-label="Editar ${esc(b.nome)}">✏️</button></div>` : carta(b))).join('')}${trancados(E.jogo)}
        </div>
        <footer class="fixo">${botao('grupoNomes', n ? `Continuar (${n})` : 'Escolhe um baralho', 'claro', n ? '' : 'disabled')}</footer>`);
    },
    grupoNomes: escolherNomes,
    grupoOpcoes() {
      const nunca = E.jogo === 'nunca';
      ecra(null, 'grelha', `${cabecalho('Preparar', botaoAjuda(E.jogo))}
        <p class="centro grande">${escolhidos().map((b) => `${esc(b.emoji)} ${esc(b.nome)}`).join(' · ')}</p>
        ${nunca ? `<p class="centro">Vidas de cada um</p>${abas([[3, '3 ❤️'], [5, '5 ❤️'], [10, '10 ❤️']], vidas, 'grupoVidas')}`
    : `<p class="centro">Perguntas</p>${abas([[5, '5'], [10, '10'], [15, '15'], [20, '20']], rondas, 'grupoRondas')}
          <p class="centro">Votação</p>${abas([[true, 'Em segredo'], [false, 'Ao mesmo tempo']], secreto, 'grupoSecreto')}
          <p class="centro nota">${secreto ? 'Passam o telemóvel e ninguém vê os votos dos outros.' : 'Contam até três, apontam todos ao mesmo tempo e tocam em quem levou mais dedos.'}</p>`}
        <footer>${botao('grupoComecar', 'Jogar', 'claro')}</footer>`);
    },
    grupoCarta() {
      const vivos = p.vidas.filter((v) => v > 0).length;
      ecra(null, 'grelha', `${cabecalho(`Frase ${p.n}`, botaoAjuda(E.jogo))}
        ${frase(p.virar)}
        <p class="centro">Já fizeste? Toca no teu nome.</p>
        <div class="votos">${p.nomes.map((nome, i) => `<button class="voto ${p.marcados.has(i) ? 'on' : ''} ${p.vidas[i] || p.marcados.has(i) ? '' : 'fora'}" data-a="grupoFiz" data-v="${i}" ${p.vidas[i] || p.marcados.has(i) ? '' : 'disabled'} aria-pressed="${p.marcados.has(i)}">${retrato(i)}<b>${esc(nome)}</b><span class="vidas">${p.vidas[i] ? (p.vidas[i] > 5 ? `❤️ ${p.vidas[i]}` : '❤️'.repeat(p.vidas[i])) : '💀 Fora'}</span></button>`).join('')}</div>
        <footer class="fixo">${botao('grupoSeguinte', vivos <= 1 || (p.noite && p.n >= p.total) ? 'Ver quem ganhou' : 'Próxima frase', 'claro')}<div class="linha duas">${botao('grupoSaltar', 'Trocar frase', 'fantasma')}${botao('grupoTerminar', 'Terminar', 'fantasma')}</div></footer>`);
      p.virar = false;
    },
    grupoPassar() {
      ecra(null, 'grelha', `${cabecalho(`Pergunta ${p.n} de ${p.total}`, botaoAjuda(E.jogo))}
        ${frase(p.virar)}
        <span class="retrato">${retrato(p.quem)}</span>
        <p class="centro grande">Passa o telemóvel a <b>${esc(p.nomes[p.quem])}</b></p>
        <footer>${botao('grupoVotar', 'Sou eu, quero votar', 'claro')}${p.quem === 0 ? botao('grupoSaltar', 'Trocar pergunta', 'fantasma') : ''}</footer>`);
      p.virar = false;
    },
    grupoVoto() {
      ecra(null, 'grelha', `${cabecalho(secreto ? esc(p.nomes[p.quem]) : `Pergunta ${p.n} de ${p.total}`, botaoAjuda(E.jogo))}
        ${frase(p.virar)}
        ${secreto ? '' : '<p class="centro">Um, dois, três… apontem! Toquem em quem levou mais dedos.</p>'}
        <div class="votos">${p.nomes.map((nome, i) => `<button class="voto" data-a="grupoVotei" data-v="${i}">${retrato(i)}<b>${esc(nome)}</b></button>`).join('')}</div>
        ${secreto ? '' : `<footer>${botao('grupoSaltar', 'Trocar pergunta', 'fantasma')}</footer>`}`);
      p.virar = false;
    },
    grupoRes() {
      const r = p.respostas.at(-1);
      const ordem = r.votos.map((v, i) => ({ v, i })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      const max = ordem[0].v, lugares = ordem.slice(0, 3);
      // o primeiro fica ao meio
      const podio = [lugares[1], lugares[0], lugares[2]].filter(Boolean);
      ecra(null, 'grelha ganhou', `${cabecalho('O grupo decidiu', botaoAjuda(E.jogo))}
        ${frase(false)}
        <div class="podio">${podio.map((x) => `<figure class="l${ordem.findIndex((o) => o.v === x.v) + 1}">${x.v === max ? '<i>👑</i>' : ''}${retrato(x.i)}<figcaption><b>${esc(p.nomes[x.i])}</b><span style="height:${Math.round(40 + (80 * x.v) / max)}px">${secreto ? `${x.v} ${x.v === 1 ? 'voto' : 'votos'}` : '★'}</span></figcaption></figure>`).join('')}</div>
        ${ordem.length > 3 ? `<p class="centro nota">${ordem.slice(3).map((x) => `${esc(p.nomes[x.i])} (${x.v})`).join(' · ')}</p>` : ''}
        <footer>${botao('grupoSeguinte', p.n >= p.total ? 'Ver os prémios' : 'Próxima pergunta', 'claro')}${p.n < p.total ? botao('grupoTerminar', 'Terminar já', 'fantasma') : ''}</footer>`);
    },
    grupoFim() {
      let corpo;
      if (E.jogo === 'nunca') {
        const ordem = p.nomes.map((nome, i) => ({ nome, i, v: p.vidas[i], caiu: p.caiu[i] ?? Infinity })).sort((a, b) => b.caiu - a.caiu || b.v - a.v);
        const santos = ordem.filter((x) => x.caiu === ordem[0].caiu && x.v === ordem[0].v);
        const vivido = ordem.at(-1);
        corpo = `<p class="centro trofeu">😇</p>
          <p class="centro grande">${santos.length > 1 ? `Empate de santos: ${enumerar(santos.map((x) => esc(x.nome)))}` : `${esc(santos[0].nome)} é quem tem a alma mais limpa!`}</p>
          ${santos.includes(vivido) ? '' : `<p class="centro">😈 Já viveu de tudo: <b>${esc(vivido.nome)}</b></p>`}
          <ul class="respostas">${ordem.map((x, l) => `<li><b>${l + 1}. ${esc(x.nome)}</b><span>${x.v ? '❤️ ' + x.v : '💀'}</span></li>`).join('')}</ul>`;
      } else {
        corpo = `<p class="centro trofeu">🏆</p>${premios(p.nomes, p.respostas).map((x) => `<div class="premio">${retrato(x.i)}<div><b>${esc(x.nome)}</b><em>${x.titulo}</em>${x.ganhas.slice(0, 3).map((q) => `<small>Mais provável ${esc(q)}</small>`).join('')}${x.ganhas.length > 3 ? `<small>e mais ${x.ganhas.length - 3}…</small>` : ''}</div></div>`).join('')}`;
      }
      ecra(null, 'grelha ganhou', `${cabecalho('Fim do jogo')}${corpo}
        <footer>${botao('grupoPartilhar', '📸 Partilhar o resultado', 'ouro')}${botao('grupoComecar', 'Jogar outra vez', 'claro')}${botao('grupoBaralhos', 'Mudar baralhos', 'fantasma')}</footer>`);
    },
    grupoBaralhoEditar() {
      const b = editar;
      ecra(null, 'grelha', `${cabecalho(b.id ? 'Editar' : 'Novo baralho')}
        <input class="campo" id="nomeBaralho" maxlength="24" placeholder="Nome (ex.: A família)" value="${esc(b.nome)}">
        <p class="centro nota">Escrevam só o que vem depois de «${jogo().inicio}», uma por linha.<br>Exemplo: ${jogo().exemplo}</p>
        <textarea class="campo area" id="palavrasBaralho" rows="10" placeholder="${jogo().exemplo}">${esc(b.palavras.join('\n'))}</textarea>
        <p class="centro nota">Pelo menos ${MIN_CARTAS}. Ficam guardadas neste telemóvel.</p>
        <footer>${botao('grupoGravar', 'Guardar', 'claro')}${b.id ? botao('grupoApagar', 'Apagar baralho', 'fantasma') : ''}</footer>`);
    },
  };

  /* ---------- a partida ---------- */
  function comecar() {
    const lista = nomes();
    if (lista.length < jogo().minimo) return ir('grupoNomes');
    const cartas = [...new Set(escolhidos().flatMap((b) => b.palavras))];
    if (!cartas.length) return ir('grupo');
    const usadas = ler('usadas.' + E.jogo, []);
    p = { nomes: lista, cartas, fila: fila(cartas, usadas), n: 0, total: Math.min(rondas, cartas.length), respostas: [], vidas: lista.map(() => vidas), caiu: {}, marcados: new Set(), quem: 0, votos: [], cor: 0, premiado: false };
    proxima();
  }
  // um desafio curto para a Noite de Jogos, com os baralhos que o grupo já escolheu
  function noite(lista) {
    const cartas = [...new Set((escolhidos().length ? escolhidos() : todos().slice(0, 1)).flatMap((b) => b.palavras))];
    const total = E.jogo === 'nunca' ? 6 : 5;
    p = { noite: true, nomes: lista, cartas, fila: fila(cartas, ler('usadas.' + E.jogo, [])), n: 0, total, respostas: [], vidas: lista.map(() => 5), caiu: {}, marcados: new Set(), quem: 0, votos: [], cor: 0, premiado: false };
    proxima();
  }
  function partilharFim() {
    const lista = E.jogo === 'nunca'
      ? p.nomes.map((nome, i) => ({ nome, i, v: p.vidas[i] })).sort((a, b) => b.v - a.v).map((x) => ({ nome: x.nome, valor: x.v ? `${x.v} ${x.v === 1 ? 'vida' : 'vidas'}` : 'sem vidas', img: IMG.avatares[x.i % IMG.avatares.length] }))
      : premios(p.nomes, p.respostas).map((x) => ({ nome: x.nome, valor: x.titulo, img: IMG.avatares[x.i % IMG.avatares.length] }));
    partilhar({ titulo: jogo().nome, subtitulo: E.jogo === 'nunca' ? 'Quem tem a alma mais limpa' : 'O grupo decidiu', lista });
  }
  function tirarCarta() {
    if (!p.fila.length) p.fila = baralhar(p.cartas);
    p.atual = p.fila.shift();
    p.cor = (p.cor + 1) % 8;
    p.virar = true;
    const usadas = ler('usadas.' + E.jogo, []).filter((c) => c !== p.atual);
    guardar('usadas.' + E.jogo, [...usadas, p.atual].slice(-800));
  }
  function proxima() {
    p.n++; tirarCarta(); p.marcados = new Set(); p.quem = 0; p.votos = p.nomes.map(() => 0);
    ir(E.jogo === 'nunca' ? 'grupoCarta' : secreto ? 'grupoPassar' : 'grupoVoto');
  }
  function terminar() {
    // moedas uma vez por partida, e só se se jogou a sério
    if (!p.premiado && p.n >= 3) { p.premiado = true; ganhar(); }
    vibrar([80, 60, 160]);
    tocar('vitoria');
    // na Noite de Jogos o resultado vai para o placar geral
    if (p.noite) return fimNoite(E.jogo === 'nunca' ? [...p.vidas] : p.nomes.map((_, i) => p.respostas.reduce((t, r) => t + r.votos[i], 0)));
    ir('grupoFim');
  }
  function fecharFrase() {
    for (const i of p.marcados) if (!p.vidas[i]) p.caiu[i] = p.n;
    if (p.vidas.filter((v) => v > 0).length <= 1 || (p.noite && p.n >= p.total)) terminar(); else proxima();
  }

  const redesenhar = (nome) => { const y = scrollY; ir(nome); scrollTo(0, y); };
  const ACOES = {
    grupoBaralhos: () => ir('grupo'),
    grupoBaralho: (d, el) => {
      const antes = escolha(), agora = antes.includes(d.v) ? antes.filter((x) => x !== d.v) : [...antes, d.v];
      guardar('escolha.' + E.jogo, agora);
      el.classList.toggle('on', agora.includes(d.v)); el.setAttribute('aria-pressed', agora.includes(d.v));
      const n = escolhidos().length, b = $('#app [data-a=grupoNomes]');
      b.disabled = !n; b.textContent = n ? `Continuar (${n})` : 'Escolhe um baralho';
    },
    grupoNomes: () => ir('grupoNomes'),
    grupoJuntar: () => { E.nomes.push(''); guardarNomes(); redesenhar('grupoNomes'); },
    grupoTirar: (d) => { E.nomes.splice(Number(d.i), 1); guardarNomes(); redesenhar('grupoNomes'); },
    grupoOpcoes: () => {
      const lista = nomes();
      if (lista.length < jogo().minimo) return aviso(`São precisos pelo menos ${jogo().minimo} nomes.`);
      if (new Set(lista.map((n) => n.toLowerCase())).size !== lista.length) return aviso('Há nomes repetidos.');
      ir('grupoOpcoes');
    },
    grupoVidas: (d) => { vidas = Number(d.v); guardar('vidas', vidas); redesenhar('grupoOpcoes'); },
    grupoRondas: (d) => { rondas = Number(d.v); guardar('rondas', rondas); redesenhar('grupoOpcoes'); },
    grupoSecreto: (d) => { secreto = d.v === 'true'; guardar('secreto', secreto); redesenhar('grupoOpcoes'); },
    grupoComecar: comecar,
    grupoPartilhar: partilharFim,
    grupoFiz: (d) => {
      const i = Number(d.v);
      if (p.marcados.has(i)) { p.marcados.delete(i); p.vidas[i]++; }
      else if (p.vidas[i] > 0) { p.marcados.add(i); p.vidas[i]--; vibrar(40); tocar('passar'); }
      redesenhar('grupoCarta');
    },
    grupoSaltar: () => {
      for (const i of p.marcados ?? []) p.vidas[i]++;
      p.marcados = new Set();
      tirarCarta(); redesenhar(E.ecra);
    },
    grupoSeguinte: () => (E.jogo === 'nunca' ? fecharFrase() : p.n >= p.total ? terminar() : proxima()),
    grupoVotar: () => ir('grupoVoto'),
    grupoVotei: (d) => {
      p.votos[Number(d.v)]++;
      vibrar(30);
      if (secreto && p.quem + 1 < p.nomes.length) { p.quem++; return ir('grupoPassar'); }
      p.respostas.push({ pergunta: p.atual, votos: p.votos });
      tocar('revelar');
      ir('grupoRes');
    },
    grupoTerminar: () => { for (const i of p.marcados) if (!p.vidas[i]) p.caiu[i] = p.n; terminar(); },
    grupoNovo: () => { editar = { id: null, nome: '', palavras: [] }; ir('grupoBaralhoEditar'); },
    grupoEditar: (d) => { editar = structuredClone(proprias().find((b) => b.id === d.v)); ir('grupoBaralhoEditar'); },
    grupoGravar: () => {
      const nome = $('#nomeBaralho').value.trim();
      const palavras = [...new Set($('#palavrasBaralho').value.split(/\n+/).map((x) => x.trim().replace(/\?$/, '').slice(0, 140)).filter(Boolean))].slice(0, 300);
      if (!nome) return aviso('Dá um nome ao baralho.');
      if (palavras.length < MIN_CARTAS) return aviso(`Faltam cartas: pelo menos ${MIN_CARTAS}.`);
      const id = editar.id ?? `meu-${Date.now().toString(36)}`;
      guardar('proprias', [...ler('proprias', []).filter((b) => b.id !== id), { id, jogo: E.jogo, nome, palavras }]);
      if (!escolha().includes(id)) guardar('escolha.' + E.jogo, [...escolha(), id]);
      ir('grupo');
    },
    grupoApagar: async () => {
      if (!(await confirmar('Apagar este baralho?'))) return;
      guardar('proprias', ler('proprias', []).filter((b) => b.id !== editar.id));
      ir('grupo');
    },
  };

  const aMeio = () => ['grupoCarta', 'grupoPassar', 'grupoVoto', 'grupoRes'].includes(E.ecra);
  // botão de voltar; devolve false quando é para sair do jogo
  async function voltar() {
    if (E.ecra === 'grupo') return false;
    if (aMeio()) { if (await confirmar('Parar este jogo?')) { p = null; ir('grupoOpcoes'); } return true; }
    ir({ grupoOpcoes: 'grupoNomes' }[E.ecra] ?? 'grupo');
    return true;
  }

  return { ECRAS, ACOES, voltar, aMeio, noite };
}
