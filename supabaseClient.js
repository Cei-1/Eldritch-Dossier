// ==========================================
// SUPABASE CLIENT — Eldritch Dossier
// ==========================================
// SDK loaded via CDN: @supabase/supabase-js@2
// Exposes all data-layer functions as globals
// for consumption by the React app (Babel script).
// ==========================================

var SUPABASE_URL = 'https://cbcmcdqhtxbefsvyzszw.supabase.co';
var SUPABASE_ANON_KEY = 'sb_publishable_AjrJpf-3UPIOh8T-wlIAjQ_Ibi7yVyn';

// Singleton client — attached to window for global access
window._supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Enlace de recuperación de contraseña. Supabase lee el token del enlace en
// cuanto se crea el cliente, antes de que la app (React + Babel) termine de
// cargar; por eso se escucha aquí y se deja el aviso en window para la app.
window._passwordRecovery = false;
window._recoveryLinkError = /error_code=otp_expired/.test(window.location.hash + window.location.search);
window._supabase.auth.onAuthStateChange(function (event) {
  if (event === 'PASSWORD_RECOVERY') {
    window._passwordRecovery = true;
    window.dispatchEvent(new Event('eldritch:password-recovery'));
  }
});

function supaFriendlyError(error) {
  if (!error) return new Error('Ocurrió un error desconocido.');
  var messages = {
    'Invalid login credentials': 'Correo o contraseña incorrectos.',
    'Email not confirmed': 'Confirma tu correo antes de iniciar sesión.',
    'User already registered': 'Ya existe una cuenta con ese correo.',
    'Failed to fetch': 'No se pudo conectar con el servidor. Revisa tu conexión.'
  };
  return new Error(messages[error.message] || error.message || 'Error de conexión con Supabase.');
}

// ============================================================
//  AUTH
// ============================================================

async function supaLogin(email, password) {
  var result = await window._supabase.auth.signInWithPassword({ email: email, password: password });
  if (result.error) throw result.error;
  return result.data;
}

async function supaSignup(email, password, username) {
  var result = await window._supabase.auth.signUp({
    email: email,
    password: password,
    options: { data: { username: username } }
  });
  if (result.error) throw result.error;
  return result.data;
}

async function supaLogout() {
  var result = await window._supabase.auth.signOut();
  if (result.error) throw result.error;
}

async function supaGetSession() {
  var result = await window._supabase.auth.getSession();
  if (result.error) throw result.error;
  return result.data.session;
}

async function supaGetProfile(userId) {
  var result = await window._supabase
    .from('tb_profiles')
    .select('id, username, role_id')
    .eq('id', userId)
    .single();
  if (result.error) throw result.error;
  return result.data;
}

// --- FAVORITOS ---
// RLS limita cada consulta a los favoritos del usuario con sesión.
async function supaLoadFavorites() {
  var result = await window._supabase.from('tb_favorites').select('creature_id');
  if (result.error) throw result.error;
  return result.data.map(function (row) { return row.creature_id; });
}

async function supaAddFavorite(creatureId) {
  var result = await window._supabase
    .from('tb_favorites')
    .upsert({ creature_id: creatureId }, { onConflict: 'user_id,creature_id', ignoreDuplicates: true });
  if (result.error) throw result.error;
}

async function supaRemoveFavorite(creatureId) {
  var result = await window._supabase
    .from('tb_favorites')
    .delete()
    .eq('creature_id', creatureId);
  if (result.error) throw result.error;
}

async function supaResetPasswordForEmail(email) {
  // Envía el correo con el enlace que regresa a la raíz del sitio con #type=recovery.
  // Siempre la raíz: una dirección de bestia (/chupacabras) no está en la lista
  // de direcciones permitidas de Supabase.
  var result = await window._supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/',
  });
  if (result.error) throw result.error;
}

async function supaUpdatePassword(newPassword) {
  var result = await window._supabase.auth.updateUser({ password: newPassword });
  if (result.error) throw result.error;
}

async function supaChangePassword(currentPassword, newPassword) {
  var session = await supaGetSession();
  var email = session && session.user && session.user.email;

  if (!email) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
  }

  var verification = await window._supabase.auth.signInWithPassword({
    email: email,
    password: currentPassword
  });

  if (verification.error) {
    if (verification.error.message === 'Invalid login credentials') {
      throw new Error('La contraseña actual es incorrecta.');
    }
    throw supaFriendlyError(verification.error);
  }

  await supaUpdatePassword(newPassword);
}

