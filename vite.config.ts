import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@app': path.resolve(__dirname, 'src/app'),
      '@modules': path.resolve(__dirname, 'src/modules'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
    dedupe: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  base: '/',
  server: {
    host: true,
    port: 9090,
    allowedHosts: true,
    proxy: {
      '/bff': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        // El Ingress AKS hace strip del prefijo /bff antes de reenviar al pod del BFF.
        // Replicamos ese comportamiento en dev para que las rutas internas (/auth, /api)
        // coincidan con los predicados del Gateway y los controllers.
        rewrite: (path) => path.replace(/^\/bff/, ''),
      },
    },
  },
});
