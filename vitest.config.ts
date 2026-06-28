/**
 * Configuración Vitest del frontend.
 *
 * Replica los alias declarados en `vite.config.ts` (no se hereda automáticamente
 * cuando se usa `defineConfig` separado de Vite).
 *
 * Usa `jsdom` para tests de componentes React con `@testing-library/react`.
 */
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/test/**',
        'src/**/*.d.ts',
        'src/main.tsx',
        'src/components/ui/*.tsx',
        'src/app/App.tsx',
        'src/app/layout/**',
        'src/app/providers/**',
        'src/app/pages/**',
        'src/app/routes/index.tsx',
        'src/app/routes/PrivateRoutes.tsx',
        'src/modules/**/pages/**',
        'src/modules/**/components/**',
        'src/modules/dashboard/services/**',
        'src/shared/services/http.ts',
        'src/shared/services/cae.ts',
        'src/shared/services/notificacionesApi.ts',
        'src/shared/i18n/**',
        'src/shared/types/**',
        'src/hooks/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@app': path.resolve(__dirname, 'src/app'),
      '@modules': path.resolve(__dirname, 'src/modules'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
});
