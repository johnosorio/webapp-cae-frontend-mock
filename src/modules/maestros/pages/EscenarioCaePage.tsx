import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { EscenarioCaeTable } from '../components/EscenarioCaeTable'
import type { EscenarioCAE } from '../types'

// TODO: reemplazar con useQuery → GET /bff/maestros/escenarios
const ESCENARIOS_MOCK: EscenarioCAE[] = [
  { id: 'SC-P01', codigo: 'SC-P01', label: 'Construcción con proyecto', activo: true },
  { id: 'SC-P02', codigo: 'SC-P02', label: 'Construcción sin proyecto', activo: true },
  { id: 'SC-P03', codigo: 'SC-P03', label: 'Empresario principal', activo: true },
  { id: 'SC-P04', codigo: 'SC-P04', label: 'Empresario titular', activo: true },
  { id: 'SC-P05', codigo: 'SC-P05', label: 'Centro ajeno', activo: true },
  { id: 'SC-P06', codigo: 'SC-P06', label: 'Titular sin trabajadores ONTIME', activo: false },
  { id: 'SC-P07', codigo: 'SC-P07', label: 'Cesión de equipos', activo: true },
]

export function EscenarioCaePage() {
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('cae-admin') ?? false

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Escenarios CAE</h2>
        <p className="text-sm text-muted-foreground">
          Escenarios de coordinación de actividades empresariales disponibles en la Matriz
          Normativa. Solo los activos aparecen como opción de filtro.
        </p>
      </div>
      <EscenarioCaeTable escenarios={ESCENARIOS_MOCK} readOnly={!isAdmin} />
    </div>
  )
}
