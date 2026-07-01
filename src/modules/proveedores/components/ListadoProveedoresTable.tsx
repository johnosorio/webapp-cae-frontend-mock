import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Search, SearchX } from 'lucide-react'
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

export type NivelRiesgo = 'A' | 'B' | 'C' | 'D'
export type EstadoCumplimiento = 'cumple' | 'no_cumple'

export interface ProveedorListItem {
  id: string
  razonSocial: string
  cif: string
  nivelRiesgo: NivelRiesgo
  cumplimiento: EstadoCumplimiento
}

export interface FiltrosProveedores {
  texto: string
  cumplimiento: string
  nivelRiesgo: string
}

interface ListadoProveedoresTableProps {
  proveedores: ProveedorListItem[]
  total: number
  paginaActual: number
  totalPaginas: number
  filtroTexto?: string
  filtroCumplimiento?: string
  filtroNivelRiesgo?: string
  onBuscar?: (filtros: FiltrosProveedores) => void
  onPaginaChange?: (pagina: number) => void
  onVerFicha?: (id: string) => void
  className?: string
}

const NIVELES: NivelRiesgo[] = ['A', 'B', 'C', 'D']

const nivelBadgeCls: Record<NivelRiesgo, string> = {
  A: 'border-amber-300 text-amber-700 bg-amber-50',
  B: 'border-blue-200 text-blue-700 bg-blue-50',
  C: 'border-slate-200 text-slate-600 bg-slate-50',
  D: 'border-slate-200 text-slate-500 bg-slate-50',
}

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function buildPageList(actual: number, total: number): (number | '…')[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '…')[] = [1, 2, 3]
  if (actual > 4) pages.push('…')
  if (actual > 3 && actual < total - 1) pages.push(actual)
  if (total > 4) pages.push('…')
  pages.push(total)
  return [...new Set(pages)]
}

export function ListadoProveedoresTable({
  proveedores,
  total,
  paginaActual,
  totalPaginas,
  filtroTexto = '',
  filtroCumplimiento = '',
  filtroNivelRiesgo = '',
  onBuscar,
  onPaginaChange,
  onVerFicha,
  className,
}: ListadoProveedoresTableProps) {
  const [draftTexto, setDraftTexto] = useState(filtroTexto)
  const [draftCumplimiento, setDraftCumplimiento] = useState(filtroCumplimiento || '__todos__')
  const [draftNivel, setDraftNivel] = useState(filtroNivelRiesgo || '__todos__')

  function handleBuscar() {
    onBuscar?.({
      texto: draftTexto,
      cumplimiento: draftCumplimiento === '__todos__' ? '' : draftCumplimiento,
      nivelRiesgo: draftNivel === '__todos__' ? '' : draftNivel,
    })
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleBuscar()
  }

  const pageList = buildPageList(paginaActual, totalPaginas)

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Panel de filtros */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-56 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Buscar por Razón Social o CIF
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Ej: Construcciones S.A."
                value={draftTexto}
                onChange={(e) => setDraftTexto(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>

          <div className="flex min-w-48 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Cumplimiento</label>
            <Select value={draftCumplimiento} onValueChange={setDraftCumplimiento}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__todos__">Todos</SelectItem>
                <SelectItem value="cumple">Cumple</SelectItem>
                <SelectItem value="no_cumple">No cumple</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-40 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Nivel de Riesgo</label>
            <Select value={draftNivel} onValueChange={setDraftNivel}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__todos__">Todos</SelectItem>
                {NIVELES.map((n) => (
                  <SelectItem key={n} value={n}>
                    Nivel {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            className="shrink-0 bg-foreground text-background hover:bg-foreground/90"
            onClick={handleBuscar}
          >
            <Search className="mr-1.5 h-4 w-4" />
            APLICAR FILTROS
          </Button>
        </div>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Razón Social
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">CIF</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Nivel de Riesgo
              </TableHead>
              <TableHead className="text-center text-xs font-semibold uppercase tracking-wide">
                Cumplimiento
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {proveedores.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <SearchX className="h-10 w-10 opacity-40" />
                    <div>
                      <p className="font-medium text-foreground">Sin resultados</p>
                      <p className="mt-0.5 text-sm">
                        No se encontraron proveedores que coincidan con los filtros aplicados.
                        Prueba con otros criterios de búsqueda.
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : proveedores.map((p) => (
              <TableRow key={p.id} className="hover:bg-muted/20">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-200 text-xs font-semibold text-slate-700">
                      {iniciales(p.razonSocial)}
                    </div>
                    <span className="font-medium">{p.razonSocial}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">{p.cif}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn('font-medium', nivelBadgeCls[p.nivelRiesgo])}
                  >
                    Nivel {p.nivelRiesgo}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-center gap-0.5">
                    <div
                      className={cn(
                        'h-4 w-4 rounded-full',
                        p.cumplimiento === 'cumple' ? 'bg-emerald-500' : 'bg-destructive',
                      )}
                    />
                    <span
                      className={cn(
                        'text-[10px] font-semibold uppercase tracking-wide',
                        p.cumplimiento === 'cumple' ? 'text-emerald-600' : 'text-destructive',
                      )}
                    >
                      {p.cumplimiento === 'cumple' ? 'Cumple' : 'No Cumple'}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs font-semibold uppercase tracking-wide"
                    onClick={() => onVerFicha?.(p.id)}
                  >
                    Ver Ficha
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Footer: conteo + paginación */}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <span className="text-sm text-muted-foreground">
            {total === 0
              ? 'No hay proveedores que coincidan con la búsqueda'
              : `Mostrando ${proveedores.length} de ${total} proveedores`}
          </span>
          {totalPaginas > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={paginaActual <= 1}
                onClick={() => onPaginaChange?.(paginaActual - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {pageList.map((entry, idx) =>
                entry === '…' ? (
                  <span key={`elipsis-${idx}`} className="px-1 text-sm text-muted-foreground">
                    …
                  </span>
                ) : (
                  <Button
                    key={entry}
                    variant={entry === paginaActual ? 'default' : 'ghost'}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => onPaginaChange?.(entry as number)}
                  >
                    {entry}
                  </Button>
                ),
              )}
              <Button
                variant="ghost"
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
    </div>
  )
}
