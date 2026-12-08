const CACHE_NAME = 'mhd-tracker-dev-cache-v3';
const ASSETS_TO_CACHE = [
  './index.html',
  './css/designs.css',
  './css/themen.css',
  './js/datenbank-verbindung.js',
  './js/benutzer-verwaltung.js',
  './js/scanner-logik.js',
  './js/artikel-suche.js',
  './js/mitarbeiter-profil.js',
  './js/app-steuerung.js',
  './js/key-manager.js',
  './js/auth.js',
  './js/admin-dashboard.js',
  './js/bezirksleitung-dashboard.js',
  './js/globale-modals.js',
  './js/theme-switcher.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});