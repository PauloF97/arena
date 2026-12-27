// Guarda a aplicação no telemóvel para o modo "um dispositivo" funcionar sem internet. Rede primeiro, cópia em último caso.
const CACHE = 'jogatana-v3';
const AVULSOS = ['./', 'index.html', 'style.css', 'app.js', 'hub.js', 'game.js', 'words.js', 'images.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-600-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2', 'img/mao.svg', 'img/icon-192.png'];
const IMAGENS = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `avatar${n}`), 'intro1', 'intro2', 'intro3', 'modo-classico', 'modo-desenho', 'modo-perguntas', 'jogo-farsante',
  ...['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'].map((c) => `cat-${c}`)]
  .map((n) => `img/${n}.webp`);

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...AVULSOS, ...IMAGENS])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
