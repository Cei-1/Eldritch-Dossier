const CACHE_NAME = 'eldritch-shell-v46';
const RUNTIME_CACHE = 'eldritch-runtime-v46';
// Copia local que el usuario descarga desde la app (offlineStore.js). No lleva
// versión: solo cambia cuando el usuario pulsa Descargar o Borrar copia.
const OFFLINE_CACHE = 'eldritch-offline';

const APP_SHELL = [
  './',
  './index.html',
  './supabaseClient.js',
  './offlineStore.js',
  './manifest.json',
  './logo.png',
  './icon-192x192.png',
  './icon-512x512.png',
  './assets/icons/icon-maskable-192x192.png',
  './assets/icons/icon-maskable-512x512.png',
  './assets/screenshots/explorador-desktop.png',
  './assets/screenshots/explorador-mobile.png',
  './assets/audio/Glitch.mp3',
  './assets/audio/Tormenta.mp3',
  './assets/audio/Interferencia.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name !== CACHE_NAME && name !== RUNTIME_CACHE && !name.startsWith(OFFLINE_CACHE))
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

function isSupabaseRequest(url) {
  return url.hostname.endsWith('.supabase.co');
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (_error) {
    return (await caches.match(request)) ||
      (request.mode === 'navigate' ? caches.match('./index.html') : undefined) ||
      new Response('Offline - recurso no disponible', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const update = fetch(request).then(async (response) => {
    if (response.ok || response.type === 'opaque') {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  }).catch(() => cached);
  return cached || update;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Descarga de la copia local (offlineStore.js): siempre desde la red y sin
  // guardarla en las cachés del service worker.
  if (url.searchParams.has('__offline')) {
    event.respondWith(fetch(request));
    return;
  }
  // Imágenes del bucket público: nombres únicos e inmutables, se sirven desde
  // caché para ahorrar transferencia de Supabase y verse sin conexión.
  if (isSupabaseRequest(url) && url.pathname.includes('/storage/v1/object/public/')) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (isSupabaseRequest(url)) {
    event.respondWith(fetch(request));
    return;
  }

  // Los reproductores móviles solicitan MP3 por fragmentos (Range). Responder
  // esos fragmentos desde Cache Storage puede devolver un 200 completo en vez
  // de un 206 parcial y Safari/Chrome móvil rechaza la reproducción.
  if (url.pathname.includes('/assets/audio/') || request.headers.has('range')) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  // El cliente de Supabase define la forma de los expedientes. Debe cargarse
  // primero desde red para que las nuevas columnas estén disponibles de inmediato.
  if (url.pathname.endsWith('/supabaseClient.js') || url.pathname.endsWith('/offlineStore.js')) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
