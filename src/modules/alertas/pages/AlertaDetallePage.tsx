/**
 * V-AL-P01-ok · Detalle alerta Tipo 1 — documento POR VENCER
 * V-AL-P02-ok · Detalle alerta Tipo 2 — documento AUSENTE
 * V-AL-P03-ok · Detalle alerta Tipo 3 — documento CADUCADO
 *
 * Specs: paquete/assets/views/V-AL-P01-ok.md, V-AL-P02-ok.md, V-AL-P03-ok.md
 */
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getAlerta } from '../services/alertasApi';
import { formatDate } from '@shared/utils/dates';

function diasDesde(fecha: string | null): number {
  if (!fecha) return 0;
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 86_400_000);
}

function diasHasta(fecha: string | null): number {
  if (!fecha) return 0;
  return Math.ceil((new Date(fecha).getTime() - Date.now()) / 86_400_000);
}

export function AlertaDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: alerta, isLoading, isError } = useQuery({
    queryKey: ['alerta', id],
    queryFn: () => getAlerta(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 max-w-2xl">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !alerta) {
    return (
      <Alert variant="destructive">
        <AlertDescription>No se pudo cargar el detalle de la alerta.</AlertDescription>
      </Alert>
    );
  }

  const tipo = alerta.tipo;

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild><RouterLink to="/alertas">Alertas</RouterLink></BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Detalle</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {tipo === 'DOCUMENTO_POR_CADUCAR' && <DetalleTipo1 alerta={alerta} />}
      {tipo === 'DOCUMENTO_PENDIENTE'   && <DetalleTipo2 alerta={alerta} />}
      {tipo === 'DOCUMENTO_CADUCADO'    && <DetalleTipo3 alerta={alerta} />}
      {tipo === 'DOCUMENTO_RECHAZADO'   && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground text-sm">
              Tipo de alerta no clasificado en los tipos 1/2/3 del spec. Proveedor:{' '}
              {alerta.proveedorNombre} — Documento: {alerta.documentoNombre}
            </p>
          </CardContent>
        </Card>
      )}

      <div>
        <Button variant="outline" onClick={() => navigate('/alertas')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver a alertas
        </Button>
      </div>
    </div>
  );
}

// ── Tipo 1 — POR VENCER (V-AL-P01-ok) ────────────────────────────────────────
function DetalleTipo1({ alerta }: { alerta: ReturnType<typeof getAlerta> extends Promise<infer T> ? T : never }) {
  const dias = diasHasta(alerta.fechaReferencia);

  return (
    <div className="flex flex-col gap-4">
      {/* Encabezado (spec: título + badge naranja POR VENCER) */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Alerta Tipo 1 — Documento por vencer</h1>
        <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-300">
          POR VENCER
        </Badge>
      </div>

      {/* Contador de días (spec: "Vence en X días", naranja prominente) */}
      <div className="rounded-md bg-orange-50 border border-orange-200 px-4 py-3">
        <p className="text-orange-800 font-semibold text-lg">
          {dias > 0 ? `Vence en ${dias} días` : `Venció hace ${Math.abs(dias)} días`}
        </p>
      </div>

      {/* Datos del documento (spec V-AL-P01-ok) */}
      <Card>
        <CardContent className="pt-6 flex flex-col gap-3 text-sm">
          <Campo label="Documento" valor={alerta.documentoNombre} />
          <Campo label="Proveedor" valor={alerta.proveedorNombre} />
          <Campo label="Fecha de vencimiento" valor={formatDate(alerta.fechaReferencia)} />
          <Separator />
          {/* Estado APROBADO (spec: FIL-S04, etiqueta verde) */}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Estado actual</span>
            <Badge className="bg-green-100 text-green-800 border-green-300" variant="outline">APROBADO</Badge>
          </div>
          {/* Semáforo (spec: CUMPLE con warning amarillo) */}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Semáforo de cumplimiento</span>
            <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-300">
              ⚠ CUMPLE — advertencia
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* CTAs (spec V-AL-P01-ok) */}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <RouterLink to={`/proveedores/${alerta.proveedorId}/documentos/nuevo`}>
            Subir nueva versión
          </RouterLink>
        </Button>
        {alerta.documentoId != null && (
          <Button variant="outline" asChild>
            <RouterLink to={`/documentos/${alerta.documentoId}/revisar`}>
              Descargar versión actual
            </RouterLink>
          </Button>
        )}
        <Button variant="ghost">Marcar como gestionada</Button>
      </div>
    </div>
  );
}

