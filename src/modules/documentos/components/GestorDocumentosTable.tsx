import React, { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  IdCard,
  SearchX,
  Shield,
  Stethoscope,
  Truck,
  UploadCloud,
} from 'lucide-react'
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
// Reutilizamos el tipo de nivel de riesgo ya definido en CargarDocumentoPage
// (A/B/C/D, alineado con el catálogo RiskLevel del spec) en lugar de duplicarlo.
import type { NivelRiesgo } from '../pages/CargarDocumentoPage'

// ── Tipos ──────────────────────────────────────────────────────────────────────

export type EstadoDocumento = 'CADUCADO' | 'APROBADO' | 'PENDIENTE' | 'RECHAZADO'
export type TipoDocumento = 'Legal/Fiscal' | 'Licencia' | 'Técnico' | 'Seguro' | 'Salud'
export type TipoSujeto = 'empresa' | 'persona' | 'vehiculo'

// Dimensión (tipo de recurso/sujeto) tal como la ofrece el combo de filtro. Mapea
// sobre `tipoSujeto` (empresa→proveedor, persona→trabajador, vehiculo→maquinaria).
// `contrato` se ofrece como opción preparada aunque hoy el mock no tenga filas de
// ese tipo (se mapearía a un futuro `tipoSujeto` de contrato / resourceType CONTRACT).
export type Dimension = 'proveedor' | 'trabajador' | 'maquinaria' | 'contrato'

export type { NivelRiesgo }

export interface DocumentoListItem {
  id: string
  nombre: string
  codigo: string
  tipo: TipoDocumento
  sujetoNombre: string
  tipoSujeto: TipoSujeto
  fechaVencimiento: string
  estado: EstadoDocumento
  // Nivel de riesgo del recurso asociado (catálogo RiskLevel A/B/C/D del spec).
  // Opcional: no todas las filas del mock lo pueblan y el filtro lo ignora si falta.
  nivelRiesgo?: NivelRiesgo
}

export interface KpiDocumentos {
  total: number
  caducados: number
  pendientesRevision: number
  proximosVencer: number
}

export interface FiltrosDocumentos {
  texto: string
  estado: string
  // Filtros nuevos. Cadena vacía = "sin filtro" (mismo criterio que `texto`/`estado`).
  dimension: string
  tipoDocumental: string
  proveedor: string
  nivelRiesgo: string
  vencDesde: string
  vencHasta: string
}

interface GestorDocumentosTableProps {
  documentos: DocumentoListItem[]
  total: number
  paginaActual: number
  totalPaginas: number
  filtroTexto?: string
  filtroEstado?: string
  filtroDimension?: string
  filtroTipoDocumental?: string
  filtroProveedor?: string
  filtroNivelRiesgo?: string
  filtroVencDesde?: string
  filtroVencHasta?: string
  filtroActivoBadge?: string
  kpis?: KpiDocumentos
  onBuscar?: (filtros: FiltrosDocumentos) => void
  onPaginaChange?: (pagina: number) => void
  onVerDetalle?: (id: string) => void
  onDescargar?: (id: string) => void
  onCargarNuevaVersion?: (doc: DocumentoListItem) => void
  className?: string
}

// ── Configuración visual ──────────────────────────────────────────────────────

// Formateador de miles. `useGrouping: true` fuerza el separador también en números
// de 4 cifras (2.841); sin él, el CLDR de es-ES omite el punto en 4 dígitos
// (minimumGroupingDigits=2) y renderizaría "2841". El diseño exige separador siempre.
const NUM_ES = new Intl.NumberFormat('es-ES', { useGrouping: true })

const estadoBadgeCls: Record<EstadoDocumento, string> = {
  CADUCADO: 'bg-rose-100 text-rose-700 border-rose-200',
  APROBADO: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  PENDIENTE: 'bg-slate-100 text-slate-600 border-slate-200',
  RECHAZADO: 'bg-destructive text-destructive-foreground border-transparent',
}

const tipoIcono: Record<TipoDocumento, typeof FileText> = {
  'Legal/Fiscal': FileText,
  Licencia: IdCard,
  Técnico: Truck,
  Seguro: Shield,
  Salud: Stethoscope,
}

const tipoIconoBg: Record<TipoDocumento, string> = {
  'Legal/Fiscal': 'bg-rose-100 text-rose-600',
  Licencia: 'bg-blue-100 text-blue-600',
  Técnico: 'bg-slate-100 text-slate-600',
  Seguro: 'bg-purple-100 text-purple-600',
  Salud: 'bg-emerald-100 text-emerald-600',
}

