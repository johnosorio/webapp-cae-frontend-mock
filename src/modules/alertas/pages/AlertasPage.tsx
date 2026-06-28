/**
 * V-AL-V01-ok · Dashboard de alertas por proveedor
 * V-AL-V01-filter · Filtros rápidos tipo y sujeto
 *
 * Spec: paquete/assets/views/V-AL-V01-ok.md
 */
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { getAlertas } from '../services/alertasApi';
import type { CaeAlertaRead } from '@shared/services/cae';
import { TIPO_CONFIG, ACCION_SUGERIDA, sujetoLabel, formatDate } from '../utils/alertaUtils';

// ── Componente ───────────────────────────────────────────────────────────────

type TipoFiltro = '1' | '2' | '3' | '';
type SujetoFiltro = 'CERTIFICADO' | 'TRABAJADOR' | 'VEHICULO' | '';

export function AlertasPage() {
  const navigate = useNavigate();
  const [tipoFiltro, setTipoFiltro]     = useState<TipoFiltro>('');
  const [sujetoFiltro, setSujetoFiltro] = useState<SujetoFiltro>('');
  const [expandidos, setExpandidos]     = useState<Record<number, boolean>>({});

  const { data, isLoading, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['alertas'],
    queryFn: getAlertas,
  });

  // Filtrado por tipo (num) y sujeto (categoriaDoc)
  const alertasFiltradas = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.filter((a) => {
      const cfg = TIPO_CONFIG[a.tipo];
      if (tipoFiltro && cfg?.num !== Number(tipoFiltro)) return false;
      if (sujetoFiltro && a.categoriaDoc !== sujetoFiltro) return false;
      return true;
    });
  }, [data, tipoFiltro, sujetoFiltro]);

  // Agrupado por proveedor (spec: cada proveedor es un grupo expandible)
  const grupos = useMemo(() => {
    const map = new Map<number, { nombre: string | null; alertas: typeof alertasFiltradas }>();
    for (const a of alertasFiltradas) {
      if (!map.has(a.proveedorId)) {
        map.set(a.proveedorId, { nombre: a.proveedorNombre, alertas: [] });
      }
      map.get(a.proveedorId)!.alertas.push(a);
    }
    return Array.from(map.entries()).map(([id, v]) => ({ proveedorId: id, ...v }));
  }, [alertasFiltradas]);

  // Badges de conteo en cabecera (spec V-AL-V01-ok)
  const conteos = useMemo(() => {
    if (!Array.isArray(data)) return { porVencer: 0, ausente: 0, caducado: 0, total: 0 };
    const base = data;
    return {
      porVencer: base.filter((a) => a.tipo === 'DOCUMENTO_POR_CADUCAR').length,
      ausente:   base.filter((a) => a.tipo === 'DOCUMENTO_PENDIENTE').length,
      caducado:  base.filter((a) => a.tipo === 'DOCUMENTO_CADUCADO').length,
      total:     base.length,
    };
  }, [data]);

  const toggleGrupo = (id: number) =>
    setExpandidos((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));

  const isExpanded = (id: number) => expandidos[id] ?? true; // por defecto expandidos

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Título */}
      <div>
        <h1 className="text-2xl font-semibold">Alertas</h1>
      </div>

      {/* Badges de conteo (spec V-AL-V01-ok) */}
      <div className="flex flex-wrap gap-3">
        <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-300 text-sm px-3 py-1">
          POR VENCER ({conteos.porVencer})
        </Badge>
        <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300 text-sm px-3 py-1">
          AUSENTE ({conteos.ausente})
        </Badge>
        <Badge variant="outline" className="bg-red-950/20 text-red-900 border-red-400 text-sm px-3 py-1">
          CADUCADO ({conteos.caducado})
        </Badge>
        <Badge variant="outline" className="text-sm px-3 py-1">
          TOTAL ({conteos.total})
        </Badge>
      </div>

      {/* Panel de filtros rápidos (spec: tipo y sujeto) */}
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-col gap-1.5 w-[200px]">
          <Label htmlFor="filtro-tipo">Tipo</Label>
          <Select
            value={tipoFiltro || '__all__'}
            onValueChange={(v) => setTipoFiltro(v === '__all__' ? '' : v as TipoFiltro)}
          >
            <SelectTrigger id="filtro-tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Todos</SelectItem>
              <SelectItem value="1">1 · POR VENCER</SelectItem>
              <SelectItem value="2">2 · AUSENTE</SelectItem>
              <SelectItem value="3">3 · CADUCADO</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5 w-[200px]">
          <Label htmlFor="filtro-sujeto">Sujeto</Label>
          <Select
            value={sujetoFiltro || '__all__'}
            onValueChange={(v) => setSujetoFiltro(v === '__all__' ? '' : v as SujetoFiltro)}
          >
            <SelectTrigger id="filtro-sujeto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Todos</SelectItem>
              <SelectItem value="CERTIFICADO">Empresa</SelectItem>
              <SelectItem value="TRABAJADOR">Trabajador</SelectItem>
              <SelectItem value="VEHICULO">Vehículo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {(tipoFiltro || sujetoFiltro) && (
          <div className="flex items-end">
            <Button variant="ghost" size="sm" onClick={() => { setTipoFiltro(''); setSujetoFiltro(''); }}>
              Quitar filtros
            </Button>
          </div>
        )}
      </div>

      {/* Estados de carga / error */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center gap-4">
            No se pudieron cargar las alertas. Inténtelo de nuevo.
            <Button variant="outline" size="sm" onClick={() => refetch()}>Reintentar</Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Lista agrupada por proveedor (spec V-AL-V01-ok) */}
      {!isLoading && !isError && grupos.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No hay alertas activas en este momento.
          </CardContent>
        </Card>
      )}

      {grupos.map(({ proveedorId, nombre, alertas }) => (
        <Card key={proveedorId} className="overflow-hidden">
          {/* Cabecera del grupo — clicable para expandir/colapsar */}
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
              <div className="divide-y divide-border">
                {alertas.map((alerta) => (
                  <AlertaFila
                    key={alerta.id}
                    alerta={alerta}
                    onClickFila={() => navigate(`/alertas/${alerta.id}`)}
                  />
                ))}
              </div>
            </>
          )}
        </Card>
      ))}

      {/* Indicador de última actualización (spec V-AL-V01-ok) */}
      {dataUpdatedAt > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          Última actualización: {new Intl.DateTimeFormat('es-ES', { timeStyle: 'medium' }).format(new Date(dataUpdatedAt))}
        </p>
      )}
    </div>
  );
}

