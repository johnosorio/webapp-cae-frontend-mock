/**
 * AuthProvider — gestión de sesión de usuario via BFF.
 *
 * Patrón EXACTO verificado en apps-pablo/webapp-apps-frontend/src/app/providers/AuthProvider/AuthProvider.tsx
 *
 * Flujo:
 * 1. En mount: llama a GET /bff/auth/user-info
 * 2. 200 OK → usuario autenticado, almacena UserInfo en Context
 * 3. 401 → isAuthenticated=false; PrivateRoutes redirigirá a /bff/auth/login
 * 4. Mientras carga → loading=true (muestra spinner)
 *
 * IMPORTANTE: No se almacenan tokens en el frontend ni en almacenamiento local.
 * Las cookies HttpOnly las gestiona el BFF transparentemente.
 */
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getUserInfo, logout as logoutService } from '@shared/services/auth';
import type { UserInfo } from '@shared/types/UserInfo';

export interface AuthContextType {
  isAuthenticated: boolean;
  user: UserInfo | null;
  loading: boolean;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    logoutService(); // navega a /bff/auth/logout — la página se recarga al volver
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userInfo = await getUserInfo();
        if (userInfo) {
          setUser(userInfo);
          setIsAuthenticated(userInfo.authenticated);
        }
      } catch {
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const contextValue = useMemo(
    () => ({ isAuthenticated, user, loading, logout }),
    [isAuthenticated, user, loading, logout],
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4 bg-white">
        <div
          className="size-16 rounded-full border-4 border-primary border-t-transparent animate-spin"
          role="status"
          aria-label="Cargando"
        />
        <p className="text-base font-medium animate-pulse text-muted-foreground">
          Cargando...
        </p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
