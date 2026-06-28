import { useContext } from 'react';
import { AuthContext, type AuthContextType } from './AuthProvider';

/**
 * Hook para acceder al contexto de autenticación.
 * Lanza error si se usa fuera de AuthProvider.
 */
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
