import { http } from './http';

export interface CaeProveedorRead {
  id: number;
  razonSocial: string | null;
  cif: string | null;
  email: string | null;
  fechaAlta: string | null;
  estadoPortal: string | null;
  nivelRiesgo: string | null;
  nivelRiesgoDescripcion: string | null;
  situacionCae: string | null;
  puedeFacturar: boolean;
  bloqueoFacturacion: boolean;
  documentosPendientes: number;
  estadoCae?: string;
  tecnicoPrl?: { id: string; nombre: string | null } | null;
  cumplimiento?: {
    faltantes: number;
    pendientes: number;
    caducados: number;
    rechazados: number;
  };
  /** Indicador Oracle APLICA_CAE. 'Y' = CAE activo. Puede ser null en registros legacy. */
  aplicaCae?: string | null;
  /** Documentos entregados (con BLOB vinculado). 0 si no hay solicitudes. */
  documentacionCaeEntregados?: number;
  /** Total de solicitudes activas (sin DELETED_ON). 0 si no hay solicitudes. */
  documentacionCaeTotal?: number;
}

/**
 * Categoría documental derivada de Oracle (campo `cod_categoria_doc`).
 * - `CERTIFICADO`: documentación de la empresa proveedora (TC2, póliza, etc.).
 * - `TRABAJADOR`: documentación asociada a un trabajador concreto.
 * - `VEHICULO`: documentación asociada a un vehículo.
 *
 * Llega desde core-api en cada documento del proveedor y en cada alerta. Es
 * opcional para mantener retrocompatibilidad mientras el backend Java se
 * despliega: si el campo no viene, la UI degrada elegantemente.
 */
export type CaeCategoriaDoc = 'CERTIFICADO' | 'TRABAJADOR' | 'VEHICULO';

export interface CaeDocumentoRead {
  id: number;
  proveedorId: number;
  tipoDocumentoId: number;
  tipoDocumento: string | null;
  estado: string;
  fechaEmision: string | null;
  fechaEntrega: string | null;
  fechaModificacion: string | null;
  vigencia: string | null;
  motivoRechazo: string | null;
  tieneBlob: boolean;
  obligatorio?: boolean;
  bloqueante?: boolean;
  estadoCae?: string;
  modoCaducidad?: 'MESES' | 'NO_CADUCA' | 'PRORROGABLE_MUTUA' | 'FECHA_FIJA' | 'SIN_CADUCIDAD' | null;
  fechaVencimiento?: string | null;
  /**
   * Categoría documental Oracle (`cod_categoria_doc`). Marcado opcional para
   * tolerar respuestas previas al despliegue del fix backend que añade el
   * campo en el contrato REST.
   */
  categoriaDoc?: CaeCategoriaDoc;
  idTrabajador?: number | null;
  trabajadorNombre?: string | null;
  idVehiculo?: number | null;
  vehiculoMatricula?: string | null;
}

export interface CaeAlertaRead {
  id: string;
  severidad: string;
  tipo: string;
  proveedorId: number;
  proveedorNombre: string | null;
  documentoId: number;
  documentoNombre: string | null;
  fechaReferencia: string | null;
  mensaje: string;
  /**
   * Categoría documental Oracle del documento al que se refiere la alerta.
   * Permite que la bandeja de alertas (ALR-UI-09 / ALR-UI-10) muestre el
   * chip de categoría y filtre por ella sin tener que cruzar con el detalle
   * del documento.
   */
  categoriaDoc?: CaeCategoriaDoc;
}

export interface CaeTipoDocumentoRead {
  id: number;
  nombre: string;
  descripcion: string | null;
  modoCaducidad: string;
  mesesVigencia: number | null;
  obligatorio: boolean;
  /**
   * Nombre de la categoría documental (Proveedor / Trabajador / Vehículo, según
   * el alta de ONT_PRV_CATEGORIA). HU-25b: el dialog de solicitud individual lo
   * usa para decidir si pide picker de trabajador, picker de vehículo o ninguno.
   * Opcional para no romper consumidores existentes mientras el backend Java
   * añade el campo en el contrato (ya emitido por findTiposDocumento via LEFT JOIN
   * con ONT_PRV_CATEGORIA).
   */
  nombreCategoria?: string | null;
}

export async function getProveedores(params: {
  page?: number;
  size?: number;
  q?: string;
  estado?: string;
  riesgo?: string;
} = {}): Promise<CaeProveedorRead[]> {
  const response = await http.get<CaeProveedorRead[]>('/bff/api/proveedores', { params });
  return response.data;
}

