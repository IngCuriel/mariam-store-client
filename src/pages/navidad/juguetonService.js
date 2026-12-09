import { IS_DEV_ENV } from '../../config/siteFlags';
import { EVENT_YEAR } from './jugueton';

/**
 * Indica si los boletos son válidos. En el ambiente dev el registro SÍ se guarda (en la base
 * de datos del proyecto dev, para probar), pero los boletos salen marcados como "sin validez".
 */
export const REGISTRATION_IS_LIVE = !IS_DEV_ENV;

/** Primer número de boleto. Debe coincidir con `firestore.rules`. */
export const FIRST_TICKET_NUMBER = 50;

/**
 * Documento del evento en Firestore. Debe coincidir con `firestore.rules`:
 *   events/{EVENT_DOC_ID}                  -> { last }  (último número entregado)
 *   events/{EVENT_DOC_ID}/tickets/{número} -> { number, name, age, guardianConsent, createdAt }
 */
const EVENT_DOC_ID = `jugueton-${EVENT_YEAR}`;

const REGISTRATION_TIMEOUT_MS = 20 * 1000;

/**
 * Registra a un niño o niña y devuelve su número de boleto.
 *
 * El número se asigna con una transacción de Firestore: lee el último número entregado, lo
 * incrementa y crea el boleto en el mismo paso. Si dos personas registran al mismo tiempo,
 * Firestore repite una de las transacciones, así que los números nunca se repiten.
 * Las reglas de seguridad (`firestore.rules`) exigen exactamente ese flujo.
 *
 * Firebase se carga bajo demanda: solo se descarga al registrar.
 *
 * @param {{ name: string, age: number }} child
 * @returns {Promise<{ number: number, name: string, age: number }>}
 */
export async function registerChild({ name, age }) {
  const [{ app }, firestore] = await Promise.all([
    import('../../config/firebase'),
    import('firebase/firestore'),
  ]);
  const { doc, getFirestore, runTransaction, serverTimestamp } = firestore;

  const db = getFirestore(app);
  const eventRef = doc(db, 'events', EVENT_DOC_ID);

  const assignNumber = runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(eventRef);
    let number = FIRST_TICKET_NUMBER;
    if (snapshot.exists()) {
      const { last } = snapshot.data();
      if (!Number.isInteger(last)) throw new Error('El contador de boletos es inválido');
      number = last + 1;
    }

    transaction.set(eventRef, { last: number });
    transaction.set(doc(db, 'events', EVENT_DOC_ID, 'tickets', String(number)), {
      number,
      name,
      age,
      guardianConsent: true,
      createdAt: serverTimestamp(),
    });
    return number;
  });

  // Sin conexión, Firestore reintenta en silencio: se corta la espera para avisarle a la persona.
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('El registro tardó demasiado')), REGISTRATION_TIMEOUT_MS);
  });

  try {
    const number = await Promise.race([assignNumber, timeout]);
    return { number, name, age };
  } finally {
    clearTimeout(timer);
  }
}
