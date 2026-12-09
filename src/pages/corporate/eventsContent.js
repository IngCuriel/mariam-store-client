// Contenido de la página de Eventos. Para agregar o ajustar un evento, edita solo este archivo.
//
// Convención: `null` = dato pendiente. En producción no se muestra; en dev aparece "Pendiente".
// Las fotos se agregan en `imagenes/` y se publican con `npm run images` (lista EVENT_GALLERIES
// en scripts/optimize-images.mjs); aquí se asignan en `images` (la primera es la portada).

import { EVENT_NAME, formatEventDate } from '../navidad/jugueton';

/** Nombres de las fotos de un Juguetón (las genera `npm run images`): evento-jugueton-<año>-1, -2, ... */
function photoSet(prefix, count) {
  return Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`);
}

const juguetonPhotos = (year, count) => photoSet(`evento-jugueton-${year}`, count);

/** Próximo evento (destacado arriba). Cuando no haya uno, poner `null` y se oculta el bloque. */
export const UPCOMING_EVENT = {
  title: EVENT_NAME,
  tag: 'Evento de la comunidad',
  dateLabel: formatEventDate(), // misma fecha que la landing /navidad (EVENT_DATE en jugueton.js)
  time: null,
  place: null,
  description: 'Registra a tus peques y descarga su boleto de entrada.',
  icon: 'gift',
  images: [],
  cta: { label: 'Registrar a mi peque', to: '/navidad' },
};

/**
 * Historial, del más reciente al más antiguo.
 * `year` agrupa la línea de tiempo; `dateLabel` es opcional (fecha exacta o mes).
 */
export const PAST_EVENTS = [
  {
    id: 'muertos-2026',
    year: 2026,
    title: 'Entrega de dulces de Día de Muertos',
    tag: 'Tradición',
    dateLabel: null,
    description: null,
    icon: 'heart',
    images: photoSet('evento-muertos', 4),
  },
  {
    id: 'calenda-2026',
    year: 2026,
    title: 'Recibimiento de la calenda y fiesta patronal',
    tag: 'Fiesta patronal',
    dateLabel: '15 de agosto de 2026',
    description: null,
    icon: 'star',
    images: photoSet('evento-calenda', 5),
  },
  {
    id: 'jugueton-2025',
    year: 2025,
    title: 'Juguetón 2025',
    tag: 'Evento de la comunidad',
    dateLabel: null,
    description: null,
    icon: 'gift',
    images: juguetonPhotos(2025, 5),
  },
  {
    id: 'jugueton-2024',
    year: 2024,
    title: 'Juguetón 2024',
    tag: 'Evento de la comunidad',
    dateLabel: null,
    description: null,
    icon: 'gift',
    images: juguetonPhotos(2024, 3),
  },
  {
    id: 'jugueton-2020',
    year: 2020,
    title: 'Juguetón 2020',
    tag: 'Evento de la comunidad',
    dateLabel: null,
    description: null,
    icon: 'gift',
    images: juguetonPhotos(2020, 4),
  },
  {
    // El usuario escribió "2029"; se asumió 2019. Confirmar.
    id: 'jugueton-2019',
    year: 2019,
    title: 'Juguetón 2019',
    tag: 'Evento de la comunidad',
    dateLabel: null,
    description: null,
    icon: 'gift',
    images: juguetonPhotos(2019, 6),
  },
];

/** Agrupa el historial por año, del más reciente al más antiguo. */
export function groupEventsByYear(events = PAST_EVENTS) {
  const byYear = new Map();
  for (const event of events) {
    if (!byYear.has(event.year)) byYear.set(event.year, []);
    byYear.get(event.year).push(event);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, items]) => ({ year, items }));
}
