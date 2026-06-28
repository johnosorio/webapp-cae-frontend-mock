/**
 * BR-21: cliente HTTP para la campana de notificaciones in-app.
 *
 * Las rutas se sirven a través del BFF (gateway) en /bff/api/notificaciones,
 * que reescribe a /api/v1/notificaciones del ws-cae-core-api.
 *
 * El interceptor axios convierte snake_case → camelCase, por eso los nombres
 * del DTO casan exactamente con los campos del record NotificacionUnread del backend.
 */
import { http } from './http';

export interface NotificacionUnread {
  id: number;
  tipo: string;
  severidad: string;
  titulo: string;
  mensaje: string;
  fechaEvento: string | null;
  proveedorOracleId: string | null;
  nombreProveedor: string | null;
  tipoDocumento: string | null;
  urlDestino: string | null;
  fecVencimientoDoc: string | null; // ISO yyyy-MM-dd — nulo si la notificación no está ligada a un documento con vencimiento
}

export async function getNotificacionesUnread(): Promise<NotificacionUnread[]> {
  const res = await http.get<NotificacionUnread[]>('/bff/api/notificaciones');
  return res.data;
}

export async function marcarNotificacionLeida(id: number): Promise<void> {
  await http.patch(`/bff/api/notificaciones/${id}/leer`);
}

export async function marcarTodasNotificacionesLeidas(): Promise<{ actualizadas: number }> {
  const { data } = await http.patch<{ actualizadas: number }>(
    '/bff/api/notificaciones/leer-todas',
  );
  return data;
}
