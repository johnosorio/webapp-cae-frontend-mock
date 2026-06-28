import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileTextIcon } from 'lucide-react';
import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  getDocumentacionSolicitada,
  getTiposDocumento,
  getTrabajadores,
  getVehiculos,
  solicitarDocumentacionCae,
  solicitarDocumentoIndividualCae,
  type CaeDocumentacionSolicitadaRead,
  type CaeTipoDocumentoRead,
  type CaeTrabajadorRead,
  type CaeVehiculoRead,
  type EstadoDocumentacionSolicitada,
  type SolicitarTipoDocumentoPayload,
} from '@shared/services/cae';

interface DocumentacionCaeTabProps {
  proveedorId: string | number;
  aplicaCae: string | null | undefined;
  nivelRiesgo: string | null | undefined;
  onMutationSuccess: () => Promise<void>;
  documentacionCaeEntregados?: number;
  documentacionCaeTotal?: number;
}

function estadoBadge(estado: EstadoDocumentacionSolicitada) {
  switch (estado) {
    case 'PENDIENTE':
      return (
        <Badge className="bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100">
          Pendiente
        </Badge>
      );
    case 'EN_REVISION':
      return (
        <Badge className="bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100">
          En revisión
        </Badge>
      );
    case 'VALIDADO':
      return (
        <Badge className="bg-green-100 text-green-800 border-green-300 hover:bg-green-100">
          Validado
        </Badge>
      );
    case 'RECHAZADO':
      return <Badge variant="destructive">Rechazado</Badge>;
    default:
      return <Badge variant="outline">{estado}</Badge>;
  }
}

function trabajadorLabel(t: CaeTrabajadorRead): string {
  const apellidos = [t.primerApellido, t.segundoApellido].filter(Boolean).join(' ');
  const fullName = apellidos ? `${t.nombre} ${apellidos}` : t.nombre;
  return `${fullName} (${t.dni})`;
}

function groupBy<T>(items: T[], keyFn: (item: T) => string): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}

