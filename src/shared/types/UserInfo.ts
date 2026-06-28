/**
 * Contrato del DTO devuelto por GET /bff/auth/user-info.
 * Coincide exactamente con UserInfoDto del BFF (plan 06-04).
 */
export interface UserInfo {
  userId: string;
  displayName: string;
  email: string;
  roles: string[]; // e.g., ["cae-equipo-prl", "cae-admin"]
  authenticated: boolean;
}
