import { cn } from '@/lib/utils';
import type { CaeCategoriaDoc } from '@shared/services/cae';

/**
 * Configuración visual de cada categoría documental Oracle.
 *
 * Los colores `bg`/`color` se aplican como `style` inline (no como tokens
 * Tailwind) porque son colores fijos definidos en el paquete preliminar
 * (paleta UX del cliente) y no forman parte del design system genérico.
 * Mantenerlos aquí, centralizados, permite reusarlos en cualquier lugar
 * (tabla de documentos, bandeja de alertas, diálogo de subida) sin
 * duplicar literales hex.
 *
 * Las constantes/helpers asociados (`CATEGORIAS_DOC`, `categoriaDocLabel`)
 * viven en `categoria-doc.ts` para no romper la regla de Fast Refresh
 * `react-refresh/only-export-components`.
 */
const CATEGORIA_CONFIG: Record<CaeCategoriaDoc, { label: string; bg: string; color: string }> = {
  CERTIFICADO: { label: 'Certificado', bg: '#dae8fc', color: '#1e4d78' },
  TRABAJADOR: { label: 'Trabajador', bg: '#e1d5e7', color: '#5b2c6f' },
  VEHICULO: { label: 'Vehículo', bg: '#FFE0B2', color: '#7d4000' },
};

export interface CategoriaDocBadgeProps {
  /**
   * Código Oracle de categoría. Si es `undefined`/`null` el componente no
   * renderiza nada — esto permite usarlo en filas de documento sin
   * envolverlo en condicionales en cada caller (DOC-UI-02 / ALR-UI-09).
   */
  categoria?: string | null;
  className?: string;
}

/**
 * Chip visual para clasificar un documento o alerta por categoría Oracle
 * (CERTIFICADO / TRABAJADOR / VEHICULO).
 *
 * Render seguro: si `categoria` es nulo, vacío o un valor desconocido,
 * devuelve `null` en lugar de mostrar un chip vacío. Esta tolerancia es
 * intencional para soportar el período en que el backend aún no devuelve
 * `categoriaDoc` en el contrato REST.
 */
export function CategoriaDocBadge({ categoria, className }: CategoriaDocBadgeProps) {
  if (!categoria) {
    return null;
  }
  const cfg = CATEGORIA_CONFIG[categoria as CaeCategoriaDoc];
  if (!cfg) {
    // Categoría desconocida (p.ej. Oracle introduce un nuevo código).
    // No rompemos la UI: simplemente no mostramos el chip.
    return null;
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
        className,
      )}
      style={{ backgroundColor: cfg.bg, color: cfg.color }}
    >
      {cfg.label}
    </span>
  );
}
