// Guarda a aplicação no telemóvel para o modo "um dispositivo" funcionar sem internet. Rede primeiro, cópia em último caso.
const CACHE = 'farsante-v2';
const AVULSOS = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'words.js', 'images.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-600-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2'];
const IMAGENS = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `avatar${n}`), 'intro1', 'intro2', 'intro3', 'modo-classico', 'modo-desenho', 'modo-perguntas', 'mao', 'icone',
  ...['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'].map((c) => `cat-${c}`)]
  .map((n) => `img/${n}.svg`);

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...AVULSOS, ...IMAGENS])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