// ── Fila de alerta ────────────────────────────────────────────────────────────
// Spec V-AL-V01-ok columnas: Tipo · Sujeto · Tipo de documento · Fecha · Acción sugerida
// CTAs: [Subir documento] siempre · [Revisar documento] solo tipo 1

function AlertaFila({
  alerta,
  onClickFila,
}: {
  alerta: CaeAlertaRead;
  onClickFila: () => void;
}) {
  const cfg = TIPO_CONFIG[alerta.tipo];
  const accion = ACCION_SUGERIDA[alerta.tipo] ?? '';

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 hover:bg-muted/30 cursor-pointer transition-colors"
      onClick={onClickFila}
    >
      {/* Tipo (spec: badge N · LABEL) */}
      <div className="w-36 shrink-0">
        {cfg ? (
          <Badge variant="outline" className={`text-xs font-semibold ${cfg.cls}`}>
            {cfg.num} · {cfg.label}
          </Badge>
        ) : (
          <Badge variant="outline" className="text-xs">{alerta.tipo}</Badge>
        )}
      </div>

      {/* Sujeto */}
      <div className="w-24 shrink-0 text-sm text-muted-foreground">
        {sujetoLabel(alerta.categoriaDoc)}
      </div>

      {/* Tipo de documento */}
      <div className="flex-1 text-sm">
        {alerta.documentoNombre ?? '—'}
      </div>

      {/* Fecha (spec: vencimiento para tipo 1+3, detección para tipo 2) */}
      <div className="w-28 shrink-0 text-sm text-muted-foreground">
        {formatDate(alerta.fechaReferencia)}
      </div>

      {/* Acción sugerida */}
      <div className="w-40 shrink-0 text-sm text-muted-foreground italic">
        {accion}
      </div>

      {/* CTAs (spec V-AL-V01-ok) */}
      <div
        className="flex gap-2 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <Button asChild size="sm" variant="outline">
          <RouterLink to={`/proveedores/${alerta.proveedorId}/documentos/nuevo`}>
            Subir documento
          </RouterLink>
        </Button>
        {/* [Revisar documento] solo tipo 1 — doc existe */}
        {cfg?.num === 1 && alerta.documentoId != null && (
          <Button asChild size="sm" variant="secondary">
            <RouterLink to={`/documentos/${alerta.documentoId}/revisar`}>
              Revisar
            </RouterLink>
          </Button>
        )}
      </div>
    </div>
  );
}
