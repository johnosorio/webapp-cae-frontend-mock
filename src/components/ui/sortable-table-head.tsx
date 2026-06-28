import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { SortDir } from '@shared/hooks/useSortable';

interface SortableHeadProps {
  children: React.ReactNode;
  /** Identificador de la columna; debe coincidir con la clave del campo a ordenar. */
  sortKey: string;
  /** Clave activa en el estado de sort actual (null si nada está ordenado). */
  currentKey: string | null;
  /** Sentido de ordenación actual; sólo aplica si `currentKey === sortKey`. */
  currentDir: SortDir;
  /** Callback que dispara el toggle en el hook de ordenación. */
  onSort: (key: string) => void;
  className?: string;
}

/**
 * Cabecera de tabla clicable que indica si la columna está activa y en qué
 * sentido (asc/desc). Cuando no está activa, muestra el icono neutro
 * `ArrowUpDown` para señalar que la columna sí es ordenable.
 *
 * El componente hereda los estilos de `TableHead`, así que la única
 * diferencia visual frente a una cabecera normal es el icono y el cursor.
 */
export function SortableHead({
  children,
  sortKey,
  currentKey,
  currentDir,
  onSort,
  className,
}: SortableHeadProps) {
  const active = currentKey === sortKey;
  return (
    <TableHead
      className={cn(
        'cursor-pointer select-none whitespace-nowrap',
        className,
      )}
      onClick={() => onSort(sortKey)}
      aria-sort={
        active ? (currentDir === 'asc' ? 'ascending' : 'descending') : 'none'
      }
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {active ? (
          currentDir === 'asc' ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
        )}
      </span>
    </TableHead>
  );
}
