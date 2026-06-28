/**
 * Servicio del módulo Cumplimiento (maqueta visual).
 *
 * Importa el cliente HTTP desde `@shared/services/mock`. En mock mode resuelve
 * el endpoint derivado GET /bff/api/proveedores/:id/cumplimiento contra
 * db.json en memoria.
 */
import { http } from '@shared/services/mock';
import type { CaeProveedorRead, CaeTipoDocumentoRead } from '@shared/services/cae';

/** Respuesta del endpoint de cumplimiento (semáforo + breakdown + faltantes). */
export interface CumplimientoResponse {
  proveedor: CaeProveedorRead;
  cumple: boolean;
  semaforo: 'VERDE' | 'ROJO';
  documentosFaltantes: CaeTipoDocumentoRead[];
  resumen: {
    faltantes: number;
    pendientes: number;
    caducados: number;
    rechazados: number;
  };
}

/** Recupera el cumplimiento CAE consolidado de un proveedor. */
export async function getCumplimiento(
  proveedorId: number | string,
): Promise<CumplimientoResponse> {
  const { data } = await http.get<CumplimientoResponse>(
    `/bff/api/proveedores/${proveedorId}/cumplimiento`,
  );
  return data;
}
