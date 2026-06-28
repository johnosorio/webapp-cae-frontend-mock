/**
 * MockAuthProvider — sustituto de AuthProvider para la maqueta visual (mock mode).
 *
 * A diferencia de AuthProvider, NO llama a GET /bff/auth/user-info: sirve un
 * usuario simulado del catálogo MOCK_USERS de forma inmediata (loading=false).
 * Esto permite recorrer todo el portal sin un BFF arrancado.
 *
 * Solo se monta cuando VITE_MOCK_MODE === 'true' (ver App.tsx). El selector
 * flotante permite alternar entre roles (Técnico PRL / Admin CAE) para validar
 * el comportamiento RBAC de la UI sin reautenticar.
 *
 * Reutiliza el AuthContext de AuthProvider: useAuth() funciona idéntico tanto
 * con auth real como simulada.
 */
import { useMemo, useState, type ReactNode } from 'react';
import type { UserInfo } from '@shared/types/UserInfo';
import { AuthContext, type AuthContextType } from './AuthProvider';

// Usuarios simulados. Coinciden con db.json (usuarios) salvo en que aquí
// llevan el contrato completo UserInfo (roles[] en lugar de rol string).
const MOCK_USERS: UserInfo[] = [
  {
    userId: 'u1',
    displayName: 'María López',
    email: 'maria@ontime.es',
    roles: ['cae-equipo-prl'],
    authenticated: true,
  },
  {
    userId: 'u2',
    displayName: 'Carlos Ruiz',
    email: 'carlos@ontime.es',
    roles: ['cae-admin', 'cae-equipo-prl'],
    authenticated: true,
  },
];

// Re-exportado para que otros mocks puedan compartir el catálogo si lo
// necesitan en el futuro sin duplicar la fuente de verdad.
export { MOCK_USERS };

export const MockAuthProvider = ({ children }: { children: ReactNode }) => {
  const [userIdx, setUserIdx] = useState(0);
  const user = MOCK_USERS[userIdx];

  const contextValue = useMemo<AuthContextType>(
    () => ({
      isAuthenticated: true,
      user,
      loading: false,
      logout: () => {},
    }),
    [user],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
      {/* Selector de rol flotante — solo visible en mock mode. */}
      <div className="fixed bottom-4 right-4 z-50 flex gap-2 rounded-lg border bg-white p-2 text-xs shadow-lg">
        <span className="self-center text-muted-foreground">Rol mock:</span>
        {MOCK_USERS.map((u, i) => (
          <button
            key={u.userId}
            type="button"
            onClick={() => setUserIdx(i)}
            className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
              i === userIdx
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted hover:bg-muted/80'
            }`}
          >
            {u.roles.includes('cae-admin') ? 'Admin CAE' : 'Técnico PRL'}
          </button>
        ))}
      </div>
    </AuthContext.Provider>
  );
};
