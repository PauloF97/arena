// As páginas para o Google em inglês e espanhol: as mesmas das portuguesas, ligadas entre si com hreflang.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import en from './en.mjs';
import es from './es.mjs';
import { REGRAS } from '../../public/regras.js';
import { IDEIAS } from '../ideias.mjs';
import { privacidade, termos, CONTACTO } from '../../public/legal.js';
import { CARTAS } from '../../public/grupo-cartas.js';
import { BARALHOS } from '../../public/testa-palavras.js';
import { CATEGORIAS } from '../../public/words.js';
import { traduzido } from '../../public/traduzir.js';
import { tradutorServidor } from '../../lingua-servidor.js';

export const LINGUAS = [en, es];

export async function gerarLinguas({ saida, quem, JOGOS, SITE, ESTILO, capasSite, esc, lista, perguntas }) {
  // cada endereço nas três línguas, para o hreflang e para o mapa do site
  const grupos = new Map();
  const grupo = (chave, pt) => grupos.get(chave) ?? grupos.set(chave, { pt }).get(chave);
  for (const L of LINGUAS) {
    const P = L.pastas, l = L.lang;
    grupo('lista', '/jogos/')[l] = `/${P.jogos}/`;
    grupo('sobre', '/o-que-e/')[l] = `/${P.sobre}/`;
    for (const j of JOGOS) grupo(j.id, `/jogos/${j.url}/`)[l] = `/${P.jogos}/${L.jogos[j.id].url}/`;
    for (const p of IDEIAS) grupo(p.url, `/ideias/${p.url}/`)[l] = `/${P.ideias}/${L.ideias[p.url].url}/`;
    grupo('privacidade', '/privacidade/')[l] = `/${P.privacidade}/`;
    grupo('termos', '/termos/')[l] = `/${P.termos}/`;
    grupo('apagar', '/apagar-conta/')[l] = `/${P.apagar}/`;
  }
  const alternativas = (g) => ['pt', 'en', 'es'].map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${g[l]}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}${g.en}">`;
  const outrasLinguas = (g, atual) => `<p>${[['pt', 'Português'], ['en', 'English'], ['es', 'Español']].filter(([l]) => l !== atual).map(([l, n]) => `<a href="${g[l]}" hreflang="${l}">${n}</a>`).join(' ')}</p>`;
  const escrever = (caminho, html) => { mkdirSync(join(saida, caminho), { recursive: true }); writeFileSync(join(saida, caminho, 'index.html'), html); };

  for (const L of LINGUAS) {
    const l = L.lang, t = tradutorServidor(l), U = L.ui;
    const { default: conteudo } = await import(`../../public/i18n/jogos-${l}.js`);
    const folha = (chave, titulo, descricao, corpo, { imagem = `${SITE}/img/partilha.png`, dados, h1 = titulo } = {}) => {
      const g = grupos.get(chave), url = `${SITE}${g[l]}`;
      escrever(g[l], `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} | Jogatana</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${url}">${alternativas(g)}
<meta property="og:type" content="website"><meta property="og:locale" content="${L.locale}">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${imagem}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon-192.png">
<meta name="theme-color" content="#5b3fd1">
<style>${ESTILO}</style>${dados ? `\n<script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body><main>
<nav><a href="/">← Jogatana</a></nav>
<h1>${esc(h1)}</h1>
${corpo}
<footer><p><a href="/">${U.principal}</a></p>${outrasLinguas(g, l)}</footer>
</main></body></html>
`);
    };
    const nome = (id) => t(REGRAS[id].nome);
    const faq = (f) => `<h2>${U.perguntas}</h2>${f.map(([p, r]) => `<h3>${esc(p)}</h3><p>${esc(r)}</p>`).join('')}`;
    const gratis = `<h3>${U.gratisP}</h3><p>${U.gratisR}</p>`;
    const listaJogos = () => JOGOS.map((j) => `<h2><a href="${grupos.get(j.id)[l]}">${esc(nome(j.id))}</a></h2><p>${esc(L.jogos[j.id].resumo)}</p>`).join('');
    const cartas = (jogo, fim) => CARTAS.filter((b) => b.jogo === jogo).map((b) => {
      const x = traduzido(b, conteudo.grupo);
      const frases = (Array.isArray(x.palavras) ? x.palavras : x.palavras.split('\n')).filter(Boolean).slice(0, 12);
      return `<h3>${esc(x.nome)}</h3>${lista(frases.map((f) => `${U[jogo]} ${f}${fim}`))}`;
    }).join('');
    const extra = {
      farsante: () => `<h2>${U.catsGratis}</h2>${lista(CATEGORIAS.map((c) => traduzido(c, conteudo.farsante).nome))}`,
      testa: () => `<h2>${U.baralhosGratis}</h2>${lista(BARALHOS.map((b) => traduzido(b, conteudo.testa).nome))}`,
      nunca: () => `<h2>${U.exemplosNunca}</h2>${cartas('nunca', '.')}`,
      provavel: () => `<h2>${U.exemplosProvavel}</h2>${cartas('provavel', '?')}`,
    };

    for (const j of JOGOS) {
      const x = L.jogos[j.id], n = nome(j.id), capa = capasSite[j.id];
      const imagem = capa ? `/jogos/${j.url}/${capa}` : `/img/${j.imagem}`;
      const regras = REGRAS[j.id].seccoes.map(([h, c]) => `<h3>${esc(t(h))}</h3>${Array.isArray(c) ? lista(c.map((y) => t(y))) : `<p>${esc(t(c))}</p>`}`).join('');
      folha(j.id, x.titulo, x.resumo, `<p>${esc(x.resumo)}</p>
<img src="${imagem}" alt="${esc(U.alt(n))}" width="480">
<a class="jogar" href="/?jogo=${j.id}">${esc(U.jogarGratis(n))}</a>
<h2>${U.comoSeJoga}</h2>${regras}
${extra[j.id]?.() ?? ''}
${faq(x.faq)}${gratis}
<a class="jogar" href="/?jogo=${j.id}">${U.jogarAgora}</a>
<h2>${U.outros}</h2><nav>${JOGOS.filter((o) => o.id !== j.id).map((o) => `<a href="${grupos.get(o.id)[l]}">${esc(nome(o.id))}</a>`).join(' ')}</nav>`, { dados: perguntas(x.faq), imagem: `${SITE}${capa ? imagem : `/img/${j.partilha ?? 'partilha.png'}`}` });
    }
    folha('lista', U.tituloLista, L.resumoLista, `${listaJogos()}<h2>${U.ideiasOcasiao}</h2><p>${IDEIAS.map((p) => `<a href="${grupos.get(p.url)[l]}">${esc(L.ideias[p.url].titulo)}</a>`).join('<br>')}</p>`);
    for (const p of IDEIAS) {
      const x = L.ideias[p.url];
      const jogos = p.jogos.map(([id], i) => `<h2>${esc(nome(id))}</h2><p>${esc(x.jogos[i])}</p><a class="jogar" href="/?jogo=${id}">${esc(U.jogar(nome(id)))}</a><p><a href="${grupos.get(id)[l]}">${esc(U.comoSeJogaNome(nome(id)))}</a></p>`).join('');
      folha(p.url, x.titulo, x.resumo, `${x.intro.map((i) => `<p>${esc(i)}</p>`).join('')}${jogos}
<h2>${esc(x.dica[0])}</h2><p>${esc(x.dica[1])}</p>
${faq(x.faq)}${gratis}
<h2>${U.maisIdeias}</h2><nav>${IDEIAS.filter((o) => o.url !== p.url).map((o) => `<a href="${grupos.get(o.url)[l]}">${esc(L.ideias[o.url].titulo)}</a>`).join(' ')} <a href="${grupos.get('lista')[l]}">${U.todos}</a></nav>`, { dados: perguntas(x.faq) });
    }
    const S = L.sobre;
    folha('sobre', S.titulo, S.resumo, `<p>${esc(S.resumo)}</p>${lista(S.factos.map(([a, b]) => `${a}: ${b}`))}
<h2>${U.osJogos}</h2>${listaJogos()}${faq(S.faq)}
<a class="jogar" href="/">${U.jogarAgora}</a>`, { dados: perguntas(S.faq) });
    const G = L.legais, legais = [['privacidade', G.privacidade, privacidade(quem, false, l)], ['termos', G.termos, termos(quem, false, false, l)], ['apagar', G.apagar, L.apagarConta(CONTACTO)]];
    for (const [chave, titulo, corpo] of legais) folha(chave, titulo, G.descricao(titulo), `${corpo}<p>${legais.map(([c, n]) => `<a href="${grupos.get(c)[l]}">${n}</a>`).join(' ')}</p>`);
  }
  return { grupos, alternativas, outrasLinguas };
}
