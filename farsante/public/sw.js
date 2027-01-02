// Guarda a aplicação no telemóvel: abre logo, sem esperar pelo servidor. Cada versão nova tem a sua cópia.
const CACHE = 'jogatana-__VERSAO__';
const AVULSOS = ['./', 'style.css', 'camara.js', 'app.js', 'instalar.js', 'abertura.js', 'compativel.js', 'movimento.js', 'hub.js', 'loja.js', 'mercado.js', 'config.js', 'ligacao.js', 'catalogo.js', 'game.js', 'regras.js', 'words.js', 'testa.js', 'testa-palavras.js', 'grupo.js', 'grupo-cartas.js', 'online.js', 'lojas.js', 'fisica.js', 'estado.js', 'mensagens.js', 'legal.js', 'erros.js', 'sons.js', 'stop.js', 'img/jogo-stop.svg', 'images.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-600-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2', 'img/mao.svg', 'img/icon-192.png', 'img/logo.webp', 'numero.js', 'proprios.js', 'noite.js', 'partilhar.js', 'amigos.js', 'i18n.js', 'legal-linguas.js', 'traduzir.js', 'i18n/en.js', 'i18n/es.js', 'i18n/jogos-en.js', 'i18n/jogos-es.js', 'inventario.js', 'notificacoes.js', 'img/jogo-numero.svg', 'img/jogo-carrinha.webp'];
const IMAGENS = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `avatar${n}`), 'intro1', 'intro2', 'intro3', 'modo-classico', 'modo-desenho', 'modo-perguntas', 'jogo-farsante', 'jogo-testa', 'jogo-nunca', 'jogo-provavel',
  ...['chef', 'natal', 'pirata', 'bruxa', 'astro', 'rei', 'palhaco', 'ninja', 'vampiro', 'robo'].map((n) => `b-${n}`),
  ...['festa', 'natal', 'lugares', 'comida', 'celebridades', 'passatempos', 'familia', 'educacao', 'futebol', 'natureza', 'personagens', 'profissoes', 'animais', 'cinema', 'marcas', 'atletas', 'halloween', 'namoro'].map((c) => `cat-${c}`)]
  .map((n) => `img/${n}.webp`);

const pedidos = (lista) => lista.map((u) => new Request(u, { cache: 'reload' }));
// na primeira visita só se guarda o essencial, para o menu abrir depressa; as imagens vêm depois, a pedido da página.
// Numa atualização guarda-se tudo de uma vez, como sempre.
self.addEventListener('install', (e) => e.waitUntil(caches.keys().then((ks) => {
  const primeira = !ks.some((k) => k.startsWith('jogatana-') && k !== CACHE);
  return caches.open(CACHE).then((c) => c.addAll(pedidos(primeira ? AVULSOS : [...AVULSOS, ...IMAGENS])));
}).then(() => self.skipWaiting())));
// guarda o que ainda falta, aos poucos; uma imagem que falhe fica para a próxima
self.addEventListener('message', (e) => {
  if (e.data !== 'guardar-imagens') return;
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const tem = new Set((await c.keys()).map((p) => p.url));
    const faltam = IMAGENS.filter((u) => !tem.has(new URL(u, self.location).href));
    for (let i = 0; i < faltam.length; i += 4) await Promise.all(pedidos(faltam.slice(i, i + 4)).map((p) => c.add(p).catch(() => {})));
  }));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || /^\/(jogos\/|carrinha\/|papoes\/|robots\.txt|sitemap\.xml|google)/.test(u.pathname)) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(pedido, { ignoreSearch: true }).then((guardado) => guardado ?? fetch(e.request))));
});

// notificações (convites, amigos, trocas)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sem dados */ }
  e.waitUntil(self.registration.showNotification(d.titulo ?? 'Jogatana', { body: d.corpo ?? '', icon: d.icone ?? 'img/icon-192.png', tag: d.abrir ?? 'jogatana', renotify: true, vibrate: [120, 60, 120], data: { abrir: d.abrir ?? 'inicio', sala: d.sala ?? '' } }));
});
// ao tocar: traz a aplicação para a frente no sítio certo
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data ?? {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => {
    if (!l.length) return self.clients.openWindow(`./?abrir=${encodeURIComponent(d.abrir)}${d.sala ? `&codigo=${encodeURIComponent(d.sala)}` : ''}`);
    await l[0].focus().catch(() => {});
    l[0].postMessage({ abrir: d.abrir, sala: d.sala });
  }));
});
