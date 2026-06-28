/**
 * Guard de autenticación.
 * - Si loading: muestra spinner (el AuthProvider ya gestiona el loading global,
 *   pero añadimos fallback por si PrivateRoutes se usa antes de que loading termine)
 * - Si no autenticado: redirige a /bff/auth/login (BFF inicia flujo OIDC)
 * - Si autenticado: renderiza las rutas hijas via <Outlet />
 */
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { PATHS } from './paths';

export function PrivateRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Cargando...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN_REDIRECT} replace />;
  }

  return <Outlet />;
}
