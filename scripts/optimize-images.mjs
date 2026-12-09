// Optimiza las fotos y el logo del sitio corporativo.
//
//   Origen:  imagenes/            (originales, hasta 5 MB cada uno; no se publican)
//   Destino: public/images/       (WebP livianos en dos tamaños, listos para publicar)
//   Manifiesto: src/pages/corporate/images.generated.js  (lo lee el sitio)
//
// Uso: npm run images
// Para sumar o cambiar una foto, edita la lista PHOTOS y vuelve a ejecutarlo.

import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'imagenes');
const OUT = path.join(ROOT, 'public', 'images');
const MANIFEST_FILE = path.join(ROOT, 'src', 'pages', 'corporate', 'images.generated.js');

const ASPECT = 4 / 3;
const WEBP_QUALITY = 78;

// `name` es el identificador que usa el sitio; `file` es la ruta dentro de imagenes/.
const PHOTOS = [
  // Carrusel de la portada: fachadas (el orden se define en HERO_SLIDES de corporateContent.js).
  // Fuera a propósito: la foto con personas, la que lleva marca de agua de otro autor y las de
  // Santa Claus (de temporada). Para sumar una, agrégala aquí y en HERO_SLIDES.
  { name: 'fachada-1', file: 'flacadas/IMG_20240711_150134.jpg', widths: [640, 960, 1280] },
  { name: 'fachada-2', file: 'flacadas/IMG20251216124207.jpg', widths: [640, 960, 1280] },
  { name: 'fachada-3', file: 'flacadas/IMG_20231221_215336.jpg', widths: [640, 960, 1280] },
  { name: 'fachada-4', file: 'flacadas/IMG_20240813_150330.jpg', widths: [640, 960, 1280] },
  { name: 'fachada-5', file: 'flacadas/WhatsApp Image 2023-08-09 at 22.52.56 (1).jpeg', widths: [640, 960, 1280] },
  // "Nosotros"
  { name: 'fruteria', file: 'pordentro/WhatsApp Image 2026-10-23 at 19.41.32 (1).jpeg', widths: [640, 960, 1280] },
  // Galería (interior)
  { name: 'galeria-abarrotes', file: 'pordentro/WhatsApp Image 2026-10-06 at 16.50.06 (1).jpeg', widths: [480, 960] },
  { name: 'galeria-ropa-calzado', file: 'pordentro/WhatsApp Image 2026-10-06 at 16.50.03 (1).jpeg', widths: [480, 960] },
  { name: 'galeria-bebidas', file: 'pordentro/WhatsApp Image 2026-10-06 at 16.50.06 (2).jpeg', widths: [480, 960] },
  { name: 'galeria-limpieza', file: 'pordentro/WhatsApp Image 2026-10-06 at 16.50.06 (3).jpeg', widths: [480, 960] },
  { name: 'galeria-juguetes', file: 'pordentro/WhatsApp Image 2026-11-29 at 15.05.11.jpeg', widths: [480, 960] },
  { name: 'galeria-fiestas', file: 'pordentro/WhatsApp Image 2026-11-29 at 15.04.16.jpeg', widths: [480, 960] },
];

// Fotos de los eventos (página /eventos). La primera de cada año es la portada.
// Se eligieron tomas generales o sin rostros de cerca. No se recortan: se conserva su proporción.
const EVENT_GALLERIES = {
  2019: ['IMG_20191225_174905.jpg', 'FB_IMG_1608677385888.jpg', '80328184_881180238991925_6626310501007622144_n.jpg', '81011449_881183005658315_7301650136428445696_n.jpg', '81020511_881182778991671_949004763859517440_n.jpg', '80880450_881180568991892_6665889608187772928_n.jpg'],
  2020: ['132970765_1157097011400245_6554293084665013145_n.jpg', '132876614_1157096891400257_2722569371052898563_n.jpg', '133503612_1157096861400260_4842102213932965644_n.jpg', '133005196_1157097131400233_2265431060966131625_n.jpg'],
  2024: ['490868359_2183843565392246_430735169194609919_n.jpg', '490580694_2183843672058902_2768790004432277306_n.jpg', '490899902_2183845655392037_2146617820059866480_n.jpg'],
  2025: ['606611336_2400660677043866_8507930473711502110_n (2).jpg', '605577021_2400660503710550_8676037371765763820_n.jpg', '607113666_2400660600377207_8852270437728965148_n.jpg', '607330747_2400660437043890_3170164543442395568_n.jpg', '607981233_2400660570377210_4424038662482653207_n.jpg'],
};

for (const [year, files] of Object.entries(EVENT_GALLERIES)) {
  files.forEach((fileName, i) => {
    PHOTOS.push({ name: `evento-jugueton-${year}-${i + 1}`, file: `jugueton/${year}/${fileName}`, widths: [480, 960], keepAspect: true });
  });
}

