/**
 * Constantes de rutas de la SPA.
 * Usar siempre estas constantes — nunca strings literales.
 */
export const PATHS = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  DOCUMENTACION: '/documentacion',
  PROVEEDORES: '/proveedores',
  PROVEEDOR_DETAIL: '/proveedores/:id',
  ALERTAS: '/alertas',
  ALERTA_DETALLE: '/alertas/:id',
  // v3.1: documentos, cumplimiento y maestros adicionales.
  CARGAR_DOCUMENTO: '/proveedores/:id/documentos/nuevo',
  // Carga standalone (sin proveedor en el path): arranca sin contexto, o con
  // contexto parcial inyectado vía route state (React Router `navigate` state).
  CARGAR_DOCUMENTO_STANDALONE: '/documentos/nuevo',
  GESTOR_DOCUMENTOS: '/documentos',
  DOCUMENTO_DETALLE: '/documentos/:id',
  REVISAR_DOCUMENTO: '/documentos/:id/revisar',
  HISTORIAL_VERSIONES: '/documentos/:id/versiones',
  CUMPLIMIENTO: '/proveedores/:id/cumplimiento',
  MAESTROS: '/maestros',
  MAESTROS_MATRIZ_NORMATIVA: '/maestros/matriz-normativa',
  MAESTROS_CARGA_MASIVA: '/maestros/carga-masiva',
  MAESTROS_ESCENARIO: '/maestros/escenario',
  MAESTROS_NIVELES_RIESGO: '/maestros/niveles-riesgo',
  MAESTROS_TIPOS_DOCUMENTO: '/maestros/tipos-documento',
  MAESTROS_DIMENSIONES: '/maestros/dimensiones',
  // Configuración de administrador (parámetros del sistema + documentación técnica).
  // Distinta de "Maestros": vive fuera de /maestros y solo es accesible a cae-admin.
  ADMIN_CONFIGURACION: '/administracion/configuracion',
  // Documentación de usuario final orientada al equipo PRL (solo-PRL en el sidebar).
  DOCUMENTACION_USUARIO: '/documentacion-usuario',
  LOGIN_REDIRECT: '/login',
  NOT_FOUND: '*',
} as const;

export type PathValue = (typeof PATHS)[keyof typeof PATHS];
