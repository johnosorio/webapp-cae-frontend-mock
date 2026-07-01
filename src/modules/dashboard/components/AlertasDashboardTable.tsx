import React, { useState } from 'react'
import { Building2, ChevronLeft, ChevronRight, Search, SearchX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
  /** Valores iniciales de los filtros; el componente gestiona el draft internamente. */
  filtroTipo?: string
  filtroSujeto?: string
  filtroProveedor?: string
  onFiltroProveedorChange?: (v: string) => void
  /** Se dispara solo al confirmar (click "Buscar" o Enter); recibe los tres filtros como batch. */
  onBuscar?: (filtros: { tipo: string; sujeto: string; proveedor: string }) => void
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
  filtroProveedor,
  onFiltroProveedorChange,
  onBuscar,
  onPaginaChange,
  className,
}: AlertasDashboardTableProps) {
  const totalMostradas = grupos.reduce((acc, g) => acc + g.alertas.length, 0)

  // Draft local de los dos selects: no se relanza la consulta al cambiar de opción.
  // Los tres filtros se confirman juntos en handleBuscar (paginación server-side).
  const [draftTipo, setDraftTipo] = useState(filtroTipo ?? 'todos')
  const [draftSujeto, setDraftSujeto] = useState(filtroSujeto ?? 'todos')

  const handleBuscar = () => {
    onBuscar?.({ tipo: draftTipo, sujeto: draftSujeto, proveedor: filtroProveedor ?? '' })
  }

  return (
    <Card className={cn('border-border overflow-hidden', className)}>
      {/* ── Cabecera ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight">{title}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Select value={draftTipo} onValueChange={setDraftTipo}>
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
          <Select value={draftSujeto} onValueChange={setDraftSujeto}>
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
          {/* Búsqueda por nombre de proveedor: input controlado + acción explícita.
              No se filtra client-side ni se consulta por tecla porque la tabla es
              paginada server-side; los tres filtros se confirman juntos en handleBuscar. */}
          <Input
            placeholder="Buscar proveedor…"
            value={filtroProveedor ?? ''}
            onChange={(e) => onFiltroProveedorChange?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleBuscar()
            }}
            className="h-9 w-52 text-sm"
          />
          <Button
            variant="default"
            size="sm"
            onClick={handleBuscar}
            className="h-9 gap-1.5"
          >
            <Search className="h-4 w-4" />
            Buscar
          </Button>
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
          {grupos.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-16 text-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <SearchX className="h-10 w-10 opacity-40" />
                  <div>
                    <p className="font-medium text-foreground">Sin resultados</p>
                    <p className="mt-0.5 text-sm">
                      No se encontraron alertas que coincidan con los filtros aplicados.
                      Prueba con otros criterios de búsqueda.
                    </p>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          ) : grupos.map((grupo) => (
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
          {totalAlertas === 0
            ? 'No hay alertas que coincidan con la búsqueda'
            : `Mostrando ${totalMostradas} de ${totalAlertas} alertas`}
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
