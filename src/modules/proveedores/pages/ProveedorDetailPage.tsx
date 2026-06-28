import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  asignarRiesgo,
  asignarTecnicoPrl,
  desbloquearManual,
  type CaeTecnicoPrlRead,
} from '@shared/services/cae';
// Fetchers y acción de riesgo mock-aware: en mock mode resuelven contra
// db.json en memoria; en modo normal usan el cliente axios real. Mantienen
// intacto cae.ts (que sigue importando el cliente real para sus otras llamadas).
import {
  cambiarNivelRiesgo,
  getProveedor,
  getTecnicosPrl,
} from '../services/proveedoresApi';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { CaeToggleButtons } from '../components/CaeToggleButtons';
import { DocumentacionCaeTab } from '../components/DocumentacionCaeTab';
import { DocumentosTab } from '../components/DocumentosTab';
import { TrabajadoresTab } from '../components/TrabajadoresTab';
import { VehiculosTab } from '../components/VehiculosTab';

// M-02: Oracle puede devolver `NOM_ESTADO` con capitalizaciones distintas
// ("Pre Homologar" / "PRE_HOMOLOGAR"). Mapeamos las variantes conocidas a
// la etiqueta canónica para que la ficha del proveedor sea consistente.
const ESTADO_PORTAL_LABELS: Record<string, string> = {
  Activo: 'Activo',
  ACTIVO: 'Activo',
  'Pre Homologar': 'Pre homologar',
  PRE_HOMOLOGAR: 'Pre homologar',
  Baja: 'Baja',
  BAJA: 'Baja',
  Bloqueado: 'Bloqueado',
  BLOQUEADO: 'Bloqueado',
};

const SITUACION_CAE_LABELS: Record<string, string> = {
  OK: 'OK',
  ACTIVO: 'Activo',
  BLOQUEADO: 'Bloqueado',
  PENDIENTE: 'Pendiente',
};

