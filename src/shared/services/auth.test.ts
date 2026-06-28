/**
 * Tests para el servicio de autenticación.
 *
 * Cubre las funciones puras de construcción de URL (getLoginUrl, getDevLoginUrl)
 * y las llamadas al BFF (getUserInfo) con el cliente http mockeado.
 * logout() usa window.location.href (navegación completa al BFF GET /bff/auth/logout).
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';

// Mock del cliente HTTP — debe registrarse antes de importar auth.ts.
vi.mock('./http', () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { getUserInfo, getLoginUrl, getDevLoginUrl, logout } from './auth';
import { http } from './http';

const mockGet = http.get as ReturnType<typeof vi.fn>;

describe('getLoginUrl', () => {
  it('termina en /bff/auth/login (independiente del VITE_BFF_BASE_URL del entorno)', () => {
    expect(getLoginUrl()).toMatch(/\/bff\/auth\/login$/);
  });
});

describe('getDevLoginUrl', () => {
  it('añade ?profile=<perfil> a la URL de login', () => {
    const url = getDevLoginUrl('prl');
    expect(url).toMatch(/\/bff\/auth\/login\?profile=prl$/);
  });

  it('encode el perfil como URLSearchParams', () => {
    const url = getDevLoginUrl('admin');
    expect(url).toMatch(/\/bff\/auth\/login\?profile=admin$/);
  });
});

describe('getUserInfo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('llama a GET /bff/auth/user-info y devuelve el objeto usuario', async () => {
    const mockUser = {
      userId: 'u-1',
      displayName: 'Ana García',
      email: 'ana@ontime.es',
      roles: ['cae-equipo-prl'],
      authenticated: true,
    };
    mockGet.mockResolvedValueOnce({ data: mockUser });

    const result = await getUserInfo();

    expect(mockGet).toHaveBeenCalledWith('/bff/auth/user-info');
    expect(result).toEqual(mockUser);
  });

  it('propaga el error si el BFF responde 401', async () => {
    const err = Object.assign(new Error('Unauthorized'), { response: { status: 401 } });
    mockGet.mockRejectedValueOnce(err);

    await expect(getUserInfo()).rejects.toThrow('Unauthorized');
  });
});

describe('logout', () => {
  it('navega a GET /bff/auth/logout via window.location.href', () => {
    // logout() usa navegación completa (no axios) para que el browser siga
    // el 302 del BFF hacia el end_session_endpoint de Entra ID.
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', { writable: true, value: { href: '' } });

    logout();

    expect(window.location.href).toMatch(/\/bff\/auth\/logout$/);

    Object.defineProperty(window, 'location', { writable: true, value: originalLocation });
  });
});
