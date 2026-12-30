// Páginas para o Google: uma por jogo, mais robots.txt e sitemap.xml. São geradas ao publicar,
// a partir das mesmas regras e cartas grátis que a aplicação usa (nunca do conteúdo pago).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REGRAS } from '../public/regras.js';
import { IDEIAS } from './ideias.mjs';
import { gerarLinguas } from './paginas/linguas.mjs';
import { privacidade, termos, apagarConta } from '../public/legal.js';
import { CARTAS } from '../public/grupo-cartas.js';
import { BARALHOS } from '../public/testa-palavras.js';
import { CATEGORIAS } from '../public/words.js';

const SITE = 'https://jogatana.com';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lista = (l) => `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const cartas = (jogo, inicio, fim) => CARTAS.filter((b) => b.jogo === jogo).map((b) => {
  const frases = (Array.isArray(b.palavras) ? b.palavras : b.palavras.split('\n')).filter(Boolean).slice(0, 12);
  return `<h3>${esc(b.nome)}</h3>${lista(frases.map((f) => `${inicio} ${f}${fim}`))}`;
}).join('');

export const JOGOS = [
  { id: 'farsante', url: 'farsante', imagem: 'jogo-farsante.webp',
    titulo: 'Farsante: o jogo do impostor para jogar com amigos',
    resumo: 'Há um impostor que não sabe a palavra secreta. Joga grátis no telemóvel, com 3 a 20 pessoas, num só telemóvel ou cada um no seu.',
    extra: `<h2>Categorias grátis</h2>${lista(CATEGORIAS.map((c) => c.nome))}`,
    faq: [['Quantas pessoas são precisas?', 'De 3 a 20.'], ['É preciso um telemóvel por pessoa?', 'Não. Podem passar um telemóvel de mão em mão ou entrar numa sala com código, cada um no seu.']] },
  { id: 'testa', url: 'na-testa', imagem: 'jogo-testa.webp',
    titulo: 'Na Testa: adivinha a palavra com o telemóvel na testa',
    resumo: 'Põe o telemóvel na testa e adivinha a palavra pelas pistas e mímicas dos amigos. Sozinhos, em equipas ou cada um em sua casa.',
    extra: `<h2>Baralhos grátis</h2>${lista(BARALHOS.map((b) => b.nome))}`,
    faq: [['É preciso cartas?', 'Não, as palavras aparecem no ecrã.'], ['Dá para jogar em equipas?', 'Sim, de 2 a 4 equipas.']] },
  { id: 'nunca', url: 'eu-nunca', imagem: 'jogo-nunca.webp',
    titulo: 'Eu Nunca: perguntas para jogar com amigos',
    resumo: 'Frases de «Eu nunca» para noites com amigos. Quem já fez perde uma vida. Joga grátis no telemóvel.',
    extra: `<h2>Exemplos de frases «Eu nunca»</h2>${cartas('nunca', 'Eu nunca', '.')}`,
    faq: [['Quantas pessoas são precisas?', 'Pelo menos 2.'], ['É preciso beber?', 'Não. Aqui joga-se com vidas.']] },
  { id: 'provavel', url: 'quem-e-mais-provavel', imagem: 'jogo-provavel.webp',
    titulo: 'Quem é mais provável: perguntas para jogar em grupo',
    resumo: 'Perguntas de «Quem é mais provável» para rir em grupo. Votem em segredo ou ao mesmo tempo, grátis no telemóvel.',
    extra: `<h2>Exemplos de perguntas «Quem é mais provável»</h2>${cartas('provavel', 'Quem é mais provável', '?')}`,
    faq: [['Quantas pessoas são precisas?', 'Pelo menos 3.'], ['O voto é secreto?', 'Podem escolher: em segredo ou todos ao mesmo tempo.']] },
  { id: 'numero', url: 'adivinha-o-numero', imagem: 'jogo-numero.svg',
    titulo: 'Adivinha o Número: jogo para duas pessoas',
    resumo: 'Cada um vê o número do outro e, com perguntas, descobre o seu primeiro. Um jogo para dois, num só telemóvel ou cada um no seu.',
    extra: '', faq: [['Quantos jogadores?', 'Dois.'], ['Até que número?', '50, 100 ou 1000.']] },
  { id: 'stop', url: 'stop', imagem: 'jogo-stop.svg', partilha: 'jogo-stop.png',
    titulo: 'Stop online: o jogo das letras e categorias',
    resumo: 'Sai uma letra e cada um preenche as categorias no seu telemóvel. O primeiro a acabar diz STOP! Joga grátis com amigos.',
    extra: '', faq: [['Quantas pessoas são precisas?', 'Pelo menos 2.'], ['É preciso um telemóvel cada um?', 'Sim. Podem estar juntos ou em casas diferentes.']] },
];

const ESTILO = `body{margin:0;font-family:Fredoka,system-ui,sans-serif;background:#241b3a;color:#fff;line-height:1.6}
main{max-width:680px;margin:0 auto;padding:20px}a{color:#ffc21c}img{max-width:100%;height:auto;border-radius:18px;display:block;margin:0 auto}
h1{font-size:30px;line-height:1.2}.jogar{display:block;text-align:center;background:#ffc21c;color:#241b3a;font-weight:700;font-size:22px;padding:14px;border-radius:40px;text-decoration:none;margin:20px 0}
nav a,footer a{margin-right:12px;display:inline-block}`;
// perguntas e respostas também em formato que os motores de pesquisa leem
const perguntas = (l) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: l.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })) });
const ligacoes = (menos) => JOGOS.filter((j) => j.id !== menos).map((j) => `<a href="/jogos/${j.url}/">${esc(REGRAS[j.id].nome)}</a>`).join(' ');

function pagina(j, capa) {
  const nome = REGRAS[j.id].nome, endereco = `${SITE}/jogos/${j.url}/`;
  const imagem = capa ? `/jogos/${j.url}/${capa}` : `/img/${j.imagem}`;
  const partilha = capa ? `${SITE}${imagem}` : `${SITE}/img/${j.partilha ?? 'partilha.png'}`;
  const dados = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: `${nome} — Jogatana`, url: endereco, description: j.resumo, applicationCategory: 'GameApplication', operatingSystem: 'Android, iOS', inLanguage: 'pt-PT', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Jogatana', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: nome, item: endereco }] },
    perguntas(j.faq),
  ];
  const regras = REGRAS[j.id].seccoes.map(([t, x]) => `<h3>${esc(t)}</h3>${Array.isArray(x) ? lista(x) : `<p>${esc(x)}</p>`}`).join('');
  return `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(j.titulo)} | Jogatana</title>
<meta name="description" content="${esc(j.resumo)}">
<link rel="canonical" href="${endereco}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_PT">
<meta property="og:title" content="${esc(j.titulo)}"><meta property="og:description" content="${esc(j.resumo)}">
<meta property="og:url" content="${endereco}"><meta property="og:image" content="${partilha}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon-192.png">
<meta name="theme-color" content="#5b3fd1">
<style>${ESTILO}</style>
<script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
</head>
<body><main>
<nav><a href="/">← Jogatana</a></nav>
<h1>${esc(j.titulo)}</h1>
<p>${esc(j.resumo)}</p>
<img src="${imagem}" alt="${esc(nome)}, jogo da Jogatana" width="480">
<a class="jogar" href="/?jogo=${j.id}">Jogar ${esc(nome)} grátis</a>
<h2>Como se joga</h2>${regras}
${j.extra}
<h2>Perguntas frequentes</h2>${j.faq.map(([p, r]) => `<h3>${esc(p)}</h3><p>${esc(r)}</p>`).join('')}
<h3>É grátis?</h3><p>Sim. Só precisas de criar uma conta (13 anos ou mais). Há packs pagos com mais conteúdo.</p>
<a class="jogar" href="/?jogo=${j.id}">Jogar agora</a>
<h2>Outros jogos</h2><nav>${ligacoes(j.id)}</nav>
<footer><p><a href="/">Página principal</a></p></footer>
</main></body></html>
`;
}

// uma página com os factos todos num sítio: é o que um assistente precisa para recomendar
const FACTOS = [['O que é', 'Jogos para jogar com amigos no telemóvel'], ['Preço', 'Grátis para jogar, com packs pagos opcionais'], ['Instalação', 'Não é preciso: abre no navegador em jogatana.com'], ['Telemóveis', 'Android e iPhone'], ['Línguas', 'Português, inglês e espanhol'], ['Idade', '13 anos ou mais'], ['Conta', 'É preciso criar conta'], ['Pessoas', 'De 2 a 20, conforme o jogo'], ['Como jogar', 'Num só telemóvel ou cada um no seu, numa sala com código']];
const RESUMO_SOBRE = 'A Jogatana é um site português com jogos para jogar com amigos no telemóvel: Farsante (o impostor), Na Testa, Eu Nunca, Quem É Mais Provável, Adivinha o Número e Stop.';
const SOBRE_FAQ = [['A Jogatana é grátis?', 'Sim. Há conteúdo grátis em todos os jogos e packs pagos opcionais.'], ['É preciso instalar uma aplicação?', 'Não. Abre no navegador e pode juntar-se ao ecrã principal.'], ['Dá para jogar à distância?', 'Sim, cada um no seu telemóvel, numa sala com código.']];
const paginaSobre = () => simples('O que é a Jogatana', `<p>${esc(RESUMO_SOBRE)}</p>${lista(FACTOS.map(([a, b]) => `${a}: ${b}`))}
<h2>Os jogos</h2>${listaJogos()}<h2>Perguntas frequentes</h2>${SOBRE_FAQ.map(([p, r]) => `<h3>${esc(p)}</h3><p>${esc(r)}</p>`).join('')}
<a class="jogar" href="/">Jogar agora</a>`, `<meta name="description" content="${esc(RESUMO_SOBRE)}">
<link rel="canonical" href="${SITE}/o-que-e/">
<meta property="og:type" content="website"><meta property="og:title" content="O que é a Jogatana"><meta property="og:url" content="${SITE}/o-que-e/"><meta property="og:image" content="${SITE}/img/partilha.png">
<script type="application/ld+json">${JSON.stringify(perguntas(SOBRE_FAQ))}</script>`);
// o mesmo resumo em texto simples, para os assistentes que o procuram
const llms = () => `# Jogatana

> ${RESUMO_SOBRE}

${FACTOS.map(([a, b]) => `- ${a}: ${b}`).join('\n')}

## Jogos
${JOGOS.map((j) => `- [${REGRAS[j.id].nome}](${SITE}/jogos/${j.url}/): ${j.resumo}`).join('\n')}

## Ideias por ocasião
${IDEIAS.map((p) => `- [${p.titulo}](${SITE}/ideias/${p.url}/): ${p.resumo}`).join('\n')}
`;

// as páginas públicas que a Play Store e a App Store pedem
export const LEGAIS = [['privacidade', 'Política de privacidade', privacidade], ['termos', 'Condições e regras', termos], ['apagar-conta', 'Apagar a conta', apagarConta]];
const paginaLegal = (url, titulo, corpo) => `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} | Jogatana</title>
<meta name="description" content="${titulo} da Jogatana, os jogos de grupo para o telemóvel.">
<link rel="canonical" href="${SITE}/${url}/">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_PT">
<meta property="og:title" content="${titulo} | Jogatana"><meta property="og:url" content="${SITE}/${url}/"><meta property="og:image" content="${SITE}/img/partilha.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon-192.png">
<style>${ESTILO}</style>
</head>
<body><main>
<nav><a href="/">← Jogatana</a></nav>
<h1>${titulo}</h1>
${corpo}
<footer><p>${LEGAIS.map(([u, t]) => `<a href="/${u}/">${t}</a>`).join(' ')}</p></footer>
</main></body></html>
`;

// a lista de todos os jogos, e a página de quem segue uma ligação que já não existe
const RESUMO_LISTA = 'Todos os jogos da Jogatana para jogar com amigos no telemóvel: impostor, palavras na testa, confissões, votações, números e Stop.';
const simples = (titulo, corpo, cabeca) => `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} | Jogatana</title>
${cabeca}
<link rel="icon" href="/img/icon-192.png">
<meta name="theme-color" content="#5b3fd1">
<style>${ESTILO}</style>
</head>
<body><main>
<nav><a href="/">← Jogatana</a></nav>
<h1>${titulo}</h1>
${corpo}
</main></body></html>
`;
const listaJogos = () => JOGOS.map((j) => `<h2><a href="/jogos/${j.url}/">${esc(REGRAS[j.id].nome)}</a></h2><p>${esc(j.resumo)}</p>`).join('');

function paginaIdeia(p) {
  const endereco = `${SITE}/ideias/${p.url}/`;
  const dados = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Jogatana', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: p.titulo, item: endereco }] };
  const jogos = p.jogos.map(([id, nome, texto]) => `<h2>${esc(nome)}</h2><p>${esc(texto)}</p><a class="jogar" href="/?jogo=${id}">Jogar ${esc(nome)}</a><p><a href="/jogos/${JOGOS.find((j) => j.id === id).url}/">Como se joga ${esc(nome)}</a></p>`).join('');
  const outras = IDEIAS.filter((o) => o.url !== p.url).map((o) => `<a href="/ideias/${o.url}/">${esc(o.titulo)}</a>`).join(' ');
  return simples(p.titulo, `${p.intro.map((x) => `<p>${esc(x)}</p>`).join('')}${jogos}
