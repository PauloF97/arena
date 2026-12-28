// Guarda a aplicação no telemóvel: abre logo, sem esperar pelo servidor. Cada versão nova tem a sua cópia.
const CACHE = 'jogatana-__VERSAO__';
const AVULSOS = ['./', 'style.css', 'app.js', 'movimento.js', 'hub.js', 'loja.js', 'mercado.js', 'config.js', 'ligacao.js', 'catalogo.js', 'game.js', 'regras.js', 'words.js', 'testa.js', 'testa-palavras.js', 'grupo.js', 'grupo-cartas.js', 'images.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-600-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2', 'img/mao.svg', 'img/icon-192.png', 'img/logo.webp', 'numero.js', 'proprios.js', 'noite.js', 'partilhar.js', 'amigos.js', 'img/jogo-numero.svg'];
const IMAGENS = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `avatar${n}`), 'intro1', 'intro2', 'intro3', 'modo-classico', 'modo-desenho', 'modo-perguntas', 'jogo-farsante', 'jogo-testa', 'jogo-nunca', 'jogo-provavel',
  ...['chef', 'natal', 'pirata', 'bruxa', 'astro', 'rei', 'palhaco', 'ninja', 'vampiro', 'robo'].map((n) => `b-${n}`),
  ...['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'].map((c) => `cat-${c}`)]
  .map((n) => `img/${n}.webp`);

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...AVULSOS, ...IMAGENS].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.endsWith('/testar3d.html') || /^\/(jogos\/|robots\.txt|sitemap\.xml|google)/.test(u.pathname)) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(pedido, { ignoreSearch: true }).then((guardado) => guardado ?? fetch(e.request))));
});
