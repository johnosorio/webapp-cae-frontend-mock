/**
 * AlertaGroupedTable — única <Table> con <colgroup> para columnas alineadas entre grupos.
 *
 * Problema que resuelve: múltiples <Table> independientes calculan anchos de
 * columna de forma aislada → desalineación visual entre grupos. Un único
 * <Table> con <colgroup> fija anchos uniformes para toda la lista.
 */
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { CaeAlertaRead } from '@shared/services/cae';
import {
  TIPO_CONFIG, ACCION_SUGERIDA, sujetoLabel, formatDate,
} from '@/modules/alertas/utils/alertaUtils';

export interface AlertaGroup {
  proveedorId: number;
  nombre: string | null;
  alertas: CaeAlertaRead[];
}

interface AlertaGroupedTableProps {
  groups: AlertaGroup[];
  onRowClick?: (alerta: CaeAlertaRead) => void;
  emptyMessage?: string;
}

export function AlertaGroupedTable({
  groups,
  onRowClick,
  emptyMessage = 'No hay alertas activas.',
}: AlertaGroupedTableProps) {
  const [expandidos, setExpandidos] = useState<Record<number, boolean>>({});

  const isExpanded = (id: number) => expandidos[id] ?? true;
  const toggle = (id: number) =>
    setExpandidos((prev) => ({ ...prev, [id]: !isExpanded(id) }));

  if (groups.length === 0) {
    return (
      <div className="border border-border rounded-lg py-10 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <Table>
        {/* colgroup fija anchos para que todas las filas alineen */}
        <colgroup>
          <col style={{ width: '48px' }} />
          <col style={{ width: '168px' }} />
          <col style={{ width: '112px' }} />
          <col /> {/* DOCUMENTO — flex, toma el espacio restante */}
          <col style={{ width: '148px' }} />
          <col style={{ width: '176px' }} />
        </colgroup>

        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="text-center">N°</TableHead>
            <TableHead>ALERTA</TableHead>
            <TableHead>SUJETO</TableHead>
            <TableHead>DOCUMENTO</TableHead>
            <TableHead>VENCIMIENTO</TableHead>
            <TableHead>ACCIÓN</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {groups.map(({ proveedorId, nombre, alertas }) => (
            <>
              {/* ── Fila cabecera de grupo ── */}
              <TableRow
                key={`hdr-${proveedorId}`}
                className="bg-muted/20 hover:bg-muted/40 cursor-pointer select-none border-t border-border"
                onClick={() => toggle(proveedorId)}
              >
                <TableCell colSpan={6} className="py-2.5 px-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm">
                        {nombre ?? `Proveedor ${proveedorId}`}
                      </span>
                      <Badge variant="outline" className="text-xs h-5 px-1.5">
                        {alertas.length}
                      </Badge>
                    </div>
                    {isExpanded(proveedorId)
                      ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                      : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    }
                  </div>
                </TableCell>
              </TableRow>

              {/* ── Filas de alerta ── */}
              {isExpanded(proveedorId) && alertas.map((alerta, idx) => {
                const cfg = TIPO_CONFIG[alerta.tipo];
                const esCaducado = alerta.tipo === 'DOCUMENTO_CADUCADO';
                return (
                  <TableRow
                    key={alerta.id}
                    className={cn('hover:bg-muted/30', onRowClick && 'cursor-pointer')}
                    onClick={() => onRowClick?.(alerta)}
                  >
                    <TableCell className="text-center text-xs text-muted-foreground tabular-nums">
                      {idx + 1}
                    </TableCell>

                    <TableCell>
                      {cfg ? (
                        <Badge
                          variant="outline"
                          className={cn('text-xs font-semibold whitespace-nowrap', cfg.cls)}
                        >
                          {cfg.num} · {cfg.label}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          {alerta.tipo.replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-sm">
                      {sujetoLabel(alerta.categoriaDoc)}
                    </TableCell>

                    <TableCell className="text-sm">
                      {alerta.documentoNombre ?? '—'}
                    </TableCell>

                    <TableCell className="text-sm">
                      {esCaducado ? (
                        <span className="text-red-600 italic font-medium tabular-nums">
                          Exp: {formatDate(alerta.fechaReferencia)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground tabular-nums">
                          {formatDate(alerta.fechaReferencia)}
                        </span>
                      )}
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-bold uppercase tracking-wide text-foreground">
                        {ACCION_SUGERIDA[alerta.tipo] ?? '—'}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
