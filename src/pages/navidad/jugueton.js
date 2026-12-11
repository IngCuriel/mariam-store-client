// Configuración y helpers del Juguetón 2026.
// Para ajustar el evento, edita solo este archivo.

export const EVENT_TITLE = 'Juguetón';
export const EVENT_YEAR = 2026;
export const EVENT_NAME = `${EVENT_TITLE} ${EVENT_YEAR}`;

/** Zona horaria del evento, para que la fecha no cambie según dónde esté quien consulta. */
export const EVENT_TIMEZONE = 'America/Mexico_City';

/** Inicio del día del evento: 27 de dic de 2026, 00:00 en Ciudad de México (UTC-6, sin horario de verano). */
export const EVENT_DATE = new Date(`${EVENT_YEAR}-12-27T00:00:00-06:00`);

/** Horario y lugar. Mientras sean null se muestra "por confirmar". Ej: '4:00 p. m.' */
export const EVENT_TIME = null;
export const EVENT_PLACE = null;

/**
 * Último día para registrarse: 25 de diciembre (inclusive). El registro cierra cuando empieza
 * el 26, a las 00:00 de Ciudad de México. Debe coincidir con `firestore.rules`
 * (ahí en UTC: 2026-12-26T06:00:00Z).
 */
export const REGISTRATION_DEADLINE = new Date(`${EVENT_YEAR}-12-26T00:00:00-06:00`);

/**
 * Fin del acceso del panel de recepción: 28 de diciembre inclusive (vence el 29 a las 00:00 de
 * Ciudad de México). Debe coincidir con `canAdmin()` en `firestore.rules` (en UTC: 2026-12-29T06:00:00Z).
 */
export const ADMIN_ACCESS_DEADLINE = new Date(`${EVENT_YEAR}-12-29T00:00:00-06:00`);

/** "25 de diciembre": último día de registro, para mostrarlo en la página. */
export function formatRegistrationLastDay() {
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: EVENT_TIMEZONE,
    day: 'numeric',
    month: 'long',
  }).format(new Date(REGISTRATION_DEADLINE.getTime() - 1));
}

/** Máximo de peques que puede registrar una persona (por dispositivo). Debe coincidir con `firestore.rules`. */
export const MAX_CHILDREN_PER_USER = 3;

/** Edad máxima que ofrece el formulario (en años). */
export const MAX_CHILD_AGE = 10;


export const NAME_MAX_LENGTH = 40;

/**
 * Limpia el nombre capturado: quita caracteres de control e invisibles
 * (incluidos los que invierten el texto) y deja espacios simples.
 */
export function sanitizeChildName(raw) {
  return raw
    .replace(/[\p{Cc}\p{Cf}\u115F\u1160\u2800\u3164\uFFA0]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "6 años", "1 año" o "Menos de 1 año". */
export function formatAge(age) {
  if (age === 0) return 'Menos de 1 año';
  return age === 1 ? '1 año' : `${age} años`;
}

/** "Sábado 26 de diciembre de 2026". */
export function formatEventDate(date = EVENT_DATE) {
  const text = new Intl.DateTimeFormat('es-MX', {
    timeZone: EVENT_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(date)
    .replace(',', '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
