/**
 * Constantes de rutas de la SPA.
 * Usar siempre estas constantes — nunca strings literales.
 */
export const PATHS = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  PROVEEDORES: '/proveedores',
  PROVEEDOR_DETAIL: '/proveedores/:id',
  ALERTAS: '/alertas',
  ALERTA_DETALLE: '/alertas/:id',
  // v3.1: documentos, cumplimiento y maestros adicionales.
  CARGAR_DOCUMENTO: '/proveedores/:id/documentos/nuevo',
  REVISAR_DOCUMENTO: '/documentos/:id/revisar',
  HISTORIAL_VERSIONES: '/documentos/:id/versiones',
  CUMPLIMIENTO: '/proveedores/:id/cumplimiento',
  MAESTROS: '/maestros',
  MAESTROS_MATRIZ_NORMATIVA: '/maestros/matriz-normativa',
  MAESTROS_CARGA_MASIVA: '/maestros/carga-masiva',
  MAESTROS_ESCENARIO: '/maestros/escenario',
  MAESTROS_TIPOS_DOCUMENTO: '/maestros/tipos-documento',
  MAESTROS_TECNICOS: '/maestros/tecnicos',
  MAESTROS_CONFIGURACION: '/maestros/configuracion',
  MAESTROS_DOCUMENTACION: '/maestros/documentacion',
  MAESTROS_ESTADO: '/maestros/estado',
  MAESTROS_LOGS_DB: '/maestros/logs-db',
  MAESTROS_ALERTAS_SCHEDULER: '/maestros/alertas-scheduler',
  MAESTROS_TIPOS_DOC_REQUERIDO: '/maestros/tipos-doc-requerido',
  LOGIN_REDIRECT: '/login',
  NOT_FOUND: '*',
} as const;

export type PathValue = (typeof PATHS)[keyof typeof PATHS];
