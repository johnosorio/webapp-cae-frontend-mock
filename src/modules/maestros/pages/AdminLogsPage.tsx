/**
 * AdminLogsPage — Ring buffer de interacciones JDBC con fan-out a los 3
 * microservicios instrumentados del Portal CAE.
 *
 * Cada microservicio mantiene su propio ring buffer en memoria; la página
 * los consulta en paralelo y fusiona las entradas en una sola tabla:
 *
 * - `core`   → core-api                  (CAE_OWN, síncrono)
 * - `oracle` → oracle-integration-api    (PORTAL_READ / PORTAL_WRITE, JDBC)
 * - `alerts` → alerts-worker             (CAE_OWN, escrituras async)
 *
 * Solo accesible con rol cae-admin (BFF propaga roles, cada servicio valida).
 *
 * Ruta: /maestros/logs-db
 *
 * Diseño:
 * - 3 useQuery en paralelo (uno por servicio) con refetchInterval 15 s.
 *   Si un servicio está caído (p. ej. oracle-integration-api en dev sin
 *   Oracle disponible), su query falla aislada y la página sigue mostrando
 *   los datos de los servicios sanos — no rompe el render.
 * - StatsBar agrega los 3 ring buffers y muestra una fila por servicio con
 *   "—" cuando el servicio no responde.
 * - Filtro adicional "Servicio" para acotar la vista a un único origen.
 * - Sentinel `__all__` en Selects: Radix Select no admite value="" en
 *   <SelectItem> (tira un runtime error). Convención del codebase
 *   (ver AlertasPage).
 */
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  getDbLogs,
  getDbLogStats,
  clearDbLogs,
  type DbLogEntry,
  type DbLogServiceKey,
  type DbLogStats,
} from '@shared/services/cae';
import { RefreshCw, Trash2 } from 'lucide-react';

// Sentinel para "todas las opciones" en filtros Select. Radix Select tira
// runtime error con value="" en SelectItem; mantenemos la convención
// `__all__` ya usada en AlertasPage.
const ALL = '__all__';

// Lista canónica de servicios consultados. Se mantiene `as const` para que
// el tipo derivado `DbLogServiceKey` quede acoplado al runtime y prevenir
// olvidar un servicio si se añade/elimina en el futuro.
const SERVICES: readonly DbLogServiceKey[] = ['core', 'oracle', 'alerts'] as const;

// Etiqueta humana por servicio. Mantenemos en mayúsculas y compactas para
// caber en la badge sin truncar.
const SERVICE_LABELS: Record<DbLogServiceKey, string> = {
  core: 'core',
  oracle: 'oracle',
  alerts: 'alerts',
};

// Color de la badge por servicio. Map literal (no interpolación dinámica)
// para evitar el problema de safelist de Tailwind.
const SERVICE_COLORS: Record<DbLogServiceKey, string> = {
  core: 'bg-slate-100 text-slate-700',
  oracle: 'bg-amber-100 text-amber-700',
  alerts: 'bg-teal-100 text-teal-700',
};

// Color de la badge por tipo de operación SQL. Se mantiene en un map literal
// para evitar interpolación dinámica de Tailwind (que requiere safelist).
const OP_COLORS: Record<string, string> = {
  SELECT: 'bg-blue-100 text-blue-800',
  INSERT: 'bg-green-100 text-green-800',
  UPDATE: 'bg-yellow-100 text-yellow-800',
  DELETE: 'bg-red-100 text-red-800',
  MERGE: 'bg-purple-100 text-purple-800',
};

function OpBadge({ op }: { op: string }) {
  const cls = OP_COLORS[op] ?? 'bg-gray-100 text-gray-800';
  return <Badge className={`${cls} font-mono text-xs`}>{op}</Badge>;
}

function SchemaBadge({ schema }: { schema: string }) {
  const cls =
    schema === 'CAE_OWN'
      ? 'bg-indigo-100 text-indigo-800'
      : schema.startsWith('PORTAL')
        ? 'bg-orange-100 text-orange-800'
        : 'bg-gray-100 text-gray-800';
  return <Badge className={`${cls} font-mono text-xs`}>{schema}</Badge>;
}

/**
 * Badge de microservicio origen de una entrada del ring buffer. Render
 * estable aunque venga un servicio desconocido (fallback gris) para que
 * un cambio futuro en `DbLogServiceKey` no rompa filas existentes.
 */
