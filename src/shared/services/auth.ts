/**
 * Servicio de autenticación.
 * El frontend SOLO interactúa con el BFF. No hay tokens OAuth directos en el frontend.
 * Patrón verificado en apps-pablo/webapp-apps-frontend/src/modules/auth/services/index.ts
 */
import { http } from './http';
import type { UserInfo } from '@shared/types/UserInfo';

/**
 * Obtiene la información del usuario autenticado desde el BFF.
 * Lanza AxiosError con status 401 si la sesión no es válida.
 */
export async function getUserInfo(): Promise<UserInfo> {
  const { data } = await http.get<UserInfo>('/bff/auth/user-info');
  return data;
}

/**
 * Devuelve la URL de login del BFF.
 * El BFF inicia el flujo OIDC con Entra ID (o mock en dev con AUTH_MODE=simulated).
 */
export function getLoginUrl(): string {
  return `${import.meta.env.VITE_BFF_BASE_URL ?? ''}/bff/auth/login`;
}

export function getDevLoginUrl(profile: string): string {
  const params = new URLSearchParams({ profile });
  return `${getLoginUrl()}?${params.toString()}`;
}

/**
 * Cierra la sesión del usuario.
 * Navega al endpoint GET /bff/auth/logout del BFF, que limpia las cookies
 * y redirige al end_session_endpoint de Entra ID para invalidar la sesión SSO.
 * En dev (simulated) redirige directamente al home.
 */
export function logout(): void {
  window.location.href = `${import.meta.env.VITE_BFF_BASE_URL ?? ''}/bff/auth/logout`;
}
