// ==========================================
// CARTA DE EXPEDIENTE — Eldritch Dossier
// ==========================================
// Dibuja en un canvas una carta coleccionable de la criatura (diseño propio,
// con la estética de terminal de la app) y la devuelve como PNG para
// compartirla junto con el enlace del expediente.

var CARD_W = 900;
var CARD_H = 1260;
var CARD_MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
var CARD_SERIF = 'Georgia, "Times New Roman", serif';

var CARD_DANGER = {
  Insignificante: { n: 1, color: '#059669' },
  Inofensivo: { n: 2, color: '#10b981' },
  Neutral: { n: 3, color: '#34d399' },
  Bajo: { n: 4, color: '#4ade80' },
  Medio: { n: 5, color: '#facc15' },
  Alto: { n: 6, color: '#f97316' },
  'Muy Alto': { n: 7, color: '#c084fc' },
  Extremo: { n: 8, color: '#ef4444' },
  Absoluto: { n: 9, color: '#a855f7' },
};

function cardToArray(value) {
  return Array.isArray(value) ? value : value ? [value] : [];
}

// Texto plano de un campo con HTML (historia, descripción).
function cardPlainText(html) {
  if (!html) return '';
  var doc = new DOMParser().parseFromString(String(html), 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

// Parte el texto en líneas que caben en maxWidth. Si se pasa de maxLines,
// recorta la última con "…".
function cardWrap(ctx, text, maxWidth, maxLines) {
  var words = String(text || '').split(/\s+/).filter(Boolean);
  var lines = [];
  var line = '';
  for (var i = 0; i < words.length; i++) {
    var test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  var truncated = lines.length === maxLines && (i < words.length || line !== lines[lines.length - 1]);
  if (truncated) {
    var last = lines[maxLines - 1];
    while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, '') + '…';
  }
  return lines.slice(0, maxLines);
}

// Ajusta el tamaño de letra para que el texto quepa en maxWidth.
function cardFitFont(ctx, text, template, startSize, minSize, maxWidth) {
  var size = startSize;
  ctx.font = template.replace('{s}', size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = template.replace('{s}', size);
  }
  return size;
}

async function cardLoadImage(url) {
  if (!url) return null;
  try {
    var response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    var blob = await response.blob();
    if (window.createImageBitmap) return await createImageBitmap(blob);
    return await new Promise(function (resolve) {
      var objectUrl = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = objectUrl;
    });
  } catch (_err) {
    return null;
  }
}

function cardCorners(ctx, x, y, w, h, len, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
  ctx.moveTo(x + w, y + h - len); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - len, y + h);
  ctx.moveTo(x + len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - len);
  ctx.stroke();
}

function cardScanlines(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(0, 0, 0, ' + alpha + ')';
  for (var sy = y; sy < y + h; sy += 4) ctx.fillRect(x, sy, w, 2);
}

// Genera la carta. options: { url, displayUrl }. Devuelve un Blob PNG.
async function createCreatureCard(creature, options) {
  var opts = options || {};
  var canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  var ctx = canvas.getContext('2d');

  var danger = CARD_DANGER[creature.nivel_peligro] || CARD_DANGER.Neutral;
  var accent = danger.color;
  var green = '#10b981';
  var dimGreen = '#065f46';

  // --- Fondo y marco exterior: siempre en el verde de la app ---
  var frame = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  frame.addColorStop(0, '#047857');
  frame.addColorStop(0.5, '#02140d');
  frame.addColorStop(1, '#047857');
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.fillStyle = '#020907';
  ctx.fillRect(22, 22, CARD_W - 44, CARD_H - 44);
  var glow = ctx.createRadialGradient(CARD_W / 2, 420, 50, CARD_W / 2, 420, 760);
  glow.addColorStop(0, 'rgba(16, 185, 129, 0.10)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(22, 22, CARD_W - 44, CARD_H - 44);

  ctx.strokeStyle = dimGreen;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);

  var left = 60;
  var right = CARD_W - 60;
  var width = right - left;

  // --- Cabecera: nombre, apodo, ID y nivel en marcas ---
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '900 20px ' + CARD_MONO;
  ctx.textAlign = 'left';
  ctx.fillText('[ EXPEDIENTE ]', left, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = green;
  ctx.fillText(String(creature.id || ''), right, 82);

  var name = String(creature.nombre || '').toUpperCase();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  var nameSize = cardFitFont(ctx, name, 'italic 900 {s}px ' + CARD_MONO, 64, 30, width);
  ctx.font = 'italic 900 ' + nameSize + 'px ' + CARD_MONO;
  ctx.shadowColor = 'rgba(16, 185, 129, 0.55)';
  ctx.shadowBlur = 16;
  ctx.fillText(name, left, 148);
  ctx.shadowBlur = 0;

  // Marcas de peligro (1 a 9)
  var pipSize = 18;
  var pipGap = 7;
  var pipsWidth = 9 * pipSize + 8 * pipGap;
  var pipX = right - pipsWidth;
  var pipY = 172;
  for (var p = 0; p < 9; p++) {
    var px = pipX + p * (pipSize + pipGap);
    if (p < danger.n) {
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 8;
      ctx.fillRect(px, pipY, pipSize, pipSize);
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = dimGreen;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, pipY + 1, pipSize - 2, pipSize - 2);
    }
  }

  if (creature.apodo) {
    ctx.fillStyle = '#34d399';
    ctx.font = 'italic 26px ' + CARD_MONO;
    var alias = cardWrap(ctx, creature.apodo, pipX - left - 20, 1)[0] || '';
    ctx.fillText(alias, left, 190);
  }

  // --- Ventana de imagen ---
  var imgX = left;
  var imgY = 216;
  var imgW = width;
  var imgH = 520;
  ctx.fillStyle = '#000';
  ctx.fillRect(imgX, imgY, imgW, imgH);
  var image = await cardLoadImage(creature.imagen_url);
  if (image) {
    var iw = image.width;
    var ih = image.height;
    var scale = Math.max(imgW / iw, imgH / ih);
    var sw = imgW / scale;
    var sh = imgH / scale;
    ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, imgX, imgY, imgW, imgH);
    if (image.close) image.close();
  } else {
    ctx.fillStyle = dimGreen;
    ctx.font = '900 28px ' + CARD_MONO;
    ctx.textAlign = 'center';
    ctx.fillText('S/N_FOTOGRÁFICA', imgX + imgW / 2, imgY + imgH / 2);
    ctx.textAlign = 'left';
  }
  cardScanlines(ctx, imgX, imgY, imgW, imgH, 0.12);
  var vignette = ctx.createRadialGradient(imgX + imgW / 2, imgY + imgH / 2, imgH * 0.35, imgX + imgW / 2, imgY + imgH / 2, imgW * 0.75);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(imgX, imgY, imgW, imgH);
  ctx.strokeStyle = dimGreen;
  ctx.lineWidth = 2;
  ctx.strokeRect(imgX, imgY, imgW, imgH);
  cardCorners(ctx, imgX - 8, imgY - 8, imgW + 16, imgH + 16, 34, green);

  // --- Barra de origen (mitología / cultura) ---
  // Mitología (o, si no hay, cultura): juntas suelen repetirse.
  var origin = cardToArray(creature.origen && creature.origen.mitologia).slice(0, 2).join(' · ') ||
    cardToArray(creature.origen && creature.origen.cultura).slice(0, 2).join(' · ') ||
    'Origen no clasificado';
  var barY = 760;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.fillRect(left, barY, width, 50);
  ctx.strokeStyle = dimGreen;
  ctx.strokeRect(left, barY, width, 50);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '900 21px ' + CARD_MONO;
  var originLine = cardWrap(ctx, '[ ' + origin.toUpperCase() + ' ]', width - 32, 1)[0];
  ctx.fillText(originLine, left + 16, barY + 33);

  // --- Recuadro de texto: habilidades y fragmento de la historia ---
  var boxY = 826;
  var boxH = 252;
  ctx.fillStyle = 'rgba(2, 20, 13, 0.85)';
  ctx.fillRect(left, boxY, width, boxH);
  ctx.strokeStyle = dimGreen;
  ctx.strokeRect(left, boxY, width, boxH);

  var textX = left + 22;
  var textW = width - 44;
  var ty = boxY + 40;
  var abilities = cardToArray(creature.habilidades).slice(0, 2);
  ctx.font = '700 20px ' + CARD_MONO;
  abilities.forEach(function (ability) {
    var text = String(ability || '');
    var parts = text.split(':');
    var label = parts.length > 1 ? parts[0].trim() : '';
    var body = parts.length > 1 ? parts.slice(1).join(':').trim() : text.trim();
    var full = (label ? label.toUpperCase() + ': ' : '') + body;
    var lines = cardWrap(ctx, full, textW - 24, 2);
    lines.forEach(function (ln, idx) {
      ctx.fillStyle = idx === 0 ? accent : '#a7f3d0';
      if (idx === 0) ctx.fillText('▸', textX, ty);
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText(ln, textX + 24, ty);
      ty += 28;
    });
    ty += 6;
  });

  var story = cardPlainText(creature.historia || creature.descripcion_fisica);
  if (story) {
    if (abilities.length) {
      ctx.strokeStyle = 'rgba(6, 95, 70, 0.8)';
      ctx.beginPath();
      ctx.moveTo(textX, ty - 8);
      ctx.lineTo(textX + textW, ty - 8);
      ctx.stroke();
      ty += 22;
    }
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'italic 22px ' + CARD_SERIF;
    var remaining = Math.max(1, Math.floor((boxY + boxH - 18 - ty) / 30) + 1);
    cardWrap(ctx, story, textW, remaining).forEach(function (ln) {
      ctx.fillText(ln, textX, ty);
      ty += 30;
    });
  }

  // --- Pie: nivel, enlace y marca ---
  var footY = 1100;
  var levelText = 'NIVEL: ' + String(creature.nivel_peligro || 'NEUTRAL').toUpperCase();
  ctx.font = '900 22px ' + CARD_MONO;
  var levelW = ctx.measureText(levelText).width + 32;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(right - levelW, footY, levelW, 44);
  ctx.fillStyle = accent;
  ctx.textAlign = 'right';
  ctx.fillText(levelText, right - 16, footY + 30);

  ctx.textAlign = 'left';
  ctx.fillStyle = green;
  ctx.font = '900 24px ' + CARD_MONO;
  ctx.fillText('ELDRITCH DOSSIER', left, footY + 30);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 22px ' + CARD_MONO;
  var link = opts.displayUrl || opts.url || '';
  ctx.fillText(cardWrap(ctx, '> ' + link, width, 1)[0] || '', left, footY + 92);

  cardScanlines(ctx, 22, 22, CARD_W - 44, CARD_H - 44, 0.05);

  return await new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      blob ? resolve(blob) : reject(new Error('No se pudo generar la carta.'));
    }, 'image/png');
  });
}