export async function getProveedor(id: string | number): Promise<CaeProveedorRead> {
  const response = await http.get<CaeProveedorRead>(`/bff/api/proveedores/${id}`);
  return response.data;
}

export async function getProveedorDocumentos(id: string | number): Promise<CaeDocumentoRead[]> {
  const response = await http.get<CaeDocumentoRead[]>(`/bff/api/proveedores/${id}/documentos`);
  return response.data;
}

export async function getAlertas(params: {
  severidad?: string;
  proveedorId?: string | number;
} = {}): Promise<CaeAlertaRead[]> {
  const response = await http.get<CaeAlertaRead[]>('/bff/api/alertas', { params });
  return response.data;
}

export async function getTiposDocumento(): Promise<CaeTipoDocumentoRead[]> {
  const response = await http.get<CaeTipoDocumentoRead[]>('/bff/api/maestros/tipos-documento');
  return response.data;
}

export async function asignarRiesgo(
  proveedorId: string | number,
  payload: {
    codigoRiesgo: string;
    nombreProveedor?: string | null;
    nif?: string | null;
    motivo?: string;
    justificacionOverride?: string;
    categoriaJustificacion?: string;
  },
): Promise<void> {
  await http.post(`/bff/api/proveedores/${proveedorId}/riesgo`, payload);
}

export async function asignarTecnicoPrl(
  proveedorId: string | number,
  payload: {
    tecnicoId: string;
    tecnicoNombre?: string;
    motivo?: string;
  },
): Promise<void> {
  await http.patch(`/bff/api/proveedores/${proveedorId}/tecnico-prl`, payload);
}

export async function validarDocumento(
  documentoId: string | number,
  payload: {
    proveedorId?: string | number;
    tipoDocumento?: string | null;
    vigencia?: string | null;
    observaciones?: string;
  },
): Promise<void> {
  await http.post(`/bff/api/documentos/${documentoId}/validar`, payload);
}

export async function rechazarDocumento(
  documentoId: string | number,
  payload: {
    proveedorId?: string | number;
    tipoDocumento?: string | null;
    motivo: string;
  },
): Promise<void> {
  await http.post(`/bff/api/documentos/${documentoId}/rechazar`, payload);
}

export interface CaeTecnicoPrlRead {
  id: string;
  nombre: string | null;
  email?: string | null;
  proveedoresAsignados?: number;
}

export async function getTecnicosPrl(): Promise<CaeTecnicoPrlRead[]> {
  const response = await http.get<CaeTecnicoPrlRead[]>('/bff/api/maestros/tecnicos-prl');
  return response.data;
}

export interface ImportarCsvResultado {
  total: number;
  insertados: number;
  duplicados: number;
  errores: number;
  lineasError: { linea: number; motivo: string }[];
}

export async function crearTecnicoPrl(email: string, nombre: string): Promise<CaeTecnicoPrlRead> {
  const res = await http.post<CaeTecnicoPrlRead>('/bff/api/maestros/tecnicos-prl', { email, nombre });
  return res.data;
}

export async function eliminarTecnicoPrl(email: string): Promise<void> {
  await http.delete(`/bff/api/maestros/tecnicos-prl/${encodeURIComponent(email)}`);
}

export async function importarTecnicosCsv(file: File): Promise<ImportarCsvResultado> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await http.post<ImportarCsvResultado>(
    '/bff/api/maestros/tecnicos-prl/import-csv',
    fd,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data;
}

export interface SyncResult {
  proveedoresSincronizados?: number;
  proveedoresNuevos?: number;
  proveedoresActualizados?: number;
  documentosSincronizados?: number;
  duracionMs?: number;
  traceId?: string;
}

export async function sincronizarOracle(): Promise<SyncResult> {
  const res = await http.post<SyncResult>('/bff/api/admin/sincronizar-oracle');
  return res.data;
}

export async function evaluarDesbloqueos(): Promise<{ cerrados: number }> {
  const res = await http.post<{ cerrados: number }>('/bff/api/admin/bloqueos/evaluar-desbloqueos');
  return res.data;
}

export async function desbloquearManual(
  proveedorId: string | number,
  payload: { justificacion: string; proveedorOracleId?: string | null },
): Promise<{ bloqueoId: number; cerrado: boolean }> {
  const res = await http.post<{ bloqueoId: number; cerrado: boolean }>(
    `/bff/api/proveedores/${proveedorId}/desbloquear-manual`,
    payload,
  );
  return res.data;
}

