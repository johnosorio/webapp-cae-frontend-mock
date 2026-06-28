/**
 * Guard de rol cae-admin (Brecha 2 RBAC).
 *
 * Mismo patrón que PrivateRoutes: layout-route con <Outlet />.
 * Se monta como wrapper alrededor de las rutas que solo deben ser visibles
 * para administradores (p. ej. /maestros/estado). Para usuarios sin el rol
 * se redirige al dashboard en lugar de mostrar 403, alineado con la UX
 * existente del portal (no exponer existencia del recurso).
 *
 * Notas:
 * - Asume que PrivateRoutes ya validó autenticación aguas arriba; aquí solo
 *   se comprueba la pertenencia al rol.
 * - El front es defensa en profundidad: el backend (AdminController) valida
 *   también X-CAE-Roles, y MaestrosPage oculta la pestaña.
 */
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { PATHS } from './paths';

const ROL_ADMIN = 'cae-admin';

export function RequireAdmin() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes(ROL_ADMIN) ?? false;

  if (!isAdmin) {
    return <Navigate to={PATHS.DASHBOARD} replace />;
  }

  return <Outlet />;
}
