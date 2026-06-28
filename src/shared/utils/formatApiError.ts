interface ApiErrorData {
  errorCode?: string;
  detail?: string;
  downstreamErrorCode?: string;
  traceId?: string;
}

interface ApiErrorResponse {
  status?: number;
  data?: ApiErrorData;
}

interface ApiError {
  response?: ApiErrorResponse;
}

function isApiError(error: unknown): error is ApiError {
  return (
    error != null &&
    typeof error === 'object' &&
    'response' in error
  );
}

export interface FormatApiErrorOptions {
  fallback?: string;
  context?: string;
}

/**
 * Normaliza un AxiosError a un string de usuario + detalle técnico.
 * Patrón: "[Mensaje accionable] (HTTP {status} — {errorCode} [{downstreamErrorCode}], traceId {traceId})"
 *
 * Mapeo de status:
 * - 401 | 403 → sesión/permisos no válidos
 * - sin status | ≥500 → servicio no disponible temporalmente
 * - resto → options.fallback o "Error inesperado"
 */
export function formatApiError(error: unknown, options?: FormatApiErrorOptions): string {
  if (options?.context) {
    console.error(`${options.context} error:`, error);
  }

  if (!isApiError(error) || error.response == null) {
    return options?.fallback ?? 'Error inesperado. Inténtalo de nuevo.';
  }

  const { status, data } = error.response;

  let base: string;
  if (status === 401 || status === 403) {
    base = 'Sesión o permisos no válidos. Vuelve a iniciar sesión o contacta con soporte.';
  } else if (status == null || status >= 500) {
    base = 'Servicio no disponible temporalmente. Inténtalo de nuevo en unos minutos.';
  } else {
    base = options?.fallback ?? 'Error inesperado. Inténtalo de nuevo.';
  }

  const parts: string[] = [];
  if (status != null) parts.push(`HTTP ${status}`);
  if (data?.errorCode) parts.push(`— ${data.errorCode}`);
  if (data?.detail && data.detail !== base) parts.push(`: ${data.detail}`);
  if (data?.downstreamErrorCode) parts.push(`[${data.downstreamErrorCode}]`);
  if (data?.traceId) parts.push(`, traceId ${data.traceId}`);

  return parts.length > 0 ? `${base} (${parts.join(' ')})` : base;
}
