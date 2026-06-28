/**
 * Selector de cliente HTTP para los módulos nuevos de la maqueta (documentos,
 * cumplimiento, etc.).
 *
 * - En mock mode (VITE_MOCK_MODE='true') exporta `mockHttp`, que resuelve las
 *   peticiones contra db.json en memoria sin necesidad de BFF.
 * - En modo normal exporta el cliente axios real (`@shared/services/http`).
 *
 * Ambos exponen la misma superficie get/post/patch/put/delete devolviendo
 * `AxiosResponse`, así que los servicios consumidores no necesitan ramificar.
 *
 * Importante: NO se modifica `http.ts` ni los servicios existentes (cae.ts,
 * auth.ts) — siguen importando el cliente real directamente.
 */
import type { AxiosResponse } from 'axios';
import { mockHttp } from './mockClient';
import { http as realHttp } from '../http';

/**
 * Superficie común mínima usada por los servicios de módulo nuevos. Tanto el
 * cliente axios real como `mockHttp` la satisfacen. Tiparla explícitamente
 * evita que TypeScript intente unir dos firmas incompatibles (axios usa
 * sobrecargas con `R = AxiosResponse<T>`; mockHttp es más simple) — el union
 * resultante no sería invocable.
 */
export interface HttpClient {
  get: <T>(url: string, config?: unknown) => Promise<AxiosResponse<T>>;
  post: <T>(url: string, body?: unknown, config?: unknown) => Promise<AxiosResponse<T>>;
  patch: <T>(url: string, body?: unknown, config?: unknown) => Promise<AxiosResponse<T>>;
  put: <T>(url: string, body?: unknown, config?: unknown) => Promise<AxiosResponse<T>>;
  delete: <T>(url: string, config?: unknown) => Promise<AxiosResponse<T>>;
};

export const http: HttpClient =
  import.meta.env.VITE_MOCK_MODE === 'true'
    ? (mockHttp as HttpClient)
    : (realHttp as unknown as HttpClient);
