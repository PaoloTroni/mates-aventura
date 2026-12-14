// Service worker mínimo: guarda los archivos para que el juego funcione sin conexión.
// OJO: al cambiar el código, sube el número de CACHE (mates-v2...) para que se actualice.
const CACHE = 'mates-v1';
const ARCHIVOS = ['./', 'index.html', 'css/style.css', 'js/main.js', 'js/game.js',
                  'js/ui.js', 'js/generators.js', 'js/storage.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
// Primero caché, y si no está, red.
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
