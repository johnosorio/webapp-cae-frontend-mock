/**
 * Pantalla de "Estado del sistema" del Portal CAE.
 *
 * Consume GET /bff/api/admin/system-status (BFF → core-api/SystemStatusService)
 * y renderiza, por servicio, un Card con:
 *   - Estado agregado UP/DOWN/DEGRADED/UNKNOWN como Badge.
 *   - Versión + SHA + entorno (info.app.* + build-info).
 *   - Lista de dependencias externas (BD, upstream APIs).
 *   - Lista de feature flags activos.
 *
 * Refresca cada 30 s vía TanStack Query refetchInterval para dar un feedback
 * casi en tiempo real sin polling agresivo. Se monta dentro del layout
 * MaestrosPage como tab "Estado del sistema" (/maestros/estado).
 */
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  getSystemStatus,
  type ServiceStatus,
  type SystemDependency,
} from '@shared/services/cae';

// El backend devuelve estos status como string libre. Mantenemos un union
// estricto en el tipo y un mapeo de color seguro por defecto.
type Status = 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';

const STATUS_CLASSES: Record<Status, string> = {
  UP: 'bg-green-100 text-green-800',
  DEGRADED: 'bg-yellow-100 text-yellow-800',
  DOWN: 'bg-red-100 text-red-800',
  UNKNOWN: 'bg-gray-100 text-gray-800',
};

function StatusBadge({ status }: { status: string }) {
  // Si llega un valor inesperado, fallback a UNKNOWN para no romper el render.
  const normalized = (Object.keys(STATUS_CLASSES) as Status[]).includes(status as Status)
    ? (status as Status)
    : 'UNKNOWN';
  return <Badge className={STATUS_CLASSES[normalized]}>{normalized}</Badge>;
}

function DependencyRow({ dep }: { dep: SystemDependency }) {
  return (
    <div className="flex items-center gap-3 py-1 text-sm">
      <StatusBadge status={dep.status} />
      <span className="font-mono text-xs text-muted-foreground w-32 truncate">{dep.name}</span>
      {dep.detail && (
        <span className="text-xs text-muted-foreground truncate">{dep.detail}</span>
      )}
    </div>
  );
}

function FeatureFlagRow({ name, value }: { name: string; value: boolean | string }) {
  // Considera "encendido" si es booleano true o string "true"/un valor textual no vacío
  // distinto de "false". Esto cubre auth-mode = "simulated" como informativo (sin verde).
  const isBooleanOn = value === true || value === 'true';
  return (
    <div className="flex items-center gap-3 py-0.5 text-sm">
      <span className={`w-2 h-2 rounded-full ${isBooleanOn ? 'bg-green-500' : 'bg-gray-300'}`} />
      <span className="font-mono text-xs">{name}</span>
      <span className={`text-xs ${isBooleanOn ? 'text-green-700' : 'text-muted-foreground'}`}>
        {String(value)}
      </span>
    </div>
  );
}

function ServiceCard({ svc }: { svc: ServiceStatus }) {
  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-sm font-mono">{svc.name}</CardTitle>
            {svc.actuatorUrl && (
              <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">{svc.actuatorUrl}</p>
            )}
          </div>
          <StatusBadge status={svc.status} />
        </div>
        <div className="flex gap-4 text-xs text-muted-foreground mt-1">
          {svc.version && <span>v{svc.version}</span>}
          {svc.sha && <span className="font-mono">{svc.sha.slice(0, 7)}</span>}
          {svc.env && <span className="uppercase">{svc.env}</span>}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {svc.dependencies && svc.dependencies.length > 0 && (
          <div className="mb-3">
            <p className="text-xs font-medium text-muted-foreground mb-1">Dependencias</p>
            {svc.dependencies.map((d) => (
              <DependencyRow key={d.name} dep={d} />
            ))}
          </div>
        )}
        {svc.featureFlags && Object.keys(svc.featureFlags).length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Feature flags</p>
            {Object.entries(svc.featureFlags).map(([k, v]) => (
              <FeatureFlagRow key={k} name={k} value={v} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SystemStatusPage() {
  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ['system-status'],
    queryFn: getSystemStatus,
    // 30 s: suficiente para refresco casi-real-time sin saturar el BFF
    // ni el endpoint /actuator/health del core-api.
    refetchInterval: 30_000,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Estado del sistema</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Estado de servicios, conexiones y feature flags. Se actualiza cada 30 s.
          </p>
        </div>
        {dataUpdatedAt > 0 && (
          <span className="text-xs text-muted-foreground">
            Actualizado: {new Date(dataUpdatedAt).toLocaleTimeString('es-ES')}
          </span>
        )}
      </div>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <Alert>
          <AlertDescription>
            No se pudo obtener el estado del sistema. Comprueba que el backend está activo.
          </AlertDescription>
        </Alert>
      )}

      {data && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.services.map((svc) => (
            <ServiceCard key={svc.name} svc={svc} />
          ))}
        </div>
      )}
    </div>
  );
}