export function DocumentacionCaeTab({
  proveedorId,
  aplicaCae,
  nivelRiesgo,
  onMutationSuccess,
  documentacionCaeEntregados = 0,
  documentacionCaeTotal = 0,
}: DocumentacionCaeTabProps) {
  const caeActivo = aplicaCae === 'Y';

  const tieneRiesgo =
    nivelRiesgo != null &&
    nivelRiesgo.toUpperCase().replace(/[_ ]/g, '') !== 'SINRIESGO';

  const docQuery = useQuery({
    queryKey: ['proveedor-doc-solicitada', proveedorId],
    queryFn: () => getDocumentacionSolicitada(proveedorId, { page: 0, size: 200 }),
    enabled: caeActivo,
  });

  const trabajadoresQuery = useQuery({
    queryKey: ['proveedor-trabajadores', proveedorId],
    queryFn: () => getTrabajadores(proveedorId),
    enabled: caeActivo,
  });
  const trabajadores: CaeTrabajadorRead[] = trabajadoresQuery.data ?? [];

  const [confirmarSolicitudOpen, setConfirmarSolicitudOpen] = useState(false);
  const [trabajadorSeleccionado, setTrabajadorSeleccionado] = useState<string>('');

  // HU-25b: estado para el flujo de solicitud (modo paquete vs individual)
  // Dialog 1 (modo): permite al PRL elegir entre paquete completo o documento individual.
  // Dialog 2 (individual): picker de tipo + trabajador/vehículo condicional según categoría.
  const [modoSolicitudOpen, setModoSolicitudOpen] = useState(false);
  const [individualOpen, setIndividualOpen] = useState(false);
  const [tipoSeleccionado, setTipoSeleccionado] = useState<string>('');
  const [trabajadorIndividual, setTrabajadorIndividual] = useState<string>('');
  const [vehiculoIndividual, setVehiculoIndividual] = useState<string>('');

  // HU-25b: confirmación cuando ya existe un documento VALIDADO para la combinación.
  // El payload se mantiene en estado para ejecutarse al confirmar el AlertDialog.
  const [confirmarSobreValidadoOpen, setConfirmarSobreValidadoOpen] = useState(false);
  const [payloadPendiente, setPayloadPendiente] = useState<SolicitarTipoDocumentoPayload | null>(null);

  // HU-25b: catálogo de tipos de documento — sólo se carga cuando el dialog
  // individual se abre, para no pagar la query si el PRL elige paquete completo.
  const tiposDocQuery = useQuery({
    queryKey: ['tipos-documento'],
    queryFn: getTiposDocumento,
    enabled: individualOpen,
  });

  // HU-25b: vehículos del proveedor — sólo se carga cuando el dialog individual
  // se abre (incluso si la categoría no es Vehículo: el coste es marginal y
  // permite mostrar el picker sin latencia al cambiar de tipo).
  const vehiculosQuery = useQuery({
    queryKey: ['proveedor-vehiculos', proveedorId],
    queryFn: () => getVehiculos(proveedorId),
    enabled: individualOpen,
  });

  const tiposDoc: CaeTipoDocumentoRead[] = tiposDocQuery.data ?? [];
  const vehiculos: CaeVehiculoRead[] = vehiculosQuery.data ?? [];

  // Resetea los campos del formulario individual y cierra el dialog.
  // Extraído como función reutilizable para evitar duplicación entre
  // el handler de cerrar y el onSuccess de la mutation.
  const resetIndividualForm = () => {
    setIndividualOpen(false);
    setTipoSeleccionado('');
    setTrabajadorIndividual('');
    setVehiculoIndividual('');
  };

  const solicitarIndividualMutation = useMutation({
    mutationFn: (payload: SolicitarTipoDocumentoPayload) =>
      solicitarDocumentoIndividualCae(proveedorId, payload),
    onSuccess: (result) => {
      resetIndividualForm();
      // HU-25b: el backend devuelve `razonOmision` con un código semántico que
      // diferencia entre creación estándar, re-apertura de rechazado, creación
      // sobre validado y bloqueo por estado intermedio. Mapeamos cada caso a
      // un toast específico para que el PRL entienda exactamente qué ocurrió.
      if (result.creadas > 0) {
        if (result.razonOmision === 'REABIERTO') {
          toast.success('Solicitud re-abierta. El proveedor puede subir el documento de nuevo.');
        } else if (result.razonOmision === 'SOBRE_VALIDADO') {
          toast.success('Nueva solicitud creada sobre un documento validado existente.');
        } else {
          toast.success('Solicitud creada correctamente.');
        }
      } else {
        if (result.razonOmision === 'YA_EN_REVISION') {
          toast.warning('El proveedor ya entregó este documento y está pendiente de revisión.');
        } else {
          toast.info('Ya existía una solicitud pendiente para este documento.');
        }
      }
      return onMutationSuccess();
    },
    onError: (error: unknown) => {
      const detail = (
        error as { response?: { data?: { detail?: string } } }
      )?.response?.data?.detail;
      toast.error(detail ?? 'No se pudo crear la solicitud.');
    },
  });

  const solicitarMutation = useMutation({
    mutationFn: () => solicitarDocumentacionCae(proveedorId),
    onSuccess: (result) => {
      setConfirmarSolicitudOpen(false);
      if (result.creadas > 0) {
        const omitStr = result.omitidas > 0 ? ` (${result.omitidas} ya existían)` : '';
        toast.success(`Se generaron ${result.creadas} nuevas solicitudes${omitStr}.`);
      } else if (result.omitidas > 0) {
        toast.info(
          `No hay nuevas solicitudes — ${result.omitidas} ya estaban registradas.`,
        );
      } else {
        toast.warning(
          'No se generaron solicitudes. Revisa que el proveedor tenga tipos de documento configurados para su nivel de riesgo.',
        );
      }
      return onMutationSuccess();
    },
    onError: (error: unknown) => {
      const detail = (
        error as { response?: { data?: { detail?: string } } }
      )?.response?.data?.detail;
      toast.error(detail ?? 'No se pudo solicitar la documentación CAE.');
    },
  });

  if (!caeActivo) {
    return (
      <Alert className="mt-4">
        <AlertDescription>
          Activa el CAE del proveedor para solicitar y gestionar la documentación.
        </AlertDescription>
      </Alert>
    );
  }

  const botonSolicitarDeshabilitado = !tieneRiesgo || solicitarMutation.isPending;

  const solicitudes: CaeDocumentacionSolicitadaRead[] = docQuery.data ?? [];
  const agrupado = groupBy(solicitudes, (s) => s.categoriaNombre);
  const categoriasEmpresa = Object.keys(agrupado).filter(
    (c) => c !== 'Trabajador' && c !== 'Vehículo',
  );
  const ORDEN_EMPRESA = ['Proveedor', 'Contratos', 'CAE', 'Documentación firma'];
  const categoriasEmpresaOrdenadas = [
    ...ORDEN_EMPRESA.filter((c) => agrupado[c]),
    ...categoriasEmpresa.filter((c) => !ORDEN_EMPRESA.includes(c)),
  ];
  const itemsTrabajador = agrupado['Trabajador'] ?? [];
  const itemsVehiculo = agrupado['Vehículo'] ?? [];

  const docsTrabajadorSinAsignar = itemsTrabajador.filter((s) => s.idTrabajador === null);
  const idsTrabajadorConDocs = new Set(
    itemsTrabajador.map((s) => s.idTrabajador).filter(Boolean),
  );
  const trabajadoresConDocs = trabajadores.filter((t) => idsTrabajadorConDocs.has(t.id));
  const docsTrabajadorFiltrados =
    trabajadorSeleccionado === ''
      ? []
      : trabajadorSeleccionado === 'sin-asignar'
        ? docsTrabajadorSinAsignar
        : itemsTrabajador.filter(
            (s) => s.idTrabajador === Number(trabajadorSeleccionado),
          );

  const mostrarColVehiculo = itemsVehiculo.some((s) => s.vehiculoMatricula);

  // HU-25b: deriva la categoría del tipo seleccionado en el dialog individual.
  // El backend expone `nombreCategoria` desde ONT_PRV_CATEGORIA (LEFT JOIN en
  // findTiposDocumento). Comparamos en minúsculas y por substring para tolerar
  // variantes: "Trabajador", "trabajadores", "Vehículo", "Vehiculos", etc.
  // Si nombreCategoria es null (caso heredado pre-fix backend) la categoría
  // se trata como Proveedor (sin picker condicional).
  const tipoSeleccionadoData = tiposDoc.find((t) => String(t.id) === tipoSeleccionado);
  const categoriaTipoSeleccionado =
    tipoSeleccionadoData?.nombreCategoria?.toLowerCase() ?? '';
  const esTrabajador = categoriaTipoSeleccionado.includes('trabajador');
  const esVehiculo = categoriaTipoSeleccionado.includes('veh');

  /**
   * Handler del submit del dialog individual. Construye el payload condicional
   * según la categoría: idTrabajador / idVehiculo se incluyen sólo si la
   * categoría lo requiere y el usuario ha seleccionado un valor; en caso contrario
   * se envían como null para mantener un payload explícito.
   */
  const handleSolicitarIndividual = () => {
    if (!tipoSeleccionado) return;
    const payload: SolicitarTipoDocumentoPayload = {
      codTipoDocumento: Number(tipoSeleccionado),
      idTrabajador:
        esTrabajador && trabajadorIndividual ? Number(trabajadorIndividual) : null,
      idVehiculo:
        esVehiculo && vehiculoIndividual ? Number(vehiculoIndividual) : null,
    };

    // HU-25b: pre-check si ya existe una solicitud VALIDADA para esta combinación.
    // En ese caso, abrimos un AlertDialog de confirmación: el backend acepta crear
    // una nueva fila sobre un documento validado (caso renovación), pero la decisión
    // debe ser explícita del usuario para evitar duplicados accidentales.
    // La comparación de idTrabajador/idVehiculo usa `== null` para casar tanto null
    // como undefined contra "sin selección" (string vacío).
    const yaValidado = solicitudes.some(
      (s) =>
        String(s.codTipoDocumento) === tipoSeleccionado &&
        (esTrabajador
          ? String(s.idTrabajador) === trabajadorIndividual
          : s.idTrabajador == null) &&
        (esVehiculo
          ? String(s.idVehiculo) === vehiculoIndividual
          : s.idVehiculo == null) &&
        s.estadoDerivado === 'VALIDADO',
    );

    if (yaValidado) {
      setPayloadPendiente(payload);
      setIndividualOpen(false);
      setConfirmarSobreValidadoOpen(true);
      return;
    }

    solicitarIndividualMutation.mutate(payload);
  };

  return (
    <div className="flex flex-col gap-6 mt-2">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">
            Documentos entregados: {documentacionCaeEntregados} / {documentacionCaeTotal}
          </span>
          {!tieneRiesgo && (
            <span className="text-xs text-amber-600">
              Asigna un nivel de riesgo al proveedor antes de solicitar documentación.
            </span>
          )}
        </div>
        <Button
          size="sm"
          onClick={() => setModoSolicitudOpen(true)}
          disabled={botonSolicitarDeshabilitado}
          title={
            !tieneRiesgo
              ? 'El proveedor no tiene nivel de riesgo asignado'
              : undefined
          }
        >
          <FileTextIcon className="size-4 mr-1.5" />
          Solicitar documentación
        </Button>
      </div>

      {docQuery.isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : docQuery.isError ? (
        <Alert variant="destructive">
          <AlertDescription>
            No se pudo cargar la documentación solicitada.
          </AlertDescription>
        </Alert>
      ) : solicitudes.length === 0 ? (
        <div className="py-8 text-center text-sm text-muted-foreground">
          No hay solicitudes de documentación registradas. Usa el botón "Solicitar
          documentación" para generarlas según el nivel de riesgo del proveedor.
        </div>
      ) : (
        <Tabs defaultValue="empresa" className="w-full">
          <TabsList className="h-8 mb-4">
            <TabsTrigger value="empresa" className="text-xs">Empresa</TabsTrigger>
            <TabsTrigger value="trabajadores" className="text-xs">
              Trabajadores
            </TabsTrigger>
            <TabsTrigger value="vehiculos" className="text-xs">Vehículos</TabsTrigger>
          </TabsList>

          <TabsContent value="empresa">
            {categoriasEmpresaOrdenadas.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Sin documentos de empresa.
              </p>
            ) : (
              <div className="flex flex-col gap-6">
                {categoriasEmpresaOrdenadas.map((categoria) => {
                  const items = agrupado[categoria];
                  return (
                    <div key={categoria} className="flex flex-col gap-2">
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        {categoria}
                      </h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Tipo de documento</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead>Creado</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((solicitud) => (
                            <TableRow key={solicitud.id}>
                              <TableCell className="font-medium">
                                {solicitud.tipoDocumentoNombre}
                              </TableCell>
                              <TableCell>{estadoBadge(solicitud.estadoDerivado)}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {solicitud.createdOn
                                  ? new Date(solicitud.createdOn).toLocaleDateString('es-ES')
                                  : '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="trabajadores">
            {itemsTrabajador.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Sin documentos de trabajadores.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Select
                    value={trabajadorSeleccionado}
                    onValueChange={setTrabajadorSeleccionado}
                  >
                    <SelectTrigger className="w-72">
                      <SelectValue placeholder="Selecciona un trabajador…" />
                    </SelectTrigger>
                    <SelectContent>
                      {trabajadoresConDocs.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {trabajadorLabel(t)}
                        </SelectItem>
                      ))}
                      {docsTrabajadorSinAsignar.length > 0 && (
                        <SelectItem value="sin-asignar">
                          Sin trabajador asignado ({docsTrabajadorSinAsignar.length})
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {trabajadorSeleccionado && (
                    <button
                      className="text-xs text-muted-foreground underline underline-offset-2"
                      onClick={() => setTrabajadorSeleccionado('')}
                    >
                      Limpiar
                    </button>
                  )}
                </div>

                {trabajadorSeleccionado === '' ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    Selecciona un trabajador para ver sus documentos.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tipo de documento</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Creado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {docsTrabajadorFiltrados.map((solicitud) => (
                        <TableRow key={solicitud.id}>
                          <TableCell className="font-medium">
                            {solicitud.tipoDocumentoNombre}
                          </TableCell>
                          <TableCell>{estadoBadge(solicitud.estadoDerivado)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {solicitud.createdOn
                              ? new Date(solicitud.createdOn).toLocaleDateString('es-ES')
                              : '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="vehiculos">
            {itemsVehiculo.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Sin documentos de vehículos.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo de documento</TableHead>
                      {mostrarColVehiculo && <TableHead>Vehículo</TableHead>}
                      <TableHead>Estado</TableHead>
                      <TableHead>Creado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {itemsVehiculo.map((solicitud) => (
                      <TableRow key={solicitud.id}>
                        <TableCell className="font-medium">
                          {solicitud.tipoDocumentoNombre}
                        </TableCell>
                        {mostrarColVehiculo && (
                          <TableCell className="text-xs text-muted-foreground">
                            {solicitud.vehiculoMatricula ?? '—'}
                          </TableCell>
                        )}
                        <TableCell>{estadoBadge(solicitud.estadoDerivado)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {solicitud.createdOn
                            ? new Date(solicitud.createdOn).toLocaleDateString('es-ES')
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <AlertDialog
        open={confirmarSolicitudOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmarSolicitudOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Solicitar documentación CAE</AlertDialogTitle>
            <AlertDialogDescription>
              Se generarán solicitudes de documentación según el nivel de riesgo
              asignado al proveedor. Las solicitudes ya existentes no se duplicarán.
              Esta acción puede ejecutarse varias veces de forma segura.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmarSolicitudOpen(false)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => solicitarMutation.mutate()}
              disabled={solicitarMutation.isPending}
            >
              {solicitarMutation.isPending ? 'Generando...' : 'Solicitar documentación'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/*
        HU-25b: Dialog de selección de modo. Se abre al pulsar "Solicitar
        documentación" e intercala una decisión previa entre el flujo de
        paquete completo (HU-25, AlertDialog de confirmación arriba) y el
        flujo individual (Dialog 2 más abajo). No modifica la lógica del
        paquete completo — sólo añade un paso intermedio.
      */}
      <Dialog open={modoSolicitudOpen} onOpenChange={setModoSolicitudOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Solicitar documentación</DialogTitle>
            <DialogDescription>
              ¿Cómo quieres generar las solicitudes?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Button
              variant="outline"
              className="h-auto py-3 flex flex-col items-start gap-0.5 text-left"
              onClick={() => {
                setModoSolicitudOpen(false);
                setConfirmarSolicitudOpen(true);
              }}
            >
              <span className="font-medium text-sm">Paquete completo</span>
              <span className="text-xs text-muted-foreground font-normal">
                Genera todas las solicitudes según el nivel de riesgo del proveedor
              </span>
            </Button>
            <Button
              variant="outline"
              className="h-auto py-3 flex flex-col items-start gap-0.5 text-left"
              onClick={() => {
                setModoSolicitudOpen(false);
                setIndividualOpen(true);
              }}
            >
              <span className="font-medium text-sm">Documento individual</span>
              <span className="text-xs text-muted-foreground font-normal">
                Selecciona un tipo de documento específico
              </span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/*
        HU-25b: Confirmación cuando ya existe un documento VALIDADO vigente
        para la combinación seleccionada. El usuario debe confirmar explícitamente
        que quiere crear una nueva solicitud (caso típico: renovación). Si cancela,
        descartamos el payload pendiente sin enviar nada al backend.
      */}
      <AlertDialog
        open={confirmarSobreValidadoOpen}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmarSobreValidadoOpen(false);
            setPayloadPendiente(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ya existe un documento validado</AlertDialogTitle>
            <AlertDialogDescription>
              Este tipo de documento ya tiene una versión validada. ¿Deseas crear una nueva
              solicitud de todas formas (por ejemplo, para una renovación)?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setConfirmarSobreValidadoOpen(false);
                setPayloadPendiente(null);
              }}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (payloadPendiente) {
                  solicitarIndividualMutation.mutate(payloadPendiente);
                }
                setConfirmarSobreValidadoOpen(false);
                setPayloadPendiente(null);
              }}
            >
              Crear nueva solicitud
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/*
        HU-25b: Dialog del flujo individual. Permite al PRL seleccionar un
        tipo de documento; si la categoría es Trabajador o Vehículo, muestra
        un picker adicional para escoger la entidad concreta. Cierra y resetea
        todos los campos al cancelar o al completar la solicitud.
      */}
      <Dialog
        open={individualOpen}
        onOpenChange={(open) => {
          if (!open) resetIndividualForm();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Solicitar documento individual</DialogTitle>
            <DialogDescription>
              Selecciona el tipo de documento a solicitar al proveedor.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Tipo de documento</label>
              <Select
                value={tipoSeleccionado}
                onValueChange={(v) => {
                  // Al cambiar de tipo limpiamos los pickers condicionales
                  // para evitar enviar un trabajador/vehículo del tipo previo.
                  setTipoSeleccionado(v);
                  setTrabajadorIndividual('');
                  setVehiculoIndividual('');
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona un tipo…" />
                </SelectTrigger>
                <SelectContent className="max-w-[var(--radix-select-trigger-width)]">
                  {tiposDocQuery.isLoading ? (
                    <SelectItem value="_loading" disabled>
                      Cargando…
                    </SelectItem>
                  ) : (
                    tiposDoc.map((t) => (
                      <SelectItem
                        key={t.id}
                        value={String(t.id)}
                        className="whitespace-normal break-words text-sm"
                      >
                        {t.nombre}
                        {t.nombreCategoria ? ` · ${t.nombreCategoria}` : ''}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {esTrabajador && (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Trabajador</label>
                <Select
                  value={trabajadorIndividual}
                  onValueChange={setTrabajadorIndividual}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona un trabajador…" />
                  </SelectTrigger>
                  <SelectContent className="max-w-[var(--radix-select-trigger-width)]">
                    {trabajadores.length === 0 ? (
                      <SelectItem value="_empty" disabled>
                        Sin trabajadores registrados
                      </SelectItem>
                    ) : (
                      trabajadores.map((t) => (
                        <SelectItem
                          key={t.id}
                          value={String(t.id)}
                          className="whitespace-normal break-words text-sm"
                        >
                          {trabajadorLabel(t)}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            {esVehiculo && (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Vehículo</label>
                <Select
                  value={vehiculoIndividual}
                  onValueChange={setVehiculoIndividual}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona un vehículo…" />
                  </SelectTrigger>
                  <SelectContent className="max-w-[var(--radix-select-trigger-width)]">
                    {vehiculosQuery.isLoading ? (
                      <SelectItem value="_loading" disabled>
                        Cargando…
                      </SelectItem>
                    ) : vehiculos.length === 0 ? (
                      <SelectItem value="_empty" disabled>
                        Sin vehículos registrados
                      </SelectItem>
                    ) : (
                      vehiculos.map((v) => (
                        <SelectItem
                          key={v.id}
                          value={String(v.id)}
                          className="whitespace-normal break-words text-sm"
                        >
                          {[v.matricula, v.modelo].filter(Boolean).join(' — ')}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetIndividualForm}>
              Cancelar
            </Button>
            <Button
              onClick={handleSolicitarIndividual}
              disabled={
                !tipoSeleccionado ||
                (esTrabajador && !trabajadorIndividual) ||
                (esVehiculo && !vehiculoIndividual) ||
                solicitarIndividualMutation.isPending
              }
            >
              {solicitarIndividualMutation.isPending ? 'Solicitando…' : 'Solicitar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
