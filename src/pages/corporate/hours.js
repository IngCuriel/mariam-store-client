// Utilidades de horario. Siempre se calcula en la zona horaria de la tienda,
// sin importar dónde esté quien visita la página.

const STORE_TIMEZONE = 'America/Mexico_City';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** '07:30' -> '7:30 a. m.', '21:30' -> '9:30 p. m.' */
export function to12h(hhmm) {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const suffix = hours >= 12 ? 'p. m.' : 'a. m.';
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** '7:30 a. m. a 9:30 p. m.' */
export function formatHoursRange(schedule) {
  return `${to12h(schedule.open)} a ${to12h(schedule.close)}`;
}

function toMinutes(hhmm) {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
}

function getStoreClock(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STORE_TIMEZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value;

  return {
    day: WEEKDAYS.indexOf(read('weekday')),
    minutes: Number(read('hour')) * 60 + Number(read('minute')),
  };
}

/** ¿La tienda está abierta en este momento? (el horario no cruza la medianoche) */
export function isOpenNow(schedule, date = new Date()) {
  try {
    const { day, minutes } = getStoreClock(date);
    if (!schedule.days.includes(day)) return false;
    return minutes >= toMinutes(schedule.open) && minutes < toMinutes(schedule.close);
  } catch {
    // Un navegador sin datos de zona horaria no debe tumbar la página: se asume "cerrado".
    return false;
  }
}
