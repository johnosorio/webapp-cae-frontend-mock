import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Truck,
  UploadCloud,
  Users,
  XCircle,
} from 'lucide-react'
import type { ElementType } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Nivel de riesgo: paleta copiada de ListadoProveedoresTable para mantener
// coherencia visual del badge entre el listado y la ficha de detalle.
type NivelRiesgo = 'A' | 'B' | 'C' | 'D'

const nivelBadgeCls: Record<NivelRiesgo, string> = {
  A: 'border-amber-300 text-amber-700 bg-amber-50',
  B: 'border-blue-200 text-blue-700 bg-blue-50',
  C: 'border-slate-200 text-slate-600 bg-slate-50',
  D: 'border-slate-200 text-slate-500 bg-slate-50',
}

// Mapa resourceType → icono lucide (fallback a FileText si es desconocido).
// Mantiene el contrato de datos desacoplado del paquete de iconos.
const ICONOS_RECURSO: Record<string, ElementType> = {
  SUPPLIER: Building2,
  WORKER: Users,
  MACHINERY: Truck,
  CONTRACT: FileText,
}

/**
 * Contador dinámico de entidades de una dimensión multi-entidad.
 * Solo se renderizan los que tienen al menos una entidad (valor > 0).
 */
export interface Contador {
  resourceType: string
  label: string // "Trabajadores", "Maquinaria"
  valor: number // número de entidades
  icono?: string // nombre de lucide icon (reservado; el icono se deriva de resourceType)
}

export interface FichaProveedorHeaderProps {
  razonSocial: string
  cif: string
  nivelRiesgo: NivelRiesgo
  estadoGlobal: 'cumple' | 'no_cumple'
  contadores: Contador[]
  onVolver?: () => void
  onCargarDocumento?: () => void
}

export function FichaProveedorHeader({
  razonSocial,
  cif,
  nivelRiesgo,
  estadoGlobal,
  contadores,
  onVolver,
  onCargarDocumento,
}: FichaProveedorHeaderProps) {
  const cumple = estadoGlobal === 'cumple'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1 text-sm font-medium text-muted-foreground"
          onClick={onVolver}
        >
          <ChevronLeft className="h-4 w-4" />
          Volver
        </Button>
        {onCargarDocumento && (
          <Button
            variant="default"
            size="sm"
            className="gap-1.5 bg-[#003399] text-white hover:bg-[#002277]"
            onClick={onCargarDocumento}
          >
            <UploadCloud className="h-4 w-4" />
            Cargar documento
          </Button>
        )}
      </div>

      <Card
        className={cn(
          // Borde izquierdo grueso que codifica el estado global de cumplimiento.
          'overflow-hidden border-l-4 p-0',
          cumple ? 'border-l-emerald-500' : 'border-l-rose-500',
        )}
      >
        <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center">
          {/* Izquierda: estado global de cumplimiento */}
          <div className="flex items-center gap-4 md:w-1/2 md:border-r md:pr-6">
            {cumple ? (
              <CheckCircle2 className="h-12 w-12 shrink-0 text-emerald-500" />
            ) : (
              <XCircle className="h-12 w-12 shrink-0 text-rose-500" />
            )}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Estado global actual
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'w-fit text-sm font-bold',
                  cumple
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700',
                )}
              >
                {cumple ? 'CUMPLE' : 'NO CUMPLE'}
              </Badge>
              <p className="mt-1 text-sm text-muted-foreground">
                {cumple ? (
                  <>
                    El proveedor <strong className="text-foreground">{razonSocial}</strong> está
                    autorizado para el acceso a todos los centros operativos.
                  </>
                ) : (
                  <>
                    El proveedor <strong className="text-foreground">{razonSocial}</strong> presenta
                    incumplimientos que requieren atención.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Derecha: metadatos de la empresa */}
          <div className="flex flex-col gap-3 md:w-1/2 md:pl-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold leading-tight">{razonSocial}</h2>
              <Badge
                variant="outline"
                className={cn('font-medium', nivelBadgeCls[nivelRiesgo])}
              >
                Nivel {nivelRiesgo}
              </Badge>
            </div>
            <code className="w-fit rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
              {cif}
            </code>
            {/* Contadores dinámicos: solo las dimensiones con entidades reales.
                Si no hay ninguno (p.ej. nivel D con solo SUPPLIER), no se
                renderiza nada — sin contadores en cero ni huecos vacíos. */}
            {contadores.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {contadores.map((c) => {
                  const Icono = ICONOS_RECURSO[c.resourceType] ?? FileText
                  return (
                    <div key={c.resourceType} className="flex items-center gap-2">
                      <Icono className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        <span className="font-semibold text-foreground">{c.valor}</span>{' '}
                        <span className="text-muted-foreground">{c.label.toLowerCase()}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}
