import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import CorporateFooter from './CorporateFooter';
import CorporateHeader from './CorporateHeader';
import '@fontsource-variable/inter/wght.css';
import './Corporate.css';

/** Estructura común del sitio corporativo (la tienda en línea tiene la suya, aparte). */
export default function CorporateLayout() {
  const { pathname, hash, key } = useLocation();

  // Ir a la sección indicada en la URL (#nosotros, etc.), incluso al repetir el mismo enlace.
  useEffect(() => {
    if (!hash) return;

    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return; // Un enlace con un hash mal formado (por ejemplo "#100%") no debe romper la página.
    }
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [pathname, hash, key]);

  // En la home hay una barra de acciones fija en móvil: el pie reserva espacio para ella.
  const hasActionBar = pathname === '/';

  return (
    <div className={`corp ${hasActionBar ? 'corp--has-actionbar' : ''}`}>
      <a className="corp-skip" href="#contenido">Saltar al contenido</a>
      <CorporateHeader />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <CorporateFooter />
    </div>
  );
}
