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
import { CaeLayout } from '@app/layout/CaeLayout';
import { DashboardPage } from '@modules/dashboard/pages/DashboardPage';
import { CentroDocumentacionPage } from '@modules/documentacion/pages/CentroDocumentacionPage';
import { ProveedoresPage } from '@modules/proveedores/pages/ProveedoresPage';
import { ProveedorDetailPage } from '@modules/proveedores/pages/ProveedorDetailPage';
import { AlertasPage } from '@modules/alertas/pages/AlertasPage';
import { AlertaDetallePage } from '@modules/alertas/pages/AlertaDetallePage';
import { MaestrosPage } from '@modules/maestros/pages/MaestrosPage';
import { TiposDocumentoPage } from '@modules/maestros/pages/TiposDocumentoPage';
import { MatrizNormativaPage } from '@modules/maestros/pages/MatrizNormativaPage';
import { EscenarioCaePage } from '@modules/maestros/pages/EscenarioCaePage';
import { NivelesRiesgoPage } from '@modules/maestros/pages/NivelesRiesgoPage';
import { GestionDimensionesPage } from '@modules/maestros/pages/GestionDimensionesPage';
import { GestorDocumentosPage } from '@modules/documentos/pages/GestorDocumentosPage';
import { DocumentoDetailPage } from '@modules/documentos/pages/DocumentoDetailPage';
import { CargarDocumentoPage } from '@modules/documentos/pages/CargarDocumentoPage';
import { RevisarDocumentoPage } from '@modules/documentos/pages/RevisarDocumentoPage';
import { HistorialVersionesPage } from '@modules/documentos/pages/HistorialVersionesPage';
import { CumplimientoPage } from '@modules/cumplimiento/pages/CumplimientoPage';
import { AdminConfiguracionPage } from '@modules/administracion/pages/AdminConfiguracionPage';
import { DocumentacionUsuarioPage } from '@modules/documentacion-usuario/pages/DocumentacionUsuarioPage';
import { LoginRedirect } from '@modules/auth/pages/LoginRedirect';
import { NotFound } from '@app/pages/NotFound';
import { RequireAdmin } from './RequireAdmin';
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
          { path: PATHS.DOCUMENTACION, element: <CentroDocumentacionPage /> },
          { path: PATHS.PROVEEDORES, element: <ProveedoresPage /> },
          { path: PATHS.PROVEEDOR_DETAIL, element: <ProveedorDetailPage /> },
          { path: PATHS.GESTOR_DOCUMENTOS, element: <GestorDocumentosPage /> },
          // Carga standalone: se registra antes de DOCUMENTO_DETALLE (/documentos/:id)
          // para que '/documentos/nuevo' no sea capturado como :id="nuevo".
          { path: PATHS.CARGAR_DOCUMENTO_STANDALONE, element: <CargarDocumentoPage /> },
          // v3.1: subida y cumplimiento por proveedor; revisión e historial por documento.
          { path: PATHS.CARGAR_DOCUMENTO, element: <CargarDocumentoPage /> },
          { path: PATHS.CUMPLIMIENTO, element: <CumplimientoPage /> },
          { path: PATHS.DOCUMENTO_DETALLE, element: <DocumentoDetailPage /> },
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
              { path: 'escenario', element: <EscenarioCaePage /> },
              { path: 'niveles-riesgo', element: <NivelesRiesgoPage /> },
              { path: 'dimensiones', element: <GestionDimensionesPage /> },
            ],
          },
          // Configuración de administrador — vista independiente de Maestros,
          // protegida con RequireAdmin (solo cae-admin).
          {
            element: <RequireAdmin />,
            children: [
              { path: PATHS.ADMIN_CONFIGURACION, element: <AdminConfiguracionPage /> },
            ],
          },
          // Documentación de usuario final (equipo PRL). Sin guard admin.
          { path: PATHS.DOCUMENTACION_USUARIO, element: <DocumentacionUsuarioPage /> },
        ],
      },
    ],
  },
  { path: PATHS.LOGIN_REDIRECT, element: <LoginRedirect /> },
  { path: PATHS.NOT_FOUND, element: <NotFound /> },
]);

export const RoutesIndex = () => <RouterProvider router={router} />;
