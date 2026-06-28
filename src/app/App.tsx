/**
 * Composición de providers de la SPA.
 * Orden: QueryClientProvider → I18nProvider → AuthProvider → RoutesIndex
 *
 * - QueryClientProvider: TanStack Query para datos del servidor
 * - I18nProvider: internacionalización (es por defecto)
 * - AuthProvider: sesión del usuario via /bff/auth/user-info
 * - RoutesIndex: configuración de rutas con guard de auth
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@app/providers/AuthProvider/AuthProvider';
import { MockAuthProvider } from '@app/providers/AuthProvider/MockAuthProvider';
import { I18nProvider } from '@app/providers/I18nProvider/I18nProvider';
import { RoutesIndex } from '@app/routes';
import { Toaster } from '@/components/ui/sonner';

// En mock mode (maqueta visual) usamos MockAuthProvider: sirve un usuario
// simulado sin BFF y expone un selector de rol flotante. En modo normal se
// usa AuthProvider, que valida la sesión contra GET /bff/auth/user-info.
const isMockMode = import.meta.env.VITE_MOCK_MODE === 'true';
const SessionProvider = isMockMode ? MockAuthProvider : AuthProvider;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutos
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <SessionProvider>
          <RoutesIndex />
          <Toaster />
        </SessionProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
