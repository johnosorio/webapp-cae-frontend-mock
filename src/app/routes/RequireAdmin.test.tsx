/**
 * Tests para `RequireAdmin` — guard de ruta que rechaza usuarios sin rol cae-admin.
 *
 * Defensa en profundidad C4: el frontend SOLO debe permitir acceder a `/maestros/estado`
 * a usuarios cuyo `user.roles` incluye literalmente `'cae-admin'`. Otros roles, incluyendo
 * superstrings como `'cae-admin-readonly'` (que no existe en producción pero sirve de
 * canario), deben redirigir al dashboard sin renderizar el contenido.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { UserInfo } from '@shared/types/UserInfo';

// Mock del hook useAuth — debe registrarse antes de importar el componente bajo test.
const useAuthMock = vi.fn();
vi.mock('@app/providers/AuthProvider/useAuth', () => ({
  useAuth: () => useAuthMock(),
}));

import { RequireAdmin } from './RequireAdmin';
import { PATHS } from './paths';

/**
 * Helper: monta `RequireAdmin` como wrapper de una ruta protegida y prepara una
 * ruta sentinel en `PATHS.DASHBOARD` para detectar la redirección.
 */
function renderWithRouter(initialEntries: string[] = ['/maestros/estado']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route element={<RequireAdmin />}>
          <Route path="/maestros/estado" element={<div>Contenido admin</div>} />
        </Route>
        <Route path={PATHS.DASHBOARD} element={<div>Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function userWithRoles(roles: string[]): UserInfo {
  return {
    userId: 'u-1',
    displayName: 'User',
    email: 'user@x.com',
    roles,
    authenticated: true,
  };
}

describe('RequireAdmin', () => {
  it('renderiza el contenido cuando el usuario tiene rol cae-admin', () => {
    useAuthMock.mockReturnValue({
      user: userWithRoles(['cae-admin']),
      isAuthenticated: true,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Contenido admin')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('renderiza el contenido aunque el rol cae-admin venga junto a otros roles', () => {
    useAuthMock.mockReturnValue({
      user: userWithRoles(['cae-equipo-prl', 'cae-admin']),
      isAuthenticated: true,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Contenido admin')).toBeInTheDocument();
  });

  it('redirige al dashboard cuando el usuario no tiene rol cae-admin', () => {
    useAuthMock.mockReturnValue({
      user: userWithRoles(['cae-equipo-prl']),
      isAuthenticated: true,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.queryByText('Contenido admin')).not.toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('redirige al dashboard cuando user es null', () => {
    useAuthMock.mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.queryByText('Contenido admin')).not.toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('redirige al dashboard si user.roles está vacío', () => {
    useAuthMock.mockReturnValue({
      user: userWithRoles([]),
      isAuthenticated: true,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('redirige al dashboard si solo hay un superstring del rol — defensa en profundidad C4', () => {
    // 'cae-admin-readonly' NO debe pasar el guard exact-match.
    // El frontend usa Array.includes('cae-admin') que ya es exact-match — este test lo blinda.
    useAuthMock.mockReturnValue({
      user: userWithRoles(['cae-admin-readonly']),
      isAuthenticated: true,
      loading: false,
      logout: vi.fn(),
    });

    renderWithRouter();

    expect(screen.queryByText('Contenido admin')).not.toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});