const ESTADOS_FILTRO: { value: string; label: string }[] = [
  { value: '__todos__', label: 'Todos' },
  { value: 'CADUCADO', label: 'Caducado' },
  { value: 'APROBADO', label: 'Aprobado' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'RECHAZADO', label: 'Rechazado' },
]

// Dimensión (resourceType): mapea sobre `tipoSujeto`. "Contrato" queda preparada
// aunque hoy no haya filas de ese tipo en el mock (resourceType CONTRACT del spec).
const DIMENSIONES_FILTRO: { value: string; label: string }[] = [
  { value: '__todos__', label: 'Todas' },
  { value: 'proveedor', label: 'Proveedor' },
  { value: 'trabajador', label: 'Trabajador' },
  { value: 'maquinaria', label: 'Maquinaria' },
  { value: 'contrato', label: 'Contrato' },
]

// Tipo documental: las 5 categorías del campo `tipo` de DocumentoListItem.
const TIPOS_DOCUMENTALES_FILTRO: { value: string; label: string }[] = [
  { value: '__todos__', label: 'Todos' },
  { value: 'Legal/Fiscal', label: 'Legal/Fiscal' },
  { value: 'Licencia', label: 'Licencia' },
  { value: 'Técnico', label: 'Técnico' },
  { value: 'Seguro', label: 'Seguro' },
  { value: 'Salud', label: 'Salud' },
]

// Nivel de riesgo (RiskLevel A/B/C/D — A el más elevado).
const NIVELES_RIESGO_FILTRO: { value: string; label: string }[] = [
  { value: '__todos__', label: 'Todos' },
  { value: 'A', label: 'Nivel A' },
  { value: 'B', label: 'Nivel B' },
  { value: 'C', label: 'Nivel C' },
  { value: 'D', label: 'Nivel D' },
]


function isExpired(fecha: string): boolean {
  return new Date(fecha) < new Date()
}

