import { useEffect, useState } from 'react';

// Márgenes que descuentan el encabezado fijo (arriba) y la propia barra de acciones (abajo):
// un botón tapado por la barra no cuenta como "visible".
const ROOT_MARGIN = '-68px 0px -84px 0px';

/**
 * Decide si la barra de acciones fija (móvil) debe mostrarse.
 * Se oculta mientras se vea algún elemento marcado con `data-hides-actionbar` (los botones de la
 * portada o el de "Cómo llegar" del mapa), para que los mismos botones no aparezcan dos veces
 * a la vez en pantalla.
 */
export function useActionBarVisibility() {
  const supported = typeof IntersectionObserver !== 'undefined';
  // Sin IntersectionObserver no se puede saber: se deja siempre visible.
  const [visible, setVisible] = useState(!supported);

  useEffect(() => {
    if (!supported) return undefined;

    const targets = document.querySelectorAll('[data-hides-actionbar]');
    const inView = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inView.add(entry.target);
          else inView.delete(entry.target);
        });
        setVisible(inView.size === 0);
      },
      { rootMargin: ROOT_MARGIN },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [supported]);

  return visible;
}
