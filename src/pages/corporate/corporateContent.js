// Contenido del sitio corporativo. Para completar o corregir datos, edita SOLO este archivo.
//
// Convención: un valor en `null` significa "pendiente". En producción ese dato simplemente
// no se muestra; en el ambiente dev aparece una marca "Pendiente" para saber qué falta.
//
// Las fotos se optimizan con `npm run images` (origen: imagenes/, destino: public/images/).

import { IMAGE_MANIFEST } from './images.generated';

export const BRAND_NAME = 'MiniSuper Curiel';
export const FOUNDED_YEAR = 1988;

export const SITE_TITLE = `${BRAND_NAME} | Tu minisúper de confianza en Yutanduchi de Guerrero`;
export const SITE_DESCRIPTION =
  `Desde ${FOUNDED_YEAR}, tu minisúper en el centro de Yutanduchi de Guerrero, Oaxaca: ` +
  'abarrotes, frutas y verduras, ropa, papelería, recargas y más.';

export const ADDRESS = {
  street: 'Calle Progreso 10',
  area: 'Centro',
  city: 'Yutanduchi de Guerrero',
  state: 'Oaxaca',
};

export const CONTACT = {
  email: 'minisuper.curiel@gmail.com',
  facebookUrl: 'https://www.facebook.com/minisuper.curiel',
  // Solo dígitos, con clave de país. Corresponde a +52 1 960 215 4895.
  whatsapp: '5219602154895',
  // Teléfono fijo o celular, 10 dígitos. Ejemplo: '9511234567'
  phone: null,
};

// Ubicación exacta de la tienda. El enlace corto lo compartió el negocio y resuelve a estas coordenadas.
export const MAP = {
  shareUrl: 'https://maps.app.goo.gl/mbfQhBDkkPqgNUN26',
  lat: 17.040945,
  lng: -97.297917,
};

// CONFIRMAR: se interpretó "7:30 a 9:30" como 7:30 a. m. a 9:30 p. m.
export const SCHEDULE = {
  days: [0, 1, 2, 3, 4, 5, 6], // 0 = domingo
  daysLabel: 'Lunes a domingo',
  open: '07:30',
  close: '21:30',
};

// Si falta una imagen (por ejemplo, aún no se corrió `npm run images`), el sitio usa una ilustración.
export const IMAGES = {
  logo: imageProps('logo', '112px'),
  about: imageProps('fruteria', '(min-width: 1200px) 520px, (min-width: 860px) 46vw, 92vw'),
};

// Carrusel de la portada (fachadas), en el orden en que se muestran.
// Cada `name` debe existir en scripts/optimize-images.mjs (npm run images).
export const HERO_SIZES = '(min-width: 1200px) 540px, (min-width: 860px) 46vw, 92vw';
export const HERO_SLIDES = [
  { name: 'fachada-1', alt: 'Fachada amarilla y naranja de MiniSuper Curiel con su letrero rojo, de día' },
  { name: 'fachada-2', alt: 'Fachada de MiniSuper Curiel con su toldo rojo que dice "Aceptamos pagos con tarjeta"' },
  { name: 'fachada-3', alt: 'Fachada de MiniSuper Curiel de noche, con el letrero iluminado y luces decorativas' },
  { name: 'fachada-4', alt: 'MiniSuper Curiel en la esquina de la calle, entre papel picado y globos de colores' },
  { name: 'fachada-5', alt: 'Letrero iluminado de MiniSuper Curiel' },
];

export const TRUST_ITEMS = [
  { icon: 'star', title: 'Productos de calidad', text: 'Una selección cuidada para tu día a día.' },
  { icon: 'users', title: 'Atención cercana', text: 'Un trato amable, como en casa.' },
  { icon: 'shield', title: `Desde ${FOUNDED_YEAR}`, text: 'Más de tres décadas al servicio de la comunidad.' },
  { icon: 'basket', title: 'Todo en un solo lugar', text: 'Despensa, ropa, papelería, servicios y más.' },
];

// Lista confirmada por el negocio (cartel oficial y datos adicionales). Juguetes y piñatas se
// agregaron por las fotos de la tienda: quitar la última tarjeta si no se quieren mostrar.
export const OFFERINGS = [
  { icon: 'basket', title: 'Abarrotes y dulces', text: 'Despensa básica, botanas, dulces y artículos de limpieza.' },
  { icon: 'leaf', title: 'Frutas, verduras y cremería', text: 'Fruta y verdura de temporada, lácteos y derivados.' },
  { icon: 'bottle', title: 'Bebidas, vinos y licores', text: 'Refrescos, aguas, vinos y licores. Venta solo a mayores de edad.' },
  { icon: 'shirt', title: 'Ropa, calzado y accesorios', text: 'Prendas, sombreros, calzado y accesorios para toda la familia.' },
  { icon: 'heart', title: 'Productos de belleza', text: 'Cuidado personal y productos de belleza.' },
  { icon: 'home', title: 'Manteles y plásticos', text: 'Manteles y artículos de plástico para tu hogar y tus fiestas.' },
  { icon: 'printer', title: 'Papelería, copias e impresión', text: 'Útiles escolares, papelería, copias e impresiones.' },
  { icon: 'card', title: 'Recargas y pago de servicios', text: 'Haz tus recargas y paga tus servicios en el mismo lugar donde compras.' },
  { icon: 'gift', title: 'Juguetes y fiestas', text: 'Juguetes, mochilas, piñatas y decoración de temporada.' },
];

