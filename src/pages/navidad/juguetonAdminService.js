import { EVENT_YEAR } from './jugueton';
import { withTimeout } from './juguetonService';

/**
 * Servicio del panel de recepción (/navidad/admin). Trabaja sobre los mismos documentos que el
 * registro público (ver juguetonService.js y firestore.rules):
 *   events/{EVENT_DOC_ID}/tickets/{número}  -> además de los datos del boleto:
 *       status:          'active' | 'inactive' | 'deleted' (sin campo = activo)
 *       statusUpdatedAt: cuándo cambió el estatus
 *       attended, attendedAt
 *       giftReceived, giftReceivedAt, giftReceivedBy (uid de quien entregó)
 *   admins/{uid}  -> existe solo para las cuentas de recepción (se crea a mano en la consola)
 *
 * La seguridad la dan las reglas de Firestore, no esta pantalla: sin sesión de recepción
 * válida, Firestore rechaza la lectura y las escrituras.
 */
const EVENT_DOC_ID = `jugueton-${EVENT_YEAR}`;

export const TICKET_STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DELETED: 'deleted',
});

/** El regalo de este boleto ya se entregó. */
export class GiftAlreadyGivenError extends Error {
  constructor() {
    super('El regalo de este boleto ya se entregó');
    this.name = 'GiftAlreadyGivenError';
  }
}

/** El boleto está desactivado o eliminado, así que no se le puede entregar regalo. */
export class TicketNotActiveError extends Error {
  constructor() {
    super('El boleto no está activo');
    this.name = 'TicketNotActiveError';
  }
}

let firebasePromise = null;

/** Carga Firebase bajo demanda (solo en el panel de recepción). */
function loadFirebase() {
  if (!firebasePromise) {
    firebasePromise = Promise.all([
      import('../../config/firebase'),
      import('firebase/firestore'),
      import('firebase/auth'),
    ])
      .then(([{ app }, firestore, authModule]) => ({
        firestore,
        authModule,
        db: firestore.getFirestore(app),
        auth: authModule.getAuth(app),
      }))
      .catch((error) => {
        firebasePromise = null; // permite reintentar si falló la carga
        throw error;
      });
  }
  return firebasePromise;
}

function toMillis(stamp) {
  return stamp && typeof stamp.toMillis === 'function' ? stamp.toMillis() : null;
}

/** Datos del boleto tal como los usa la pantalla (los boletos viejos sin `status` cuentan como activos). */
function toTicket(data) {
  return {
    number: data.number,
    name: data.name,
    age: data.age,
    status: data.status ?? TICKET_STATUS.ACTIVE,
    attended: data.attended === true,
    giftReceived: data.giftReceived === true,
    createdAt: toMillis(data.createdAt),
    attendedAt: toMillis(data.attendedAt),
    giftReceivedAt: toMillis(data.giftReceivedAt),
  };
}

function ticketRef({ firestore, db }, number) {
  return firestore.doc(db, 'events', EVENT_DOC_ID, 'tickets', String(number));
}

/**
 * Sigue la sesión de recepción. Llama a `onChange` con:
 *   { state: 'signed-out' }              sin sesión (o solo la sesión anónima de un papá)
 *   { state: 'admin', uid, email }       sesión válida con documento en admins/
 *   { state: 'denied', email }           inició sesión, pero su cuenta no es de recepción
 *   { state: 'error' }                   no se pudo comprobar
 * @returns {Promise<() => void>} función para dejar de escuchar
 */
export async function watchAdminSession(onChange) {
  const { firestore, authModule, db, auth } = await loadFirebase();

  return authModule.onAuthStateChanged(auth, async (user) => {
    if (!user || user.isAnonymous) {
      onChange({ state: 'signed-out' });
      return;
    }
    try {
      const adminSnap = await withTimeout(
        firestore.getDoc(firestore.doc(db, 'admins', user.uid)),
        'La consulta tardó demasiado',
      );
      onChange(
        adminSnap.exists()
          ? { state: 'admin', uid: user.uid, email: user.email }
          : { state: 'denied', email: user.email, uid: user.uid },
      );
    } catch {
      onChange({ state: 'error' });
    }
  });
}

