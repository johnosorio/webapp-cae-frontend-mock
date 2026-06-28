/**
 * Servicio del módulo Proveedores (acciones de la maqueta v3.1).
 *
 * Importa el cliente HTTP desde `@shared/services/mock` para que el cambio de
 * nivel de riesgo opere contra db.json en memoria en mock mode. No modifica
 * `cae.ts` ni su import del cliente real.
 */
import { http } from '@shared/services/mock';
import type { CaeProveedorRead, CaeTecnicoPrlRead } from '@shared/services/cae';

/** Recupera la ficha de un proveedor (mock-aware). */
export async function getProveedor(id: number | string): Promise<CaeProveedorRead> {
  const { data } = await http.get<CaeProveedorRead>(`/bff/api/proveedores/${id}`);
  return data;
}

/** Lista de técnicos PRL para los selects de asignación (mock-aware). */
export async function getTecnicosPrl(): Promise<CaeTecnicoPrlRead[]> {
  const { data } = await http.get<CaeTecnicoPrlRead[]>('/bff/api/maestros/tecnicos-prl');
  return data;
}

/** Payload de cambio de nivel de riesgo (mock). */
export interface CambiarNivelRiesgoPayload {
  codigoRiesgo: string;
  motivo: string;
}

/**
 * Cambia el nivel de riesgo de un proveedor. Puede lanzar 409 SAME_LEVEL si el
 * código seleccionado coincide con el actual.
 */
export async function cambiarNivelRiesgo(
  proveedorId: number | string,
  payload: CambiarNivelRiesgoPayload,
): Promise<CaeProveedorRead> {
  const { data } = await http.post<CaeProveedorRead>(
    `/bff/api/proveedores/${proveedorId}/riesgo`,
    payload,
  );
  return data;
}