function formatFecha(fecha: string): string {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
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

// ── Componente ────────────────────────────────────────────────────────────────

export function GestorDocumentosTable({
  documentos,
  total,
  paginaActual,
  totalPaginas,
  filtroTexto = '',
  filtroEstado = '',
  filtroDimension = '',
  filtroTipoDocumental = '',
  filtroProveedor = '',
  filtroNivelRiesgo = '',
  filtroVencDesde = '',
  filtroVencHasta = '',
  filtroActivoBadge,
  kpis,
  onBuscar,
  onPaginaChange,
  onVerDetalle,
  onDescargar,
  onCargarNuevaVersion,
  className,
}: GestorDocumentosTableProps) {
  // Draft local por filtro: patrón batch. No se relanza la consulta al cambiar cada
  // selector; los filtros se confirman todos juntos en handleBuscar (Aplicar / Enter).
  const [draftTexto, setDraftTexto] = useState(filtroTexto)
  const [draftEstado, setDraftEstado] = useState(filtroEstado || '__todos__')
  const [draftDimension, setDraftDimension] = useState(filtroDimension || '__todos__')
  const [draftTipoDocumental, setDraftTipoDocumental] = useState(
    filtroTipoDocumental || '__todos__',
  )
  const [draftProveedor, setDraftProveedor] = useState(filtroProveedor)
  const [draftNivelRiesgo, setDraftNivelRiesgo] = useState(filtroNivelRiesgo || '__todos__')
  const [draftVencDesde, setDraftVencDesde] = useState(filtroVencDesde)
  const [draftVencHasta, setDraftVencHasta] = useState(filtroVencHasta)

  function handleBuscar() {
    onBuscar?.({
      texto: draftTexto,
      estado: draftEstado === '__todos__' ? '' : draftEstado,
      dimension: draftDimension === '__todos__' ? '' : draftDimension,
      tipoDocumental: draftTipoDocumental === '__todos__' ? '' : draftTipoDocumental,
      proveedor: draftProveedor,
      nivelRiesgo: draftNivelRiesgo === '__todos__' ? '' : draftNivelRiesgo,
      vencDesde: draftVencDesde,
      vencHasta: draftVencHasta,
    })
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleBuscar()
  }

  const pageList = buildPageList(paginaActual, totalPaginas)

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Filtros */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-56 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Búsqueda</label>
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Nombre de documento o ID..."
                value={draftTexto}
                onChange={(e) => setDraftTexto(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>

          <div className="flex min-w-52 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Proveedor</label>
            <Input
              placeholder="Buscar proveedor..."
              value={draftProveedor}
              onChange={(e) => setDraftProveedor(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="flex min-w-44 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Dimensión</label>
            <Select value={draftDimension} onValueChange={setDraftDimension}>
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                {DIMENSIONES_FILTRO.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-44 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Tipo documental</label>
            <Select value={draftTipoDocumental} onValueChange={setDraftTipoDocumental}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_DOCUMENTALES_FILTRO.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-44 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Nivel de riesgo</label>
            <Select value={draftNivelRiesgo} onValueChange={setDraftNivelRiesgo}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                {NIVELES_RIESGO_FILTRO.map((n) => (
                  <SelectItem key={n.value} value={n.value}>
                    {n.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-44 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Estado</label>
            <Select value={draftEstado} onValueChange={setDraftEstado}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                {ESTADOS_FILTRO.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-40 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Vence desde</label>
            <Input
              type="date"
              value={draftVencDesde}
              onChange={(e) => setDraftVencDesde(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="flex min-w-40 flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">Vence hasta</label>
            <Input
              type="date"
              value={draftVencHasta}
              onChange={(e) => setDraftVencHasta(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <Button
            className="shrink-0 bg-foreground text-background hover:bg-foreground/90"
            onClick={handleBuscar}
          >
            <Filter className="mr-1.5 h-4 w-4" />
            Aplicar
          </Button>
        </div>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Nombre del Documento
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Tipo</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Sujeto / Asunto
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Fecha de Vencimiento
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Estado</TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <SearchX className="h-10 w-10 opacity-40" />
                    <div>
                      <p className="font-medium text-foreground">Sin resultados</p>
                      <p className="mt-0.5 text-sm">
                        No se encontraron documentos que coincidan con los filtros aplicados.
                        Prueba con otros criterios de búsqueda.
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              documentos.map((doc) => {
                const Icono = tipoIcono[doc.tipo] ?? FileText
                const expired = isExpired(doc.fechaVencimiento)
                return (
                  <TableRow key={doc.id} className="hover:bg-muted/20">
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                            tipoIconoBg[doc.tipo],
                          )}
                        >
                          <Icono className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium leading-tight">{doc.nombre}</p>
                          <p className="text-xs text-muted-foreground">{doc.codigo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{doc.tipo}</TableCell>
                    <TableCell className="text-sm">{doc.sujetoNombre}</TableCell>
                    <TableCell
                      className={cn(
                        'text-sm font-medium',
                        expired ? 'text-rose-600' : 'text-foreground',
                      )}
                    >
                      {formatFecha(doc.fechaVencimiento)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn('text-xs font-semibold', estadoBadgeCls[doc.estado])}
                      >
                        {doc.estado}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs font-semibold uppercase tracking-wide"
                          onClick={() => onVerDetalle?.(doc.id)}
                        >
                          Ver Detalle
                        </Button>
                        {onCargarNuevaVersion && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Cargar nueva versión"
                            aria-label={`Cargar nueva versión de ${doc.nombre}`}
                            onClick={() => onCargarNuevaVersion(doc)}
                          >
                            <UploadCloud className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => onDescargar?.(doc.id)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>

        {/* Footer: conteo + paginación */}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <span className="text-sm text-muted-foreground">
            {total === 0
              ? 'No hay documentos que coincidan con la búsqueda'
              : `Mostrando ${(paginaActual - 1) * 5 + 1}–${Math.min(paginaActual * 5, total)} de ${NUM_ES.format(total)} documentos`}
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

      {/* KPI cards */}
      {kpis && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Total Documentos
            </p>
            <p className="mt-1 text-3xl font-bold">{NUM_ES.format(kpis.total)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Caducados
            </p>
            <p className="mt-1 text-3xl font-bold text-rose-600">{kpis.caducados}</p>
            <p className="text-xs text-rose-500 font-medium">Urgente</p>
          </Card>
          <Card className="border-foreground p-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Pendientes Revisión
            </p>
            <p className="mt-1 text-3xl font-bold">{kpis.pendientesRevision}</p>
            <p className="text-xs text-muted-foreground">Cola de trabajo</p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Próximos a Vencer
            </p>
            <p className="mt-1 text-3xl font-bold">{kpis.proximosVencer}</p>
            <p className="text-xs text-amber-600 font-medium">&lt; 30 días</p>
          </Card>
        </div>
      )}

      {/* Badge de filtro activo (se muestra cuando hay un filtro preset desde fuera) */}
      {filtroActivoBadge && (
        <div className="flex justify-end">
          <Badge
            variant="outline"
            className="border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium"
          >
            <Filter className="mr-1 h-3 w-3" />
            Filtro Activo: {filtroActivoBadge}
          </Badge>
        </div>
      )}
    </div>
  )
}