// ============================================================
//  LOAD CREATURES  (relational JOINs)
// ============================================================

// Nombre y apodo por separado. Si el apodo aún no está en su columna (registro
// de antes de la migración 006), se toma del formato "Nombre (Apodo)".
function supaSplitName(nombre, apodo) {
  var n = String(nombre || '').trim();
  var a = String(apodo || '').trim();
  if (!a) {
    var m = n.match(/^([^()]+?)\s*\(([^()]+)\)\s*$/);
    if (m) { n = m[1].trim(); a = m[2].trim(); }
  }
  return { nombre: n, apodo: a };
}

async function supaLoadCreatures() {
  var result = await window._supabase
    .from('tb_creatures')
    .select([
      'id', 'nombre', 'apodo', 'imagen_url', 'historia', 'descripcion_fisica', 'periodo',
      'location_kind', 'location_country', 'location_region', 'location_place', 'latitude', 'longitude',
      'status', 'created_at', 'updated_at', 'created_by', 'last_edited_by',
      'danger_level_id',
      'ctl_dangerlevels ( id, name )',
      'tb_creaturemythologies ( ctl_mythologies ( id, name ) )',
      'tb_creaturecultures ( ctl_cultures ( id, name ) )',
      'tb_creaturetags ( ctl_tags ( id, name ) )',
      'tb_abilities ( id, description )'
    ].join(', '))
    .eq('status', 'active')
    .order('nombre');

  if (result.error) throw result.error;

  // Transform each row into the legacy frontend shape
  return (result.data || []).map(function (c) {
    var name = supaSplitName(c.nombre, c.apodo);
    return {
      id: c.id,
      nombre: name.nombre,
      apodo: name.apodo,
      imagen_url: c.imagen_url,
      origen: {
        cultura: (c.tb_creaturecultures || []).map(function (r) { return r.ctl_cultures ? r.ctl_cultures.name : null; }).filter(Boolean),
        mitologia: (c.tb_creaturemythologies || []).map(function (r) { return r.ctl_mythologies ? r.ctl_mythologies.name : null; }).filter(Boolean),
        periodo: c.periodo || ''
      },
      ubicacion: {
        tipo: c.location_kind || 'cultural_origin',
        pais: c.location_country || '',
        region: c.location_region || '',
        lugar: c.location_place || '',
        latitud: c.latitude == null ? '' : c.latitude,
        longitud: c.longitude == null ? '' : c.longitude
      },
      historia: c.historia,
      descripcion_fisica: c.descripcion_fisica,
      habilidades: (c.tb_abilities || []).map(function (a) { return a.description; }),
      nivel_peligro: c.ctl_dangerlevels ? c.ctl_dangerlevels.name : 'Insignificante',
      tags: (c.tb_creaturetags || []).map(function (r) { return r.ctl_tags ? r.ctl_tags.name : null; }).filter(Boolean),
      created_at: c.created_at,
      updated_at: c.updated_at,
      created_by: c.created_by,
      last_edited_by: c.last_edited_by,
      status: c.status
    };
  });
}

// ============================================================
//  CATALOG HELPERS
// ============================================================

async function supaFindOrCreateCatalog(table, name) {
  // Try to find existing entry
  var find = await window._supabase.from(table).select('id').eq('name', name).maybeSingle();
  if (find.data) return find.data.id;

  // Create new entry
  var create = await window._supabase.from(table).insert({ name: name }).select('id').single();
  if (create.error) throw create.error;
  return create.data.id;
}

async function supaLoadDangerLevels() {
  var result = await window._supabase
    .from('ctl_dangerlevels')
    .select('id, name, risk_score')
    .order('risk_score');
  if (result.error) throw result.error;
  return result.data || [];
}

async function supaLoadMythologies() {
  var result = await window._supabase
    .from('ctl_mythologies')
    .select('id, name')
    .order('name');
  if (result.error) throw result.error;
  return (result.data || []).map(function (m) { return m.name; });
}

// ============================================================
//  UPSERT CREATURE  (+ relational cascade)
// ============================================================