function ServiceBadge({ service }: { service: string }) {
  const cls =
    SERVICE_COLORS[service as DbLogServiceKey] ?? 'bg-gray-100 text-gray-600';
  return (
    <span className={cn('rounded px-1.5 py-0.5 text-xs font-mono font-semibold', cls)}>
      {service}
    </span>
  );
}

/**
 * Cabecera con la suma agregada de los 3 ring buffers + tabla por servicio.
 * Si un servicio no respondió (`stats === undefined`) mostramos "—" en sus
 * contadores para no falsear la suma con ceros — el operador necesita
 * distinguir "no hay datos" de "el servicio está caído".
 */
function StatsBar({
  perService,
}: {
  perService: Record<DbLogServiceKey, DbLogStats | undefined>;
}) {
  // Totales agregados: sumamos solo los servicios que devolvieron datos.
  // Tratar undefined como 0 sería engañoso, pero para el agregado tiene
  // sentido sumar lo que tenemos y dejar la fila por servicio para
  // visualizar quién falta.
  const totals = SERVICES.reduce(
    (acc, svc) => {
      const s = perService[svc];
      if (!s) return acc;
      acc.currentSize += s.currentSize;
      acc.totalAdded += s.totalAdded;
      acc.totalErrors += s.totalErrors;
      acc.totalDropped += s.totalDropped;
      acc.capacity += s.capacity;
      return acc;
    },
    { currentSize: 0, totalAdded: 0, totalErrors: 0, totalDropped: 0, capacity: 0 },
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">Servicios respondiendo</p>
            <p className="text-xl font-semibold font-mono">
              {SERVICES.filter((s) => perService[s]).length}/{SERVICES.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">Entradas en buffer</p>
            <p className="text-xl font-semibold">{totals.currentSize.toLocaleString('es-ES')}</p>
            <p className="text-xs text-muted-foreground">
              cap. {totals.capacity.toLocaleString('es-ES')}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">Total capturadas</p>
            <p className="text-xl font-semibold">{totals.totalAdded.toLocaleString('es-ES')}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">Errores / Descartadas</p>
            <p className={`text-xl font-semibold ${totals.totalErrors > 0 ? 'text-red-600' : ''}`}>
              {totals.totalErrors} / {totals.totalDropped}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detalle por servicio: nivel + contadores + estado de la query.
          Permite a DevOps detectar de un vistazo qué ring buffer está
          recibiendo tráfico y cuál no responde. */}
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="py-1.5 px-2 font-medium">Servicio</th>
              <th className="py-1.5 px-2 font-medium">Nivel</th>
              <th className="py-1.5 px-2 font-medium text-right">Buffer</th>
              <th className="py-1.5 px-2 font-medium text-right">Capturadas</th>
              <th className="py-1.5 px-2 font-medium text-right">Errores</th>
              <th className="py-1.5 px-2 font-medium text-right">Descartadas</th>
            </tr>
          </thead>
          <tbody>
            {SERVICES.map((svc) => {
              const s = perService[svc];
              return (
                <tr key={svc} className="border-t border-border">
                  <td className="py-1.5 px-2">
                    <ServiceBadge service={SERVICE_LABELS[svc]} />
                  </td>
                  <td className="py-1.5 px-2 font-mono">
                    {s ? s.level : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {s ? `${s.currentSize}/${s.capacity}` : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {s ? s.totalAdded.toLocaleString('es-ES') : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td
                    className={cn(
                      'py-1.5 px-2 text-right tabular-nums',
                      s && s.totalErrors > 0 ? 'text-red-600 font-semibold' : '',
                    )}
                  >
                    {s ? s.totalErrors : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {s ? s.totalDropped : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LogRow({ entry }: { entry: DbLogEntry }) {
  const [expanded, setExpanded] = useState(false);
  // Toleramos que `timestamp` venga vacío o no parseable: en ese caso mostramos
  // el valor crudo para no romper el render del ring buffer.
  const ts = (() => {
    const d = new Date(entry.timestamp);
    if (Number.isNaN(d.getTime())) return entry.timestamp;
    return d.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  })();

  return (
    <>
      <tr
        className={`text-xs border-b border-border cursor-pointer hover:bg-muted/40 transition-colors ${entry.isError ? 'bg-red-50' : ''}`}
        onClick={() => setExpanded((v) => !v)}
      >
        <td className="py-1.5 px-2">
          {entry._service ? <ServiceBadge service={SERVICE_LABELS[entry._service]} /> : null}
        </td>
        <td className="py-1.5 px-2 font-mono text-muted-foreground whitespace-nowrap">{ts}</td>
        <td className="py-1.5 px-2"><SchemaBadge schema={entry.schema} /></td>
        <td className="py-1.5 px-2"><OpBadge op={entry.operation} /></td>
        <td className="py-1.5 px-2 font-mono max-w-[160px] truncate" title={entry.table}>{entry.table}</td>
        <td className="py-1.5 px-2 font-mono max-w-[200px] truncate" title={entry.callerMethod}>{entry.callerMethod}</td>
        <td className="py-1.5 px-2 text-right tabular-nums">{entry.durationMs}ms</td>
        <td className="py-1.5 px-2 text-right tabular-nums text-muted-foreground">
          {entry.rowsAffected >= 0 ? entry.rowsAffected : '—'}
        </td>
        {entry.isError ? (
          <td className="py-1.5 px-2 text-red-600 font-medium">ERR</td>
        ) : (
          <td className="py-1.5 px-2" />
        )}
      </tr>
      {expanded && (
        <tr className="bg-muted/20 text-xs">
          <td colSpan={9} className="px-4 py-2">
            <div className="flex flex-col gap-1 font-mono text-[11px]">
              {entry.traceId && (
                <span><span className="text-muted-foreground">traceId: </span>{entry.traceId}</span>
              )}
              {entry.userId && (
                <span><span className="text-muted-foreground">userId: </span>{entry.userId}</span>
              )}
              {entry.params && entry.params !== '[]' && (
                <span><span className="text-muted-foreground">params: </span>{entry.params}</span>
              )}
              {entry.resultSummary && (
                <span><span className="text-muted-foreground">result: </span>{entry.resultSummary}</span>
              )}
              {entry.sqlHash && (
                <span><span className="text-muted-foreground">sqlHash: </span>{entry.sqlHash}</span>
              )}
              {entry.isError && entry.errorMessage && (
                <span className="text-red-600">
                  <span className="text-muted-foreground">error: </span>{entry.errorMessage}
                </span>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function AdminLogsPage() {
  const qc = useQueryClient();

  // Estado de filtros — string vacío significa "sin filtro". El sentinel
  // ALL solo vive dentro del Select; el estado real usa '' por simetría
  // con el resto de filtros del codebase.
  const [serviceFilter, setServiceFilter] = useState<DbLogServiceKey | ''>('');
  const [schema, setSchema] = useState('');
  const [operation, setOperation] = useState('');
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [traceId, setTraceId] = useState('');
  const [limit] = useState(100);

  // Filtros enviados al BFF. Compartidos por las 3 queries de entries para
  // que el queryKey sea estable y TanStack Query deduplique correctamente.
  const apiFilters = {
    limit,
    schema: schema || undefined,
    operation: operation || undefined,
    // Solo enviamos isError cuando el usuario activa el filtro; enviar
    // false explícito ocultaría operaciones correctas (no es lo que
    // queremos cuando el toggle está apagado).
    isError: errorsOnly || undefined,
    traceId: traceId || undefined,
  };

  // Una query de stats por servicio. Las dejamos siempre activas (no las
  // condicionamos al serviceFilter) para que el panel agregado reporte el
  // estado de los 3 ring buffers aunque la tabla esté filtrada.
  const coreStatsQuery = useQuery({
    queryKey: ['db-log-stats', 'core'],
    queryFn: () => getDbLogStats('core'),
    refetchInterval: 15_000,
    retry: false,
  });
  const oracleStatsQuery = useQuery({
    queryKey: ['db-log-stats', 'oracle'],
    queryFn: () => getDbLogStats('oracle'),
    refetchInterval: 15_000,
    retry: false,
  });
  const alertsStatsQuery = useQuery({
    queryKey: ['db-log-stats', 'alerts'],
    queryFn: () => getDbLogStats('alerts'),
    refetchInterval: 15_000,
    retry: false,
  });

  // Una query de entries por servicio. `enabled` se activa siempre cuando
  // no hay filtro de servicio o cuando el filtro coincide — así un servicio
  // descartado por el filtro no consume red. retry:false evita reintentos
  // ruidosos cuando un servicio está caído en dev.
  const coreLogsQuery = useQuery({
    queryKey: ['db-logs', 'core', apiFilters],
    queryFn: () => getDbLogs({ ...apiFilters, service: 'core' }),
    refetchInterval: 15_000,
    retry: false,
    enabled: (serviceFilter === '' || serviceFilter === 'core') && coreStatsQuery.data?.ringEnabled === true,
  });
  const oracleLogsQuery = useQuery({
    queryKey: ['db-logs', 'oracle', apiFilters],
    queryFn: () => getDbLogs({ ...apiFilters, service: 'oracle' }),
    refetchInterval: 15_000,
    retry: false,
    enabled: (serviceFilter === '' || serviceFilter === 'oracle') && oracleStatsQuery.data?.ringEnabled === true,
  });
  const alertsLogsQuery = useQuery({
    queryKey: ['db-logs', 'alerts', apiFilters],
    queryFn: () => getDbLogs({ ...apiFilters, service: 'alerts' }),
    refetchInterval: 15_000,
    retry: false,
    enabled: (serviceFilter === '' || serviceFilter === 'alerts') && alertsStatsQuery.data?.ringEnabled === true,
  });

  // Stats agregados por servicio: undefined cuando la query falla / no ha
  // resuelto. El componente StatsBar interpreta undefined como "—" y no
  // suma ceros engañosos al agregado.
  const perServiceStats: Record<DbLogServiceKey, DbLogStats | undefined> = {
    core: coreStatsQuery.data,
    oracle: oracleStatsQuery.data,
    alerts: alertsStatsQuery.data,
  };

  // Total de entradas reportado por cada ring buffer (no el length del
  // page actual). Se usa para la línea "X de Y entradas" del header. Si
  // un servicio no respondió, su total cuenta como 0 — es seguro porque
  // ya mostramos "—" en su columna individual.
  const totalEntriesReported =
    (coreLogsQuery.data?.total ?? 0) +
    (oracleLogsQuery.data?.total ?? 0) +
    (alertsLogsQuery.data?.total ?? 0);

  // Merge de las 3 respuestas: inyectamos `_service` en cada entry para
  // poder etiquetar la fila, concatenamos y ordenamos por timestamp desc.
  // Usamos localeCompare sobre el string ISO directamente — es estable
  // mientras el backend respete ISO-8601 (lexicográfico = cronológico).
  const allEntries = useMemo(() => {
    const tag = (items: DbLogEntry[] | undefined, svc: DbLogServiceKey): DbLogEntry[] =>
      (items ?? []).map((e) => ({ ...e, _service: svc }));
    return [
      ...tag(coreLogsQuery.data?.items, 'core'),
      ...tag(oracleLogsQuery.data?.items, 'oracle'),
      ...tag(alertsLogsQuery.data?.items, 'alerts'),
    ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [coreLogsQuery.data, oracleLogsQuery.data, alertsLogsQuery.data]);

  // isLoading: solo en la primera carga. TanStack expone `isLoading` para
  // ese caso y `isFetching` para refetches; queremos el primero para no
  // mostrar skeletons cada 15 s con el polling.
  const anyLoading =
    (coreLogsQuery.isLoading && coreLogsQuery.fetchStatus !== 'idle') ||
    (oracleLogsQuery.isLoading && oracleLogsQuery.fetchStatus !== 'idle') ||
    (alertsLogsQuery.isLoading && alertsLogsQuery.fetchStatus !== 'idle');

  // Lista de servicios con error (después de la primera resolución) para
  // mostrar un aviso inline sin romper la página.
  const failedServices: DbLogServiceKey[] = [];
  if (coreLogsQuery.isError && coreLogsQuery.fetchStatus === 'idle') failedServices.push('core');
  if (oracleLogsQuery.isError && oracleLogsQuery.fetchStatus === 'idle') failedServices.push('oracle');
  if (alertsLogsQuery.isError && alertsLogsQuery.fetchStatus === 'idle') failedServices.push('alerts');

  // Vacía los 3 buffers en paralelo. Promise.allSettled tolera fallos
  // individuales — si alerts-worker está caído, core y oracle siguen
  // limpiándose. Tras la operación invalidamos las 3 queries por servicio.
  const clearMutation = useMutation({
    mutationFn: async () => {
      await Promise.allSettled([
        clearDbLogs('core'),
        clearDbLogs('oracle'),
        clearDbLogs('alerts'),
      ]);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['db-logs'] });
      qc.invalidateQueries({ queryKey: ['db-log-stats'] });
    },
  });

  const anyStatsLoading =
    coreStatsQuery.isLoading || oracleStatsQuery.isLoading || alertsStatsQuery.isLoading;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-semibold">Logs de base de datos</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Interacciones JDBC capturadas por los 3 ring buffers del Portal CAE (core, oracle,
            alerts). Se actualiza cada 15 s.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              qc.invalidateQueries({ queryKey: ['db-logs'] });
              qc.invalidateQueries({ queryKey: ['db-log-stats'] });
            }}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Actualizar
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Limpiar buffers
          </Button>
        </div>
      </div>

      {/* Stats agregados + por servicio */}
      {anyStatsLoading && !coreStatsQuery.data && !oracleStatsQuery.data && !alertsStatsQuery.data && (
        <Skeleton className="h-24 w-full" />
      )}
      <StatsBar perService={perServiceStats} />

      {/* Aviso inline si algún servicio no respondió. No bloquea la página:
          el operador puede seguir trabajando con los logs de los servicios
          sanos. */}
      {failedServices.length > 0 && (
        <Alert>
          <AlertDescription>
            No se pudo obtener el log de BD de:{' '}
            <span className="font-mono">{failedServices.join(', ')}</span>. El servicio puede estar
            caído o el nivel de logging en OFF.
          </AlertDescription>
        </Alert>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 items-center">
        <Select
          value={serviceFilter || ALL}
          onValueChange={(v) => setServiceFilter(v === ALL ? '' : (v as DbLogServiceKey))}
        >
          <SelectTrigger className="w-40 h-8 text-xs">
            <SelectValue placeholder="Servicio" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los servicios</SelectItem>
            <SelectItem value="core">core</SelectItem>
            <SelectItem value="oracle">oracle</SelectItem>
            <SelectItem value="alerts">alerts</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={schema || ALL}
          onValueChange={(v) => setSchema(v === ALL ? '' : v)}
        >
          <SelectTrigger className="w-40 h-8 text-xs">
            <SelectValue placeholder="Esquema" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos</SelectItem>
            <SelectItem value="CAE_OWN">CAE_OWN</SelectItem>
            <SelectItem value="PROVEEDORES_OWN">PROVEEDORES_OWN</SelectItem>
            <SelectItem value="PORTALPROVEEDORES_READ">PORTALPROVEEDORES_READ</SelectItem>
            <SelectItem value="UNKNOWN">UNKNOWN</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={operation || ALL}
          onValueChange={(v) => setOperation(v === ALL ? '' : v)}
        >
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue placeholder="Operación" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas</SelectItem>
            <SelectItem value="SELECT">SELECT</SelectItem>
            <SelectItem value="INSERT">INSERT</SelectItem>
            <SelectItem value="UPDATE">UPDATE</SelectItem>
            <SelectItem value="DELETE">DELETE</SelectItem>
            <SelectItem value="MERGE">MERGE</SelectItem>
          </SelectContent>
        </Select>

        <Input
          className="w-56 h-8 text-xs font-mono"
          placeholder="traceId..."
          value={traceId}
          onChange={(e) => setTraceId(e.target.value)}
        />

        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            className="rounded"
            checked={errorsOnly}
            onChange={(e) => setErrorsOnly(e.target.checked)}
          />
          Solo errores
        </label>

        <span className="text-xs text-muted-foreground ml-auto">
          {allEntries.length} de {totalEntriesReported.toLocaleString('es-ES')} entradas
        </span>
      </div>

      {/* Tabla — primera carga: skeletons; ya cargada: tabla aunque algunas
          queries hayan fallado (mostramos lo disponible). */}
      {anyLoading && allEntries.length === 0 && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      )}

      {!anyLoading && allEntries.length === 0 && failedServices.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Sin entradas en el buffer con los filtros actuales. El nivel de logging puede estar en OFF.
        </p>
      )}

      {allEntries.length > 0 && (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="py-2 px-2 font-medium">Servicio</th>
                <th className="py-2 px-2 font-medium">Hora</th>
                <th className="py-2 px-2 font-medium">Esquema</th>
                <th className="py-2 px-2 font-medium">Op.</th>
                <th className="py-2 px-2 font-medium">Tabla</th>
                <th className="py-2 px-2 font-medium">Método</th>
                <th className="py-2 px-2 font-medium text-right">Tiempo</th>
                <th className="py-2 px-2 font-medium text-right">Filas</th>
                <th className="py-2 px-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {allEntries.map((entry, i) => (
                <LogRow key={`${entry._service}-${entry.timestamp}-${i}`} entry={entry} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
