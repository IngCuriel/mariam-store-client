import {
  EVENT_DATE,
  EVENT_NAME,
  EVENT_PLACE,
  EVENT_TIME,
  EVENT_YEAR,
  formatAge,
  formatEventDate,
} from './jugueton';

// Boleto vertical de 1080 x 1560 px: buen tamaño para WhatsApp, historias y para imprimir.
const W = 1080;
const H = 1560;

const FONT = '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, Menlo, Consolas, "Courier New", monospace';

const COLOR = {
  red: '#dc143c',
  redDark: '#a80f2c',
  green: '#0f4c3a',
  greenDark: '#08281f',
  gold: '#f5c542',
  ink: '#1f2937',
  muted: '#6b7280',
  line: '#e3c77d',
};

const CARD = { x: 60, y: 70, w: 960, h: 1420, r: 56 };
const PAD = 60;
const CONTENT_LEFT = CARD.x + PAD;
const CONTENT_WIDTH = CARD.w - PAD * 2;
const CENTER_X = W / 2;

// ---------- Helpers de dibujo ----------

function roundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Mayor tamaño de fuente (entre min y max) con el que el texto cabe en maxWidth. */
function fitFontSize(ctx, text, weight, maxWidth, maxSize, minSize, family = FONT) {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

function truncateToWidth(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  // Se recorta por caracteres completos (no por unidades UTF-16) para no partir emojis.
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxWidth) {
    chars.pop();
  }
  return `${chars.join('').trimEnd()}…`;
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  return lines;
}

/** Texto con espaciado entre letras (ctx.letterSpacing no está en todos los navegadores). */
function drawSpaced(ctx, text, x, y, spacing, align = 'left') {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * (chars.length - 1);
  let cursor = x;
  if (align === 'center') cursor = x - total / 2;
  if (align === 'right') cursor = x - total;

  const previousAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cursor, y);
    cursor += widths[i] + spacing;
  });
  ctx.textAlign = previousAlign;
}

const QR_LOAD_TIMEOUT_MS = 8000;

/** Convierte el SVG del QR en una imagen dibujable. Usa data URL: no hay nada que revocar. */
async function loadSvgAsImage(svgElement) {
  const xml = new XMLSerializer().serializeToString(svgElement);
  const image = new Image();

  const loaded = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('No se pudo cargar el código QR'));
  });
  const timeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('El código QR tardó demasiado en cargar')), QR_LOAD_TIMEOUT_MS);
  });

  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await Promise.race([loaded, timeout]);
  return image;
}

// ---------- Secciones del boleto ----------

function drawBackground(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, COLOR.green);
  gradient.addColorStop(1, COLOR.greenDark);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Nieve decorativa (valores deterministas).
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173) % W;
    const y = (i * 331) % H;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.06;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return gradient;
}