// ---------------------------------------------------------------------------
// Documentación técnica administrativa (vista /maestros/documentacion)
// ---------------------------------------------------------------------------

/** Una columna de una tabla del esquema Oracle CAE_OWN. */
export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  isPk: boolean;
  fkRef: string | null;
  defaultValue: string | null;
}

/** Un índice físico de una tabla CAE. */
export interface IndexInfo {
  name: string;
  columns: string[];
  unique: boolean;
}

/** Información agregada de una tabla del esquema CAE. */
export interface TableInfo {
  name: string;
  rowCount: number;
  columns: ColumnInfo[];
  indexes: IndexInfo[];
}

/**
 * Snapshot del esquema CAE en vivo.
 * `queriedAt` es el timestamp ISO-8601 de cuando se ejecutaron las queries.
 */
export interface SchemaInfo {
  tables: TableInfo[];
  queriedAt: string;
}

/**
 * Descarga el esquema actual del CAE (tablas tb_cae_*) directamente desde
 * `information_schema`/`pg_indexes`/`pg_stat_user_tables` vía core-api.
 *
 * Restringido a usuarios con rol cae-admin (BFF propaga roles, core-api valida).
 *
 * El interceptor http convierte snake_case → camelCase en respuestas; no
 * obstante, los nombres de columnas físicas dentro de cada `ColumnInfo.name`
 * sí se preservan tal cual los devuelve el servidor (camelizeKeys actúa
 * únicamente sobre claves de objeto, no sobre valores string).
 */
export async function getAdminSchema(): Promise<SchemaInfo> {
  const { data } = await http.get<SchemaInfo>('/bff/api/admin/schema');
  return data;
}

// ---------------------------------------------------------------------------
// Prórroga mutua de vigencia de documento (BR-17)
// ---------------------------------------------------------------------------

/** Datos requeridos para solicitar una prórroga mutua de vigencia. */
export interface ProrrogarDocumentoRequest {
  nuevaFecha: string;             // ISO yyyy-MM-dd
  motivo: string;                 // Justificación escrita del acuerdo mutuo (máx 500 chars)
  actorTipo: 'PRL' | 'PROVEEDOR'; // Quién solicita la prórroga
}

/** Respuesta del backend tras aplicar la prórroga. */
export interface ProrrogarDocumentoResponse {
  documentoId: number;
  nuevoEstado: 'PRORROGADO';
  nuevaFecha: string;
}

/**
 * Aplica una prórroga mutua de vigencia a un documento requerido.
 * BFF path: /bff/api/documentos/{id}/prorrogar
 * El RewritePath del Gateway lo traduce a /api/v1/documentos/{id}/prorrogar en core-api.
 */
export async function prorrogarDocumento(
  documentoId: number,
  request: ProrrogarDocumentoRequest,
): Promise<ProrrogarDocumentoResponse> {
  const { data } = await http.post<ProrrogarDocumentoResponse>(
    `/bff/api/documentos/${documentoId}/prorrogar`,
    request,
  );
  return data;
}

/**
 * Descarga un capítulo de la documentación técnica del Portal CAE.
 *
 * Capítulos válidos: `arquitectura`, `integraciones`, `reglas-negocio`,
 * `data-flow`, `diagramas`. La respuesta es markdown crudo (text/plain),
 * no JSON — por eso se tipa como `string` y no entra en el interceptor
 * de camelización (humps ignora strings).
 */
export async function getDocChapter(chapter: string): Promise<string> {
  const { data } = await http.get<string>(`/bff/api/admin/docs/${chapter}`, {
    // Forzar respuesta como texto plano (no JSON) para no perder formatting
    responseType: 'text',
    transformResponse: [(raw: string) => raw],
  });
  return data;
}

// ---------------------------------------------------------------------------
// Estado del sistema (vista /maestros/estado)
// ---------------------------------------------------------------------------

/**
 * Estado de una dependencia externa de un servicio (BD, broker, upstream HTTP).
 * `status` es un string libre del backend Spring Boot Actuator (UP/DOWN/DEGRADED/
 * UNKNOWN); se mantiene como union para tipado estricto en la UI.
 */
export interface SystemDependency {
  name: string;
  status: 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';
  detail?: string;
}

/**
 * Estado consolidado de un microservicio del Portal CAE: identidad
 * (name/version/sha/env), salud agregada (status), feature flags y
 * dependencias externas.
 */
