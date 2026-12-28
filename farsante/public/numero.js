// Adivinha o Número: duelo de 2 num só telemóvel. Cada um vê o número do outro, nunca o seu;
// perguntam à vez em voz alta e o primeiro a acertar no seu número ganha.
import { tocar } from './sons.js';
import { botaoRegras, botaoAjuda } from './regras.js';
import { IMG } from './images.js';

export const LIMITES_NUMERO = [50, 100, 1000];

// um número diferente para cada um, entre 1 e max
export function sortear(max, rng = Math.random) {
  const um = 1 + Math.floor(rng() * max);
  const outro = 1 + Math.floor(rng() * (max - 1));
  return [um, outro >= um ? outro + 1 : outro];
}

export function criarNumero({ E, $, ecra, ir, esc, botao, icone, aviso, confirmar, guardarNomes, partilhar }) {
  let max = 100, p = null, placar = {}, comeca = 0;
  const vibrar = (ms) => navigator.vibrate?.(ms);
  const nome = (i) => E.nomes[i]?.trim() || `Jogador ${i + 1}`;
  const retrato = (i) => `<img class="boneco medio" src="${IMG.avatares[i]}" alt="">`;
  const cabecalho = (t) => `<header class="topo"><button class="icb" data-a="voltar" aria-label="Voltar">${icone('voltar')}</button><h1>${t}</h1>${botaoAjuda('numero')}</header>`;

  function novoJogo() {
    p = { numeros: sortear(max), ver: 0, aberto: false, vez: comeca, falhados: [[], []], nomes: [nome(0), nome(1)] };
    comeca = 1 - comeca;
    ir('numeroVer');
  }
  // o número de «dono» é mostrado ao outro jogador
  const carta = (dono) => `<p class="centro">O número de <b>${esc(p.nomes[dono])}</b> é</p><p class="numero-grande">${p.numeros[dono]}</p>`;

  const ECRAS = {
    numero() {
      while (E.nomes.length < 2) E.nomes.push('');
      ecra(null, 'grelha', `${cabecalho('Adivinha o Número')}
        ${botaoRegras('numero')}${botao('online', '🌍 Cada um no seu telemóvel', 'fantasma')}
        <div class="lista">${[0, 1].map((i) => `<div class="pilula nome"><span class="num">${i + 1}</span><input data-nnome="${i}" value="${esc(E.nomes[i])}" maxlength="14" autocomplete="off" placeholder="Jogador ${i + 1}"></div>`).join('')}</div>
        <p class="centro">Números de 1 até</p>
        <div class="abas">${LIMITES_NUMERO.map((v) => `<button class="${v === max ? 'on' : ''}" data-a="numeroMax" data-v="${v}">${v}</button>`).join('')}</div>
        <footer>${botao('numeroComecar', 'Começar', 'claro')}<small>Para 2 jogadores</small></footer>`);
      document.querySelectorAll('#app [data-nnome]').forEach((c) => c.addEventListener('input', () => { E.nomes[Number(c.dataset.nnome)] = c.value; guardarNomes(); }));
    },
    numeroVer() {
      const dono = p.ver, quem = 1 - dono;
      ecra(null, 'grelha', `${cabecalho(esc(p.nomes[quem]))}${retrato(quem)}
        ${p.aberto ? `${carta(dono)}<p class="centro nota">Decora-o. ${esc(p.nomes[dono])} não pode ver.</p>`
    : `<p class="centro grande">Pega no telemóvel, ${esc(p.nomes[quem])}.</p><p class="centro"><b>${esc(p.nomes[dono])}</b> não olha!</p>`}
        <footer>${p.aberto ? botao('numeroVisto', 'Já decorei', 'claro') : botao('numeroAbrir', `Ver o número de ${esc(p.nomes[dono])}`, 'claro')}</footer>`);
    },
    numeroJogo() {
      const eu = p.vez, outro = 1 - eu, errados = p.falhados[eu];
      ecra(null, 'grelha', `${cabecalho(`Vez de ${esc(p.nomes[eu])}`)}${retrato(eu)}
        <p class="centro grande">Faz uma pergunta em voz alta.</p>
        <p class="centro">«É maior que 50?», «É par?», «Posso ter essa idade?»<br><b>${esc(p.nomes[outro])}</b> responde.</p>
        ${errados.length ? `<p class="centro nota">Já não é: ${errados.join(', ')}</p>` : ''}
        <footer>${botao('numeroPassar', `Vez de ${esc(p.nomes[outro])}`, 'claro')}${botao('numeroArriscar', '🎯 Acho que sei o meu número', 'preto')}${botao('numeroRever', `${esc(p.nomes[outro])}: rever o número`, 'fantasma')}</footer>`);
    },
    numeroRever() {
      const eu = p.vez, outro = 1 - eu;
      ecra(null, 'grelha', `${cabecalho(esc(p.nomes[outro]))}
        ${p.aberto ? carta(eu) : `<p class="centro grande">Só para ${esc(p.nomes[outro])}.</p><p class="centro"><b>${esc(p.nomes[eu])}</b> não olha!</p>`}
        <footer>${p.aberto ? botao('numeroVoltar', 'Esconder', 'claro') : botao('numeroAbrir', 'Mostrar', 'claro') + botao('numeroVoltar', 'Cancelar', 'fantasma')}</footer>`);
    },
    numeroPalpite() {
      ecra(null, 'grelha', `${cabecalho(esc(p.nomes[p.vez]))}
        <p class="centro grande">Qual é o teu número?</p>
        <div class="lista"><input class="campo codigo" id="palpiteNumero" inputmode="numeric" maxlength="4" placeholder="?" aria-label="O teu número"></div>
        <footer>${botao('numeroConfirmar', 'É este!', 'claro')}${botao('numeroVoltar', 'Cancelar', 'fantasma')}</footer>`);
    },
    numeroFim() {
      const g = p.vez, pontos = (n) => placar[n] ?? 0;
      ecra(null, 'grelha ganhou', `${cabecalho('Fim')}<p class="centro trofeu">🏆</p><p class="centro grande">${esc(p.nomes[g])} acertou!</p>
        ${[0, 1].map((i) => `<p class="centro">${esc(p.nomes[i])}: o número era <b>${p.numeros[i]}</b></p>`).join('')}
        <p class="centro grande">${esc(p.nomes[0])} ${pontos(p.nomes[0])} – ${pontos(p.nomes[1])} ${esc(p.nomes[1])}</p>
        <footer>${botao('numeroPartilhar', '📸 Partilhar o resultado', 'ouro')}${botao('numeroOutra', 'Outra ronda', 'claro')}${botao('numeroMudar', 'Mudar nomes ou números', 'fantasma')}</footer>`);
    },
  };

  const passar = () => { p.vez = 1 - p.vez; ir('numeroJogo'); };
  const ACOES = {
    numeroMax: (d) => { max = Number(d.v); ir('numero'); },
    numeroComecar: () => {
      if (nome(0).toLowerCase() === nome(1).toLowerCase()) return aviso('Usem nomes diferentes.');
      novoJogo();
    },
    numeroAbrir: () => { p.aberto = true; vibrar(30); ir(E.ecra); },
    numeroVisto: () => {
      p.aberto = false;
      if (p.ver === 0) { p.ver = 1; return ir('numeroVer'); }
      ir('numeroJogo');
    },
    numeroPassar: passar,
    numeroRever: () => { p.aberto = false; ir('numeroRever'); },
    numeroVoltar: () => { p.aberto = false; ir('numeroJogo'); },
    numeroArriscar: () => ir('numeroPalpite'),
    numeroConfirmar: () => {
      const v = Number($('#palpiteNumero').value);
      if (!Number.isInteger(v) || v < 1 || v > max) return aviso(`Escreve um número de 1 a ${max}.`);
      if (v === p.numeros[p.vez]) {
        const n = p.nomes[p.vez];
        placar[n] = (placar[n] ?? 0) + 1;
        vibrar(300);
        tocar('vitoria');
        return ir('numeroFim');
      }
      p.falhados[p.vez].push(v);
      aviso(`Não é o ${v}. Passa a vez.`);
      passar();
    },
    numeroOutra: novoJogo,
    numeroPartilhar: () => partilhar({ titulo: 'Adivinha o Número', subtitulo: 'O duelo', lista: [0, 1].map((i) => ({ nome: p.nomes[i], v: placar[p.nomes[i]] ?? 0, img: IMG.avatares[i] })).sort((a, b) => b.v - a.v).map((x) => ({ ...x, valor: `${x.v} ${x.v === 1 ? 'vitória' : 'vitórias'}` })) }),
    numeroMudar: () => ir('numero'),
  };

  const aMeio = () => ['numeroVer', 'numeroJogo', 'numeroRever', 'numeroPalpite'].includes(E.ecra);
  // botão de voltar; devolve false quando é para sair do jogo
  async function voltar() {
    if (E.ecra === 'numero') return false;
    if (E.ecra === 'numeroRever' || E.ecra === 'numeroPalpite') { ACOES.numeroVoltar(); return true; }
    if (E.ecra === 'numeroFim' || (await confirmar('Parar este jogo?'))) ir('numero');
    return true;
  }

  return { ECRAS, ACOES, voltar, aMeio };
}
