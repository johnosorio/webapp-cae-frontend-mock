/**
 * Utilidades compartidas del módulo de alertas.
 * Importado por AlertasPage y DashboardPage.
 */

// ── Spec V-AL-V01-ok: tipos numéricos con etiqueta y color exactos ──────────
export const TIPO_CONFIG: Record<string, { num: number; label: string; cls: string }> = {
  DOCUMENTO_POR_CADUCAR: { num: 1, label: 'POR VENCER',  cls: 'bg-orange-100 text-orange-800 border-orange-300' },
  DOCUMENTO_PENDIENTE:   { num: 2, label: 'AUSENTE',     cls: 'bg-red-100 text-red-700 border-red-300' },
  DOCUMENTO_CADUCADO:    { num: 3, label: 'CADUCADO',    cls: 'bg-red-950/20 text-red-900 border-red-400' },
};

// Acción sugerida por tipo (spec V-AL-V01-ok "Acción sugerida")
export const ACCION_SUGERIDA: Record<string, string> = {
  DOCUMENTO_POR_CADUCAR: 'Subir nueva versión',
  DOCUMENTO_PENDIENTE:   'Subir documento faltante',
  DOCUMENTO_CADUCADO:    'Renovar urgente',
};

// Sujeto legible desde categoriaDoc (spec: subtipo afectado)
export function sujetoLabel(categoriaDoc?: string): string {
  if (categoriaDoc === 'TRABAJADOR') return 'Trabajador';
  if (categoriaDoc === 'VEHICULO')   return 'Vehículo';
  return 'Empresa';
}

export { formatDate } from '@shared/utils/dates';
