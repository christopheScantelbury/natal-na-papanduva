/* Natal na Papanduva — funciona offline depois da primeira visita */
const VERSAO = 'asp-v14';
const ARQUIVOS = [
  './', 'index.html', 'css/styles.css', 'js/core.js', 'js/arte.js', 'js/games.js', 'js/tesouro.js', 'js/labirinto.js', 'js/erros.js', 'js/velha.js', 'js/forca.js', 'js/amigo.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fontes = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fontes) return;
  if (url.pathname.startsWith('/api/')) return; // o servidor do amigo secreto nunca vem do que está guardado
  if (fontes) {
    // Fontes: primeiro o que já está guardado
    e.respondWith(caches.match(req).then((guardado) => guardado || fetch(req).then((res) => {
      const copia = res.clone();
      caches.open(VERSAO).then((c) => c.put(req, copia));
      return res;
    })));
    return;
  }
  // App: tenta a rede (pega atualizações) e cai para o que está guardado quando offline
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((guardado) => guardado || caches.match('index.html'))));
});