export function ProveedorDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // Tab activo persistido en URL: ?tab=informacion | documentacion-cae | documentos
  const tabParam = searchParams.get('tab') ?? 'informacion';
  const setTab = (tab: string) => {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        next.set('tab', tab);
        return next;
      },
      { replace: true },
    );
  };
  const [codigoRiesgo, setCodigoRiesgo] = useState('A');
  const [tecnicoId, setTecnicoId] = useState('');
  const { user } = useAuth();
  const [desbloquearOpen, setDesbloquearOpen] = useState(false);
  const [desbloquearJustificacion, setDesbloquearJustificacion] = useState('');
  // Confirmación de cambio de riesgo cuando ya hay uno asignado. Guardamos
  // el código pendiente de aplicar; null significa "sin diálogo abierto".
  const [riesgoPendiente, setRiesgoPendiente] = useState<string | null>(null);
  const [overrideJustificacion, setOverrideJustificacion] = useState('');
  // v3.1: diálogo "Cambiar nivel de riesgo" (mock-aware). Estado del select y
  // del motivo obligatorio + error inline de "mismo nivel".
  const [cambiarRiesgoOpen, setCambiarRiesgoOpen] = useState(false);
  const [nuevoNivelRiesgo, setNuevoNivelRiesgo] = useState('A');
  const [motivoCambioRiesgo, setMotivoCambioRiesgo] = useState('');
  const [cambioRiesgoError, setCambioRiesgoError] = useState<string | undefined>(undefined);
  const enabled = Boolean(id);
  const proveedorQuery = useQuery({
    queryKey: ['proveedor', id],
    queryFn: () => getProveedor(id!),
    enabled,
  });
  const tecnicosQuery = useQuery({
    queryKey: ['tecnicos-prl'],
    queryFn: getTecnicosPrl,
  });
  const invalidateFicha = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['proveedor', id] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-documentos', id] }),
      queryClient.invalidateQueries({ queryKey: ['proveedores'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['alertas'] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-doc-solicitada', id] }),
    ]);
  };
  const riesgoMutation = useMutation({
    mutationFn: () =>
      asignarRiesgo(id!, {
        codigoRiesgo,
        nombreProveedor: proveedorQuery.data?.razonSocial,
        nif: proveedorQuery.data?.cif,
        motivo: 'Asignación PRL desde ficha Portal CAE',
        justificacionOverride: overrideJustificacion.trim() || undefined,
      }),
    onSuccess: () => {
      setRiesgoPendiente(null);
      setOverrideJustificacion('');
      // El cambio de nivel de riesgo NO regenera automáticamente las solicitudes de
      // documentación — es un modelo de dos pasos explícito (igual que el PL/SQL del cliente).
      // Sin este aviso el PRL asume que "no pasó nada" porque la lista de documentos requeridos
      // no se actualiza hasta pulsar "Solicitar documentación".
      toast.info(
        'Nivel de riesgo actualizado. Recuerda pulsar "Solicitar documentación" para actualizar la lista de documentos requeridos según el nuevo nivel.',
      );
      return invalidateFicha();
    },
    onError: () => {
      setRiesgoPendiente(null);
      setOverrideJustificacion('');
      toast.error('No se pudo asignar el nivel de riesgo.');
    },
  });
  const tecnicoMutation = useMutation({
    mutationFn: () => {
      const tecnicoSeleccionado: CaeTecnicoPrlRead | undefined = (tecnicosQuery.data ?? []).find(
        (t) => t.id === tecnicoId,
      );
      return asignarTecnicoPrl(id!, {
        tecnicoId,
        tecnicoNombre: tecnicoSeleccionado?.nombre ?? tecnicoId,
        motivo: 'Asignación operativa PRL desde ficha Portal CAE',
      });
    },
    onSuccess: invalidateFicha,
    onError: () => toast.error('No se pudo asignar el técnico PRL.'),
  });
  const desbloquearMutation = useMutation({
    mutationFn: () =>
      desbloquearManual(id!, {
        justificacion: desbloquearJustificacion.trim(),
        proveedorOracleId: proveedorQuery.data?.cif ?? undefined,
      }),
    onSuccess: () => {
      setDesbloquearOpen(false);
      setDesbloquearJustificacion('');
      toast.success('Proveedor desbloqueado correctamente.');
      return invalidateFicha();
    },
    onError: () => toast.error('No se pudo realizar el desbloqueo manual.'),
  });

  // v3.1: cambio de nivel de riesgo mock-aware. Mapea el 409 SAME_LEVEL a un
  // error inline en el diálogo con el mensaje literal del contrato.
  const cambioRiesgoMutation = useMutation({
    mutationFn: () =>
      cambiarNivelRiesgo(id!, {
        codigoRiesgo: nuevoNivelRiesgo,
        motivo: motivoCambioRiesgo.trim(),
      }),
    onSuccess: () => {
      setCambiarRiesgoOpen(false);
      setMotivoCambioRiesgo('');
      setCambioRiesgoError(undefined);
      toast.success('Nivel de riesgo actualizado.');
      return invalidateFicha();
    },
    onError: (error: unknown) => {
      const e = error as { response?: { data?: { errorCode?: string } } };
      if (e?.response?.data?.errorCode === 'SAME_LEVEL') {
        setCambioRiesgoError('El nivel de riesgo seleccionado es igual al actual');
        return;
      }
      toast.error('No se pudo cambiar el nivel de riesgo.');
    },
  });

  if (!enabled) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Proveedor no informado.</AlertDescription>
      </Alert>
    );
  }

  if (proveedorQuery.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <RouterLink to="/proveedores">Proveedores</RouterLink>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <Skeleton className="h-4 w-40 inline-block" />
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (proveedorQuery.isError || !proveedorQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertDescription>No se pudo cargar la ficha del proveedor.</AlertDescription>
      </Alert>
    );
  }

  const proveedor = proveedorQuery.data;

  // Si el proveedor está bloqueado preservamos el contexto de navegación
  // (lista filtrada por bloqueos) al volver con el breadcrumb. Para los
  // demás casos volvemos a la lista general.
  const proveedoresHref = proveedor.bloqueoFacturacion
    ? '/proveedores?bloqueo=true'
    : '/proveedores';

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <RouterLink to={proveedoresHref}>Proveedores</RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>
              {proveedor.razonSocial ?? `Proveedor ${proveedor.id}`}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {proveedor.razonSocial ?? `Proveedor ${proveedor.id}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            CIF {proveedor.cif ?? '-'} · {proveedor.email ?? 'sin email'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <CaeToggleButtons
            proveedorId={id!}
            aplicaCae={proveedorQuery.data?.aplicaCae}
            onMutationSuccess={invalidateFicha}
          />
          <Button asChild variant="outline" size="sm">
            <RouterLink to={`/proveedores/${id}/cumplimiento`}>
              Ver semáforo de cumplimiento
            </RouterLink>
          </Button>
          <Button asChild variant="outline" size="sm">
            <RouterLink to={`/proveedores/${id}/documentos/nuevo`}>Subir documento</RouterLink>
          </Button>
          <Button asChild variant="outline" size="sm">
            <RouterLink to="/proveedores">Volver</RouterLink>
          </Button>
        </div>
      </div>

      {proveedor.bloqueoFacturacion && (
        <Alert variant="destructive">
          <AlertDescription className="flex items-center justify-between">
            <span>Proveedor con bloqueo de facturación derivado de la situación CAE.</span>
            {user?.roles?.includes('cae-admin') && (
              <Button
                size="sm"
                variant="outline"
                className="ml-4 shrink-0"
                onClick={() => setDesbloquearOpen(true)}
              >
                Desbloquear manual
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryCard
          label="Estado portal"
          value={
            // M-02: normalizamos la capitalización al mostrar el estado.
            proveedor.estadoPortal
              ? (ESTADO_PORTAL_LABELS[proveedor.estadoPortal] ?? proveedor.estadoPortal)
              : '-'
          }
        />
        <SummaryCard
          label="Riesgo"
          value={(() => {
            // C-03: si Oracle entrega "SIN_RIESGO" o "SIN RIESGO" mostramos
            // "Sin riesgo" legible. Normalizamos underscores para que ambas
            // formas (raw enum vs descripción) caigan en el mismo caso.
            const r = proveedor.nivelRiesgoDescripcion ?? proveedor.nivelRiesgo;
            return r && r.toUpperCase().replace(/_/g, ' ') !== 'SIN RIESGO' ? r : 'Sin riesgo';
          })()}
        />
        <SummaryCard
          label="Situación CAE"
          value={(() => {
            const raw = proveedor.estadoCae ?? proveedor.situacionCae;
            return raw ? (SITUACION_CAE_LABELS[raw.toUpperCase()] ?? raw) : '-';
          })()}
        />
        <SummaryCard label="Docs pendientes" value={String(proveedor.documentosPendientes)} />
      </div>

      <Tabs value={tabParam} onValueChange={setTab} className="mt-4">
        <TabsList>
          <TabsTrigger value="informacion">Información</TabsTrigger>
          <TabsTrigger value="documentacion-cae">Documentación CAE</TabsTrigger>
          <TabsTrigger value="documentos">Checklist documental</TabsTrigger>
          <TabsTrigger value="trabajadores">Trabajadores</TabsTrigger>
          <TabsTrigger value="vehiculos">Vehículos</TabsTrigger>
        </TabsList>

        <TabsContent value="informacion">
          <Card className="border-border">
            <CardContent className="p-4 space-y-4">
              {/* v3.1: Nivel de riesgo — badge + acción de cambio (mock-aware). */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Nivel de riesgo:</span>
                  <Badge variant="outline" className="text-sm">
                    {proveedor.nivelRiesgo ?? '—'}
                    {proveedor.nivelRiesgoDescripcion
                      ? ` · ${proveedor.nivelRiesgoDescripcion}`
                      : ''}
                  </Badge>
                </div>
                {(user?.roles?.includes('cae-admin') ||
                  user?.roles?.includes('cae-equipo-prl')) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setNuevoNivelRiesgo(proveedor.nivelRiesgo ?? 'A');
                      setMotivoCambioRiesgo('');
                      setCambioRiesgoError(undefined);
                      setCambiarRiesgoOpen(true);
                    }}
                  >
                    Cambiar nivel de riesgo
                  </Button>
                )}
              </div>

              <Separator />

              <h2 className="text-base font-semibold">Acciones PRL</h2>
          <Separator />

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="riesgo-cae">Riesgo CAE</Label>
              <Select value={codigoRiesgo} onValueChange={setCodigoRiesgo}>
                <SelectTrigger id="riesgo-cae" className="w-[160px]">
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {['A', 'B', 'C', 'D'].map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => {
                // Si ya hay un riesgo asignado (≠ SIN_RIESGO), pedimos
                // confirmación porque cambiar el código es una decisión
                // sensible de homologación. La asignación inicial pasa
                // directa, sin diálogo.
                const riesgoActualRaw =
                  proveedor.nivelRiesgoDescripcion ?? proveedor.nivelRiesgo ?? null;
                const tieneRiesgoAsignado =
                  !!riesgoActualRaw &&
                  riesgoActualRaw.toUpperCase().replace(/_/g, '') !== 'SINRIESGO';
                if (tieneRiesgoAsignado) {
                  setRiesgoPendiente(codigoRiesgo);
                } else {
                  riesgoMutation.mutate();
                }
              }}
              disabled={riesgoMutation.isPending || !codigoRiesgo}
            >
              Asignar riesgo
            </Button>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tecnico-prl">Técnico PRL</Label>
              <Select
                value={tecnicoId}
                onValueChange={setTecnicoId}
                disabled={tecnicosQuery.isLoading}
              >
                <SelectTrigger id="tecnico-prl" className="min-w-[260px]">
                  <SelectValue
                    placeholder={tecnicosQuery.isLoading ? 'Cargando...' : 'Seleccionar técnico'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(tecnicosQuery.data) && tecnicosQuery.data.length > 0 ? (
                    tecnicosQuery.data.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.nombre ?? t.id}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__empty__" disabled>
                      Sin técnicos registrados
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => tecnicoMutation.mutate()}
              disabled={tecnicoMutation.isPending || !tecnicoId.trim()}
            >
              Asignar técnico
            </Button>
          </div>

              {(riesgoMutation.isError || tecnicoMutation.isError) && (
                <Alert variant="destructive">
                  <AlertDescription>
                    No se pudo completar la acción PRL. Revisa Core API y Oracle API.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documentacion-cae">
          <DocumentacionCaeTab
            proveedorId={id!}
            aplicaCae={proveedorQuery.data?.aplicaCae}
            nivelRiesgo={proveedorQuery.data?.nivelRiesgo}
            onMutationSuccess={invalidateFicha}
            documentacionCaeEntregados={proveedorQuery.data?.documentacionCaeEntregados}
            documentacionCaeTotal={proveedorQuery.data?.documentacionCaeTotal}
          />
        </TabsContent>

        <TabsContent value="documentos">
          <DocumentosTab proveedorId={id!} />
        </TabsContent>

        <TabsContent value="trabajadores">
          <TrabajadoresTab proveedorId={id!} />
        </TabsContent>

        <TabsContent value="vehiculos">
          <VehiculosTab proveedorId={id!} />
        </TabsContent>
      </Tabs>

      <Dialog
        open={desbloquearOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDesbloquearOpen(false);
            setDesbloquearJustificacion('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desbloqueo manual de facturación</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="justificacion-desbloqueo">Justificación (obligatoria)</Label>
            <Textarea
              id="justificacion-desbloqueo"
              value={desbloquearJustificacion}
              onChange={(e) => setDesbloquearJustificacion(e.target.value)}
              placeholder="Describe el motivo del desbloqueo manual..."
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDesbloquearOpen(false);
                setDesbloquearJustificacion('');
              }}
            >
              Cancelar
            </Button>
            <Button
              disabled={!desbloquearJustificacion.trim() || desbloquearMutation.isPending}
              onClick={() => {
                if (desbloquearJustificacion.trim()) {
                  desbloquearMutation.mutate();
                }
              }}
            >
              {desbloquearMutation.isPending ? 'Desbloqueando...' : 'Confirmar desbloqueo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={riesgoPendiente !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRiesgoPendiente(null);
            setOverrideJustificacion('');
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cambio de riesgo</AlertDialogTitle>
            <AlertDialogDescription>
              {(() => {
                const riesgoActualRaw =
                  proveedor.nivelRiesgoDescripcion ?? proveedor.nivelRiesgo ?? '';
                return `El proveedor ya tiene asignado el riesgo ${riesgoActualRaw}. ¿Confirmar cambio a ${riesgoPendiente}?`;
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {user?.roles?.includes('cae-admin') && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="override-justificacion">Justificación del cambio (opcional)</Label>
              <Textarea
                id="override-justificacion"
                value={overrideJustificacion}
                onChange={(e) => setOverrideJustificacion(e.target.value)}
                placeholder="Motivo del cambio de nivel de riesgo..."
                rows={3}
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setRiesgoPendiente(null);
                setOverrideJustificacion('');
              }}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => riesgoMutation.mutate()}
              disabled={riesgoMutation.isPending}
            >
              {riesgoMutation.isPending ? 'Aplicando...' : 'Confirmar cambio'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* v3.1: Diálogo de cambio de nivel de riesgo (mock-aware). */}
      <Dialog
        open={cambiarRiesgoOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCambiarRiesgoOpen(false);
            setMotivoCambioRiesgo('');
            setCambioRiesgoError(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar nivel de riesgo</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nuevo-nivel-riesgo">Nivel de riesgo</Label>
              <Select
                value={nuevoNivelRiesgo}
                onValueChange={(v) => {
                  setNuevoNivelRiesgo(v);
                  setCambioRiesgoError(undefined);
                }}
              >
                <SelectTrigger id="nuevo-nivel-riesgo" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    { codigo: 'A', nombre: 'Riesgo Alto' },
                    { codigo: 'B', nombre: 'Riesgo Medio-Alto' },
                    { codigo: 'C', nombre: 'Riesgo Medio' },
                    { codigo: 'D', nombre: 'Riesgo Bajo' },
                  ].filter((n) => n.codigo !== proveedor.nivelRiesgo).map((n) => (
                    <SelectItem key={n.codigo} value={n.codigo}>
                      {n.codigo} · {n.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Este cambio afecta a los trabajadores directos sin contrato activo — NO retroactivo a contratos vigentes con documentos ya validados
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="motivo-cambio-riesgo">Motivo (obligatorio)</Label>
              <Textarea
                id="motivo-cambio-riesgo"
                value={motivoCambioRiesgo}
                onChange={(e) => setMotivoCambioRiesgo(e.target.value)}
                placeholder="Indica el motivo del cambio de nivel de riesgo"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">{motivoCambioRiesgo.trim().length}/10 caracteres mínimos</p>
            </div>
            {cambioRiesgoError && (
              <p className="text-xs text-destructive">{cambioRiesgoError}</p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCambiarRiesgoOpen(false);
                setMotivoCambioRiesgo('');
                setCambioRiesgoError(undefined);
              }}
            >
              Cancelar
            </Button>
            <Button
              disabled={motivoCambioRiesgo.trim().length < 10 || cambioRiesgoMutation.isPending}
              onClick={() => cambioRiesgoMutation.mutate()}
            >
              {cambioRiesgoMutation.isPending ? 'Aplicando...' : 'Guardar cambio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className="text-base font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