// Otros eventos de la comunidad: carpeta de imagenes/eventos/ y fotos en orden (la primera es la portada).
const OTHER_EVENT_GALLERIES = {
  'evento-muertos': ['dia de muertos', ['482219496_2152474748529128_2431657854777460687_n.jpg', '482064997_2152474691862467_1529186573947436753_n.jpg', 'WhatsApp Image 2026-10-27 at 20.50.04.jpeg', 'WhatsApp Image 2026-10-27 at 20.50.05 (1).jpeg']],
  'evento-calenda': ['ricibiendo a la calenta 2026 15 de agosto', ['IMG20260813191617.jpg', 'IMG20260813191634.jpg', 'IMG20260813191648.jpg', 'IMG20260813191659.jpg', 'IMG20260813191804.jpg']],
};

for (const [prefix, [folder, files]] of Object.entries(OTHER_EVENT_GALLERIES)) {
  files.forEach((fileName, i) => {
    PHOTOS.push({ name: `${prefix}-${i + 1}`, file: `eventos/${folder}/${fileName}`, widths: [480, 960], keepAspect: true });
  });
}

const LOGO_WIDTHS = [320, 640];

const manifest = {};
const report = [];
const produced = new Set(); // archivos generados en esta corrida

async function buildPhoto({ name, file, widths, keepAspect = false }) {
  const input = path.join(SRC, file);
  const variants = [];

  for (const width of widths) {
    // Con withoutEnlargement el ancho real puede ser menor que el pedido (fotos chicas):
    // el archivo se nombra con el ancho real, que es el que usa el manifiesto.
    const resizeOptions = keepAspect
      ? { width, withoutEnlargement: true }
      : { width, height: Math.round(width / ASPECT), fit: 'cover', position: sharp.strategy.attention, withoutEnlargement: true };
    const { data, info } = await sharp(input)
      .rotate() // respeta la orientación EXIF del celular
      .resize(resizeOptions)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer({ resolveWithObject: true });
    if (variants.some((v) => v.width === info.width)) continue; // la foto ya es más chica que este tamaño
    const fileName = `${name}-${info.width}.webp`;
    await writeFile(path.join(OUT, fileName), data);
    variants.push({ width: info.width, height: info.height });
    produced.add(fileName);
    report.push(`${fileName}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
  }
  manifest[name] = { variants };
}

async function samplePixel(file, left, top) {
  const { data } = await sharp(file)
    .extract({ left, top, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { r: data[0], g: data[1], b: data[2] };
}

const toHex = ({ r, g, b }) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Recorta el logo (placa cuadrada con mucho espacio vacío) al área del texto y lo recompone. */
async function buildLogo() {
  const input = path.join(SRC, 'logo.jpg');
  const meta = await sharp(input).metadata();

  const red = await samplePixel(input, 500, 300);
  const gold = await samplePixel(input, 12, 1000);

  // Zona interior: sin el borde dorado ni la línea blanca inferior de la placa.
  const interior = await sharp(input)
    .extract({ left: 90, top: 300, width: meta.width - 180, height: 1400 })
    .toBuffer();

  const { data: trimmed, info: trimInfo } = await sharp(interior)
    .trim({ background: red, threshold: 45 })
    .toBuffer({ resolveWithObject: true });

  const pad = Math.round(trimInfo.width * 0.07);
  const padded = await sharp(trimmed)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: red })
    .toBuffer({ resolveWithObject: true });

  const variants = [];
  for (const width of LOGO_WIDTHS) {
    const info = await sharp(padded.data)
      .resize({ width })
      .webp({ quality: 90, effort: 5 })
      .toFile(path.join(OUT, `logo-${width}.webp`));
    variants.push({ width: info.width, height: info.height });
    produced.add(`logo-${width}.webp`);
    report.push(`logo-${width}.webp  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
  }
  manifest.logo = { variants, colors: { red: toHex(red), gold: toHex(gold) } };

  // Imagen para compartir el enlace (WhatsApp, Facebook): 1200x630.
  const logoForShare = await sharp(trimmed).resize({ width: 880 }).toBuffer();
  const frame = Buffer.from(
    `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">` +
      `<rect x="16" y="16" width="1168" height="598" fill="none" stroke="${toHex(gold)}" stroke-width="14"/></svg>`,
  );
  const share = await sharp({ create: { width: 1200, height: 630, channels: 3, background: red } })
    .composite([{ input: logoForShare, gravity: 'centre' }, { input: frame, top: 0, left: 0 }])
    .jpeg({ quality: 86 })
    .toFile(path.join(OUT, 'og-image.jpg'));
  produced.add('og-image.jpg');
  report.push(`og-image.jpg  ${share.width}x${share.height}  ${(share.size / 1024).toFixed(0)} KB`);
}

/** public/images es 100% generado: se borran las imágenes de corridas anteriores que ya no se usan. */
async function removeStaleImages() {
  for (const file of await readdir(OUT)) {
    if (/\.(webp|jpe?g|png)$/i.test(file) && !produced.has(file)) {
      await unlink(path.join(OUT, file));
      report.push(`(eliminada) ${file}`);
    }
  }
}

await mkdir(OUT, { recursive: true });
for (const photo of PHOTOS) {
  await buildPhoto(photo);
}
await buildLogo();
await removeStaleImages();

await writeFile(
  MANIFEST_FILE,
  '// Archivo generado por scripts/optimize-images.mjs (npm run images). No editar a mano.\n' +
    `export const IMAGE_MANIFEST = ${JSON.stringify(manifest, null, 2)};\n`,
);

process.stdout.write(`${report.join('\n')}\n`);
