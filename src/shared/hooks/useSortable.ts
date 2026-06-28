import { useMemo, useState } from 'react';

/**
 * Sentido de ordenación para una columna sortable.
 */
export type SortDir = 'asc' | 'desc';

/**
 * Estado de ordenación: clave activa (null = sin ordenar) y sentido.
 *
 * `K` se parametriza para que las páginas que sólo permiten ordenar por un
 * subconjunto cerrado de columnas (p. ej. `'razonSocial' | 'cif' | ...`)
 * obtengan autocompletado y type-checking en `toggle(...)`.
 */
export interface SortState<K extends string> {
  key: K | null;
  dir: SortDir;
}

/**
 * Hook genérico de ordenación client-side.
 *
 * - No muta el array de entrada (siempre devuelve una copia ordenada).
 * - Soporta números, strings y `null`/`undefined` (los nulos van al final
 *   sea cual sea el sentido — más útil que mezclarlos en mitad del listado).
 * - Las cadenas se comparan con `localeCompare('es')` con `sensitivity: 'base'`
 *   para que tildes y mayúsculas/minúsculas no rompan el orden alfabético.
 * - Los booleanos comparan `false < true` en `asc` (igual que `Number(bool)`).
 *
 * Para órdenes custom (p. ej. severidad: CRITICA > ALTA > MEDIA), el caller
 * puede mapear el campo a un valor numérico antes de pasar el array al hook
 * (ver `AlertasPage` con `severidadOrd`).
 */
export function useSortable<
  T extends Record<string, unknown>,
  K extends string = string,
>(data: T[] | undefined, initial?: SortState<K>) {
  const [sort, setSort] = useState<SortState<K>>(
    initial ?? { key: null, dir: 'asc' },
  );

  const sorted = useMemo(() => {
    if (!data) return data;
    if (!sort.key) return data;
    const key = sort.key as string;
    // Copia defensiva: `Array.prototype.sort` muta in-place.
    return [...data].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      // Null/undefined siempre al final, independiente de `dir`.
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.dir === 'asc' ? av - bv : bv - av;
      }
      if (typeof av === 'boolean' && typeof bv === 'boolean') {
        // false < true en asc.
        const cmp = Number(av) - Number(bv);
        return sort.dir === 'asc' ? cmp : -cmp;
      }
      const cmp = String(av).localeCompare(String(bv), 'es', { // NOSONAR — intentional fallback for unknown/mixed types
        sensitivity: 'base',
      });
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [data, sort]);

  /**
   * Alterna el sort para la columna `key`:
   * - Si la columna ya estaba activa, invierte el sentido.
   * - Si no, la activa con `asc`.
   */
  function toggle(key: K) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' },
    );
  }

  return { sorted, sort, toggle };
}
