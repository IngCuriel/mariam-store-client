import { FOLIO_PREFIX } from './jugueton';

/**
 * Indica si el registro se guarda de verdad en el backend.
 * Mientras sea false, la interfaz avisa que es un modo de prueba y marca los
 * boletos como "sin validez". Cambiar a true cuando registerChild use la API.
 */
export const REGISTRATION_IS_LIVE = false;

// Sin caracteres ambiguos (0/O, 1/I/L) para que el folio se pueda dictar.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateFolio() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${FOLIO_PREFIX}-${code}`;
}

/**
 * Único punto de integración con el backend para registrar a un niño o niña.
 *
 * Hoy NO guarda nada: solo genera un folio en el navegador. Al conectar el
 * backend, este es el único lugar que cambia: enviar { name, age } y devolver
 * el folio que asigne el servidor.
 *
 * @param {{ name: string, age: number }} child
 * @returns {Promise<{ folio: string, name: string, age: number }>}
 */
export async function registerChild({ name, age }) {
  return { folio: generateFolio(), name, age };
}
