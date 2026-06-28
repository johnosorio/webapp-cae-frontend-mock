/**
 * AlertasSchedulerPage — Consola admin del scheduler de alertas T1/T2.
 *
 * Ruta: /maestros/alertas-scheduler (protegida por RequireAdmin).
 *
 * Funciones operativas que cubre:
 *   1. Snapshot del último ciclo (run) con conteos T1/T2 + emails.
 *   2. Estado de feature flags relevantes (scheduler, NOVA, in-app).
 *   3. Filas activas de ShedLock — sirven para diagnosticar locks colgados
 *      tras un crash del alerts-worker (Spring Boot no libera el lock si
 *      el proceso cae con SIGKILL).
 *   4. Botón de disparo manual ("Ejecutar ahora") que invalida las queries
 *      en éxito para que la UI refleje el nuevo run sin esperar al polling.
 *   5. Historial de runs en tabla, con expansión inline del log de emails
 *      de la fila seleccionada (un solo run a la vez para mantener el
 *      payload bajo control).
 *
 * Diseño de fetching:
 *   - `useQuery(['alerts-status'])`  → polling 30 s (cambia con frecuencia).
 *   - `useQuery(['alerts-runs'])`    → polling 60 s (cambia menos).
 *   - `useQuery(['alerts-run-detail', id])` → on-demand, `enabled` por id.
 *   - `useMutation` para el disparo manual con invalidación tras éxito.
 *
 * El polling es deliberadamente más frecuente que en SystemStatusPage para
 * que un operador que acaba de lanzar un run manual vea el resultado sin
 * tener que refrescar a mano. Los endpoints son cacheables y baratos.
 */
import { Fragment, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, Play } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import {
  getAlertsRunDetail,
  getAlertsRuns,
  getAlertsStatus,
  triggerAlertsRecalcular,
  type AlertEmailLogDto,
  type AlertRunDto,
  type AlertsStatusDto,
} from '@shared/services/cae';

// ---------------------------------------------------------------------------
// Estilos de badges por estado de run / email
// ---------------------------------------------------------------------------

// Mapeamos cada estado a clases Tailwind literales (no interpoladas) para
// evitar problemas de safelist con JIT. `RUNNING` añade animate-pulse para
// dar feedback visual de "en curso" sin un spinner separado.
const RUN_STATUS_CLASSES: Record<AlertRunDto['codEstado'], string> = {
  OK: 'bg-green-100 text-green-800',
  ERROR: 'bg-red-100 text-red-800',
  RUNNING: 'bg-yellow-100 text-yellow-800 animate-pulse',
};

const EMAIL_STATUS_CLASSES: Record<AlertEmailLogDto['codEstado'], string> = {
  OK: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
};

function RunStatusBadge({ status }: { status: AlertRunDto['codEstado'] }) {
  return <Badge className={RUN_STATUS_CLASSES[status]}>{status}</Badge>;
}

function EmailStatusBadge({ status }: { status: AlertEmailLogDto['codEstado'] }) {
  return <Badge className={EMAIL_STATUS_CLASSES[status]}>{status}</Badge>;
}

// ---------------------------------------------------------------------------
// Formateo de fechas y duraciones
// ---------------------------------------------------------------------------

/**
 * Formatea una fecha local "YYYY-MM-DDTHH:MM:SS" (sin offset Z) como
 * "DD/MM/YYYY HH:MM:SS" en estilo es-ES. Si la fecha llega null/undefined,
 * devuelve un placeholder "—" para mantener la tabla alineada.
 *
 * NO usamos `new Date(str).toLocale*` porque el string del backend ya está
 * en zona local Madrid; al pasarlo por Date sin zona se reinterpreta como
 * UTC y aparece con +1/+2 h de desfase según horario de verano.
 */
function formatFechaLocal(value: string | null | undefined): string {
  if (!value) return '—';
  // Formato esperado: "2026-05-14T06:00:00" (puede traer ms o no).
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(value);
  if (!match) return value; // Fallback al string crudo si el formato cambia.
  const [, yyyy, mm, dd, hh, mi, ss] = match;
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
}

/** Versión corta sin segundos para cabeceras compactas. */
function formatFechaLocalCorta(value: string | null | undefined): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  const [, yyyy, mm, dd, hh, mi] = match;
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

/**
 * Convierte milisegundos en una representación legible.
 * - < 1000 ms → "850 ms"
 * - 1000 ms..60 s → "1.20 s"
 * - >= 60 s → "1m 23s"
 *
 * Para alertas el rango típico es centenas de ms, pero contemplamos
 * minutos por si un envío masivo NOVA se relentiza.
 */
