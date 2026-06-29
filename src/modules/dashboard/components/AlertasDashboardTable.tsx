import React from 'react'
import { Building2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export type AlertaTipo = 'por_vencer' | 'ausente' | 'caducado'
export type DominioTipo = 'proveedor' | 'contrato' | 'trabajador' | 'maquinaria'

export interface AlertaItem {
  n: number
  tipo: AlertaTipo
  dominio: DominioTipo
  sujetoNombre: string
  sujetoDetalle?: string
  documento: string
  vencimiento?: string
  onCargarDocumento?: () => void
}

export interface ProveedorGroup {
  id: string
  nombre: string
  alertas: AlertaItem[]
}

interface AlertasDashboardTableProps {
  title?: string
  subtitle?: string
  grupos: ProveedorGroup[]
  totalAlertas: number
  paginaActual: number
  totalPaginas: number
  filtroTipo?: string
  filtroSujeto?: string
  onFiltroTipoChange?: (v: string) => void
  onFiltroSujetoChange?: (v: string) => void
  onPaginaChange?: (pagina: number) => void
  className?: string
}

const tipoBadgeCls: Record<AlertaTipo, string> = {
  por_vencer: 'bg-amber-100 text-amber-800 border-amber-200',
  ausente:    'bg-orange-100 text-orange-700 border-orange-200',
  caducado:   'bg-destructive text-destructive-foreground border-transparent',
}

const tipoBadgeLabel: Record<AlertaTipo, string> = {
  por_vencer: 'Por vencer',
  ausente:    'Ausente',
  caducado:   'Caducado',
}

const dominioLabel: Record<DominioTipo, string> = {
  proveedor:  'Proveedor',
  contrato:   'Contrato',
  trabajador: 'Trabajador',
  maquinaria: 'Maquinaria',
}

function VencimientoCell({ vencimiento }: { vencimiento?: string }) {
  if (!vencimiento) return <span className="text-muted-foreground select-none">—</span>
  return <span className="tabular-nums">{vencimiento}</span>
}

export function AlertasDashboardTable({
  title = 'Dashboard de Alertas',
  subtitle = 'Gestión y resolución de incidencias documentales en tiempo real.',
  grupos,
  totalAlertas,
  paginaActual,
  totalPaginas,
  filtroTipo,
  filtroSujeto,
  onFiltroTipoChange,
  onFiltroSujetoChange,
  onPaginaChange,
  className,
}: AlertasDashboardTableProps) {
  const totalMostradas = grupos.reduce((acc, g) => acc + g.alertas.length, 0)

  return (
    <Card className={cn('border-border overflow-hidden', className)}>
      {/* ── Cabecera ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight">{title}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Select value={filtroTipo || undefined} onValueChange={onFiltroTipoChange}>
            <SelectTrigger className="h-9 w-48 text-sm">
              <SelectValue placeholder="Tipo de Alerta (Todos)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="por_vencer">Por vencer</SelectItem>
              <SelectItem value="ausente">Ausente</SelectItem>
              <SelectItem value="caducado">Caducado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroSujeto || undefined} onValueChange={onFiltroSujetoChange}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue placeholder="Dominio (Todos)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="proveedor">Proveedor</SelectItem>
              <SelectItem value="contrato">Contrato</SelectItem>
              <SelectItem value="trabajador">Trabajador</SelectItem>
              <SelectItem value="maquinaria">Maquinaria</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── Tabla ────────────────────────────────────────────────────────── */}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 pl-5">N°</TableHead>
            <TableHead className="w-28">Tipo</TableHead>
            <TableHead className="w-28">Dominio</TableHead>
            <TableHead>Sujeto</TableHead>
            <TableHead className="w-36">Documento</TableHead>
            <TableHead className="w-32">Vencimiento</TableHead>
            <TableHead className="pr-5 text-right">Acción</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {grupos.map((grupo) => (
            <React.Fragment key={grupo.id}>
              {/* ── Fila de grupo proveedor ──────────────────────────── */}
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableCell colSpan={7} className="py-2 pl-5">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="text-sm font-semibold">{grupo.nombre}</span>
                  </div>
                </TableCell>
              </TableRow>

              {/* ── Filas de alerta ──────────────────────────────────── */}
              {grupo.alertas.map((alerta) => (
                <TableRow key={alerta.n}>
                  <TableCell className="pl-5 tabular-nums text-muted-foreground">
                    {alerta.n}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn('text-xs font-semibold', tipoBadgeCls[alerta.tipo])}
                    >
                      {tipoBadgeLabel[alerta.tipo]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {dominioLabel[alerta.dominio]}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium leading-snug">{alerta.sujetoNombre}</p>
                    {alerta.sujetoDetalle && (
                      <p className="text-xs text-muted-foreground">{alerta.sujetoDetalle}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {alerta.documento}
                  </TableCell>
                  <TableCell>
                    <VencimientoCell vencimiento={alerta.vencimiento} />
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      size="sm"
                      onClick={alerta.onCargarDocumento}
                    >
                      Cargar Documento
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </React.Fragment>
          ))}
        </TableBody>
      </Table>

      {/* ── Pie: contador + paginación ───────────────────────────────────── */}
      <div className="flex items-center justify-between border-t px-5 py-3">
        <p className="text-sm text-muted-foreground">
          Mostrando {totalMostradas} de {totalAlertas} alertas
        </p>
        {totalPaginas > 1 && (
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={paginaActual <= 1}
              onClick={() => onPaginaChange?.(paginaActual - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((p) => (
              <Button
                key={p}
                variant={p === paginaActual ? 'outline' : 'ghost'}
                size="icon"
                className={cn('h-8 w-8', p === paginaActual && 'border-foreground/30 font-bold')}
                onClick={() => onPaginaChange?.(p)}
              >
                {p}
              </Button>
            ))}
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={paginaActual >= totalPaginas}
              onClick={() => onPaginaChange?.(paginaActual + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
