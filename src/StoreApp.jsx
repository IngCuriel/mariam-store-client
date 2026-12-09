import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import OrderCheckout from './pages/OrderCheckout';
import Addresses from './pages/Addresses';
import Profile from './pages/Profile';
import { usePageMeta } from './hooks/usePageMeta';
import { STORE_PATH, STORE_PUBLIC } from './config/siteFlags';

const STORE_TITLE = 'Mini Super Curiel - Tienda en línea';
const STORE_DESCRIPTION =
  'Tienda en línea de Mini Super Curiel. Explora productos y realiza pedidos para entrega o recolección en tienda.';

function StoreRoutes() {
  const { isAuthenticated, loading } = useAuth();
  const { pathname } = useLocation();

  // Mientras la tienda no sea pública se pide no indexarla. Esto se suma al encabezado
  // X-Robots-Tag de firebase.json (ver DEPLOYFIREBASE.md, "Lanzamiento de la tienda").
  usePageMeta({
    title: STORE_TITLE,
    description: STORE_DESCRIPTION,
    path: pathname,
    robots: STORE_PUBLIC ? 'index, follow' : 'noindex, nofollow',
  });

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        <div>Cargando...</div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/login" element={
            isAuthenticated ? <Navigate to={STORE_PATH} replace /> : <Login />
          } />
          <Route path="/register" element={
            isAuthenticated ? <Navigate to={STORE_PATH} replace /> : <Register />
          } />
          <Route path="/forgot-password" element={
            isAuthenticated ? <Navigate to={STORE_PATH} replace /> : <ForgotPassword />
          } />
          <Route path="/reset-password" element={
            isAuthenticated ? <Navigate to={STORE_PATH} replace /> : <ResetPassword />
          } />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="/orders/:id/checkout" element={<ProtectedRoute><OrderCheckout /></ProtectedRoute>} />
          <Route path="/addresses" element={<ProtectedRoute><Addresses /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          {/* Cualquier ruta desconocida lleva a la home corporativa. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}

/**
 * Tienda en línea con sus contextos (cuenta, carrito y notificaciones).
 * Se carga bajo demanda: el sitio corporativo no descarga ni inicializa nada de esto.
 */
export default function StoreApp() {
  return (
    <AuthProvider>
      <CartProvider>
        <NotificationProvider>
          <StoreRoutes />
        </NotificationProvider>
      </CartProvider>
    </AuthProvider>
  );
}
