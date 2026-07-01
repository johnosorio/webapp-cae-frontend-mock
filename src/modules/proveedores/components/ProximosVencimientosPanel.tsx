import { AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface VencimientoProximo {
  documentoId: string
  nombre: string
  dimensionLabel: string
  fechaVencimiento: string // 'YYYY-MM-DD'
  diasRestantes: number // negativo = ya caducado
}

export interface ProximosVencimientosPanelProps {
  vencimientos: VencimientoProximo[]
}

/** Texto y color del contador de días según la urgencia del vencimiento.
 *  <=0 → caducado (rose); 1-7 → crítico (rose); 8-30 → aviso (warning). */
function plazoCls(dias: number): string {
  if (dias <= 7) return 'text-rose-600'
  if (dias <= 30) return 'text-warning'
  return 'text-muted-foreground'
}

function plazoLabel(dias: number): string {
  if (dias <= 0) return `${dias} días · CADUCADO`
  return `${dias} días`
}

export function ProximosVencimientosPanel({ vencimientos }: ProximosVencimientosPanelProps) {
  // Sin vencimientos próximos no hay panel que mostrar.
  if (vencimientos.length === 0) return null

  return (
    <Card className="border-orange-200 bg-orange-50 p-0">
      <div className="flex items-center gap-2 border-b border-orange-200 px-5 py-3">
        <AlertTriangle className="h-4 w-4 text-warning" />
        <span className="text-xs font-semibold uppercase tracking-wide text-warning-foreground">
          Próximos vencimientos
        </span>
      </div>
      <ul className="divide-y divide-orange-200">
        {vencimientos.map((v) => (
          <li
            key={v.documentoId}
            className="flex items-center justify-between gap-4 px-5 py-2.5"
          >
            <span className="text-sm">
              <span className="font-medium text-foreground">{v.nombre}</span>{' '}
              <span className="text-muted-foreground">({v.dimensionLabel})</span>
            </span>
            <span className={cn('shrink-0 text-sm font-semibold', plazoCls(v.diasRestantes))}>
              {plazoLabel(v.diasRestantes)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