function formatDuracion(ms: number | null | undefined): string {
  if (ms == null) return '—';
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(2)} s`;
  const totalSeg = Math.floor(ms / 1000);
  const minutos = Math.floor(totalSeg / 60);
  const seg = totalSeg % 60;
  return `${minutos}m ${seg}s`;
}

// ---------------------------------------------------------------------------
// Subcomponentes
// ---------------------------------------------------------------------------

/**
 * Card con el snapshot del último ciclo (lastRun). Si no hay ningún run
 * todavía, mostramos el estado vacío para que el admin sepa que el
 * scheduler está limpio (no es un error).
 */
function LastRunCard({ status }: { status: AlertsStatusDto }) {
  const run = status.lastRun;
  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Último ciclo</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {!run ? (
          <p className="text-sm text-muted-foreground">
            No hay ejecuciones registradas todavía.
          </p>
        ) : (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Estado</dt>
            <dd>
              <RunStatusBadge status={run.codEstado} />
            </dd>
            <dt className="text-muted-foreground">Trigger</dt>
            <dd>
              <span className="font-mono text-xs">
                {run.codTrigger}
                {run.triggerUser ? ` · ${run.triggerUser}` : ''}
              </span>
            </dd>
            <dt className="text-muted-foreground">Inicio</dt>
            <dd className="font-mono text-xs">{formatFechaLocal(run.fecInicio)}</dd>
            <dt className="text-muted-foreground">Duración</dt>
            <dd className="font-mono text-xs">{formatDuracion(run.duracionMs)}</dd>
            <dt className="text-muted-foreground">Alertas T1/T2</dt>
            <dd className="font-mono text-xs">{run.numAlertasT1T2 ?? '—'}</dd>
            <dt className="text-muted-foreground">Emails</dt>
            <dd className="font-mono text-xs">
              <span className="text-green-700">{run.numEmailsSent ?? 0} enviados</span>
              {' · '}
              <span className="text-red-700">{run.numEmailsFailed ?? 0} fallidos</span>
              {' · '}
              <span className="text-muted-foreground">
                {run.numEmailsSuppressed ?? 0} suprimidos
              </span>
            </dd>
            <dt className="text-muted-foreground">Trace</dt>
            <dd className="font-mono text-xs truncate">{run.traceId}</dd>
            {run.desError && (
              <>
                <dt className="text-muted-foreground">Error</dt>
                <dd className="font-mono text-xs text-red-700 break-words">
                  {run.desError}
                </dd>
              </>
            )}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Card con los feature flags relevantes para el scheduler. Cada flag se
 * pinta con un punto verde/gris para evaluación visual rápida — mismo
 * patrón que SystemStatusPage para mantener consistencia.
 */
function FeatureFlagsCard({ status }: { status: AlertsStatusDto }) {
  const flags: Array<{ name: string; value: boolean }> = [
    { name: 'scheduler-enabled', value: status.schedulerEnabled },
    { name: 'nova-enabled', value: status.novaEnabled },
    { name: 'in-app-notifications-enabled', value: status.inAppNotificationsEnabled },
  ];
  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Feature flags</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {flags.map((flag) => (
          <div key={flag.name} className="flex items-center gap-3 py-0.5 text-sm">
            <span
              className={cn(
                'w-2 h-2 rounded-full',
                flag.value ? 'bg-green-500' : 'bg-gray-300',
              )}
            />
            <span className="font-mono text-xs">{flag.name}</span>
            <span
              className={cn(
                'text-xs',
                flag.value ? 'text-green-700' : 'text-muted-foreground',
              )}
            >
              {String(flag.value)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * Tabla pequeña con las filas activas de ShedLock. Si el array está vacío
 * indicamos que no hay locks (estado sano). Cuando hay locks colgados,
 * `lockUntil` < ahora es señal de que un worker murió sin liberar.
 */
function ShedlockTable({ rows }: { rows: AlertsStatusDto['shedlockRows'] }) {
  if (!rows.length) {
    return (
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">ShedLock</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-xs text-muted-foreground">
            Sin locks activos.
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">ShedLock ({rows.length})</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-8 text-xs">Nombre</TableHead>
              <TableHead className="h-8 text-xs">Bloqueado</TableHead>
              <TableHead className="h-8 text-xs">Hasta</TableHead>
              <TableHead className="h-8 text-xs">Por</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="py-1 font-mono text-xs">{row.name}</TableCell>
                <TableCell className="py-1 font-mono text-xs">
                  {formatFechaLocalCorta(row.lockedAt)}
                </TableCell>
                <TableCell className="py-1 font-mono text-xs">
                  {formatFechaLocalCorta(row.lockUntil)}
                </TableCell>
                <TableCell className="py-1 font-mono text-xs truncate max-w-[200px]">
                  {row.lockedBy}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/**
 * Tabla del log de emails de un run. Aparece dentro del bloque expandible
 * de la fila seleccionada en el historial. Cada FAILED se tinta de rojo
 * suave y el mensaje de error se muestra debajo en una sub-fila — preferimos
 * eso a un tooltip porque facilita copiar el texto al clipboard.
 */
function EmailLogTable({ emails }: { emails: AlertEmailLogDto[] }) {
  if (!emails.length) {
    return (
      <p className="text-xs text-muted-foreground py-2">
        Sin emails registrados para este ciclo.
      </p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="h-8 text-xs">#</TableHead>
          <TableHead className="h-8 text-xs">Tipo</TableHead>
          <TableHead className="h-8 text-xs">To</TableHead>
          <TableHead className="h-8 text-xs">Asunto</TableHead>
          <TableHead className="h-8 text-xs">Estado</TableHead>
          <TableHead className="h-8 text-xs">HTTP</TableHead>
          <TableHead className="h-8 text-xs">Envío</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {emails.map((email) => {
          const isFailed = email.codEstado === 'FAILED';
          // Fragment con key explícito: React exige key en items de lista y
          // el shorthand `<>` no admite props. Sin esto saltaría warning y
          // pegaría con reconciliation en re-renders del polling.
          return (
            <Fragment key={email.codEmailLog}>
              <TableRow className={cn(isFailed && 'bg-red-50')}>
                <TableCell className="py-1 font-mono text-xs">
                  {email.codEmailLog}
                </TableCell>
                <TableCell className="py-1 font-mono text-xs">{email.codTipo}</TableCell>
                <TableCell className="py-1 font-mono text-xs truncate max-w-[180px]">
                  {email.desTo ?? '—'}
                </TableCell>
                <TableCell className="py-1 text-xs truncate max-w-[280px]">
                  {email.desSubject ?? '—'}
                </TableCell>
                <TableCell className="py-1">
                  <EmailStatusBadge status={email.codEstado} />
                </TableCell>
                <TableCell className="py-1 font-mono text-xs">
                  {email.numHttpStatus ?? '—'}
                </TableCell>
                <TableCell className="py-1 font-mono text-xs">
                  {formatFechaLocalCorta(email.fecEnvio)}
                </TableCell>
              </TableRow>
              {isFailed && email.desError && (
                <TableRow className="bg-red-50">
                  <TableCell colSpan={7} className="py-1 pl-8 text-xs text-red-700 break-words">
                    <span className="font-medium">Error:</span> {email.desError}
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

export function AlertasSchedulerPage() {
  const queryClient = useQueryClient();
  // Run seleccionado para expandir el log de emails. `null` cuando no hay
  // ninguno abierto (estado por defecto). Click sobre la misma fila la
  // colapsa.
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);

  // Polling 30 s — el status cambia con frecuencia (un run manual se ve casi
  // en directo). Mantenemos refetchOnWindowFocus por defecto de TanStack
  // Query para refrescar al volver a la pestaña.
  const statusQuery = useQuery({
    queryKey: ['alerts-status'],
    queryFn: getAlertsStatus,
    refetchInterval: 30_000,
  });

  // Polling 60 s — el historial cambia menos (un run cada hora típico). El
  // mutation invalida esta query en éxito, así que un disparo manual se
  // refleja al instante sin esperar al intervalo.
  const runsQuery = useQuery({
    queryKey: ['alerts-runs'],
    queryFn: () => getAlertsRuns(50),
    refetchInterval: 60_000,
  });

  // On-demand. `enabled` evita el fetch inicial cuando no hay nada
  // seleccionado.
  const runDetailQuery = useQuery({
    queryKey: ['alerts-run-detail', selectedRunId],
    queryFn: () => getAlertsRunDetail(selectedRunId as number),
    enabled: selectedRunId !== null,
  });

  const recalcularMutation = useMutation({
    mutationFn: triggerAlertsRecalcular,
    onSuccess: (data) => {
      toast.success(
        `Ciclo lanzado · run #${data.codRun} · ${formatDuracion(data.elapsedMs)}`,
      );
      // Refrescamos status (lastRun cambia) y el historial (aparece la nueva
      // fila). El detalle del run no se invalida porque la respuesta del
      // recalcular ya devuelve el codRun; si el admin lo quiere ver expande
      // la fila manualmente.
      queryClient.invalidateQueries({ queryKey: ['alerts-status'] });
      queryClient.invalidateQueries({ queryKey: ['alerts-runs'] });
    },
    onError: () => {
      toast.error('No se pudo lanzar el ciclo de alertas.');
    },
  });

  // Toggle del expander. Si el id ya está abierto, lo cerramos; si no, lo
  // abrimos (cerrando implícitamente el anterior porque solo guardamos uno).
  const toggleSelected = (codRun: number) => {
    setSelectedRunId((current) => (current === codRun ? null : codRun));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Scheduler de alertas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Estado del scheduler T1/T2, feature flags y log de envíos NOVA.
            El estado se actualiza cada 30 s; el historial cada 60 s.
          </p>
        </div>
        <Button
          onClick={() => recalcularMutation.mutate()}
          disabled={recalcularMutation.isPending}
          variant="default"
        >
          <Play className="mr-2 h-4 w-4" />
          {recalcularMutation.isPending ? 'Ejecutando…' : 'Ejecutar ahora'}
        </Button>
      </div>

      {/* Bloque superior: status del scheduler */}
      {statusQuery.isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      )}

      {statusQuery.isError && (
        <Alert>
          <AlertDescription>
            No se pudo obtener el estado del scheduler. Comprueba que el
            servicio de alertas (alerts-worker) está activo.
          </AlertDescription>
        </Alert>
      )}

      {statusQuery.data && (
        <div className="grid gap-4 md:grid-cols-2">
          <LastRunCard status={statusQuery.data} />
          <FeatureFlagsCard status={statusQuery.data} />
          <div className="md:col-span-2">
            <ShedlockTable rows={statusQuery.data.shedlockRows} />
          </div>
        </div>
      )}

      {/* Bloque inferior: historial de runs */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Historial de ejecuciones</h2>
          {runsQuery.dataUpdatedAt > 0 && (
            <span className="text-xs text-muted-foreground">
              Actualizado:{' '}
              {new Date(runsQuery.dataUpdatedAt).toLocaleTimeString('es-ES')}
            </span>
          )}
        </div>

        {runsQuery.isLoading && <Skeleton className="h-64 w-full" />}

        {runsQuery.isError && (
          <Alert>
            <AlertDescription>
              No se pudo obtener el historial de ejecuciones.
            </AlertDescription>
          </Alert>
        )}

        {runsQuery.data && runsQuery.data.length === 0 && (
          <Card className="border-border">
            <CardContent className="py-6">
              <p className="text-sm text-muted-foreground text-center">
                Sin ejecuciones registradas todavía.
              </p>
            </CardContent>
          </Card>
        )}

        {runsQuery.data && runsQuery.data.length > 0 && (
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8" />
                    <TableHead>#</TableHead>
                    <TableHead>Trigger</TableHead>
                    <TableHead>Inicio</TableHead>
                    <TableHead>Duración</TableHead>
                    <TableHead>T1/T2</TableHead>
                    <TableHead>Emails (OK / KO / —)</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runsQuery.data.map((run) => {
                    const isOpen = selectedRunId === run.codRun;
                    // Fragment con key explícito (igual que EmailLogTable):
                    // necesario para que React identifique la fila y su panel
                    // expandido como un único item de lista.
                    return (
                      <Fragment key={run.codRun}>
                        <TableRow
                          className={cn(
                            'cursor-pointer hover:bg-muted/50',
                            isOpen && 'bg-muted/50',
                          )}
                          onClick={() => toggleSelected(run.codRun)}
                        >
                          <TableCell className="py-2">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            {run.codRun}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            {run.codTrigger}
                            {run.triggerUser ? ` · ${run.triggerUser}` : ''}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            {formatFechaLocal(run.fecInicio)}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            {formatDuracion(run.duracionMs)}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            {run.numAlertasT1T2 ?? '—'}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs">
                            <span className="text-green-700">
                              {run.numEmailsSent ?? 0}
                            </span>
                            {' / '}
                            <span className="text-red-700">
                              {run.numEmailsFailed ?? 0}
                            </span>
                            {' / '}
                            <span className="text-muted-foreground">
                              {run.numEmailsSuppressed ?? 0}
                            </span>
                          </TableCell>
                          <TableCell className="py-2">
                            <RunStatusBadge status={run.codEstado} />
                          </TableCell>
                        </TableRow>
                        {isOpen && (
                          <TableRow>
                            <TableCell
                              colSpan={8}
                              className="bg-muted/30 p-4 align-top"
                            >
                              <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                  <h3 className="text-sm font-semibold">
                                    Log de emails · run #{run.codRun}
                                  </h3>
                                  <span className="font-mono text-xs text-muted-foreground">
                                    trace: {run.traceId}
                                  </span>
                                </div>
                                {run.desError && (
                                  <Alert>
                                    <AlertDescription className="text-xs text-red-700 break-words">
                                      {run.desError}
                                    </AlertDescription>
                                  </Alert>
                                )}
                                {runDetailQuery.isLoading && (
                                  <Skeleton className="h-24 w-full" />
                                )}
                                {runDetailQuery.isError && (
                                  <Alert>
                                    <AlertDescription>
                                      No se pudo obtener el detalle del ciclo.
                                    </AlertDescription>
                                  </Alert>
                                )}
                                {runDetailQuery.data && (
                                  <EmailLogTable
                                    emails={runDetailQuery.data.emails}
                                  />
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
