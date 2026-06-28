/**
 * Configuración del router de la SPA.
 * Usa react-router-dom v7 createBrowserRouter.
 *
 * Estructura:
 * - PrivateRoutes (guard de auth)
 *   - CaeLayout (sidebar colapsable + topbar + Outlet)
 *     - / → redirect a /dashboard
 *     - /dashboard → DashboardPage
 * - /login → LoginRedirect (redirige a BFF)
 * - * → NotFound
 */
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { PrivateRoutes } from './PrivateRoutes';
import { RequireAdmin } from './RequireAdmin';
import { CaeLayout } from '@app/layout/CaeLayout';
import { DashboardPage } from '@modules/dashboard/pages/DashboardPage';
import { ProveedoresPage } from '@modules/proveedores/pages/ProveedoresPage';
import { ProveedorDetailPage } from '@modules/proveedores/pages/ProveedorDetailPage';
import { AlertasPage } from '@modules/alertas/pages/AlertasPage';
import { AlertaDetallePage } from '@modules/alertas/pages/AlertaDetallePage';
import { MaestrosPage } from '@modules/maestros/pages/MaestrosPage';
import { TiposDocumentoPage } from '@modules/maestros/pages/TiposDocumentoPage';
import { TecnicosPrlPage } from '@modules/maestros/pages/TecnicosPrlPage';
import { MaestrosConfiguracionPage } from '@modules/maestros/pages/MaestrosConfiguracionPage';
import { DocumentacionPage } from '@modules/maestros/pages/DocumentacionPage';
import { SystemStatusPage } from '@modules/maestros/pages/SystemStatusPage';
import { AdminLogsPage } from '@modules/maestros/pages/AdminLogsPage';
import { AlertasSchedulerPage } from '@modules/maestros/pages/AlertasSchedulerPage';
import { TipoDocRequeridoAdminPage } from '@modules/maestros/pages/TipoDocRequeridoAdminPage';
import { MatrizNormativaPage } from '@modules/maestros/pages/MatrizNormativaPage';
import { CargaMasivaPage } from '@modules/maestros/pages/CargaMasivaPage';
import { EscenarioCaePage } from '@modules/maestros/pages/EscenarioCaePage';
import { CargarDocumentoPage } from '@modules/documentos/pages/CargarDocumentoPage';
import { RevisarDocumentoPage } from '@modules/documentos/pages/RevisarDocumentoPage';
import { HistorialVersionesPage } from '@modules/documentos/pages/HistorialVersionesPage';
import { CumplimientoPage } from '@modules/cumplimiento/pages/CumplimientoPage';
import { LoginRedirect } from '@modules/auth/pages/LoginRedirect';
import { NotFound } from '@app/pages/NotFound';
import { PATHS } from './paths';

const router = createBrowserRouter([
  {
    element: <PrivateRoutes />,
    children: [
      {
        element: <CaeLayout />,
        children: [
          { path: PATHS.HOME, element: <Navigate to={PATHS.DASHBOARD} replace /> },
          { path: PATHS.DASHBOARD, element: <DashboardPage /> },
          { path: PATHS.PROVEEDORES, element: <ProveedoresPage /> },
          { path: PATHS.PROVEEDOR_DETAIL, element: <ProveedorDetailPage /> },
          // v3.1: subida y cumplimiento por proveedor; revisión e historial por documento.
          { path: PATHS.CARGAR_DOCUMENTO, element: <CargarDocumentoPage /> },
          { path: PATHS.CUMPLIMIENTO, element: <CumplimientoPage /> },
          { path: PATHS.REVISAR_DOCUMENTO, element: <RevisarDocumentoPage /> },
          { path: PATHS.HISTORIAL_VERSIONES, element: <HistorialVersionesPage /> },
          { path: PATHS.ALERTAS, element: <AlertasPage /> },
          { path: PATHS.ALERTA_DETALLE, element: <AlertaDetallePage /> },
          {
            path: PATHS.MAESTROS,
            element: <MaestrosPage />,
            children: [
              { index: true, element: <Navigate to="tipos-documento" replace /> },
              { path: 'tipos-documento', element: <TiposDocumentoPage /> },
              // v3.1: matriz normativa y stubs P-10/P-11 (accesibles a PRL y admin).
              { path: 'matriz-normativa', element: <MatrizNormativaPage /> },
              { path: 'carga-masiva', element: <CargaMasivaPage /> },
              { path: 'escenario', element: <EscenarioCaePage /> },
              { path: 'tecnicos', element: <TecnicosPrlPage /> },
              { path: 'configuracion', element: <MaestrosConfiguracionPage /> },
              { path: 'documentacion', element: <DocumentacionPage /> },
              // Brecha 2 RBAC — RequireAdmin redirige a /dashboard si el usuario
              // no tiene rol cae-admin. Patrón layout-route con children, igual
              // que PrivateRoutes. El backend también valida X-CAE-Roles.
              //
              // /maestros/logs-db expone el ring buffer de interacciones JDBC
              // (CAPA 3 observabilidad). Mismo guard que /maestros/estado:
              // los datos contienen SQL hashes, traceIds y métricas internas
              // que no son apropiadas para PRL/Proveedor.
              {
                element: <RequireAdmin />,
                children: [
                  { path: 'estado', element: <SystemStatusPage /> },
                  { path: 'logs-db', element: <AdminLogsPage /> },
                  { path: 'alertas-scheduler', element: <AlertasSchedulerPage /> },
                  // ADMIN-04: Configuración de documentos requeridos por nivel de riesgo.
                  // Backend valida X-CAE-Roles; RequireAdmin es defensa en profundidad UX.
                  { path: 'tipos-doc-requerido', element: <TipoDocRequeridoAdminPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: PATHS.LOGIN_REDIRECT, element: <LoginRedirect /> },
  { path: PATHS.NOT_FOUND, element: <NotFound /> },
]);

export const RoutesIndex = () => <RouterProvider router={router} />;