// ── Tipo 2 — AUSENTE (V-AL-P02-ok) ───────────────────────────────────────────
function DetalleTipo2({ alerta }: { alerta: ReturnType<typeof getAlerta> extends Promise<infer T> ? T : never }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Encabezado (spec: título + badge rojo AUSENTE) */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Alerta Tipo 2 — Documento requerido ausente</h1>
        <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300">
          AUSENTE
        </Badge>
      </div>

      {/* Datos (spec V-AL-P02-ok) */}
      <Card>
        <CardContent className="pt-6 flex flex-col gap-3 text-sm">
          <Campo label="Tipo de documento faltante" valor={alerta.documentoNombre} />
          <Campo label="Proveedor" valor={alerta.proveedorNombre} />
          <Campo label="Fecha de detección" valor={formatDate(alerta.fechaReferencia)} />
          <Separator />
          {/* Origen (spec literal) */}
          <p className="text-muted-foreground text-xs">
            Este documento fue calculado como obligatorio por CLC-D01 para este contrato/sujeto.
          </p>
          {/* Fase — usamos ANTES_INICIO como default en mock (spec: fase bloqueante) */}
          <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
            <p className="text-red-700 text-sm font-medium">
              Bloqueante: el servicio no puede iniciarse hasta aportar este documento
            </p>
          </div>
          <Separator />
          {/* Semáforo (spec: NO CUMPLE, rojo) */}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Semáforo de cumplimiento</span>
            <Badge variant="destructive">NO CUMPLE</Badge>
          </div>
        </CardContent>
      </Card>

      {/* CTAs (spec V-AL-P02-ok) */}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <RouterLink to={`/proveedores/${alerta.proveedorId}/documentos/nuevo`}>
            Subir documento ahora
          </RouterLink>
        </Button>
        <Button variant="outline">Ver requisitos del contrato</Button>
      </div>
    </div>
  );
}

// ── Tipo 3 — CADUCADO (V-AL-P03-ok) ──────────────────────────────────────────
function DetalleTipo3({ alerta }: { alerta: ReturnType<typeof getAlerta> extends Promise<infer T> ? T : never }) {
  const diasTranscurridos = diasDesde(alerta.fechaReferencia);

  return (
    <div className="flex flex-col gap-4">
      {/* Encabezado (spec: título + badge rojo oscuro CADUCADO) */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Alerta Tipo 3 — Documento caducado</h1>
        <Badge variant="outline" className="bg-red-950/20 text-red-900 border-red-400">
          CADUCADO
        </Badge>
      </div>

      {/* Aviso urgente (spec literal) */}
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Este documento ya no es válido. El proveedor se encuentra en situación de incumplimiento.
        </AlertDescription>
      </Alert>

      {/* Datos (spec V-AL-P03-ok) */}
      <Card>
        <CardContent className="pt-6 flex flex-col gap-3 text-sm">
          <Campo label="Documento" valor={alerta.documentoNombre} />
          <Campo label="Proveedor" valor={alerta.proveedorNombre} />
          <div className="flex justify-between">
            <span className="text-muted-foreground">Fecha de caducidad</span>
            <span className="text-red-700 font-medium">
              Venció el {formatDate(alerta.fechaReferencia)}
              {diasTranscurridos > 0 && ` (hace ${diasTranscurridos} días)`}
            </span>
          </div>
          <Separator />
          {/* Estado (spec: VENCIDO — INVÁLIDO, FIL-S06, etiqueta roja) */}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Estado del documento</span>
            <Badge variant="destructive">VENCIDO — INVÁLIDO</Badge>
          </div>
          {/* Semáforo (spec: NO CUMPLE — documento vencido, rojo) */}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Semáforo de cumplimiento</span>
            <Badge variant="destructive">NO CUMPLE — documento vencido</Badge>
          </div>
        </CardContent>
      </Card>

      {/* CTAs (spec V-AL-P03-ok) */}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <RouterLink to={`/proveedores/${alerta.proveedorId}/documentos/nuevo`}>
            Subir nueva versión urgente
          </RouterLink>
        </Button>
        {alerta.documentoId != null && (
          <Button variant="outline" asChild>
            <RouterLink to={`/documentos/${alerta.documentoId}/versiones`}>
              Ver historial del documento
            </RouterLink>
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Helper ────────────────────────────────────────────────────────────────────
function Campo({ label, valor }: { label: string; valor: string | null | undefined }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{valor ?? '—'}</span>
    </div>
  );
}