function drawCard(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 20;
  const paper = ctx.createLinearGradient(0, CARD.y, 0, CARD.y + CARD.h);
  paper.addColorStop(0, '#fffdf6');
  paper.addColorStop(1, '#fff0c9');
  ctx.fillStyle = paper;
  roundedRectPath(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  ctx.fill();
  ctx.restore();
}

function drawHeader(ctx) {
  ctx.save();
  roundedRectPath(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  ctx.clip();

  const headerHeight = 290;
  const red = ctx.createLinearGradient(CARD.x, CARD.y, CARD.x + CARD.w, CARD.y + headerHeight);
  red.addColorStop(0, '#e8284a');
  red.addColorStop(1, COLOR.redDark);
  ctx.fillStyle = red;
  ctx.fillRect(CARD.x, CARD.y, CARD.w, headerHeight);

  ctx.fillStyle = COLOR.gold;
  ctx.fillRect(CARD.x, CARD.y + headerHeight, CARD.w, 6);

  // Estrellas decorativas.
  ctx.globalAlpha = 0.85;
  [
    [150, 150, 16],
    [250, 118, 9],
    [935, 135, 12],
    [830, 128, 8],
  ].forEach(([x, y, size]) => drawStar(ctx, x, y, size, size * 0.45));
  ctx.globalAlpha = 1;

  ctx.fillStyle = COLOR.gold;
  ctx.font = `700 28px ${FONT}`;
  drawSpaced(ctx, 'PASE DE ENTRADA', CENTER_X, CARD.y + 76, 7, 'center');

  ctx.fillStyle = '#ffffff';
  const titleSize = fitFontSize(ctx, EVENT_NAME.toUpperCase(), 800, CONTENT_WIDTH, 112, 60);
  ctx.font = `800 ${titleSize}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(EVENT_NAME.toUpperCase(), CENTER_X, CARD.y + 188);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = `500 34px ${FONT}`;
  ctx.fillText('Mini Super Curiel', CENTER_X, CARD.y + 248);

  ctx.restore();
}

function drawChild(ctx, name, age) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.muted;
  ctx.font = `700 28px ${FONT}`;

  ctx.fillStyle = COLOR.green;
  const singleLineSize = fitFontSize(ctx, name, 800, CONTENT_WIDTH, 128, 64);
  ctx.font = `800 ${singleLineSize}px ${FONT}`;
  ctx.textAlign = 'center';

  let ageBaseline = 622;
  if (ctx.measureText(name).width <= CONTENT_WIDTH) {
    ctx.fillText(name, CENTER_X, 548);
  } else {
    // Nombre largo: dos líneas; la segunda se recorta con "…" solo si aún no cabe.
    ctx.font = `800 68px ${FONT}`;
    const [first, ...rest] = wrapLines(ctx, name, CONTENT_WIDTH);
    ctx.fillText(truncateToWidth(ctx, first, CONTENT_WIDTH), CENTER_X, 520);
    if (rest.length > 0) {
      ctx.fillText(truncateToWidth(ctx, rest.join(' '), CONTENT_WIDTH), CENTER_X, 592);
    }
    ageBaseline = 658;
  }

  ctx.fillStyle = COLOR.red;
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText(formatAge(age), CENTER_X, ageBaseline);
}

function drawPerforation(ctx, backgroundGradient) {
  const y = 700;
  ctx.save();
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = COLOR.line;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(CARD.x + 50, y);
  ctx.lineTo(CARD.x + CARD.w - 50, y);
  ctx.stroke();
  ctx.restore();

  // Muescas: se rellenan con el mismo degradado del fondo para que parezcan huecos.
  ctx.fillStyle = backgroundGradient;
  [CARD.x, CARD.x + CARD.w].forEach((x) => {
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawDetails(ctx) {
  const rows = [
    { label: 'FECHA', value: formatEventDate(EVENT_DATE) },
    { label: 'HORA', value: EVENT_TIME || '3:00 p.m.' },
    { label: 'LUGAR', value: EVENT_PLACE || 'Mini Super Curiel - Calle progreso 10 yutanduchi de guerre' },
  ];

  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    const labelY = 772 + i * 104;
    ctx.fillStyle = COLOR.muted;
    ctx.font = `700 24px ${FONT}`;
    drawSpaced(ctx, row.label, CONTENT_LEFT, labelY, 4);

    ctx.fillStyle = COLOR.ink;
    const size = fitFontSize(ctx, row.value, 600, CONTENT_WIDTH, 38, 26);
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(truncateToWidth(ctx, row.value, CONTENT_WIDTH), CONTENT_LEFT, labelY + 46);
  });
}

function drawAccess(ctx, folio, qrImage) {
  ctx.strokeStyle = '#eadfc6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CONTENT_LEFT, 1078);
  ctx.lineTo(CONTENT_LEFT + CONTENT_WIDTH, 1078);
  ctx.stroke();

  // Marco blanco del QR.
  const box = { x: CONTENT_LEFT, y: 1112, size: 280 };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ffffff';
  roundedRectPath(ctx, box.x, box.y, box.size, box.size, 28);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(qrImage, box.x + 20, box.y + 20, box.size - 40, box.size - 40);

  const textX = box.x + box.size + 44;
  const textWidth = CONTENT_LEFT + CONTENT_WIDTH - textX;

  ctx.textAlign = 'left';
  ctx.fillStyle = COLOR.muted;
  ctx.font = `700 24px ${FONT}`;
  drawSpaced(ctx, 'FOLIO', textX, 1172, 4);

  ctx.fillStyle = COLOR.ink;
  const folioSize = fitFontSize(ctx, folio, 800, textWidth, 52, 30, MONO);
  ctx.font = `800 ${folioSize}px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(folio, textX, 1238);

  ctx.fillStyle = COLOR.muted;
  ctx.font = `400 27px ${FONT}`;
  wrapLines(
    ctx,
    'Presenta este boleto, impreso o en tu celular, el día del evento.',
    textWidth,
  ).forEach((line, i) => ctx.fillText(line, textX, 1292 + i * 38));
}

function drawFooter(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.muted;
  ctx.font = `600 24px ${FONT}`;
  drawSpaced(ctx, '¡FELIZ NAVIDAD!', CENTER_X, 1450, 5, 'center');
}

/** Marca de agua diagonal: un boleto de prueba no puede confundirse con uno válido. */
function drawTestWatermark(ctx) {
  ctx.save();
  roundedRectPath(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  ctx.clip();
  ctx.translate(CENTER_X, 880);
  ctx.rotate(-Math.PI / 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220, 20, 60, 0.15)';
  ctx.font = `900 190px ${FONT}`;
  ctx.fillText('PRUEBA', 0, 0);
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('SIN VALIDEZ', 0, 100);
  ctx.restore();
}

// ---------- API pública ----------

/**
 * Dibuja el boleto y devuelve un PNG.
 * @param {{ name: string, age: number, folio: string, qrSvg: SVGElement, isTest: boolean }} data
 * @returns {Promise<Blob>}
 */
export async function renderTicketBlob({ name, age, folio, qrSvg, isTest }) {
  if (!qrSvg) throw new Error('Falta el código QR');

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');

  const qrImage = await loadSvgAsImage(qrSvg);

  const backgroundGradient = drawBackground(ctx);
  drawCard(ctx);
  drawHeader(ctx);
  drawChild(ctx, name, age);
  drawPerforation(ctx, backgroundGradient);
  drawDetails(ctx);
  drawAccess(ctx, folio, qrImage);
  drawFooter(ctx);
  if (isTest) drawTestWatermark(ctx);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen'))),
      'image/png',
    );
  });
}

/** Nombre de archivo seguro, por ejemplo: boleto-jugueton-2026-valentina.png */
export function buildTicketFilename(name) {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
  return `boleto-jugueton-${EVENT_YEAR}-${slug || 'peque'}.png`;
}

/** Descarga la imagen a partir de la URL del boleto (se libera al salir de la página). */
export function downloadTicket(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** ¿El navegador puede compartir archivos (menú nativo de compartir)? */
export function canShareFiles() {
  try {
    const probe = new File([''], 'probe.png', { type: 'image/png' });
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Abre el menú nativo de compartir con la imagen.
 * @returns {Promise<boolean>} true si se compartió; false si el usuario canceló.
 * Cualquier otro fallo se propaga como error.
 */
export async function shareTicket(blob, filename, text) {
  const file = new File([blob], filename, { type: 'image/png' });
  try {
    await navigator.share({ files: [file], title: EVENT_NAME, text });
    return true;
  } catch (error) {
    if (error?.name === 'AbortError') return false;
    throw error;
  }
}