async function supaUpsertCreature(creatureData, isEditing, currentUsername) {
  var rpcResult = await window._supabase.rpc('save_creature', {
    payload: creatureData,
    editing: Boolean(isEditing)
  });
  if (!rpcResult.error) return rpcResult.data;

  var rpcUnavailable =
    rpcResult.error.code === 'PGRST202' ||
    /save_creature|schema cache/i.test(rpcResult.error.message || '');
  if (!rpcUnavailable) throw supaFriendlyError(rpcResult.error);

  console.warn('[Supabase] Aplica database/migrations/001_secure_schema.sql para habilitar guardado atómico.');
  var nowIso = new Date().toISOString();

  // 1. Resolve danger_level_id from the human-readable name
  var dangerLevels = await supaLoadDangerLevels();
  var dl = dangerLevels.find(function (d) { return d.name === creatureData.nivel_peligro; });
  if (!dl) throw new Error('Nivel de peligro inválido: ' + creatureData.nivel_peligro);

  // 2. Generate creature ID if creating a new record
  var creatureId = creatureData.id;
  if (!isEditing || !creatureId) {
    var now = new Date();
    var dd = String(now.getDate()).padStart(2, '0');
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var yyyy = now.getFullYear();
    var prefix = 'ED-' + dd + mm + yyyy + '-';

    // Find the highest sequence number for today
    var existing = await window._supabase
      .from('tb_creatures')
      .select('id')
      .like('id', prefix + '%');

    var maxSeq = (existing.data || []).reduce(function (max, c) {
      var seq = parseInt(c.id.split('-').pop(), 10);
      return seq > max ? seq : max;
    }, 0);

    creatureId = prefix + String(maxSeq + 1).padStart(3, '0');
  }

  // 3. Upsert main creature record
  var row = {
    id: creatureId,
    nombre: creatureData.nombre,
    apodo: (creatureData.apodo || '').trim() || null,
    imagen_url: creatureData.imagen_url,
    historia: creatureData.historia || '',
    descripcion_fisica: creatureData.descripcion_fisica || '',
    danger_level_id: dl.id,
    periodo: (creatureData.origen && creatureData.origen.periodo) ? creatureData.origen.periodo : '',
    location_kind: (creatureData.ubicacion && creatureData.ubicacion.tipo) || 'cultural_origin',
    location_country: (creatureData.ubicacion && creatureData.ubicacion.pais) || null,
    location_region: (creatureData.ubicacion && creatureData.ubicacion.region) || null,
    location_place: (creatureData.ubicacion && creatureData.ubicacion.lugar) || null,
    latitude: creatureData.ubicacion && creatureData.ubicacion.latitud != null && creatureData.ubicacion.latitud !== '' ? creatureData.ubicacion.latitud : null,
    longitude: creatureData.ubicacion && creatureData.ubicacion.longitud != null && creatureData.ubicacion.longitud !== '' ? creatureData.ubicacion.longitud : null,
    status: 'active',
    updated_at: nowIso,
    last_edited_by: currentUsername
  };

  if (!isEditing) {
    row.created_at = nowIso;
    row.created_by = currentUsername;
  }

  var upsert = await window._supabase.from('tb_creatures').upsert(row);
  if (upsert.error) throw upsert.error;

  // 4. Rebuild many-to-many relations (delete + re-insert)

  // --- Cultures ---
  await window._supabase.from('tb_creaturecultures').delete().eq('creature_id', creatureId);
  var cultures = (creatureData.origen && creatureData.origen.cultura) || [];
  for (var ci = 0; ci < cultures.length; ci++) {
    var cultureId = await supaFindOrCreateCatalog('ctl_cultures', cultures[ci]);
    await window._supabase.from('tb_creaturecultures').insert({ creature_id: creatureId, culture_id: cultureId });
  }

  // --- Mythologies ---
  await window._supabase.from('tb_creaturemythologies').delete().eq('creature_id', creatureId);
  var mythologies = (creatureData.origen && creatureData.origen.mitologia) || [];
  for (var mi = 0; mi < mythologies.length; mi++) {
    var mythologyId = await supaFindOrCreateCatalog('ctl_mythologies', mythologies[mi]);
    await window._supabase.from('tb_creaturemythologies').insert({ creature_id: creatureId, mythology_id: mythologyId });
  }

  // --- Tags ---
  await window._supabase.from('tb_creaturetags').delete().eq('creature_id', creatureId);
  var tags = creatureData.tags || [];
  for (var ti = 0; ti < tags.length; ti++) {
    var tagId = await supaFindOrCreateCatalog('ctl_tags', tags[ti]);
    await window._supabase.from('tb_creaturetags').insert({ creature_id: creatureId, tag_id: tagId });
  }

  // --- Abilities (1:N) ---
  await window._supabase.from('tb_abilities').delete().eq('creature_id', creatureId);
  var abilities = creatureData.habilidades || [];
  for (var ai = 0; ai < abilities.length; ai++) {
    await window._supabase.from('tb_abilities').insert({ creature_id: creatureId, description: abilities[ai] });
  }

  return creatureId;
}