<h2>${esc(p.dica[0])}</h2><p>${esc(p.dica[1])}</p>
<h2>Perguntas frequentes</h2>${p.faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${esc(r)}</p>`).join('')}
<h3>É grátis?</h3><p>Sim. Só precisas de criar uma conta (13 anos ou mais). Há packs pagos com mais conteúdo.</p>
<h2>Mais ideias</h2><nav>${outras} <a href="/jogos/">Todos os jogos</a></nav>`, `<meta name="description" content="${esc(p.resumo)}">
<link rel="canonical" href="${endereco}">
<meta property="og:type" content="article"><meta property="og:locale" content="pt_PT">
<meta property="og:title" content="${esc(p.titulo)}"><meta property="og:description" content="${esc(p.resumo)}">
<meta property="og:url" content="${endereco}"><meta property="og:image" content="${SITE}/img/partilha.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify([dados, perguntas(p.faq)]).replace(/</g, '\\u003c')}</script>`);
}

async function vendedor(chave) {
  try {
    const r = await fetch('https://butumvharhbfdudtfwkv.supabase.co/functions/v1/jogatana/loja', { method: 'POST', headers: { apikey: chave, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(30000) });
    const v = (await r.json()).vendedor;
    return [v?.nome, v?.contacto].filter(Boolean).join(' · ');
  } catch (e) { console.error('vendedor:', e.message); return ''; }
}

// as capas escolhidas no painel: copiam-se para o site (as do painel apagam-se quando se troca)
async function capas(chave) {
  try {
    const r = await fetch('https://butumvharhbfdudtfwkv.supabase.co/functions/v1/jogatana/config', { method: 'POST', headers: { apikey: chave, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(30000) });
    return (await r.json()).capas ?? {};
  } catch (e) { console.error('capas do painel:', e.message); return {}; }
}

export async function gerar(saida, chave, hoje = new Date().toISOString().slice(0, 10)) {
  const escolhidas = await capas(chave), capasSite = {};
  // a imagem que aparece no WhatsApp quando se manda um desafio da Carrinha Cheia: a capa do painel
  if (escolhidas.carrinha) {
    const r = await fetch(escolhidas.carrinha, { signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (r?.ok) {
      const nome = `partilha-carrinha.${escolhidas.carrinha.split('.').pop()}`, f = join(saida, 'carrinha', 'index.html');
      writeFileSync(join(saida, 'img', nome), Buffer.from(await r.arrayBuffer()));
      writeFileSync(f, readFileSync(f, 'utf8').replace('/img/partilha.png', `/img/${nome}`));
    }
  }
  for (const j of JOGOS) {
    mkdirSync(join(saida, 'jogos', j.url), { recursive: true });
    let capa = null;
    const origem = escolhidas[j.id];
    if (origem) {
      const r = await fetch(origem, { signal: AbortSignal.timeout(30000) }).catch(() => null);
      if (r?.ok) { capa = `capa.${origem.split('.').pop()}`; writeFileSync(join(saida, 'jogos', j.url, capa), Buffer.from(await r.arrayBuffer())); }
    }
    capasSite[j.id] = capa;
    writeFileSync(join(saida, 'jogos', j.url, 'index.html'), pagina(j, capa));
  }
  writeFileSync(join(saida, 'jogos', 'index.html'), simples('Jogos para jogar com amigos', `${listaJogos()}<h2>Ideias para cada ocasião</h2><p>${IDEIAS.map((p) => `<a href="/ideias/${p.url}/">${esc(p.titulo)}</a>`).join('<br>')}</p>`, `<meta name="description" content="${RESUMO_LISTA}">
<link rel="canonical" href="${SITE}/jogos/">
<meta property="og:type" content="website"><meta property="og:title" content="Jogos para jogar com amigos | Jogatana"><meta property="og:description" content="${RESUMO_LISTA}">
<meta property="og:url" content="${SITE}/jogos/"><meta property="og:image" content="${SITE}/img/partilha.png">`));
  writeFileSync(join(saida, '404.html'), simples('Esta página não existe', `<a class="jogar" href="/">Ir para os jogos</a>${listaJogos()}`, '<meta name="robots" content="noindex">'));
  for (const p of IDEIAS) {
    mkdirSync(join(saida, 'ideias', p.url), { recursive: true });
    writeFileSync(join(saida, 'ideias', p.url, 'index.html'), paginaIdeia(p));
  }
  mkdirSync(join(saida, 'o-que-e'), { recursive: true });
  writeFileSync(join(saida, 'o-que-e', 'index.html'), paginaSobre());
  writeFileSync(join(saida, 'llms.txt'), llms());
  const quem = await vendedor(chave);
  for (const [url, titulo, texto] of LEGAIS) {
    mkdirSync(join(saida, url), { recursive: true });
    writeFileSync(join(saida, url, 'index.html'), paginaLegal(url, titulo, texto(quem)));
  }
  const { grupos, alternativas, outrasLinguas } = await gerarLinguas({ saida, quem, JOGOS, SITE, ESTILO, capasSite, esc, lista, perguntas });
  // as portuguesas passam a dizer onde estão as outras línguas
  for (const g of grupos.values()) {
    const f = join(saida, g.pt, 'index.html');
    writeFileSync(f, readFileSync(f, 'utf8').replace('</head>', `${alternativas(g)}\n</head>`).replace('</main>', `${outrasLinguas(g, 'pt')}\n</main>`));
  }
  writeFileSync(join(saida, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const enderecos = ['/', ...[...grupos.values()].flatMap((g) => [g.pt, g.en, g.es])];
  writeFileSync(join(saida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enderecos.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')}\n</urlset>\n`);
}
