/**
 * Utilidades de formato de fechas compartidas en toda la aplicación.
 * Canon: retorna '—' (em dash U+2014) cuando el valor es falsy.
 */

/**
 * Formatea una fecha ISO a formato local es-ES (dd/mm/aaaa).
 * Retorna '—' si el valor es falsy.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

/**
 * Formatea una fecha+hora ISO a formato local es-ES (dd/mm/aaaa HH:mm).
 * Retorna '—' si el valor es falsy.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

/**
 * Convierte milisegundos a string legible:
 * - < 1 000 ms → "Xms"
 * - < 60 000 ms → "Xs"
 * - < 3 600 000 ms → "Xm Ys"
 * - >= 3 600 000 ms → "Xh Ym"
 */
export function formatDuration(ms: number): string {
  if (ms < 1_000) return `${ms}ms`;
  const s = Math.floor(ms / 1_000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}