export interface ServiceStatus {
  name: string;
  status: 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';
  version?: string;
  sha?: string;
  env?: string;
  /**
   * URL base del actuator del servicio probado. Permite a DevOps confirmar
   * en la UI qué endpoint se está consultando para diagnosticar problemas
   * de service discovery / conectividad en Kubernetes sin recurrir a logs.
   */
  actuatorUrl?: string;
  /**
   * Diccionario de feature flags. Los valores pueden ser booleanos (toggles
   * convencionales) o strings (p. ej. auth-mode = "simulated"|"jwt").
   *
   * Nota: el interceptor http camelizeKeys de humps transforma claves con
   * guiones (`in-app-notifications` → `inAppNotifications`). El componente
   * de UI itera Object.entries sin asumir nombres concretos, así que la
   * camelización no rompe la presentación.
   */
  featureFlags?: Record<string, boolean | string>;
  dependencies?: SystemDependency[];
}

/** Respuesta del endpoint agregado /bff/api/admin/system-status. */
export interface SystemStatusResponse {
  checkedAt: string; // ISO-8601
  services: ServiceStatus[];
}

/**
 * Recupera el estado consolidado del Portal CAE para la pantalla
 * "Estado del sistema". El backend agrega health + info + feature flags
 * en una sola respuesta para evitar fan-out de llamadas desde la SPA.
 */
export async function getSystemStatus(): Promise<SystemStatusResponse> {
  const { data } = await http.get<SystemStatusResponse>('/bff/api/admin/system-status');
  return data;
}

// ---------------------------------------------------------------------------
// Ring buffer de logs JDBC (vista /maestros/logs-db)
// ---------------------------------------------------------------------------

/**
 * Identifica de qué microservicio del Portal CAE proviene una entrada del
 * ring buffer JDBC. La UI hace fan-out a los 3 servicios instrumentados y
 * fusiona los resultados en una sola tabla, etiquetando cada fila con su
 * origen para que el operador pueda distinguir CAE_OWN (core-api) de
 * PORTAL_READ/PORTAL_WRITE (oracle-integration-api) y de las escrituras
 * async (alerts-worker, también CAE_OWN).
 */
export type DbLogServiceKey = 'core' | 'oracle' | 'alerts';

/**
 * Una interacción JDBC capturada por el interceptor `datasource-proxy` en
 * los servicios instrumentados (CAE_OWN, PORTAL_READ, PORTAL_WRITE). Son
 * datos volátiles — viven en un ring buffer en memoria del core-api y se
 * pierden al reiniciar el proceso. La operación, el esquema y el método
 * llaman a explotación rápida de comportamiento de BD sin pasar por logs
 * en disco ni Application Insights.
 *
 * Campo interno `_service`: lo inyecta el frontend tras el fan-out a los 3
 * servicios para poder mezclar entradas en una sola tabla manteniendo la
 * trazabilidad de origen. NO viene del API y se tipa como opcional para
 * tolerar respuestas que no lo lleven (p. ej. callers antiguos).
 */
export interface DbLogEntry {
  timestamp: string;
  level: string;
  schema: string;
  table: string;
  operation: string;
  sqlHash: string;
  durationMs: number;
  rowsAffected: number;
  params: string;
  resultSummary: string;
  isError: boolean;
  errorMessage: string | null;
  traceId: string | null;
  userId: string | null;
  callerMethod: string;
  _service?: DbLogServiceKey;
}

