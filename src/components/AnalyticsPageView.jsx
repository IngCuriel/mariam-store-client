import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAnalytics } from '../hooks/useAnalytics';

/**
 * Componente que rastrea automáticamente las vistas de página
 * Úsalo envolviendo tus rutas o agregándolo en App.jsx
 */
export default function AnalyticsPageView() {
  const location = useLocation();
  const { logPageView } = useAnalytics();

  useEffect(() => {
    // Obtener el nombre de la página desde la ruta
    const pageName = getPageNameFromPath(location.pathname);
    
    // Registrar la vista de página
    logPageView(pageName, location.pathname);
    // Solo la ruta cuenta como vista: un cambio de #ancla no es una página nueva.
    // logPageView cambia en cada render, por eso no va en las dependencias.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return null; // Este componente no renderiza nada
}

/**
 * Obtiene un nombre legible de la página desde la ruta
 * @param {string} pathname - Ruta actual
 * @returns {string} Nombre de la página
 */
function getPageNameFromPath(pathname) {
  const routeMap = {
    '/': 'Inicio',
    '/navidad': 'Juguetón',
    '/products': 'Tienda Online',
    '/login': 'Iniciar Sesión',
    '/register': 'Registro',
    '/forgot-password': 'Recuperar Contraseña',
    '/reset-password': 'Restablecer Contraseña',
    '/cart': 'Carrito',
    '/home': 'Inicio',
  };

  // Buscar coincidencia exacta primero
  if (routeMap[pathname]) {
    return routeMap[pathname];
  }

  // Buscar coincidencia con parámetros (ej: /orders/123)
  for (const [route, name] of Object.entries(routeMap)) {
    if (route.includes(':id') && pathname.startsWith(route.split(':id')[0])) {
      return name;
    }
  }

  // Si no hay coincidencia, usar la ruta como nombre
  return pathname.charAt(1).toUpperCase() + pathname.slice(2) || 'Inicio';
}

