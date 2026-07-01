import { ChevronRight, SearchX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// ── Tipos compartidos del dominio de dimensiones ────────────────────────────────
// Este archivo es el origen canónico de los tipos de dimensión: SUPPLIER es una
// dimensión "flat" (una sola entidad = la empresa); el resto son multi-entidad
// (N trabajadores, M vehículos, K contratos), cada uno con su propio resourceId.

// Tipo de recurso: SUPPLIER es flat; el resto son multi-entidad. Se deja abierto
// con `string` para soportar dimensiones dinámicas servidas por el backend.
export type TipoRecurso = 'SUPPLIER' | 'WORKER' | 'MACHINERY' | 'CONTRACT' | string

// Una entidad concreta dentro de una dimensión (un trabajador, un vehículo, un
// contrato). El usuario la selecciona antes de ver sus documentos.
export interface EntidadDimension {
  entityId: string // resourceId: W-001, MAQ-001, C-001
  entityName: string // "Juan García Pérez", "Furgoneta Renault · 4321-KLS"
  entitySubtitle?: string // DNI para worker, matrícula + modelo para machinery
  estado: 'cumple' | 'no_cumple' | 'na'
  obligatorios: number // nº de OB en la matriz para esta entidad
  cumplidos: number
  faltantes: number
}

// Dimensión de cumplimiento. Para SUPPLIER (flat) cuentan los contadores de
// documentos; para multi-entidad cuentan los contadores de entidades.
export interface DimensionCumplimiento {
  id: string // resourceType en minúsculas: 'supplier', 'worker', 'machinery'
  resourceType: TipoRecurso // 'SUPPLIER' | 'WORKER' | 'MACHINERY' | 'CONTRACT'
  label: string // "Proveedor", "Trabajadores", "Maquinaria"
  icono?: string // nombre de lucide icon
  estado: 'cumple' | 'no_cumple' | 'na'
  esMultiEntidad: boolean // false = SUPPLIER, true = WORKER/MACHINERY/CONTRACT
  // Para SUPPLIER (flat): contadores de documentos.
  obligatorios: number
  cumplidos: number
  faltantes: number
  // Para multi-entidad: contadores de entidades.
  entidadesTotal?: number // total de entidades (12 trabajadores)
  entidadesCumplen?: number // entidades que cumplen (10)
}

export interface EntidadesDimensionListProps {
  dimensionLabel: string // "Trabajadores", "Maquinaria"
  entidades: EntidadDimension[]
  onVerDocumentos: (entidad: EntidadDimension) => void
}

// ── Configuración visual ────────────────────────────────────────────────────────

// Paleta de badges de estado de entidad. Alineada con la del resto de la ficha:
// emerald = cumple, rose = no cumple, gris = no aplica.
const estadoBadgeCls: Record<EntidadDimension['estado'], string> = {
  cumple: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  no_cumple: 'bg-rose-100 text-rose-700 border-rose-200',
  na: 'bg-slate-100 text-slate-600 border-slate-200',
}

const estadoLabel: Record<EntidadDimension['estado'], string> = {
  cumple: 'CUMPLE',
  no_cumple: 'NO CUMPLE',
  na: 'N/A',
}

// ── Componente ────────────────────────────────────────────────────────────────

export function EntidadesDimensionList({
  dimensionLabel,
  entidades,
  onVerDocumentos,
}: EntidadesDimensionListProps) {
  const cumplen = entidades.filter((e) => e.estado === 'cumple').length
  const noCumplen = entidades.filter((e) => e.estado === 'no_cumple').length

  return (
    <Card className="overflow-hidden p-0">
      {/* Header del card: total de entidades + resumen por estado */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <h3 className="text-base font-semibold">
            {dimensionLabel} · {entidades.length}{' '}
            {entidades.length === 1 ? 'entidad' : 'entidades'}
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Selecciona una entidad para revisar su documentación.
          </p>
        </div>
        {entidades.length > 0 && (
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              {cumplen} Cumplen
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              {noCumplen} No cumplen
            </span>
          </div>
        )}
      </div>

      {entidades.length === 0 ? (
        // Empty state: dimensión sin entidades registradas.
        <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
          <SearchX className="h-10 w-10 opacity-40" />
          <p className="font-medium text-foreground">
            Sin entidades registradas para esta dimensión
          </p>
        </div>
      ) : (
        <ul className="divide-y">
          {entidades.map((entidad) => (
            <li
              key={entidad.entityId}
              className={cn(
                'flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/20',
                // Borde izquierdo rose para entidades en incumplimiento, guía la atención.
                entidad.estado === 'no_cumple' && 'border-l-4 border-l-rose-500 bg-rose-50/40',
              )}
            >
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="font-medium leading-tight">{entidad.entityName}</span>
                {entidad.entitySubtitle && (
                  <span className="text-xs text-muted-foreground">{entidad.entitySubtitle}</span>
                )}
                {entidad.estado === 'no_cumple' && (
                  <span className="mt-0.5 text-xs font-medium text-rose-600">
                    {entidad.faltantes}{' '}
                    {entidad.faltantes === 1 ? 'doc pendiente' : 'docs pendientes'}
                  </span>
                )}
              </div>
              <Badge
                variant="outline"
                className={cn('shrink-0 text-xs font-semibold', estadoBadgeCls[entidad.estado])}
              >
                {estadoLabel[entidad.estado]}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 gap-1 text-xs font-semibold uppercase tracking-wide"
                onClick={() => onVerDocumentos(entidad)}
              >
                Ver documentos
                <ChevronRight className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
