/**
 * Servicio del módulo Alertas (mock-aware, maqueta v3.1).
 *
 * Importa el cliente HTTP desde `@shared/services/mock`. En mock mode resuelve
 * GET /bff/api/alertas contra db.json en memoria.
 */
import { http } from '@shared/services/mock';
import type { CaeAlertaRead } from '@shared/services/cae';

/** Lista las alertas activas. */
export async function getAlertas(): Promise<CaeAlertaRead[]> {
  const { data } = await http.get<CaeAlertaRead[]>('/bff/api/alertas');
  return data;
}

/** Detalle de una alerta por ID. */
export async function getAlerta(id: string): Promise<CaeAlertaRead> {
  const { data } = await http.get<CaeAlertaRead>(`/bff/api/alertas/${id}`);
  return data;
}
