import { Building2, ChevronRight, Truck, User } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DimensionCumplimiento } from './EntidadesDimensionList'

// El tipo canónico vive en EntidadesDimensionList; se reexporta aquí para no
// romper a quienes lo importan desde el sidebar.
export type { DimensionCumplimiento }

export interface CumplimientoDimensionesSidebarProps {
  dimensiones: DimensionCumplimiento[]
  dimensionActiva: string // id de la dimensión seleccionada
  onSeleccionar: (id: string) => void
}

// Mapa de nombres lógicos de icono → componente lucide. Mantiene el contrato
// de datos desacoplado del paquete de iconos (props.icono es un string).
const ICONOS: Record<string, typeof Building2> = {
  building2: Building2,
  user: User,
  truck: Truck,
}

// Estilo del borde izquierdo grueso del item activo según su estado.
const bordeActivoCls: Record<DimensionCumplimiento['estado'], string> = {
  cumple: 'border-l-emerald-500',
  no_cumple: 'border-l-rose-500',
  na: 'border-l-slate-300',
}

const subtextoCls: Record<DimensionCumplimiento['estado'], string> = {
  cumple: 'text-emerald-600',
  no_cumple: 'text-rose-600',
  na: 'text-muted-foreground',
}

function subtexto(dim: DimensionCumplimiento): string {
  if (dim.estado === 'na') return 'N/A'
  // Multi-entidad: el subtexto cuenta entidades, no documentos.
  if (dim.esMultiEntidad && dim.entidadesTotal !== undefined) {
    const cumplen = dim.entidadesCumplen ?? 0
    if (dim.estado === 'cumple') return `CUMPLE (${cumplen}/${dim.entidadesTotal})`
    return `NO CUMPLE (${dim.entidadesTotal - cumplen}/${dim.entidadesTotal})`
  }
  // SUPPLIER flat: contadores por documentos.
  if (dim.estado === 'cumple') return 'CUMPLE'
  return `NO CUMPLE (${dim.faltantes})`
}

export function CumplimientoDimensionesSidebar({
  dimensiones,
  dimensionActiva,
  onSeleccionar,
}: CumplimientoDimensionesSidebarProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        Cumplimiento por dimensión
      </span>
      <Card className="overflow-hidden p-0">
        <ul className="divide-y">
          {dimensiones.map((dim) => {
            const Icono = (dim.icono && ICONOS[dim.icono]) || Building2
            const activa = dim.id === dimensionActiva
            return (
              <li key={dim.id}>
                <button
                  type="button"
                  className={cn(
                    'flex w-full items-center gap-3 border-l-4 px-4 py-3 text-left transition-colors',
                    activa
                      ? cn('bg-muted', bordeActivoCls[dim.estado])
                      : 'border-l-transparent hover:bg-muted/40',
                  )}
                  onClick={() => onSeleccionar(dim.id)}
                  aria-current={activa ? 'true' : undefined}
                >
                  <Icono className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <div className="flex flex-1 flex-col gap-0.5">
                    <span className="text-sm font-bold uppercase tracking-wide">{dim.label}</span>
                    <span
                      className={cn(
                        'text-xs font-semibold uppercase tracking-wide',
                        subtextoCls[dim.estado],
                      )}
                    >
                      {subtexto(dim)}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
