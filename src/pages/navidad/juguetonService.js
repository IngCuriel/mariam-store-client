import { IS_DEV_ENV } from '../../config/siteFlags';
import { EVENT_YEAR, MAX_CHILDREN_PER_USER } from './jugueton';

/**
 * Indica si los boletos son válidos. En el ambiente dev el registro SÍ se guarda (en la base
 * de datos del proyecto dev, para probar), pero los boletos salen marcados como "sin validez".
 */
export const REGISTRATION_IS_LIVE = !IS_DEV_ENV;

/** Primer número de boleto. Debe coincidir con `firestore.rules`. */
export const FIRST_TICKET_NUMBER = 50;

/**
 * Documentos en Firestore. Deben coincidir con `firestore.rules`:
 *   events/{EVENT_DOC_ID}                    -> { last }   último número de boleto entregado
 *   events/{EVENT_DOC_ID}/tickets/{número}   -> { number, name, age, guardianConsent, createdAt, uid, status?, deletedAt? }
 *       status: 'active', 'inactive' o 'deleted'. Los boletos anteriores no lo tienen y cuentan como activos.
 *       Recepción (juguetonAdminService.js) agrega: attended, giftReceived y sus fechas.
 *   events/{EVENT_DOC_ID}/guardians/{uid}    -> { count }  peques registrados por esa persona
 *
 * "Persona" = el dispositivo/navegador: se identifica con un inicio de sesión anónimo de
 * Firebase Auth, sin pedir datos. Si borra los datos del navegador o usa otro dispositivo,
 * Firebase le asigna otra identidad.
 */
const EVENT_DOC_ID = `jugueton-${EVENT_YEAR}`;

const REQUEST_TIMEOUT_MS = 20 * 1000;

/** Si muchas personas registran a la vez, Firestore repite la transacción: se permiten más intentos. */
const TRANSACTION_MAX_ATTEMPTS = 15;

/** Esta persona ya registró el máximo de peques permitido. */
export class RegistrationLimitError extends Error {
  constructor() {
    super(`Máximo ${MAX_CHILDREN_PER_USER} peques por persona`);
    this.name = 'RegistrationLimitError';
  }
}

/** Sin conexión, Firestore reintenta en silencio: se corta la espera para avisarle a la persona. */
export async function withTimeout(promise, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Carga Firebase bajo demanda (solo al registrar o consultar) y devuelve la sesión anónima. */
async function connect() {
  const [{ app }, firestore, authModule] = await Promise.all([
    import('../../config/firebase'),
    import('firebase/firestore'),
    import('firebase/auth'),
  ]);

  const auth = authModule.getAuth(app);
  await auth.authStateReady(); // recupera la sesión guardada en este navegador, si existe
  const user = auth.currentUser ?? (await authModule.signInAnonymously(auth)).user;

  return { firestore, db: firestore.getFirestore(app), uid: user.uid };
}

/**
 * Registra a un niño o niña y devuelve su número de boleto.
 *
 * El número se asigna con una transacción de Firestore: lee el último número entregado, lo
 * incrementa y crea el boleto (y el conteo de la persona) en el mismo paso. Si dos personas
 * registran al mismo tiempo, Firestore repite una de las transacciones, así que los números
 * nunca se repiten. Las reglas de seguridad (`firestore.rules`) exigen exactamente ese flujo
 * y el máximo de peques por persona.
 *
 * @param {{ name: string, age: number }} child
 * @returns {Promise<{ number: number, name: string, age: number }>}
 * @throws {RegistrationLimitError} si la persona ya registró el máximo permitido
 */
export async function registerChild({ name, age }) {
  const { firestore, db, uid } = await withTimeout(connect(), 'No se pudo conectar');
  const { doc, runTransaction, serverTimestamp } = firestore;

  const eventRef = doc(db, 'events', EVENT_DOC_ID);
  const guardianRef = doc(db, 'events', EVENT_DOC_ID, 'guardians', uid);

  const assignNumber = runTransaction(db, async (transaction) => {
    const [eventSnap, guardianSnap] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(guardianRef),
    ]);

    const registered = guardianSnap.exists() ? guardianSnap.data().count : 0;
    if (!Number.isInteger(registered)) throw new Error('El conteo de registros es inválido');
    if (registered >= MAX_CHILDREN_PER_USER) throw new RegistrationLimitError();

    let number = FIRST_TICKET_NUMBER;
    if (eventSnap.exists()) {
      const { last } = eventSnap.data();
      if (!Number.isInteger(last)) throw new Error('El contador de boletos es inválido');
      number = last + 1;
    }

    transaction.set(eventRef, { last: number });
    transaction.set(guardianRef, { count: registered + 1 });
    transaction.set(doc(db, 'events', EVENT_DOC_ID, 'tickets', String(number)), {
      number,
      name,
      age,
      guardianConsent: true,
      createdAt: serverTimestamp(),
      uid,
      status: 'active',
    });
    return number;
  }, { maxAttempts: TRANSACTION_MAX_ATTEMPTS });

  const number = await withTimeout(assignNumber, 'El registro tardó demasiado');
  return { number, name, age };
}

/**
 * Peques que esta persona ya registró y siguen activos (de menor a mayor número de boleto).
 * @returns {Promise<Array<{ number: number, name: string, age: number }>>}
 */
export async function listMyChildren() {
  const { firestore, db, uid } = await withTimeout(connect(), 'No se pudo conectar');
  const { collection, getDocs, query, where } = firestore;

  const snapshot = await withTimeout(
    getDocs(query(collection(db, 'events', EVENT_DOC_ID, 'tickets'), where('uid', '==', uid))),
    'La consulta tardó demasiado',
  );

  return snapshot.docs
    .map((ticket) => ticket.data())
    // Los eliminados y los desactivados por recepción se conservan en la base, pero no se muestran.
    .filter((ticket) => (ticket.status ?? 'active') === 'active')
    .map(({ number, name, age }) => ({ number, name, age }))
    .sort((a, b) => a.number - b.number);
}

/**
 * "Elimina" el registro de un peque de esta persona (por si se equivocó) y libera su lugar
 * entre los permitidos. El boleto NO se borra de la base de datos: se marca con
 * status 'deleted' (y la fecha), deja de mostrarse y deja de ser válido. Su número no se reutiliza.
 * Las reglas exigen marcar el boleto y bajar el conteo en el mismo paso.
 */
export async function deleteChild(number) {
  const { firestore, db, uid } = await withTimeout(connect(), 'No se pudo conectar');
  const { doc, runTransaction, serverTimestamp } = firestore;

  const guardianRef = doc(db, 'events', EVENT_DOC_ID, 'guardians', uid);
  const ticketRef = doc(db, 'events', EVENT_DOC_ID, 'tickets', String(number));

  await withTimeout(
    runTransaction(db, async (transaction) => {
      const guardianSnap = await transaction.get(guardianRef);
      const registered = guardianSnap.exists() ? guardianSnap.data().count : 0;
      if (!Number.isInteger(registered) || registered < 1) throw new Error('No hay registros que eliminar');

      transaction.update(ticketRef, { status: 'deleted', deletedAt: serverTimestamp() });
      transaction.set(guardianRef, { count: registered - 1, lastRemoved: number });
    }),
    'La eliminación tardó demasiado',
  );
}