/** Página paginada de entradas del ring buffer. */
export interface DbLogPage {
  items: DbLogEntry[];
  offset: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

/**
 * Métricas agregadas del ring buffer: nivel actual, capacidad, contadores
 * acumulativos. Se usan en la cabecera de la pantalla AdminLogsPage.
 */
export interface DbLogStats {
  level: string;
  ringEnabled: boolean;
  capacity: number;
  currentSize: number;
  totalAdded: number;
  totalDropped: number;
  totalErrors: number;
  createdAt: string;
}

/**
 * Resuelve el path BFF base del ring buffer según el microservicio de
 * destino. Centralizar la resolución evita duplicar el switch en las 3
 * funciones (getDbLogs, getDbLogStats, clearDbLogs) y garantiza que un
 * cambio de prefijo solo se toque en un sitio.
 *
 * - `core`   → core-api (CAE_OWN, lecturas/escrituras síncronas)
 * - `oracle` → oracle-integration-api (PORTAL_READ / PORTAL_WRITE, JDBC Oracle)
 * - `alerts` → alerts-worker (CAE_OWN, escrituras async desde scheduler)
 */
function dbLogsBasePath(service: DbLogServiceKey): string {
  switch (service) {
    case 'oracle':
      return '/bff/api/oracle/v1/admin/logs/db';
    case 'alerts':
      return '/bff/api/alerts/logs/db';
    case 'core':
    default:
      return '/bff/api/admin/logs/db';
  }
}

/**
 * Recupera entradas del ring buffer con filtros opcionales. Solo accesible
 * con rol cae-admin (BFF propaga roles, los servicios downstream validan).
 *
 * Los parámetros `undefined` no se serializan — eso permite a la UI tratar
 * los selects en estado "todas las opciones" sin enviar la query.
 *
 * El parámetro `service` (default `'core'`) elige a qué ring buffer apuntar.
 * Tener default mantiene compatibilidad con callers existentes y permite a
 * la AdminLogsPage hacer fan-out a los 3 servicios pasando explícitamente.
 */
export async function getDbLogs(params: {
  limit?: number;
  offset?: number;
  schema?: string;
  operation?: string;
  isError?: boolean;
  traceId?: string;
  service?: DbLogServiceKey;
}): Promise<DbLogPage> {
  const query = new URLSearchParams();
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.offset !== undefined) query.set('offset', String(params.offset));
  if (params.schema) query.set('schema', params.schema);
  if (params.operation) query.set('operation', params.operation);
  if (params.isError !== undefined) query.set('onlyErrors', String(params.isError));
  if (params.traceId) query.set('traceId', params.traceId);
  const base = dbLogsBasePath(params.service ?? 'core');
  const { data } = await http.get<DbLogPage>(`${base}?${query.toString()}`);
  return data;
}

/**
 * Estadísticas agregadas del ring buffer (cabecera de la pantalla).
 * `service` con default `'core'` mantiene compatibilidad con callers
 * previos al fan-out de la AdminLogsPage.
 */
export async function getDbLogStats(service: DbLogServiceKey = 'core'): Promise<DbLogStats> {
  const { data } = await http.get<DbLogStats>(`${dbLogsBasePath(service)}/stats`);
  return data;
}

/**
 * Vacía el ring buffer en memoria del servicio indicado. Operación
 * administrativa: no afecta a los logs persistidos en Application
 * Insights / archivo. Solo limpia el buffer en memoria del nodo que
 * atienda la petición. Default `'core'` por compatibilidad.
 */
export async function clearDbLogs(service: DbLogServiceKey = 'core'): Promise<void> {
  await http.delete(dbLogsBasePath(service));
}

// ---------------------------------------------------------------------------
// Subida de documentos del proveedor (DOC-UI / B1-02B)
// ---------------------------------------------------------------------------

/**
 * Resultado devuelto por el BFF tras una subida correcta. La cadena
 * frontend → BFF → document-api → core-api → oracle-integration-api ya
 * persiste el BLOB en Oracle ADB (campo BLOB + metadatos). El frontend
 * solo necesita confirmar éxito y disparar invalidaciones de TanStack
 * Query; el `caeBloblId` se devuelve por trazabilidad pero no se usa en
 * UI de momento.
 */
export interface UploadDocumentoResult {
  caeBloblId: string | null;
  clientRef: string;
  tipoCodigo: string;
  codigoProveedor: string;
  tamano: number;
  mimeType: string;
}

/**
 * Sube un documento (PDF/JPG/PNG) asociado a un proveedor y un tipo de
 * documento. Envía multipart/form-data al BFF, que reenvía a document-api.
 *
 * No fijar manualmente `Content-Type`: el navegador lo añade con el
 * boundary correcto cuando el body es un `FormData`. Forzarlo a
 * `multipart/form-data` sin boundary rompe el parsing en el servidor.
 *
 * Se usa `fetch` en lugar del cliente `http` (axios + camelizeKeys)
 * porque la respuesta del BFF ya viene con las claves snake_case que
 * espera el contrato (`cae_blobl_id`, `client_ref`, ...). Para no
 * arrastrar la transformación de claves hacia un payload binario y
 * evitar reescribir la firma del interceptor, mantenemos esta llamada
 * fuera del cliente axios.
 */
