// Paginas estaticas indexaveis (HTML no servidor): jogos, regras e textos legais.
// A app (SPA) usa rotas com # que os motores de pesquisa nao indexam; estas paginas tem URL proprio.
import fs from 'node:fs';
import path from 'node:path';
import { LEGAL } from '../public/legal.js';

const PUB = path.join(import.meta.dirname, '..', 'public');
const I18N = fs.readFileSync(path.join(PUB, 'i18n.js'), 'utf8');
const ptText = (key) => { const m = new RegExp(`'${key.replace(/\./g, '\\.')}': '((?:[^'\\\\]|\\\\.)*)'`).exec(I18N); return m ? m[1].replace(/\\'/g, "'") : ''; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const GAMES = [
  { slug: 'sueca', name: 'Sueca', key: 'help.sueca.t', players: '4 jogadores (2 duplas)', desc: 'Joga Sueca online em salas de 4 jogadores, com baralho de 40 cartas, trunfo e duplas. Baralhagem verificável e bots para treinar.', intro: 'A Sueca é o jogo de cartas mais popular em Portugal. Na Arena jogas em duplas contra outras duas pessoas, com as regras tradicionais: assistir ao naipe, trunfo e 120 pontos em jogo.' },
  { slug: 'bisca', name: 'Bisca', key: 'help.bisca.t', players: '4 jogadores (2 duplas)', desc: 'Joga Bisca online: 4 jogadores, 3 cartas na mão, compra do monte e 61 pontos para ganhar. Treina grátis com bots.', intro: 'A Bisca é um clássico de família parecido com a Sueca, mas com compra de cartas do monte. Aqui encontras mesas de 4 jogadores prontas a começar assim que enchem.' },
  { slug: 'copas', name: 'Copas', key: 'help.copas.t', players: '4 jogadores, cada um por si', desc: 'Joga Copas online: foge às copas e à Dama de espadas. 4 jogadores, sem trunfo, ganha quem fizer menos pontos.', intro: 'Em Copas o objetivo é fazer o menor número de pontos possível. Cada jogador joga por si, o que torna cada vaza uma decisão.' },
  { slug: 'domino', name: 'Dominó', key: 'help.domino.t', players: '4 jogadores (2 duplas)', desc: 'Joga Dominó online: duplo-6, 28 peças, 4 jogadores em duplas. Mesas sempre com pessoas reais ou treino com bots.', intro: 'O dominó de duplas é um jogo de memória e de parceria: percebe que peças já saíram e ajuda o teu parceiro a ficar sem peças primeiro.' },
  { slug: 'damas', name: 'Damas', key: 'help.damas.t', players: '2 jogadores', desc: 'Joga Damas portuguesas online contra outra pessoa: tabuleiro 8×8, captura obrigatória só para a frente e dama voadora.', intro: 'As Damas portuguesas jogam-se num tabuleiro 8×8 com captura obrigatória e a regra da maioria. Um duelo a dois, sem sorte pelo meio.' },
  { slug: 'sobe-e-desce', name: 'Sobe e Desce', key: 'help.sd.t', players: '4 jogadores, cada um por si', desc: 'Joga Sobe e Desce online: apostas de vazas em 7 rondas com 1 a 4 cartas. Acerta nas vazas que prometeste.', intro: 'No Sobe e Desce apostas quantas vazas vais fazer em cada ronda. Quem acerta mais vezes e arrisca melhor, ganha.' },
  { slug: 'bingo', name: 'Bingo', key: 'help.bingo.t', players: '10 jogadores', desc: 'Joga Bingo online com até 10 jogadores: 90 bolas, cartão de 15 números, prémio de linha e de bingo.', intro: 'O Bingo é um jogo de sorte para muitos jogadores: o cartão é marcado automaticamente e só tens de torcer pela próxima bola.' },
];

const SEO_CSS = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#07140e;color:#e8f1ec;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:#e6c068}header,main,footer{max-width:760px;margin:0 auto;padding:16px 20px}header{display:flex;justify-content:space-between;align-items:center}.logo{font-weight:800;letter-spacing:.2em;text-decoration:none;color:#fff}h1{font-size:2rem;line-height:1.2;margin:.6em 0 .3em}h2,h3{margin-top:1.6em}.cta{display:inline-block;background:#e6c068;color:#07140e;font-weight:700;padding:12px 22px;border-radius:12px;text-decoration:none;margin:12px 0}ul.g{list-style:none;padding:0;display:grid;gap:10px}ul.g li a{display:block;padding:14px 16px;border:1px solid #1e3a2d;border-radius:12px;text-decoration:none;color:#fff}ul.g small{display:block;color:#9bb5a8}nav.f a{margin-right:14px}footer{color:#9bb5a8;font-size:.9rem;border-top:1px solid #1e3a2d;margin-top:32px}.dim{color:#9bb5a8}`;

function shell(origin, { path: p, title, desc, h1, body, ld = [], index = true, crumbs = [] }) {
  const url = origin + p;
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ name: 'Arena', path: '/' }, ...crumbs, { name: h1, path: p }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.path })) };
  const lds = [bc, ...ld].map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('');
  return `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex,follow'}"><meta name="theme-color" content="#07140e"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest"><meta property="og:type" content="website"><meta property="og:locale" content="pt_PT"><meta property="og:site_name" content="Arena"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${origin}/og.png"><style>${SEO_CSS}</style>${lds}</head><body><header><a class="logo" href="/">ARENA</a><nav class="f"><a href="/jogos">Jogos</a><a href="/#/">Entrar</a></nav></header><main><nav class="dim" aria-label="Localização">${[{ name: 'Arena', path: '/' }, ...crumbs].map((c) => `<a href="${c.path}">${esc(c.name)}</a>`).join(' › ')} › ${esc(h1)}</nav><h1>${esc(h1)}</h1>${body}</main><footer><nav class="f"><a href="/jogos">Jogos</a><a href="/termos">Termos</a><a href="/privacidade">Privacidade</a><a href="/cookies">Cookies</a><a href="/jogo-responsavel">Jogo responsável</a></nav><p>Arena · só para maiores de 18 anos. O saldo de jogo é de demonstração e não tem valor monetário.</p></footer></body></html>`;
}

