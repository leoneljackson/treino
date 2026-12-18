/* Service worker da Ficha de Treino.
   Estratégia: com internet, sempre busca a versão mais nova da ficha (e guarda uma cópia).
   Sem internet, abre a última cópia guardada. Assim uma atualização publicada no GitHub
   aparece na próxima vez que o app for aberto com sinal. */
const CACHE = 'ficha-treino-v1';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fontes do Google: usa a cópia guardada se houver; senão baixa e guarda.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    ev.respondWith(
      caches.open(CACHE).then(c => c.match(req).then(salvo => salvo || fetch(req).then(r => {
        if (r.ok || r.type === 'opaque') c.put(req, r.clone());
        return r;
      })))
    );
    return;
  }

  // Arquivos da própria ficha: primeiro a rede (versão nova), depois a cópia guardada.
  if (url.origin === self.location.origin) {
    ev.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
        return r;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then(salvo => salvo || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
      )
    );
  }
});