export async function uploadDocumento(
  file: File,
  tipoCodigo: string,
  codigoProveedor: string,
): Promise<UploadDocumentoResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('tipoCodigo', tipoCodigo);
  formData.append('codigoProveedor', codigoProveedor);

  const res = await fetch('/bff/api/documentos/upload', {
    method: 'POST',
    body: formData,
    // No poner Content-Type — el navegador lo añade con boundary automáticamente
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Error al subir el documento: ${res.status}`);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// Ciclo de vida CAE — HU-24, HU-25, HU-26, HU-27, HU-28, HU-29
// ---------------------------------------------------------------------------

// HU-28: catálogo tipos trabajador
export interface CaeTipoTrabajadorRead {
  id: number;
  nombre: string;
}

// HU-27: trabajador (lectura)
export interface CaeTrabajadorRead {
  id: number;
  idProveedor: number;
  dni: string;
  nombre: string;
  primerApellido: string | null;
  segundoApellido: string | null;
  idTipoTrabajador: number | null;
  tipoTrabajadorNombre: string | null;
}

// HU-24: activar CAE
export interface ActivarCaeRequest {
  codNivelRiesgo: 'A' | 'B' | 'C' | 'D';
}
export interface ActivarCaeResponse {
  proveedorId: string | number;
  aplicaCae: 'Y';
  situacionCae: 'PENDIENTE';
  codNivelRiesgo: string;
}

// HU-29: desactivar CAE
export interface DesactivarCaeRequest {
  motivo?: string | null;
}
export interface DesactivarCaeResponse {
  proveedorId: string | number;
  aplicaCae: 'N';
}

// HU-25: solicitar documentación (sin body)
export interface SolicitarDocumentacionResponse {
  proveedorId: number;
  creadas: number;
  omitidas: number;
}

// HU-26: documentación solicitada
export type EstadoDocumentacionSolicitada =
  | 'PENDIENTE'
  | 'EN_REVISION'
  | 'VALIDADO'
  | 'RECHAZADO';

export interface CaeDocumentacionSolicitadaRead {
  id: number;
  codProveedor: number;
  codTipoDocumento: number;
  tipoDocumentoNombre: string;
  categoriaNombre: string;
  codDocumento: number | null;
  idTrabajador: number | null;
  trabajadorNombre: string | null;
  idVehiculo: number | null;
  vehiculoMatricula: string | null;
  createdOn: string | null;
  createdBy: string | null;
  updatedOn: string | null;
  estadoDerivado: EstadoDocumentacionSolicitada;
}

// HU-24
export async function activarCae(
  proveedorId: string | number,
  payload: ActivarCaeRequest,
): Promise<ActivarCaeResponse> {
  const { data } = await http.patch<ActivarCaeResponse>(
    `/bff/api/proveedores/${proveedorId}/cae/activar`,
    payload,
  );
  return data;
}

// HU-29
export async function desactivarCae(
  proveedorId: string | number,
  payload: DesactivarCaeRequest = {},
): Promise<DesactivarCaeResponse> {
  const { data } = await http.patch<DesactivarCaeResponse>(
    `/bff/api/proveedores/${proveedorId}/cae/desactivar`,
    payload,
  );
  return data;
}

// HU-28
export async function getTiposTrabajador(): Promise<CaeTipoTrabajadorRead[]> {
  const { data } = await http.get<CaeTipoTrabajadorRead[]>(
    '/bff/api/maestros/tipos-trabajador',
  );
  return data;
}

// HU-27
export async function getTrabajadores(
  proveedorId: string | number,
): Promise<CaeTrabajadorRead[]> {
  const { data } = await http.get<CaeTrabajadorRead[]>(
    `/bff/api/proveedores/${proveedorId}/trabajadores`,
  );
  return data;
}

// HU-25 (sin body — el backend lee nivel riesgo desde Oracle directamente)
export async function solicitarDocumentacionCae(
  proveedorId: string | number,
): Promise<SolicitarDocumentacionResponse> {
  const { data } = await http.post<SolicitarDocumentacionResponse>(
    `/bff/api/proveedores/${proveedorId}/documentacion-solicitada/solicitar`,
  );
  return data;
}

// HU-26
export async function getDocumentacionSolicitada(
  proveedorId: string | number,
  params: { page?: number; size?: number } = {},
): Promise<CaeDocumentacionSolicitadaRead[]> {
  const { data } = await http.get<CaeDocumentacionSolicitadaRead[]>(
    `/bff/api/proveedores/${proveedorId}/documentacion-solicitada`,
    { params },
  );
  return data;
}

// ---------------------------------------------------------------------------
// HU-25b: vehículos del proveedor + solicitud individual de documento
// ---------------------------------------------------------------------------

/**
 * Vehículo activo de un proveedor — usado por el picker del dialog de
 * solicitud individual cuando la categoría del tipo es Vehículo.
 */
export interface CaeVehiculoRead {
  id: number;
  matricula: string | null;
  modelo?: string | null;
  idMarca?: number | null;
  marcaNombre?: string | null;
}

/**
 * Lista los vehículos activos de un proveedor (HU-25b). Sólo `id` y
 * `matricula`; no es el detalle completo del vehículo, sólo lo necesario
 * para poblar un Select.
 */
export async function getVehiculos(
  proveedorId: string | number,
): Promise<CaeVehiculoRead[]> {
  const { data } = await http.get<CaeVehiculoRead[]>(
    `/bff/api/proveedores/${proveedorId}/vehiculos`,
  );
  return data;
}

/**
 * Petición de solicitud individual de documentación CAE (HU-25b).
 *
 * - Proveedor   → idTrabajador y idVehiculo ambos null/undefined.
 * - Trabajador  → idTrabajador NOT NULL, idVehiculo null/undefined.
 * - Vehículo    → idTrabajador null/undefined, idVehiculo NOT NULL.
 */
export interface SolicitarTipoDocumentoPayload {
  codTipoDocumento: number;
  idTrabajador?: number | null;
  idVehiculo?: number | null;
}

/**
 * Solicita un único tipo de documento para un proveedor (HU-25b).
 * Modo alternativo al paquete completo (solicitarDocumentacionCae).
 *
 * Idempotente: si ya existe una solicitud pendiente para la misma combinación
 * (proveedor, tipo, trabajador, vehículo), devuelve creadas=0, omitidas=1.
 */
export async function solicitarDocumentoIndividualCae(
  proveedorId: string | number,
  payload: SolicitarTipoDocumentoPayload,
): Promise<{ creadas: number; omitidas: number; razonOmision?: string | null }> {
  const { data } = await http.post<{
    creadas: number;
    omitidas: number;
    razonOmision?: string | null;
  }>(
    `/bff/api/proveedores/${proveedorId}/documentacion-solicitada/solicitar-tipo`,
    payload,
  );
  return data;
}

// ---------------------------------------------------------------------------
// §15 Admin Scheduler de alertas (vista /maestros/alertas-scheduler)
// ---------------------------------------------------------------------------

/**
 * Una ejecución del scheduler de alertas (T1/T2). Cada disparo — cron o
 * manual — genera una fila en CAE_ALERTAS_RUN. El frontend la utiliza para
 * pintar el historial de ciclos y el resumen del último run.
 *
 * Las fechas vienen en formato local "YYYY-MM-DDTHH:MM:SS" (sin offset Z)
 * porque el backend ya las normaliza a hora Europe/Madrid antes de
 * serializar. No reparsear como UTC: causaría desfase de zona.
 */
export interface AlertRunDto {
  codRun: number;
  codJob: string;
  traceId: string;
  codTrigger: 'CRON' | 'MANUAL';
  triggerUser: string | null;
  fecInicio: string;
  fecFin: string | null;
  duracionMs: number | null;
  codEstado: 'RUNNING' | 'OK' | 'ERROR';
  numAlertasT1T2: number | null;
  numEmailsSent: number | null;
  numEmailsFailed: number | null;
  numEmailsSuppressed: number | null;
  desError: string | null;
}

/**
 * Línea del log de emails (CAE_ALERTAS_EMAIL_LOG). Una por intento de envío
 * NOVA/Mulesoft. Estado `FAILED` no implica que la run global haya fallado:
 * un ciclo puede tener N envíos OK y M FAILED y aun así estar `OK`.
 */
export interface AlertEmailLogDto {
  codEmailLog: number;
  traceId: string | null;
  codTipo: string;
  desTo: string | null;
  desCc: string | null;
  desSubject: string | null;
  codEstado: 'OK' | 'FAILED';
  numHttpStatus: number | null;
  desError: string | null;
  fecEnvio: string;
}

/**
 * Detalle de una ejecución concreta: la cabecera (run) más todos los emails
 * asociados. Se consulta on-demand cuando el operador expande una fila del
 * historial.
 */
export interface AlertRunDetailDto {
  run: AlertRunDto;
  emails: AlertEmailLogDto[];
}

/**
 * Estado consolidado del scheduler: última ejecución, feature flags
 * relevantes y filas activas de ShedLock (para diagnosticar bloqueos
 * colgados tras un crash del worker).
 */
export interface AlertsStatusDto {
  lastRun: AlertRunDto | null;
  schedulerEnabled: boolean;
  novaEnabled: boolean;
  inAppNotificationsEnabled: boolean;
  shedlockRows: Array<{
    name: string;
    lockedAt: string;
    lockUntil: string;
    lockedBy: string;
  }>;
}

/** Resumen devuelto por POST /bff/api/admin/alerts/recalcular. */
export interface AlertsRecalcularResponse {
  status: string;
  codRun: number;
  traceId: string;
  elapsedMs: number;
  triggeredBy?: string;
  triggeredAt?: string;
}

/**
 * Estado actual del scheduler. Polling cada 30 s desde la UI para reflejar
 * cambios de last-run cuando otro admin lanza una ejecución manual.
 */
export async function getAlertsStatus(): Promise<AlertsStatusDto> {
  const { data } = await http.get<AlertsStatusDto>('/bff/api/admin/alerts/status');
  return data;
}

/**
 * Historial reciente de ejecuciones del scheduler, en orden cronológico
 * inverso. `limit` se acota en el backend pero exponemos default 50 para
 * que la tabla quepa sin scroll en pantallas estándar.
 */
export async function getAlertsRuns(limit = 50): Promise<AlertRunDto[]> {
  const { data } = await http.get<AlertRunDto[]>(
    `/bff/api/admin/alerts/runs?limit=${limit}`,
  );
  return data;
}

/**
 * Detalle (cabecera + emails) de una ejecución concreta. El componente
 * carga este endpoint sólo cuando el operador expande una fila, evitando
 * arrastrar el log completo en el listado principal.
 */
export async function getAlertsRunDetail(codRun: number): Promise<AlertRunDetailDto> {
  const { data } = await http.get<AlertRunDetailDto>(
    `/bff/api/admin/alerts/runs/${codRun}`,
  );
  return data;
}

/**
 * Lanza una ejecución manual del scheduler de alertas. Útil cuando un admin
 * necesita forzar el ciclo tras corregir datos en Oracle sin esperar al
 * próximo cron. El BFF propaga `X-CAE-Roles` y el endpoint exige cae-admin.
 */
export async function triggerAlertsRecalcular(): Promise<AlertsRecalcularResponse> {
  const { data } = await http.post<AlertsRecalcularResponse>(
    '/bff/api/admin/alerts/recalcular',
  );
  return data;
}

// ---------------------------------------------------------------------------
// ADMIN-04: Configuración de tipos de documento requerido por nivel de riesgo
// TB_PRV_TIPO_DOCUMENTO_REQUERIDO_CAE — solo accesible con rol cae-admin
// ---------------------------------------------------------------------------

/**
 * Fila de la tabla TB_PRV_TIPO_DOCUMENTO_REQUERIDO_CAE.
 * Cada entrada expresa que un tipo de documento es requerido para un nivel
 * de riesgo concreto. La matriz de la UI se construye a partir de todas las
 * filas: si existe la combinación (codTipoDocumento, codNivelRiesgoCae), el
 * checkbox correspondiente aparece marcado.
 */
export interface TipoDocumentoRequeridoItem {
  id: number;
  codTipoDocumento: number;
  codNivelRiesgoCae: number;
}

/**
 * Recupera todas las combinaciones tipo-documento × nivel-riesgo configuradas.
 * GET /bff/api/admin/tipos-documento-requerido
 * Requiere rol cae-admin (BFF propaga X-CAE-Roles; core-api valida).
 */
export async function getTiposDocumentoRequerido(): Promise<TipoDocumentoRequeridoItem[]> {
  const { data } = await http.get<TipoDocumentoRequeridoItem[]>(
    '/bff/api/admin/tipos-documento-requerido',
  );
  return data;
}

/**
 * Crea una combinación tipo-documento × nivel-riesgo (marca el checkbox).
 * POST /bff/api/admin/tipos-documento-requerido
 * Body: { codTipoDocumento, codNivelRiesgoCae }
 * Requiere rol cae-admin.
 */
export async function crearTipoDocumentoRequerido(
  codTipoDocumento: number,
  codNivelRiesgoCae: number,
): Promise<void> {
  await http.post('/bff/api/admin/tipos-documento-requerido', {
    codTipoDocumento,
    codNivelRiesgoCae,
  });
}

/**
 * Elimina una combinación tipo-documento × nivel-riesgo (desmarca el checkbox).
 * DELETE /bff/api/admin/tipos-documento-requerido/{codTipoDocumento}/nivel/{codNivelRiesgo}
 * Requiere rol cae-admin.
 */
export async function eliminarTipoDocumentoRequerido(
  codTipoDocumento: number,
  codNivelRiesgo: number,
): Promise<void> {
  await http.delete(
    `/bff/api/admin/tipos-documento-requerido/${codTipoDocumento}/nivel/${codNivelRiesgo}`,
  );
}