export async function signInAdmin(email, password) {
  const { authModule, auth } = await loadFirebase();
  await withTimeout(
    authModule.signInWithEmailAndPassword(auth, email.trim(), password),
    'El inicio de sesión tardó demasiado',
  );
}

export async function signOutAdmin() {
  const { authModule, auth } = await loadFirebase();
  await authModule.signOut(auth);
}

/**
 * Escucha todos los boletos en tiempo real. Devuelve la función para dejar de escuchar.
 * @param {(tickets: Array) => void} onData
 * @param {(error: Error) => void} onError
 * @returns {Promise<() => void>}
 */
export async function subscribeTickets(onData, onError) {
  const { firestore, db } = await loadFirebase();
  return firestore.onSnapshot(
    firestore.collection(db, 'events', EVENT_DOC_ID, 'tickets'),
    (snapshot) => onData(snapshot.docs.map((ticket) => toTicket(ticket.data()))),
    onError,
  );
}

/** Confirma o quita la asistencia. */
export async function setAttended(number, attended) {
  const fb = await loadFirebase();
  await withTimeout(
    fb.firestore.updateDoc(ticketRef(fb, number), {
      attended,
      attendedAt: attended ? fb.firestore.serverTimestamp() : null,
    }),
    'La actualización tardó demasiado',
  );
}

/**
 * Marca o deshace la entrega del regalo. Va en una transacción: si dos dispositivos intentan
 * entregar el mismo regalo a la vez, el segundo lee que ya se entregó y falla con
 * `GiftAlreadyGivenError`. Al entregar el regalo también queda confirmada la asistencia.
 * @throws {GiftAlreadyGivenError | TicketNotActiveError}
 */
export async function setGiftReceived(number, received) {
  const fb = await loadFirebase();
  const { firestore, db, auth } = fb;
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('La sesión se cerró');

  const ref = ticketRef(fb, number);

  await withTimeout(
    firestore.runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists()) throw new Error('El boleto no existe');
      const ticket = snapshot.data();

      if (received) {
        if ((ticket.status ?? TICKET_STATUS.ACTIVE) !== TICKET_STATUS.ACTIVE) throw new TicketNotActiveError();
        if (ticket.giftReceived === true) throw new GiftAlreadyGivenError();

        const changes = {
          giftReceived: true,
          giftReceivedAt: firestore.serverTimestamp(),
          giftReceivedBy: uid,
        };
        if (ticket.attended !== true) {
          changes.attended = true;
          changes.attendedAt = firestore.serverTimestamp();
        }
        transaction.update(ref, changes);
      } else if (ticket.giftReceived === true) {
        transaction.update(ref, { giftReceived: false, giftReceivedAt: null, giftReceivedBy: null });
      }
    }),
    'La actualización tardó demasiado',
  );
}

/** Cambia el estatus del boleto: 'active', 'inactive' o 'deleted'. Nunca se borra de la base. */
export async function setTicketStatus(number, status) {
  const fb = await loadFirebase();
  await withTimeout(
    fb.firestore.updateDoc(ticketRef(fb, number), {
      status,
      statusUpdatedAt: fb.firestore.serverTimestamp(),
    }),
    'La actualización tardó demasiado',
  );
}

/** Minúsculas, sin acentos y con espacios simples: "  María  " y "maria" cuentan como el mismo nombre. */
export function normalizeText(text) {
  return String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Posibles duplicados: boletos no eliminados con el mismo nombre (normalizado) y la misma edad.
 * Es solo una pista para recepción: puede haber dos peques distintos con el mismo nombre.
 * @returns {Map<number, number[]>} número de boleto -> números de los otros boletos parecidos
 */
export function findDuplicateGroups(tickets) {
  const groups = new Map();
  for (const ticket of tickets) {
    if (ticket.status === TICKET_STATUS.DELETED) continue;
    const key = `${normalizeText(ticket.name)}|${ticket.age}`;
    const group = groups.get(key);
    if (group) group.push(ticket.number);
    else groups.set(key, [ticket.number]);
  }

  const duplicates = new Map();
  for (const numbers of groups.values()) {
    if (numbers.length < 2) continue;
    for (const number of numbers) duplicates.set(number, numbers.filter((other) => other !== number));
  }
  return duplicates;
}
