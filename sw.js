const CACHE_NAME = 'eldritch-shell-v48';
const RUNTIME_CACHE = 'eldritch-runtime-v48';
// Copia local que el usuario descarga desde la app (offlineStore.js). No lleva
// versión: solo cambia cuando el usuario pulsa Descargar o Borrar copia.
const OFFLINE_CACHE = 'eldritch-offline';

const APP_SHELL = [
  './',
  './index.html',
  './supabaseClient.js',
  './offlineStore.js',
  './creatureCard.js',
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

// Audio: primero la red. Sin conexión se sirve el MP3 guardado; si el
// reproductor pide un fragmento (Range), se recorta el archivo y se responde
// 206, que es lo que esperan Safari y Chrome móvil.
async function audioNetworkFirst(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const cached = await caches.match(request.url, { ignoreVary: true, ignoreSearch: true });
    if (!cached) throw error;
    const range = request.headers.get('range');
    if (!range) return cached;
    const blob = await cached.blob();
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const size = blob.size;
    let start = match && match[1] ? Number(match[1]) : 0;
    let end = match && match[2] ? Number(match[2]) : size - 1;
    if (match && !match[1] && match[2]) {
      start = Math.max(0, size - Number(match[2]));
      end = size - 1;
    }
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    return new Response(blob.slice(start, end + 1), {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes',
      },
    });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  // Una copia opaca (guardada desde un <img>) no sirve a una petición CORS,
  // como la de la carta para compartir: se pide de nuevo y se reemplaza.
  if (cached && !(cached.type === 'opaque' && request.mode === 'cors')) return cached;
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
  if (url.pathname.includes('/assets/audio/')) {
    event.respondWith(audioNetworkFirst(request));
    return;
  }
  if (request.headers.has('range')) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  // El cliente de Supabase define la forma de los expedientes. Debe cargarse
  // primero desde red para que las nuevas columnas estén disponibles de inmediato.
  if (url.pathname.endsWith('/supabaseClient.js') || url.pathname.endsWith('/offlineStore.js') || url.pathname.endsWith('/creatureCard.js')) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
