/* LensoLingua Kartentrainer – legt alle Dateien auf dem Gerät ab, damit der Trainer ohne Internet läuft.
   Fassung 25. Dezember 2026, f90969, gebildet beim Bauen aus den Prüfsummen der Dateien. */
'use strict';
const PRE = 'lensolingua-', CACHE = PRE + 'f90969c44053';
const FILES = [
 "./",
 "LIZENZEN.txt",
 "fonts/dm-sans-latin-400-normal.woff2",
 "fonts/dm-sans-latin-500-normal.woff2",
 "fonts/dm-sans-latin-600-normal.woff2",
 "fonts/newsreader-latin-400-italic.woff2",
 "fonts/newsreader-latin-400-normal.woff2",
 "fonts/newsreader-latin-500-normal.woff2",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "js/ablage.js",
 "js/app.js",
 "js/art.js",
 "js/boot.js",
 "js/check.js",
 "js/fr-app.js",
 "js/fr-check.js",
 "js/fr-plan.js",
 "js/inhalt.js",
 "js/play.js",
 "js/srs.js",
 "js/trainer.js",
 "js/voice.js",
 "js/wire.js",
 "lib/ts-fsrs.umd.js",
 "manifest.webmanifest",
 "style.css",
 "trainer.css"
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });   // am Zwischenspeicher vorbei, damit alle Dateien zusammenpassen
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'weiter') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(q, { ignoreSearch: true }); if (hit) return hit;
    try { return await fetch(q); } catch (err) { const page = q.mode === 'navigate' && await c.match('index.html'); if (page) return page; throw err; }
  })());
});
