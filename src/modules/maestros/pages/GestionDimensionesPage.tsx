import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { GestionDimensionesTab } from '../components/GestionDimensionesTab'

export function GestionDimensionesPage() {
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('cae-admin') ?? false

  return <GestionDimensionesTab readOnly={!isAdmin} />
}
