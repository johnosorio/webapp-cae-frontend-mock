import type { CaeCategoriaDoc } from '@shared/services/cae';

/**
 * Constantes y helpers de categoría documental Oracle.
 *
 * Mantenemos estos exports en un archivo `.ts` separado del componente
 * `CategoriaDocBadge.tsx` por dos motivos:
 *
 * 1. La regla `react-refresh/only-export-components` exige que los
 *    archivos de componentes solo exporten componentes; mezclar
 *    constantes/funciones rompe el HMR de Vite.
 * 2. Los consumidores (filtros de tabla, headers de sección) no necesitan
 *    arrastrar el coste de import del JSX del badge solo para leer la
 *    etiqueta legible o iterar la lista de categorías.
 */

/** Lista canónica de categorías, en el orden de presentación de la ficha. */
export const CATEGORIAS_DOC: readonly CaeCategoriaDoc[] = [
  'CERTIFICADO',
  'TRABAJADOR',
  'VEHICULO',
] as const;

/** Etiqueta humana en español para una categoría Oracle. */
const LABELS: Record<CaeCategoriaDoc, string> = {
  CERTIFICADO: 'Certificado',
  TRABAJADOR: 'Trabajador',
  VEHICULO: 'Vehículo',
};

/**
 * Etiqueta legible para una categoría. Útil para encabezados de sección
 * agrupada (DOC-UI-02: "Certificados (3)") y para el filtro de alertas
 * (ALR-UI-02).
 */
export function categoriaDocLabel(categoria: CaeCategoriaDoc): string {
  return LABELS[categoria];
}
