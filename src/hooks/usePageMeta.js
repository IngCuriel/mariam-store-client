import { useEffect } from 'react';
import { IS_DEV_ENV, SITE_URL } from '../config/siteFlags';

function upsertMeta(name, content) {
  let element = document.head.querySelector(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('name', name);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href) {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

const INDEXABLE = 'index, follow';
const NOT_INDEXABLE = 'noindex, nofollow';

/**
 * Actualiza título, descripción, URL canónica y política de indexación de la ruta actual.
 * index.html trae los valores del sitio corporativo; cada ruta los ajusta al montarse
 * (incluido `robots`, para que al volver de la tienda a la home se restablezca).
 * En el ambiente dev siempre se fuerza noindex para que no compita con producción.
 */
export function usePageMeta({ title, description, path, robots = INDEXABLE }) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) upsertMeta('description', description);
    if (path) upsertCanonical(`${SITE_URL}${path}`);
    upsertMeta('robots', IS_DEV_ENV ? NOT_INDEXABLE : robots);
  }, [title, description, path, robots]);
}
