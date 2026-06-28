import { describe, expect, it, vi, beforeEach } from 'vitest';
import { formatApiError } from './index';

describe('formatApiError — guard: error no es ApiError', () => {
  it('devuelve el fallback si error es null', () => {
    expect(formatApiError(null)).toBe('Error inesperado. Inténtalo de nuevo.');
  });

  it('devuelve el fallback si error es string', () => {
    expect(formatApiError('boom')).toBe('Error inesperado. Inténtalo de nuevo.');
  });

  it('devuelve el fallback si error es objeto sin response', () => {
    expect(formatApiError({ message: 'oops' })).toBe('Error inesperado. Inténtalo de nuevo.');
  });

  it('usa options.fallback cuando se proporciona y el error no es ApiError', () => {
    expect(formatApiError('boom', { fallback: 'Error personalizado' })).toBe('Error personalizado');
  });

  it('devuelve fallback si response es null', () => {
    expect(formatApiError({ response: null })).toBe('Error inesperado. Inténtalo de nuevo.');
  });
});

describe('formatApiError — status 401 / 403', () => {
  it('401 → mensaje de sesión/permisos sin parts extra', () => {
    const error = { response: { status: 401, data: {} } };
    const result = formatApiError(error);
    expect(result).toBe(
      'Sesión o permisos no válidos. Vuelve a iniciar sesión o contacta con soporte. (HTTP 401)'
    );
  });

  it('403 → mensaje de sesión/permisos', () => {
    const error = { response: { status: 403, data: {} } };
    const result = formatApiError(error);
    expect(result).toContain('Sesión o permisos no válidos');
    expect(result).toContain('HTTP 403');
  });
});

describe('formatApiError — status ≥ 500', () => {
  it('500 → servicio no disponible', () => {
    const error = { response: { status: 500, data: {} } };
    expect(formatApiError(error)).toContain('Servicio no disponible temporalmente');
  });

  it('503 → servicio no disponible', () => {
    const error = { response: { status: 503, data: {} } };
    expect(formatApiError(error)).toContain('Servicio no disponible temporalmente');
  });
});

describe('formatApiError — status undefined', () => {
  it('sin status → servicio no disponible (sin part HTTP)', () => {
    const error = { response: { data: { errorCode: 'SOME_CODE' } } };
    const result = formatApiError(error);
    expect(result).toContain('Servicio no disponible temporalmente');
    expect(result).toContain('— SOME_CODE');
    expect(result).not.toContain('HTTP');
  });
});

describe('formatApiError — status 4xx (no 401/403)', () => {
  it('400 → usa fallback de options', () => {
    const error = { response: { status: 400, data: {} } };
    const result = formatApiError(error, { fallback: 'Datos inválidos' });
    expect(result).toContain('Datos inválidos');
    expect(result).toContain('HTTP 400');
  });

  it('400 sin fallback → "Error inesperado"', () => {
    const error = { response: { status: 400, data: {} } };
    const result = formatApiError(error);
    expect(result).toContain('Error inesperado');
    expect(result).toContain('HTTP 400');
  });

  it('404 → incluye HTTP 404 en el detalle', () => {
    const error = { response: { status: 404, data: {} } };
    expect(formatApiError(error)).toContain('HTTP 404');
  });
});

describe('formatApiError — construcción de parts', () => {
  it('incluye errorCode cuando está presente', () => {
    const error = { response: { status: 400, data: { errorCode: 'VALIDATION_ERROR' } } };
    expect(formatApiError(error)).toContain('— VALIDATION_ERROR');
  });

  it('incluye detail cuando es distinto al mensaje base', () => {
    const error = {
      response: { status: 400, data: { detail: 'El campo X es requerido' } },
    };
    expect(formatApiError(error)).toContain(': El campo X es requerido');
  });

  it('omite detail cuando es igual al mensaje base para evitar duplicación', () => {
    const base = 'Error inesperado. Inténtalo de nuevo.';
    const error = { response: { status: 400, data: { detail: base } } };
    const result = formatApiError(error);
    // detail igual al base → no se añade
    expect(result.indexOf(base)).toBe(0);
    expect(result).not.toMatch(/Error inesperado.*:.*Error inesperado/);
  });

  it('incluye downstreamErrorCode entre corchetes', () => {
    const error = {
      response: { status: 502, data: { downstreamErrorCode: 'ORACLE_TIMEOUT' } },
    };
    expect(formatApiError(error)).toContain('[ORACLE_TIMEOUT]');
  });

  it('incluye traceId con prefijo', () => {
    const error = {
      response: { status: 500, data: { traceId: 'abc-123' } },
    };
    expect(formatApiError(error)).toContain(', traceId abc-123');
  });

  it('combina todos los parts correctamente', () => {
    const error = {
      response: {
        status: 500,
        data: {
          errorCode: 'SRV_ERR',
          detail: 'Conexión rechazada',
          downstreamErrorCode: 'ORA-12541',
          traceId: 'trace-xyz',
        },
      },
    };
    const result = formatApiError(error);
    expect(result).toContain('Servicio no disponible temporalmente');
    expect(result).toContain('HTTP 500');
    expect(result).toContain('— SRV_ERR');
    expect(result).toContain(': Conexión rechazada');
    expect(result).toContain('[ORA-12541]');
    expect(result).toContain(', traceId trace-xyz');
  });

  it('devuelve solo el mensaje base cuando no hay ningún part', () => {
    const error = { response: { status: 401, data: {} } };
    // status=401 sin data → solo base + HTTP part
    const result = formatApiError(error);
    expect(result).toMatch(/^Sesión o permisos no válidos\. .+ \(HTTP 401\)$/);
  });
});

describe('formatApiError — opción context', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

  it('llama a console.error con el contexto cuando se proporciona', () => {
    const error = { response: { status: 500, data: {} } };
    formatApiError(error, { context: 'DashboardService' });
    expect(console.error).toHaveBeenCalledWith('DashboardService error:', error);
  });

  it('no llama a console.error si context no se proporciona', () => {
    const error = { response: { status: 500, data: {} } };
    formatApiError(error);
    expect(console.error).not.toHaveBeenCalled();
  });
});
