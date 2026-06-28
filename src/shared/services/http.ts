/**
 * Cliente HTTP único de la SPA.
 * Toda comunicación pasa por el BFF (/bff/*).
 * NO almacenar tokens aquí. Las cookies HttpOnly las gestiona el BFF.
 */
import axios from 'axios';
import humps from 'humps';

const baseURL = import.meta.env.VITE_BFF_BASE_URL ?? '';

export const http = axios.create({
  baseURL,
  withCredentials: true, // cookies HttpOnly del BFF
  timeout: 15000,
});

// Interceptor: convierte snake_case de la API a camelCase en el frontend
// Patrón verificado en apps-pablo (humps.camelizeKeys)
http.interceptors.response.use((response) => {
  if (response.data && typeof response.data === 'object') {
    response.data = humps.camelizeKeys(response.data);
  }
  return response;
});
