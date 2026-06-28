/**
 * DashboardPage — resumen ejecutivo CAE
 * Layout Stitch C1:
 * - 4 KPI cards: Cumplimiento Global (anillo), Alertas Activas, Proveedores, Revisiones
 * - Dashboard de Alertas (tabla agrupada por proveedor, filtros, paginación PAGE_SIZE=5)
 */
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Building2, ChevronDown, ChevronUp, ClipboardList } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { formatApiError } from '@shared/utils';
import { getDashboardSummary } from '../services/dashboardApi';
import { ComplianceKpiCard, DashboardKpiCard } from '../components/DashboardKpiCard';
import { getAlertas } from '../../alertas/services/alertasApi';
import { TIPO_CONFIG, ACCION_SUGERIDA, sujetoLabel, formatDate } from '../../alertas/utils/alertaUtils';

// ── Constantes ───────────────────────────────────────────────────────────────
const PAGE_SIZE = 5;

// ── Componente principal ─────────────────────────────────────────────────────
export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: getDashboardSummary,
  });

  useEffect(() => {
    if (isError && error) {
      console.error('[dashboard] fallo al cargar summary:', error);
    }
  }, [isError, error]);

  // ── Estado filtros y paginación alertas ────────────────────────────────────
  const [tipoFiltro, setTipoFiltro] = useState<string>('');
  const [sujetoFiltro, setSujetoFiltro] = useState<string>('');
  const [expandidos, setExpandidos] = useState<Record<number, boolean>>({});
  const [paginaAlertas, setPaginaAlertas] = useState(0);

  // Query alertas
  const { data: alertasData } = useQuery({
    queryKey: ['alertas'],
    queryFn: getAlertas,
  });

  // Reset paginación al cambiar filtros
  useEffect(() => {
    setPaginaAlertas(0);
  }, [tipoFiltro, sujetoFiltro]);

  // Filtrado por tipo (num) y sujeto (categoriaDoc)
  const alertasFiltradas = useMemo(() => {
    if (!Array.isArray(alertasData)) return [];
    return alertasData.filter((a) => {
      const cfg = TIPO_CONFIG[a.tipo];
      if (tipoFiltro && cfg?.num !== Number(tipoFiltro)) return false;
      if (sujetoFiltro && a.categoriaDoc !== sujetoFiltro) return false;
      return true;
    });
  }, [alertasData, tipoFiltro, sujetoFiltro]);

  const totalAlertas = alertasFiltradas.length;
  const totalPaginas = Math.ceil(totalAlertas / PAGE_SIZE);

  // Paginación a nivel de alertas individuales, luego re-agrupar
  const gruposPaginados = useMemo(() => {
    const pagina = alertasFiltradas.slice(
      paginaAlertas * PAGE_SIZE,
      (paginaAlertas + 1) * PAGE_SIZE,
    );
    const map = new Map<number, { nombre: string | null; alertas: typeof pagina }>();
    for (const a of pagina) {
      if (!map.has(a.proveedorId)) {
        map.set(a.proveedorId, { nombre: a.proveedorNombre, alertas: [] });
      }
      map.get(a.proveedorId)!.alertas.push(a);
    }
    return Array.from(map.entries()).map(([id, v]) => ({ proveedorId: id, ...v }));
  }, [alertasFiltradas, paginaAlertas]);

  // Helpers de grupos
  const toggleGrupo = (id: number) =>
    setExpandidos((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  const isExpanded = (id: number) => expandidos[id] ?? true;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold">Dashboard CAE</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Bienvenido{user?.displayName ? `, ${user.displayName}` : ''}.
          Resumen de cumplimiento y alertas activas.
        </p>
      </div>

      {/* Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {formatApiError(error, { fallback: 'No se pudo cargar el dashboard.' })}
          </AlertDescription>
        </Alert>
      )}

      {data && (
        <>
          {/* ── KPI cards ─────────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ComplianceKpiCard
              pct={data.cumplimientoGlobal}
              cumple={data.proveedoresTotal - data.proveedoresBloqueados}
              total={data.proveedoresTotal}
            />

            <DashboardKpiCard
              label="Alertas Activas"
              value={data.alertasTotal}
              icon={AlertTriangle}
              variant={data.alertasTotal > 0 ? 'destructive' : 'default'}
              subItems={[
                { label: 'caducados',  value: data.alertasCaducado,  colorCls: 'text-destructive' },
                { label: 'ausentes',   value: data.alertasAusente,    colorCls: 'text-orange-600' },
                { label: 'por vencer', value: data.alertasPorVencer,  colorCls: 'text-warning' },
              ]}
              to="/alertas"
            />

            <DashboardKpiCard
              label="Proveedores Activos"
              value={data.proveedoresTotal}
              icon={Building2}
              to="/proveedores"
            />

            <DashboardKpiCard
              label="Revisiones Pendientes"
              value={data.documentosPendientes}
              icon={ClipboardList}
              variant={data.documentosPendientes > 0 ? 'warning' : 'default'}
            />
          </div>

          {/* ── Dashboard de Alertas ────────────────────────────────────────── */}
          <div className="flex flex-col gap-4">
            {/* Encabezado */}
            <div>
              <h2 className="text-xl font-semibold">Dashboard de Alertas</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Gestión y resolución de incidencias documentales en tiempo real.
              </p>
            </div>

            {/* Fila de filtros */}
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex flex-col gap-1.5 w-[200px]">
                <Select
                  value={tipoFiltro || '__all__'}
                  onValueChange={(v) => setTipoFiltro(v === '__all__' ? '' : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Tipo de Alerta (Todos)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Tipo de Alerta (Todos)</SelectItem>
                    <SelectItem value="1">1 · POR VENCER</SelectItem>
                    <SelectItem value="2">2 · AUSENTE</SelectItem>
                    <SelectItem value="3">3 · CADUCADO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5 w-[200px]">
                <Select
                  value={sujetoFiltro || '__all__'}
                  onValueChange={(v) => setSujetoFiltro(v === '__all__' ? '' : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sujeto (Todos)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Sujeto (Todos)</SelectItem>
                    <SelectItem value="CERTIFICADO">Empresa</SelectItem>
                    <SelectItem value="TRABAJADOR">Trabajador</SelectItem>
                    <SelectItem value="VEHICULO">Vehículo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" disabled>
                Filtros Avanzados
              </Button>
            </div>

            {/* Tabla agrupada por proveedor */}
            {gruposPaginados.map(({ proveedorId, nombre, alertas }) => (
              <Card key={proveedorId} className="overflow-hidden">
                <button
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                  onClick={() => toggleGrupo(proveedorId)}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{nombre ?? `Proveedor ${proveedorId}`}</span>
                    <Badge variant="outline" className="text-xs">{alertas.length}</Badge>
                  </div>
                  {isExpanded(proveedorId)
                    ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  }
                </button>

                {isExpanded(proveedorId) && (
                  <>
                    <Separator />
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-10 text-center">N°</TableHead>
                          <TableHead>ALERTA</TableHead>
                          <TableHead>SUJETO</TableHead>
                          <TableHead>DOCUMENTO</TableHead>
                          <TableHead>VENCIMIENTO</TableHead>
                          <TableHead>ACCIÓN</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {alertas.map((alerta, idx) => {
                          const cfg = TIPO_CONFIG[alerta.tipo];
                          const esCaducado = alerta.tipo === 'DOCUMENTO_CADUCADO';
                          return (
                            <TableRow key={alerta.id} className="hover:bg-muted/30">
                              <TableCell className="text-center text-xs text-muted-foreground tabular-nums">
                                {idx + 1}
                              </TableCell>
                              <TableCell>
                                {cfg ? (
                                  <Badge variant="outline" className={`text-xs font-semibold ${cfg.cls}`}>
                                    {cfg.num} · {cfg.label}
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">{alerta.tipo}</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-sm">
                                {sujetoLabel(alerta.categoriaDoc)}
                              </TableCell>
                              <TableCell className="text-sm">
                                {alerta.documentoNombre ?? '—'}
                              </TableCell>
                              <TableCell className="text-sm">
                                {esCaducado ? (
                                  <span className="text-red-600 italic font-medium">
                                    Exp: {formatDate(alerta.fechaReferencia)}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">
                                    {formatDate(alerta.fechaReferencia)}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <span className="text-xs font-bold uppercase tracking-wide">
                                  {ACCION_SUGERIDA[alerta.tipo] ?? '—'}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </>
                )}
              </Card>
            ))}

            {gruposPaginados.length === 0 && (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  No hay alertas activas.
                </CardContent>
              </Card>
            )}

            {/* Paginación */}
            {totalAlertas > 0 && (
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Mostrando {Math.min((paginaAlertas + 1) * PAGE_SIZE, totalAlertas)} de {totalAlertas} alertas críticas
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={paginaAlertas === 0}
                    onClick={() => setPaginaAlertas((p) => p - 1)}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={paginaAlertas >= totalPaginas - 1}
                    onClick={() => setPaginaAlertas((p) => p + 1)}
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
