import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { NivelesRiesgoTable } from '../components/NivelesRiesgoTable'
import type { NivelRiesgo } from '../types'

// TODO: reemplazar con useQuery → GET /bff/maestros/niveles-riesgo
const NIVELES_MOCK: NivelRiesgo[] = [
  {
    id: 'A',
    etiqueta: 'A - Crítico',
    descripcion: 'Máximo nivel de exigencia. Actividades con riesgo grave e inminente para la seguridad de personas.',
  },
  {
    id: 'B',
    etiqueta: 'B - Alto',
    descripcion: 'Actividades con riesgo significativo que requieren controles estrictos y supervisión continua.',
  },
  {
    id: 'C',
    etiqueta: 'C - Medio',
    descripcion: 'Actividades con riesgo moderado bajo supervisión habitual y documentación estándar.',
  },
  {
    id: 'D',
    etiqueta: 'D - Bajo',
    descripcion: 'Actividades con riesgo bajo que requieren documentación básica de cumplimiento.',
  },
]

export function NivelesRiesgoPage() {
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('cae-admin') ?? false

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Niveles de Riesgo</h2>
        <p className="text-sm text-muted-foreground">
          Clasificación de riesgo A–D asignada a cada proveedor. Los identificadores son fijos por
          normativa; solo se puede editar la etiqueta y descripción de cada nivel.
        </p>
      </div>
      <NivelesRiesgoTable niveles={NIVELES_MOCK} readOnly={!isAdmin} />
    </div>
  )
}