export const GALLERY = [
  {
    name: 'galeria-abarrotes',
    caption: 'Abarrotes y despensa',
    alt: 'Anaqueles con abarrotes, bebidas y pan dentro de la tienda',
  },
  {
    name: 'galeria-bebidas',
    caption: 'Bebidas y botanas',
    alt: 'Anaqueles con refrescos, bebidas y botanas',
  },
  {
    name: 'galeria-ropa-calzado',
    caption: 'Ropa y calzado',
    alt: 'Sección de ropa, sombreros y calzado dentro de la tienda',
  },
  {
    name: 'galeria-limpieza',
    caption: 'Limpieza y hogar',
    alt: 'Pasillo con artículos de limpieza y para el hogar',
  },
  {
    name: 'galeria-juguetes',
    caption: 'Juguetes y mochilas',
    alt: 'Estantes con mochilas, útiles escolares y juguetes',
  },
  {
    name: 'galeria-fiestas',
    caption: 'Piñatas y fiestas',
    alt: 'Piñatas de colores colgadas dentro de la tienda',
  },
];

export const VALUES = [
  { icon: 'users', title: 'Cercanía', text: 'Te atendemos con amabilidad y con el trato de siempre.' },
  { icon: 'star', title: 'Calidad', text: 'Cuidamos que cada producto esté en buen estado.' },
  { icon: 'home', title: 'Comunidad', text: `Crecemos junto a nuestra gente desde ${FOUNDED_YEAR}, con dedicación.` },
];

// Datos confirmados por el negocio: inicio en 1988 y atendido por sus propietarios, Eutimo y Victoria.
// Si hay una anécdota o más historia para contar, se agrega como otro párrafo.
export const ABOUT = {
  title: `Desde ${FOUNDED_YEAR}, atendido por sus propietarios`,
  paragraphs: [
    `${BRAND_NAME} abrió sus puertas en ${FOUNDED_YEAR} en el centro de ${ADDRESS.city}. ` +
      'Desde entonces, Eutimo y Victoria, sus propietarios, atienden el negocio personalmente.',
    'Aquí encuentras abarrotes, frutas y verduras, cremería, ropa y calzado, papelería, recargas y ' +
      'mucho más, con un trato amable y cercano. Somos parte de la comunidad y trabajamos para que ' +
      'comprar aquí sea fácil, rápido y de confianza.',
  ],
  highlights: [
    'Atendido por sus propietarios',
    'Mucha variedad en un solo lugar',
    'Abrimos todos los días',
  ],
};

// ---- Derivados (no editar) ----

/** Atributos <img> (src, srcSet, sizes, ancho y alto) de una imagen optimizada, o null si no existe. */
export function imageProps(name, sizes) {
  const variants = IMAGE_MANIFEST[name]?.variants;
  if (!variants?.length) return null;

  const largest = variants[variants.length - 1];
  return {
    src: `/images/${name}-${largest.width}.webp`,
    srcSet: variants.map((v) => `/images/${name}-${v.width}.webp ${v.width}w`).join(', '),
    sizes,
    width: largest.width,
    height: largest.height,
  };
}

export function formatAddress({ withArea = true } = {}) {
  const parts = [ADDRESS.street, withArea ? ADDRESS.area : null, ADDRESS.city, ADDRESS.state];
  return parts.filter(Boolean).join(', ');
}

/** Enlace de Google Maps compartido por el negocio: abre la app de mapas con el punto exacto. */
export function mapsUrl() {
  return MAP.shareUrl;
}

/** Mapa incrustado de Google en las coordenadas de la tienda (no requiere clave de API). */
export function mapsEmbedUrl() {
  return `https://www.google.com/maps?q=${MAP.lat},${MAP.lng}&z=17&hl=es&output=embed`;
}

export function whatsappUrl(message) {
  if (!CONTACT.whatsapp) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${CONTACT.whatsapp}${text}`;
}

/** Número de WhatsApp para mostrar, por ejemplo "960 215 4895". */
export function whatsappDisplay() {
  if (!CONTACT.whatsapp) return null;
  const national = CONTACT.whatsapp.slice(-10);
  return `${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
}

export function phoneUrl() {
  return CONTACT.phone ? `tel:${CONTACT.phone}` : null;
}
