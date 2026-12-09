import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
// import { STORE_PATH, STORE_PUBLIC } from '../../config/siteFlags'; // al lanzar la tienda
import { BRAND_NAME } from './corporateContent';
import Icon from './icons';
import { BrandLogo } from './parts';

const SCROLLED_THRESHOLD_PX = 8;
const DESKTOP_QUERY = '(min-width: 960px)';

const NAV_ITEMS = [
  { label: 'Inicio', to: '/', isHome: true },
  { label: 'Nosotros', to: { pathname: '/', hash: '#nosotros' } },
  { label: 'Qué ofrecemos', to: { pathname: '/', hash: '#ofrecemos' } },
  { label: 'Galería', to: { pathname: '/', hash: '#galeria' } },
  { label: 'Eventos', to: '/eventos' },
  { label: 'Visítanos', to: { pathname: '/', hash: '#visitanos' } },
  // La tienda solo aparece cuando se decide hacerla pública (por ahora no sale a prod).
  // ...(STORE_PUBLIC ? [{ label: 'Tienda en línea', to: STORE_PATH }] : []),
];

export default function CorporateHeader() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  // El menú se abre "en" una ubicación concreta: cualquier navegación (enlace, Atrás, Adelante)
  // cambia `location.key` y lo cierra sola, sin efectos adicionales.
  const [openedAt, setOpenedAt] = useState(null);
  const menuOpen = openedAt === location.key;

  const burgerRef = useRef(null);
  const closeRef = useRef(null);
  const drawerRef = useRef(null);

  const closeMenu = useCallback(() => {
    setOpenedAt(null);
    burgerRef.current?.focus();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_THRESHOLD_PX);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Menú móvil abierto: bloquear scroll, enfocar el botón de cerrar, atrapar el foco y
  // cerrarlo si la ventana se ensancha hasta el diseño de escritorio.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeMenu();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = drawerRef.current?.querySelectorAll('a[href], button');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onViewportChange = (event) => {
      if (event.matches) setOpenedAt(null);
    };

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onViewportChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onViewportChange);
    };
  }, [menuOpen, closeMenu]);

  // "Inicio" desde la propia home: subir (el CSS decide si es suave y respeta prefers-reduced-motion).
  // Con un #ancla en la URL se deja navegar para quitarla; sin ancla no hay navegación que hacer.
  // Desde otra ruta, ScrollToTop se encarga.
  const handleHomeClick = (event) => {
    setOpenedAt(null);
    if (location.pathname !== '/') return;
    window.scrollTo({ top: 0 });
    if (!location.hash) event.preventDefault();
  };

  const renderLink = (item, className) => (
    <Link
      key={item.label}
      to={item.to}
      className={className}
      onClick={item.isHome ? handleHomeClick : undefined}
    >
      {item.label}
    </Link>
  );

  return (
    <>
      <header className={`corp-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="corp-container corp-header__row">
          <Link to="/" className="corp-brand" onClick={handleHomeClick} aria-label={`${BRAND_NAME}, inicio`}>
            <BrandLogo />
          </Link>

          <nav className="corp-nav" aria-label="Principal">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.label}>{renderLink(item, 'corp-nav__link')}</li>
              ))}
            </ul>
          </nav>

          <div className="corp-header__actions">
            <Link
              to={{ pathname: '/', hash: '#visitanos' }}
              className="corp-btn corp-btn--primary corp-header__cta"
            >
              Cómo llegar
            </Link>
            <button
              type="button"
              ref={burgerRef}
              className="corp-burger"
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
              aria-controls="corp-drawer"
              onClick={() => setOpenedAt(location.key)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      {/*
        El menú va FUERA del <header>: el encabezado usa backdrop-filter, y eso hace que un
        elemento position:fixed dentro de él se mida contra el encabezado y no contra la pantalla.
      */}
      {menuOpen && (
        <div className="corp-drawer-overlay" onClick={closeMenu}>
          <div
            id="corp-drawer"
            ref={drawerRef}
            className="corp-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="corp-drawer__head">
              <span className="corp-brand">
                <BrandLogo size="sm" />
              </span>
              <button
                type="button"
                ref={closeRef}
                className="corp-burger"
                aria-label="Cerrar menú"
                onClick={closeMenu}
              >
                <Icon name="close" />
              </button>
            </div>
            <nav aria-label="Menú móvil">
              <ul className="corp-drawer__list">
                {NAV_ITEMS.map((item) => (
                  <li key={item.label}>{renderLink(item, 'corp-drawer__link')}</li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
