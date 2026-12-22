// ==========================================
// COPIA LOCAL (MODO SIN CONEXIÓN) — Eldritch Dossier
// ==========================================
// La copia vive en su propia caché ("eldritch-offline"), que el service worker
// no borra al cambiar de versión. Solo cambia cuando el usuario pulsa
// "Descargar": con conexión la app siempre lee de Supabase, y sin conexión lee
// esta copia. El service worker busca en todas las cachés, así que las imágenes,
// librerías y la página guardadas aquí se sirven sin conexión.

var OFFLINE_CACHE = 'eldritch-offline';
var OFFLINE_SNAPSHOT_URL = location.origin + '/__offline__/snapshot.json';
var OFFLINE_SNAPSHOT_VERSION = 1;

// Huella de los datos para saber si la copia quedó atrás de Supabase.
function offlineFingerprint(creatures, mythologies) {
  var text = JSON.stringify([creatures, mythologies]);
  var hash = 5381;
  for (var i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36) + '-' + text.length;
}

async function offlineReadSnapshot() {
  if (!('caches' in window)) return null;
  try {
    if (!(await caches.has(OFFLINE_CACHE))) return null;
    var cache = await caches.open(OFFLINE_CACHE);
    var response = await cache.match(OFFLINE_SNAPSHOT_URL);
    if (!response) return null;
    var snapshot = await response.json();
    if (!snapshot || snapshot.version !== OFFLINE_SNAPSHOT_VERSION || !Array.isArray(snapshot.creatures)) return null;
    return snapshot;
  } catch (err) {
    console.warn('No se pudo leer la copia local:', err);
    return null;
  }
}

// Archivos propios de la app y librerías externas que la página carga.
function offlineAppFiles() {
  var urls = new Set([
    location.origin + '/',
    location.origin + '/index.html',
    // Efectos de sonido (imagen y easter eggs).
    location.origin + '/assets/audio/Glitch.mp3',
    location.origin + '/assets/audio/Interferencia.mp3',
    location.origin + '/assets/audio/Tormenta.mp3',
  ]);
  document
    .querySelectorAll('script[src], link[rel="stylesheet"][href], link[rel="manifest"][href], link[rel~="icon"][href], link[rel="apple-touch-icon"][href]')
    .forEach(function (el) {
      var src = el.getAttribute('src') || el.getAttribute('href');
      if (src) urls.add(new URL(src, location.href).href);
    });
  return Array.from(urls);
}

// Descarga una URL y la guarda en la caché local. Intenta CORS primero (las
// librerías con integrity lo necesitan); si el servidor no lo permite, guarda
// la respuesta opaca.
async function offlineStore(cache, url) {
  // Los archivos propios pasan por el service worker, que podría devolver una
  // versión vieja de su caché; el parámetro __offline le indica que vaya a la red.
  var fetchUrl = url;
  if (new URL(url).origin === location.origin) {
    fetchUrl = url + (url.indexOf('?') === -1 ? '?' : '&') + '__offline=' + Date.now();
  }
  var response;
  try {
    response = await fetch(fetchUrl, { mode: 'cors', cache: 'reload' });
  } catch (_err) {
    response = await fetch(fetchUrl, { mode: 'no-cors', cache: 'reload' });
  }
  if (!response.ok && response.type !== 'opaque') throw new Error(url + ' → ' + response.status);
  await cache.put(url, response);
}

// Descarga todo: datos, imágenes (completa y miniatura) y archivos de la app.
// onProgress({ phase, done, total }) informa el avance.
async function offlineDownloadAll(options) {
  if (!('caches' in window)) throw new Error('Este navegador no permite guardar la copia local.');
  var onProgress = options.onProgress || function () {};

  // Pedir almacenamiento persistente para que el navegador no la borre solo.
  if (navigator.storage && navigator.storage.persist) {
    try { await navigator.storage.persist(); } catch (_err) { /* opcional */ }
  }

  onProgress({ phase: 'datos', done: 0, total: 1 });
  var creatures = await supaLoadCreatures();
  var mythologies = await supaLoadMythologies();

  var images = new Set();
  creatures.forEach(function (c) {
    if (!c.imagen_url) return;
    images.add(c.imagen_url);
    var thumb = supaThumbUrl(c.imagen_url);
    if (thumb) images.add(thumb);
  });
  var files = offlineAppFiles();
  var queue = files.concat(Array.from(images));

  // Se descarga en una caché temporal y solo se reemplaza la copia anterior al
  // terminar, para no quedar con una copia a medias si se corta la conexión.
  var tempName = OFFLINE_CACHE + '-tmp';
  await caches.delete(tempName);
  var temp = await caches.open(tempName);

  var done = 0;
  var failed = [];
  var total = queue.length;
  onProgress({ phase: 'archivos', done: 0, total: total });
  var next = 0;
  async function worker() {
    while (next < queue.length) {
      var url = queue[next++];
      try {
        await offlineStore(temp, url);
      } catch (err) {
        failed.push(url);
        console.warn('No se pudo guardar', url, err);
      }
      done++;
      onProgress({ phase: 'archivos', done: done, total: total });
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);

  // Sin los archivos de la app la copia no arrancaría sin conexión.
  var missingApp = failed.filter(function (url) { return files.indexOf(url) !== -1; });
  if (missingApp.length) {
    await caches.delete(tempName);
    throw new Error('No se pudieron guardar ' + missingApp.length + ' archivos de la aplicación. Revisa la conexión e inténtalo de nuevo.');
  }

  var snapshot = {
    version: OFFLINE_SNAPSHOT_VERSION,
    savedAt: new Date().toISOString(),
    creatures: creatures,
    mythologies: mythologies,
    fingerprint: offlineFingerprint(creatures, mythologies),
    imageCount: images.size,
    failedImages: failed.length,
  };
  await temp.put(
    OFFLINE_SNAPSHOT_URL,
    new Response(JSON.stringify(snapshot), { headers: { 'Content-Type': 'application/json' } })
  );

  // Pasar todo de la caché temporal a la definitiva.
  var finalCache;
  await caches.delete(OFFLINE_CACHE);
  finalCache = await caches.open(OFFLINE_CACHE);
  var keys = await temp.keys();
  for (var i = 0; i < keys.length; i++) {
    var res = await temp.match(keys[i]);
    if (res) await finalCache.put(keys[i], res);
  }
  await caches.delete(tempName);

  return snapshot;
}

async function offlineDeleteAll() {
  if (!('caches' in window)) return;
  await caches.delete(OFFLINE_CACHE);
  await caches.delete(OFFLINE_CACHE + '-tmp');
}

// Espacio que ocupa la copia (aproximado; las respuestas opacas no informan tamaño).
async function offlineEstimateSize() {
  if (!('caches' in window) || !(await caches.has(OFFLINE_CACHE))) return 0;
  var cache = await caches.open(OFFLINE_CACHE);
  var keys = await cache.keys();
  var bytes = 0;
  for (var i = 0; i < keys.length; i++) {
    var res = await cache.match(keys[i]);
    if (!res || res.type === 'opaque') continue;
    var len = res.headers.get('content-length');
    if (len) bytes += Number(len);
    else bytes += (await res.clone().blob()).size;
  }
  return bytes;
}

// Resumen de la copia para mostrar en pantalla (sin las criaturas completas).
function offlineSnapshotMeta(snapshot) {
  if (!snapshot) return null;
  return {
    savedAt: snapshot.savedAt,
    count: snapshot.creatures.length,
    fingerprint: snapshot.fingerprint,
    imageCount: snapshot.imageCount || 0,
    failedImages: snapshot.failedImages || 0,
  };
}
