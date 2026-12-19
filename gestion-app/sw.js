// Service worker de l'app de gestion AD_LUXE : garde l'app disponible hors connexion.
// Changer CACHE à chaque mise à jour de l'app pour que les téléphones prennent la nouvelle version.
const CACHE = 'adluxe-gestion-v13';
const FILES = [
  './',
  './index.html',
  './firebase-config.js',
  './manifest.webmanifest',
  './icon.svg',
  './logo.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Ne gérer que les fichiers du site lui-même (pas les polices Google, etc.).
  if (url.origin !== self.location.origin) return;
  // Pages, catalogue et configuration Firebase : réseau d'abord (toujours la dernière version), cache si hors ligne.
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('.json') || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/firebase-config.js');
  if (fresh) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  // Images et icônes : cache d'abord.
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return r;
    }))
  );
});