export function pages(origin) {
  const out = new Map();
  const cta = '<p><a class="cta" href="/#/">Jogar agora, é grátis</a></p>';
  out.set('/jogos', shell(origin, { path: '/jogos', title: 'Jogos de cartas, dominó, damas e bingo online · Arena', desc: 'Sueca, Bisca, Copas, Dominó, Damas, Sobe e Desce e Bingo online, em português. Salas com pessoas reais, treino com bots e baralhagem verificável.', h1: 'Jogos disponíveis', body: `<p>Escolhe um jogo, entra numa sala e começa quando a mesa estiver cheia. Todos os jogos têm baralhagem verificável e podes treinar grátis contra bots.</p><ul class="g">${GAMES.map((g) => `<li><a href="/jogos/${g.slug}"><b>${g.name}</b><small>${g.players}</small></a></li>`).join('')}</ul>${cta}` }));
  for (const g of GAMES) {
    const rules = esc(ptText(g.key));
    const others = GAMES.filter((x) => x !== g).map((x) => `<a href="/jogos/${x.slug}">${x.name}</a>`).join(' · ');
    out.set('/jogos/' + g.slug, shell(origin, { path: '/jogos/' + g.slug, title: `${g.name} online: regras e salas · Arena`, desc: g.desc, h1: `${g.name} online`, crumbs: [{ name: 'Jogos', path: '/jogos' }], body: `<p>${esc(g.intro)}</p>${cta}<h2>Regras de ${esc(g.name)} na Arena</h2><p>${/^\d/.test(rules) ? "" : `<b>${g.players}.</b> `}${rules}</p><h2>Jogo justo</h2><p>As cartas e as bolas são baralhadas com um gerador aleatório criptográfico e o servidor valida todas as jogadas. No fim de cada jogo podes verificar a baralhagem.</p><h2>Outros jogos</h2><p>${others}</p>`, ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: `${g.name} online`, description: g.desc, inLanguage: 'pt-PT', url: origin + '/jogos/' + g.slug, isPartOf: { '@type': 'WebSite', name: 'Arena', url: origin + '/' } }] }));
  }
  const L = [['termos', 'Termos e condições'], ['privacidade', 'Política de privacidade'], ['cookies', 'Política de cookies'], ['jogo-responsavel', 'Jogo responsável']];
  for (const [k] of L) {
    const p = LEGAL[k]; if (!p) continue;
    out.set('/' + k, shell(origin, { path: '/' + k, title: `${p.title} · Arena`, desc: `${p.title} da Arena, plataforma de jogos de cartas, dominó, damas e bingo online.`, h1: p.title, body: p.html.replace(/href="#\/([a-z-]+)"/g, 'href="/$1"') }));
  }
  out.set('/404', shell(origin, { path: '/404', title: 'Página não encontrada · Arena', desc: 'Esta página não existe.', h1: 'Página não encontrada', index: false, body: '<p>Esta página não existe. Vê os <a href="/jogos">jogos disponíveis</a> ou volta à <a href="/">página inicial</a>.</p>' }));
  return out;
}

export const sitemap = (origin) => { const today = new Date().toISOString().slice(0, 10); const urls = [['/', 1], ['/jogos', 0.9], ...GAMES.map((g) => ['/jogos/' + g.slug, 0.8]), ['/termos', 0.3], ['/privacidade', 0.3], ['/cookies', 0.2], ['/jogo-responsavel', 0.4]]; return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(([u, p]) => `<url><loc>${origin}${u}</loc><lastmod>${today}</lastmod><priority>${p}</priority></url>`).join('')}</urlset>\n`; };