// ============================================================
//  IMÁGENES  (Supabase Storage, bucket público "bestias")
// ============================================================
// Cada imagen se guarda en dos tamaños: la principal (~1200 px) y una
// miniatura (~480 px) con el mismo nombre más "-thumb". La miniatura se deduce
// de la URL principal, así que en la base de datos sólo se guarda imagen_url.

var SUPA_IMAGE_BUCKET = 'bestias';
var SUPA_IMAGE_MAIN_SIZE = 1200;
var SUPA_IMAGE_THUMB_SIZE = 480;

function supaResizeImage(source, maxSize, quality) {
  var scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  var canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (!blob) return reject(new Error('No se pudo procesar la imagen.'));
      // Navegadores sin codificador WebP devuelven PNG: en ese caso usar JPEG.
      if (blob.type === 'image/webp') return resolve(blob);
      canvas.toBlob(function (jpeg) {
        jpeg ? resolve(jpeg) : reject(new Error('No se pudo procesar la imagen.'));
      }, 'image/jpeg', quality);
    }, 'image/webp', quality);
  });
}

async function supaLoadImageSource(file) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (_error) { /* se intenta con <img> */ }
  }
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('El archivo no es una imagen válida.')); };
    img.src = url;
  });
}

// Comprime y sube una imagen. Devuelve la URL pública de la versión principal.
async function supaUploadCreatureImage(file, creatureId) {
  if (!file || !/^image\//.test(file.type)) {
    throw new Error('Selecciona un archivo de imagen (JPG, PNG o WebP).');
  }

  var source = await supaLoadImageSource(file);
  var main = await supaResizeImage(source, SUPA_IMAGE_MAIN_SIZE, 0.8);
  var thumb = await supaResizeImage(source, SUPA_IMAGE_THUMB_SIZE, 0.72);
  if (source.close) source.close();

  var ext = main.type === 'image/webp' ? 'webp' : 'jpg';
  var folder = String(creatureId || 'nuevos').replace(/[^A-Za-z0-9_-]/g, '');
  var base = folder + '/' + Date.now();
  var storage = window._supabase.storage.from(SUPA_IMAGE_BUCKET);

  var upMain = await storage.upload(base + '.' + ext, main, { contentType: main.type, cacheControl: '31536000' });
  if (upMain.error) throw supaFriendlyError(upMain.error);
  var upThumb = await storage.upload(base + '-thumb.' + ext, thumb, { contentType: thumb.type, cacheControl: '31536000' });
  if (upThumb.error) throw supaFriendlyError(upThumb.error);

  return storage.getPublicUrl(base + '.' + ext).data.publicUrl;
}

// URL de la miniatura para imágenes del bucket; cualquier otra URL se devuelve igual.
function supaThumbUrl(url) {
  if (!url || url.indexOf('/storage/v1/object/public/' + SUPA_IMAGE_BUCKET + '/') === -1) return url;
  if (/-thumb\.(webp|jpg)$/.test(url)) return url;
  return url.replace(/\.(webp|jpg)$/, '-thumb.$1');
}

// Ruta dentro del bucket de una URL pública ("ID/123.webp"); null si la URL no es del bucket.
function supaImagePath(url) {
  var marker = '/storage/v1/object/public/' + SUPA_IMAGE_BUCKET + '/';
  var i = url ? url.indexOf(marker) : -1;
  if (i === -1) return null;
  return decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
}

// Borra del bucket las imágenes (principal y miniatura) de las URLs dadas.
// Las URLs que no son del bucket se ignoran. Requiere rol Erudito o Archivista.
async function supaDeleteImages(urls) {
  var paths = [];
  (urls || []).forEach(function (url) {
    var main = supaImagePath(url);
    if (!main) return;
    paths.push(main);
    var thumb = supaImagePath(supaThumbUrl(url));
    if (thumb && thumb !== main) paths.push(thumb);
  });
  if (!paths.length) return [];
  var result = await window._supabase.storage.from(SUPA_IMAGE_BUCKET).remove(paths);
  if (result.error) throw result.error;
  return paths;
}

// ============================================================
//  DELETE CREATURE
// ============================================================

async function supaDeleteCreature(creatureId) {
  // Hard delete — ON DELETE CASCADE cleans up all junction rows + abilities
  var result = await window._supabase
    .from('tb_creatures')
    .delete()
    .eq('id', creatureId);
  if (result.error) throw result.error;
}
