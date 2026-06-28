/**
 * mockClient — cliente HTTP simulado para la maqueta visual (VITE_MOCK_MODE).
 *
 * Expone la misma superficie que el cliente axios real (`get/post/patch/put/
 * delete`) devolviendo `AxiosResponse` para que los servicios de módulo no
 * necesiten saber si están en mock o en producción.
 *
 * Reglas clave:
 * - Datos en camelCase: el interceptor humps.camelizeKeys del cliente real
 *   convierte snake_case→camelCase; aquí ya entregamos camelCase, así que el
 *   contrato visto por la UI es idéntico.
 * - Errores como ProblemDetail (RFC 7807) con `type` bajo el dominio
 *   https://cae.ontime.es/errors/, replicando el contrato del backend.
 * - Estado mutable en memoria: POST/PATCH mutan una copia de db.json para que
 *   las acciones (subir, aprobar, rechazar, cambiar riesgo) sean observables
 *   durante la sesión. Se reinicia al recargar la página.
 */
import type { AxiosResponse } from 'axios';
import db from './db.json';

type MockDb = typeof db;

/** Simula latencia de red para que los estados de carga de la UI sean visibles. */
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Envuelve un payload en la forma mínima de AxiosResponse que consume la UI. */
function mockResponse<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    // El config completo de axios no es relevante para la maqueta.
    config: {} as AxiosResponse['config'],
  };
}

/**
 * Construye un error con forma de AxiosError + ProblemDetail para que
 * `formatApiError` y los manejadores `onError` de TanStack Query lo traten
 * igual que un fallo real del backend.
 */
function problemDetail(status: number, code: string, detail: string) {
  return Object.assign(new Error(detail), {
    response: {
      status,
      data: {
        type: `https://cae.ontime.es/errors/${code}`,
        title: detail,
        status,
        detail,
        errorCode: code,
      },
    },
    isAxiosError: true,
  });
}

// Estado mutable en memoria (simula mutaciones POST/PATCH). structuredClone
// está disponible en el target ES2022 + DOM lib del proyecto.
const state = structuredClone(db) as MockDb;

/** Versiones históricas para HistorialVersionesPage. Indexado por documentoId. */
interface VersionHistoryEntry {
  id: number;
  documentoId: number;
  version: number;
  estado: string;
  fechaEntrega: string;
  actor: string;
  motivoRechazo: string | null;
}

const versionesHistory: Record<number, VersionHistoryEntry[]> = {
  1: [
    { id: 100, documentoId: 1, version: 1, estado: 'CARGADO', fechaEntrega: '2025-01-10', actor: 'María López', motivoRechazo: null },
    { id: 1, documentoId: 1, version: 2, estado: 'APROBADO', fechaEntrega: '2025-01-12', actor: 'Carlos Ruiz', motivoRechazo: null },
  ],
  5: [
    { id: 500, documentoId: 5, version: 1, estado: 'CARGADO', fechaEntrega: '2025-03-05', actor: 'María López', motivoRechazo: null },
    { id: 5, documentoId: 5, version: 2, estado: 'RECHAZADO', fechaEntrega: '2025-03-08', actor: 'Carlos Ruiz', motivoRechazo: 'La póliza no cubre los trabajos contratados. Importe insuficiente.' },
  ],
  8: [
    { id: 800, documentoId: 8, version: 1, estado: 'APROBADO', fechaEntrega: '2023-01-05', actor: 'Carlos Ruiz', motivoRechazo: null },
    { id: 8, documentoId: 8, version: 2, estado: 'ELIMINADO', fechaEntrega: '2025-12-01', actor: 'Carlos Ruiz', motivoRechazo: null },
  ],
};

// Documentos creados durante la sesión arrancan en 100 para no colisionar con
// los ids del seed (1..12).
let nextDocId = 100;

type Documento = MockDb['documentos'][number];

