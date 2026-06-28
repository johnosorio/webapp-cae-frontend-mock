/**
 * Servicio del módulo Documentos (maqueta visual).
 *
 * Importa el cliente HTTP desde `@shared/services/mock`, que en mock mode
 * resuelve contra db.json en memoria. No toca `http.ts` ni `cae.ts`.
 */
import { http } from '@shared/services/mock';
import type { CaeDocumentoRead, CaeProveedorRead, CaeTipoDocumentoRead } from '@shared/services/cae';

/** Sujetos documentales v3.1 soportados en la subida de documentos. */
export type SujetoTipo =
  | 'proveedor'
  | 'trabajador'
  | 'trabajadorAutónomo'
  | 'vehículo'
  | 'centroTrabajo'
  | 'eventoCoordinacion'
  | 'contrato';

/** Payload de subida de documento (mock). */
export interface UploadDocumentoPayload {
  proveedorId: number | string;
  tipoDocumentoId: number | string;
  sujetoTipo: SujetoTipo;
  subSujetoId?: number | string | null;
  vigencia?: string | null;
  observaciones?: string;
  fileName?: string;
  /** Reintento tras un 409 DOCUMENTO_DUPLICADO confirmado por el usuario. */
  confirmarDuplicado?: boolean;
}

/** Una entrada del historial de versiones de un documento. */
export interface DocumentoVersion {
  id: number;
  documentoId: number;
  version: number;
  estado: string;
  fechaEntrega: string;
  actor: string;
  motivoRechazo: string | null;
}

/** Lista los documentos (no eliminados) de un proveedor. */
export async function listDocumentos(proveedorId: number | string): Promise<CaeDocumentoRead[]> {
  const { data } = await http.get<CaeDocumentoRead[]>(
    `/bff/api/proveedores/${proveedorId}/documentos`,
  );
  return data;
}

/** Recupera un documento por id. */
export async function getDocumento(id: number | string): Promise<CaeDocumentoRead> {
  const { data } = await http.get<CaeDocumentoRead>(`/bff/api/documentos/${id}`);
  return data;
}

/** Lista de proveedores (para el selector). */
export async function getProveedores(): Promise<CaeProveedorRead[]> {
  const { data } = await http.get<CaeProveedorRead[]>('/bff/api/proveedores');
  return data;
}

/** Catálogo de tipos de documento. */
export async function getTiposDocumento(): Promise<CaeTipoDocumentoRead[]> {
  const { data } = await http.get<CaeTipoDocumentoRead[]>('/bff/api/maestros/tipos-documento');
  return data;
}

/** Sube (crea) un documento. Puede lanzar 409 DOCUMENTO_DUPLICADO. */
export async function uploadDocumento(
  payload: UploadDocumentoPayload,
): Promise<CaeDocumentoRead> {
  const { data } = await http.post<CaeDocumentoRead>('/bff/api/documentos', payload);
  return data;
}

/** Aprueba un documento. */
export async function aprobarDocumento(id: number | string): Promise<CaeDocumentoRead> {
  const { data } = await http.patch<CaeDocumentoRead>(`/bff/api/documentos/${id}`, {
    accion: 'aprobar',
  });
  return data;
}

/** Rechaza un documento con motivo obligatorio. */
export async function rechazarDocumento(
  id: number | string,
  motivo: string,
): Promise<CaeDocumentoRead> {
  const { data } = await http.patch<CaeDocumentoRead>(`/bff/api/documentos/${id}`, {
    accion: 'rechazar',
    motivo,
  });
  return data;
}

/** Historial de versiones de un documento. */
export async function getVersiones(id: number | string): Promise<DocumentoVersion[]> {
  const { data } = await http.get<DocumentoVersion[]>(`/bff/api/documentos/${id}/versiones`);
  return data;
}
