const env = import.meta.env;

export const APP_ENV = env.VITE_APP_ENV;

/** Ambiente de pruebas: muestra avisos de contenido pendiente y evita la indexación. */
export const IS_DEV_ENV = APP_ENV === 'dev';

/** Dominio público de producción (para URLs canónicas). */
export const SITE_URL = 'https://minisupercuriel.com';

/** Ruta de la tienda en línea. Vive aparte del sitio corporativo. */
export const STORE_PATH = '/products';

/**
 * Mientras sea false, la tienda en línea NO se menciona ni se enlaza desde el sitio
 * corporativo. Sigue funcionando por URL directa (/products). Para lanzarla: poner
 * VITE_STORE_PUBLIC=true y quitar los encabezados noindex de firebase.json
 * (ver DEPLOYFIREBASE.md, sección "Lanzamiento de la tienda").
 */
export const STORE_PUBLIC = env.VITE_STORE_PUBLIC === 'true';
