/* Service worker do app Adventistas Mansour:
   1) guarda o app no aparelho para abrir rápido e funcionar sem internet;
   2) recebe as notificações do Firebase (FCM) e mostra na tela do celular.
   A versão abaixo é trocada pelo script tools/release.py junto com a do index.html. */
importScripts('vendor/firebase-app-compat.js', 'vendor/firebase-messaging-compat.js', 'js/firebase-config.js');

const VERSION = '1.0.4';
const CACHE = 'iasd-mansour-' + VERSION;
const SCRIPTS = ['firebase-config', 'util', 'version', 'assets', 'data', 'store', 'auth', 'push', 'ui', 'gate', 'welcome', 'inicio', 'eventos', 'dizimos', 'quem', 'dbv', 'painel', 'app', 'pwa'];
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css?v=' + VERSION,
  ...SCRIPTS.map(n => 'js/' + n + '.js?v=' + VERSION),
  'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-firestore-compat.js', 'vendor/firebase-messaging-compat.js',
  'fonts/noto-sans-latin-400-normal.woff2', 'fonts/noto-sans-latin-500-normal.woff2', 'fonts/noto-sans-latin-600-normal.woff2',
  'fonts/noto-sans-latin-700-normal.woff2', 'fonts/noto-sans-latin-800-normal.woff2', 'fonts/noto-serif-latin-600-normal.woff2', 'fonts/noto-serif-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/badge-96.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => { /* um arquivo faltando não derruba a instalação */ })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.indexOf('iasd-mansour-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;           // Firebase e Google passam direto
  if (url.pathname.indexOf('/__/') === 0 || url.pathname.endsWith('/sw.js')) return;   // login do Google e o próprio service worker
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return r; })
        .catch(() => caches.match('index.html').then(r => r || caches.match('./')))
    );
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});

/* ---------- Notificações (FCM) ---------- */
const cfg = self.IASD_FIREBASE || {};
if (cfg.apiKey && cfg.messagingSenderId && cfg.projectId && cfg.appId) {
  firebase.initializeApp({ apiKey: cfg.apiKey, projectId: cfg.projectId, messagingSenderId: cfg.messagingSenderId, appId: cfg.appId });
  const messaging = firebase.messaging();
  /* O envio de avisos manda só "data" (sem "notification"), então somos nós que desenhamos o aviso. */
  messaging.onBackgroundMessage(payload => {
    if (payload.notification) return;
    const d = payload.data || {};
    return self.registration.showNotification(d.title || 'Adventistas Mansour', {
      body: d.body || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/badge-96.png',
      tag: d.tag || d.kind || 'aviso',
      data: { url: d.url || './' }
    });
  });
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ('focus' in c) { if ('navigate' in c) c.navigate(url).catch(() => {}); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