/** Resuelve una petición simulada contra el estado en memoria. */
function route(method: string, url: string, body?: unknown): unknown {
  const u = url.replace(/\?.*$/, '');
  const parts = u.replace(/^\/bff\/api\//, '').split('/');

  // GET /bff/api/dashboard/summary
  if (method === 'GET' && parts[0] === 'dashboard' && parts[1] === 'summary') {
    const activos = state.proveedores.filter((p) => p.estadoPortal === 'Activo');
    const cumpleCount = activos.filter((p) => p.situacionCae === 'CUMPLE').length;
    const cumplimientoGlobal =
      activos.length > 0 ? Math.round((cumpleCount / activos.length) * 100) : 0;

    const alertasCaducado = state.alertas.filter(
      (a) => a.tipo === 'DOCUMENTO_CADUCADO',
    ).length;
    const alertasAusente = state.alertas.filter(
      (a) => a.tipo === 'DOCUMENTO_PENDIENTE',
    ).length;
    const alertasPorVencer = state.alertas.filter(
      (a) => a.tipo === 'DOCUMENTO_POR_CADUCAR',
    ).length;

    const riesgo: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, sinRiesgo: 0 };
    for (const p of state.proveedores) {
      const k = p.nivelRiesgo;
      if (k === 'A' || k === 'B' || k === 'C' || k === 'D') riesgo[k]++;
      else riesgo['sinRiesgo']++;
    }

    const colaValidacion = state.proveedores.filter((p) => p.documentosPendientes > 0);

    return {
      totalProveedores: activos.length,
      proveedoresConBloqueo: state.proveedores.filter((p) => p.bloqueoFacturacion).length,
      documentosPendientes: state.documentos.filter((d) => d.estado === 'CARGADO').length,
      documentosCaducados: state.documentos.filter((d) => d.estado === 'VENCIDO').length,
      cumplimientoGlobal,
      alertasCaducado,
      alertasAusente,
      alertasPorVencer,
      alertasTotal: state.alertas.length,
      proveedoresPorRiesgo: riesgo,
      colaValidacion,
    };
  }

  // GET /bff/api/proveedores
  if (method === 'GET' && parts[0] === 'proveedores' && parts.length === 1) {
    return state.proveedores;
  }

  // GET /bff/api/proveedores/:id
  if (method === 'GET' && parts[0] === 'proveedores' && parts.length === 2) {
    const p = state.proveedores.find((p) => String(p.id) === parts[1]);
    if (!p) throw problemDetail(404, 'NOT_FOUND', 'Proveedor no encontrado');
    return p;
  }

  // GET /bff/api/proveedores/:id/documentos
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'documentos') {
    return state.documentos.filter(
      (d) => String(d.proveedorId) === parts[1] && d.estado !== 'ELIMINADO',
    );
  }

  // GET /bff/api/proveedores/:id/trabajadores
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'trabajadores') {
    return state.trabajadores.filter((t) => String(t.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/vehiculos
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'vehiculos') {
    return state.vehiculos.filter((v) => String(v.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/trabajadores-autonomos
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'trabajadores-autonomos') {
    return state.trabajadoresAutonomos.filter((t) => String(t.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/centros-trabajo
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'centros-trabajo') {
    return state.centrosTrabajo.filter((c) => String(c.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/eventos-coordinacion
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'eventos-coordinacion') {
    return state.eventosCoordinacion.filter((e) => String(e.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/contratos
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'contratos') {
    return state.contratos.filter((c) => String(c.proveedorId) === parts[1]);
  }

  // GET /bff/api/proveedores/:id/cumplimiento (endpoint mock derivado)
  if (method === 'GET' && parts[0] === 'proveedores' && parts[2] === 'cumplimiento') {
    const p = state.proveedores.find((p) => String(p.id) === parts[1]);
    if (!p) throw problemDetail(404, 'NOT_FOUND', 'Proveedor no encontrado');
    const docs = state.documentos.filter((d) => String(d.proveedorId) === parts[1]);
    // Documentos obligatorios sin equivalente APROBADO se consideran faltantes.
    const documentosFaltantes = state.tiposDocumento
      .filter((td) => td.obligatorio)
      .filter(
        (td) => !docs.some((d) => d.tipoDocumentoId === td.id && d.estado === 'APROBADO'),
      );
    return {
      proveedor: p,
      cumple: p.situacionCae === 'CUMPLE',
      semaforo: p.situacionCae === 'CUMPLE' ? 'VERDE' : 'ROJO',
      documentosFaltantes,
      resumen: p.cumplimiento,
    };
  }

  // GET /bff/api/alertas
  if (method === 'GET' && parts[0] === 'alertas' && parts.length === 1) {
    return state.alertas;
  }

  // GET /bff/api/alertas/:id
  if (method === 'GET' && parts[0] === 'alertas' && parts.length === 2) {
    const a = state.alertas.find((a) => String(a.id) === parts[1]);
    if (!a) throw problemDetail(404, 'NOT_FOUND', 'Alerta no encontrada');
    return a;
  }

  // GET /bff/api/documentos/:id
  if (method === 'GET' && parts[0] === 'documentos' && parts.length === 2) {
    const d = state.documentos.find((d) => String(d.id) === parts[1]);
    if (!d) throw problemDetail(404, 'NOT_FOUND', 'Documento no encontrado');
    return d;
  }

  // GET /bff/api/documentos/:id/versiones
  if (method === 'GET' && parts[0] === 'documentos' && parts[2] === 'versiones') {
    return versionesHistory[Number(parts[1])] ?? [];
  }

  // GET /bff/api/maestros/tipos-documento
  if (method === 'GET' && parts[0] === 'maestros' && parts[1] === 'tipos-documento') {
    return state.tiposDocumento;
  }

  // GET /bff/api/maestros/tecnicos-prl
  if (method === 'GET' && parts[0] === 'maestros' && parts[1] === 'tecnicos-prl') {
    return state.usuarios.map((u) => ({ id: u.id, nombre: u.nombre, email: u.email }));
  }

  // GET /bff/api/maestros/tipos-trabajador
  if (method === 'GET' && parts[0] === 'maestros' && parts[1] === 'tipos-trabajador') {
    return [
      { id: 1, nombre: 'Empleado' },
      { id: 2, nombre: 'Autónomo' },
      { id: 3, nombre: 'Subcontratado' },
    ];
  }

  // GET /bff/api/admin/matriz-normativa
  if (method === 'GET' && parts[0] === 'admin' && parts[1] === 'matriz-normativa') {
    return state.matrizNormativa;
  }

  // POST /bff/api/documentos (subida)
  if (method === 'POST' && parts[0] === 'documentos' && parts.length === 1) {
    const payload = (body ?? {}) as Record<string, unknown>;
    // Conflicto: ya existe un documento idéntico CARGADO para el mismo
    // proveedor/tipo y el usuario no ha confirmado la duplicación.
    const isDup = state.documentos.some(
      (d) =>
        String(d.proveedorId) === String(payload.proveedorId) &&
        String(d.tipoDocumentoId) === String(payload.tipoDocumentoId) &&
        d.estado === 'CARGADO',
    );
    if (isDup && !payload.confirmarDuplicado) {
      throw problemDetail(
        409,
        'DOCUMENTO_DUPLICADO',
        'Ya existe un documento idéntico para este proveedor/sujeto',
      );
    }
    const hoy = new Date().toISOString().split('T')[0];
    const vigencia = (payload.vigencia as string | undefined) ?? null;
    const newDoc = {
      id: nextDocId++,
      proveedorId: Number(payload.proveedorId),
      tipoDocumentoId: Number(payload.tipoDocumentoId),
      tipoDocumento:
        state.tiposDocumento.find((t) => t.id === Number(payload.tipoDocumentoId))?.nombre ??
        null,
      estado: 'CARGADO',
      fechaEmision: vigencia,
      fechaEntrega: hoy,
      fechaModificacion: hoy,
      vigencia,
      fechaVencimiento: vigencia,
      motivoRechazo: null,
      tieneBlob: true,
      obligatorio: true,
      bloqueante: false,
      categoriaDoc: 'CERTIFICADO',
      modoCaducidad: 'MESES',
    } as unknown as Documento;
    state.documentos.push(newDoc);
    return newDoc;
  }

  // PATCH /bff/api/documentos/:id (aprobar/rechazar)
  if (method === 'PATCH' && parts[0] === 'documentos' && parts.length === 2) {
    const payload = (body ?? {}) as { accion?: string; motivo?: string };
    const idx = state.documentos.findIndex((d) => String(d.id) === parts[1]);
    if (idx === -1) throw problemDetail(404, 'NOT_FOUND', 'Documento no encontrado');
    const doc = state.documentos[idx];
    if (doc.estado === 'OCR_PENDIENTE') {
      throw problemDetail(
        422,
        'OCR_PENDING',
        'El documento está pendiente de validación OCR',
      );
    }
    if (payload.accion === 'rechazar' && !payload.motivo?.trim()) {
      throw problemDetail(400, 'VALIDATION_ERROR', 'El motivo de rechazo es obligatorio');
    }
    const updated = {
      ...doc,
      estado: payload.accion === 'aprobar' ? 'APROBADO' : 'RECHAZADO',
      motivoRechazo: payload.accion === 'rechazar' ? payload.motivo ?? null : null,
      fechaModificacion: new Date().toISOString().split('T')[0],
    } as Documento;
    state.documentos[idx] = updated;
    return updated;
  }

  // POST /bff/api/proveedores/:id/riesgo
  if (method === 'POST' && parts[0] === 'proveedores' && parts[2] === 'riesgo') {
    const payload = (body ?? {}) as { codigoRiesgo?: string; motivo?: string };
    const idx = state.proveedores.findIndex((p) => String(p.id) === parts[1]);
    if (idx === -1) throw problemDetail(404, 'NOT_FOUND', 'Proveedor no encontrado');
    if (state.proveedores[idx].nivelRiesgo === payload.codigoRiesgo) {
      throw problemDetail(
        409,
        'SAME_LEVEL',
        'El nivel de riesgo seleccionado es igual al actual',
      );
    }
    const nivel = state.nivelesRiesgo.find((n) => n.codigo === payload.codigoRiesgo);
    state.proveedores[idx] = {
      ...state.proveedores[idx],
      nivelRiesgo: payload.codigoRiesgo ?? state.proveedores[idx].nivelRiesgo,
      // nivelRiesgoDescripcion puede ser null si el código no existe en el
      // catálogo; el seed lo infiere como string, así que casteamos la fila.
      nivelRiesgoDescripcion: nivel?.nombre ?? '',
    };
    return state.proveedores[idx];
  }

  // Auth user-info — en mock no se llama (MockAuthProvider lo evita), pero lo
  // dejamos por robustez si algún componente lo invoca directamente.
  if (method === 'GET' && u.includes('auth/user-info')) {
    return {
      userId: 'u1',
      displayName: 'María López',
      email: 'maria@ontime.es',
      roles: ['cae-equipo-prl'],
      authenticated: true,
    };
  }

  // Fallback: ruta no manejada. Devolvemos null para no romper la UI.
  console.warn('[mockClient] ruta no manejada:', method, u);
  return null;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<AxiosResponse<T>> {
  await delay(150 + Math.random() * 150);
  const result = route(method, url, body);
  return mockResponse(result as T);
}

// Las firmas aceptan un `config` opcional (ignorado) para ser compatibles con
// la interfaz HttpClient y con la forma de llamada del cliente axios real.
export const mockHttp = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body),
  patch: <T>(url: string, body?: unknown) => request<T>('PATCH', url, body),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body),
  delete: <T>(url: string) => request<T>('DELETE', url),
};
