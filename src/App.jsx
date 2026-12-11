import { Component, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import AnalyticsPageView from './components/AnalyticsPageView';
import EnvironmentBanner from './components/EnvironmentBanner';
import CorporateLayout from './pages/corporate/CorporateLayout';
import CorporateHome from './pages/corporate/CorporateHome';
import './App.css';

// La tienda en línea (cuenta, carrito, notificaciones) y la landing del Juguetón se cargan
// bajo demanda: quien solo visita el sitio corporativo no descarga nada de eso.
const StoreApp = lazy(() => import('./StoreApp'));
const Navidad = lazy(() => import('./pages/Navidad'));
const Eventos = lazy(() => import('./pages/corporate/Eventos'));
const JuguetonAdmin = lazy(() => import('./pages/navidad/JuguetonAdmin'));
const JuguetonRaffle = lazy(() => import('./pages/navidad/JuguetonRaffle'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Instantáneo: al cambiar de página no debe verse un recorrido animado desde la posición anterior.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

const CHUNK_ERROR = /dynamically imported module|importing a module script failed|ChunkLoadError/i;
const RELOAD_GUARD_KEY = 'chunk-reload-at';
const RELOAD_GUARD_MS = 15 * 1000;

/**
 * Si un despliegue nuevo cambia los nombres de los archivos mientras alguien tiene la página
 * abierta, cargar la tienda o la landing falla. Se recarga una sola vez; si el problema sigue,
 * se muestra un aviso con botón en vez de dejar la pantalla en blanco.
 */
class LoadErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (!CHUNK_ERROR.test(String(error?.message))) return;
    try {
      const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
      if (Date.now() - last > RELOAD_GUARD_MS) {
        sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // Sin sessionStorage: se queda el aviso con el botón de recarga.
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ padding: '64px 16px', textAlign: 'center' }}>
        <p style={{ marginBottom: 16 }}>No pudimos cargar esta página.</p>
        <button type="button" onClick={() => window.location.reload()}>Recargar</button>
        {' '}
        <a href="/">Ir al inicio</a>
      </div>
    );
  }
}

function PageLoading() {
  return (
    <div role="status" style={{ padding: '64px 16px', textAlign: 'center' }}>
      Cargando...
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AnalyticsPageView />
      <EnvironmentBanner />
      <LoadErrorBoundary>
        <Routes>
          {/* Sitio corporativo: sin contextos ni consultas al backend. */}
          <Route element={<CorporateLayout />}>
            <Route path="/" element={<CorporateHome />} />
            <Route
              path="/eventos"
              element={
                <Suspense fallback={<PageLoading />}>
                  <Eventos />
                </Suspense>
              }
            />
            <Route
              path="/navidad"
              element={
                <Suspense fallback={<PageLoading />}>
                  <Navidad />
                </Suspense>
              }
            />
          </Route>

          {/* Panel de recepción del Juguetón: sin diseño corporativo ni contextos de la tienda. */}
          <Route
            path="/navidad/admin"
            element={
              <Suspense fallback={<PageLoading />}>
                <JuguetonAdmin />
              </Suspense>
            }
          />

          {/* Rifa del Juguetón (se proyecta en pantalla). Misma sesión de recepción que el panel. */}
          <Route
            path="/navidad/admin/rifa"
            element={
              <Suspense fallback={<PageLoading />}>
                <JuguetonRaffle />
              </Suspense>
            }
          />

          {/* Tienda en línea: sigue disponible por URL directa (/products, /login, etc.). */}
          <Route
            path="/*"
            element={
              <Suspense fallback={<PageLoading />}>
                <StoreApp />
              </Suspense>
            }
          />
        </Routes>
      </LoadErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
