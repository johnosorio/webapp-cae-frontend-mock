import { useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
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
import { SortableHead } from '@/components/ui/sortable-table-head';
import { CategoriaDocBadge } from '@/components/ui/categoria-doc-badge';
import { categoriaDocLabel } from '@/components/ui/categoria-doc';
import { useSortable } from '@shared/hooks/useSortable';
import { formatDate } from '@shared/utils/dates';
import {
  getProveedorDocumentos,
  getTrabajadores,
  prorrogarDocumento,
  rechazarDocumento,
  uploadDocumento,
  validarDocumento,
  type CaeCategoriaDoc,
  type CaeDocumentoRead,
  type CaeTrabajadorRead,
  type ProrrogarDocumentoRequest,
} from '@shared/services/cae';

interface DocumentosTabProps {
  proveedorId: string | number;
}

type DocumentoBuckets = Record<CaeCategoriaDoc | 'SIN_CLASIFICAR', CaeDocumentoRead[]>;

function agruparPorCategoria(documentos: CaeDocumentoRead[]): DocumentoBuckets {
  const buckets: DocumentoBuckets = {
    CERTIFICADO: [],
    TRABAJADOR: [],
    VEHICULO: [],
    SIN_CLASIFICAR: [],
  };
  for (const doc of documentos) {
    const cat = doc.categoriaDoc;
    if (cat && cat in buckets) {
      buckets[cat].push(doc);
    } else {
      buckets.SIN_CLASIFICAR.push(doc);
    }
  }
  return buckets;
}

function trabajadorLabel(t: CaeTrabajadorRead): string {
  const apellidos = [t.primerApellido, t.segundoApellido].filter(Boolean).join(' ');
  const fullName = apellidos ? `${t.nombre} ${apellidos}` : t.nombre;
  return `${fullName} (${t.dni})`;
}

function SeccionCategoria({
  titulo,
  contador,
  children,
}: {
  titulo: string;
  contador: number;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-foreground">
        {titulo} <span className="text-muted-foreground">({contador})</span>
      </h3>
      {children}
    </div>
  );
}

export function DocumentosTab({ proveedorId }: DocumentosTabProps) {
  const queryClient = useQueryClient();

  const documentosQuery = useQuery({
    queryKey: ['proveedor-documentos', proveedorId],
    queryFn: () => getProveedorDocumentos(proveedorId),
    enabled: Boolean(proveedorId),
  });

  const trabajadoresQuery = useQuery({
    queryKey: ['proveedor-trabajadores', proveedorId],
    queryFn: () => getTrabajadores(proveedorId),
    enabled: Boolean(proveedorId),
  });
  const trabajadores: CaeTrabajadorRead[] = trabajadoresQuery.data ?? [];

  const [trabajadorSeleccionado, setTrabajadorSeleccionado] = useState<string>('');
  const [vehiculoSeleccionado, setVehiculoSeleccionado] = useState<string>('');

  const [rechazarOpen, setRechazarOpen] = useState(false);
  const [rechazarDocId, setRechazarDocId] = useState<number | null>(null);
  const [rechazarTipoDoc, setRechazarTipoDoc] = useState<string | null>(null);
  const [rechazarMotivo, setRechazarMotivo] = useState('');

  const [documentoAValidar, setDocumentoAValidar] = useState<CaeDocumentoRead | null>(null);
  const [vigenciaInput, setVigenciaInput] = useState('');

  const [prorrogarOpen, setProrrogarOpen] = useState(false);
  const [prorrogarDocId, setProrrogarDocId] = useState<number | null>(null);
  const [prorrogarNuevaFecha, setProrrogarNuevaFecha] = useState('');
  const [prorrogarMotivo, setProrrogarMotivo] = useState('');
  const [prorrogarActor, setProrrogarActor] = useState<'PRL' | 'PROVEEDOR'>('PRL');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDoc, setUploadDoc] = useState<CaeDocumentoRead | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['proveedor', proveedorId] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-documentos', proveedorId] }),
      queryClient.invalidateQueries({ queryKey: ['proveedores'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['alertas'] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-trabajadores', proveedorId] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-doc-solicitada', proveedorId] }),
    ]);
  };

  const validarMutation = useMutation({
    mutationFn: ({
      documentoId,
      tipoDocumento,
      vigencia,
    }: {
      documentoId: number;
      tipoDocumento: string | null;
      vigencia: string;
    }) =>
      validarDocumento(documentoId, {
        proveedorId,
        tipoDocumento,
        vigencia,
        observaciones: 'Validado desde Portal CAE',
      }),
    onSuccess: () => {
      setDocumentoAValidar(null);
      setVigenciaInput('');
      toast.success('Documento validado correctamente');
      return invalidate();
    },
  });

  const rechazarMutation = useMutation({
    mutationFn: ({
      documentoId,
      tipoDocumento,
      motivo,
    }: {
      documentoId: number;
      tipoDocumento: string | null;
      motivo: string;
    }) => rechazarDocumento(documentoId, { proveedorId, tipoDocumento, motivo }),
    onSuccess: () => {
      setRechazarOpen(false);
      setRechazarMotivo('');
      setRechazarDocId(null);
      setRechazarTipoDoc(null);
      toast.success('Documento rechazado correctamente.');
      return invalidate();
    },
    onError: () => toast.error('No se pudo rechazar el documento.'),
  });

  const prorrogarMutation = useMutation({
    mutationFn: () => {
      if (prorrogarDocId == null) throw new Error('documento sin id');
      const req: ProrrogarDocumentoRequest = {
        nuevaFecha: prorrogarNuevaFecha,
        motivo: prorrogarMotivo.trim(),
        actorTipo: prorrogarActor,
      };
      return prorrogarDocumento(prorrogarDocId, req);
    },
    onSuccess: () => {
      setProrrogarOpen(false);
      setProrrogarDocId(null);
      setProrrogarNuevaFecha('');
      setProrrogarMotivo('');
      setProrrogarActor('PRL');
      toast.success('Prórroga aplicada correctamente.');
      return invalidate();
    },
    onError: () => toast.error('No se pudo aplicar la prórroga.'),
  });

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!uploadDoc || !uploadFile) throw new Error('sin archivo');
      return uploadDocumento(
        uploadFile,
        uploadDoc.tipoDocumento ?? '',
        String(proveedorId),
      );
    },
    onSuccess: () => {
      setUploadOpen(false);
      setUploadDoc(null);
      setUploadFile(null);
      setUploadError(null);
      toast.success('Documento subido correctamente.');
      return invalidate();
    },
    onError: (err: Error) => {
      let msg = 'Error al subir el documento.';
      try {
        const parsed = JSON.parse(err.message);
        msg = parsed.detail ?? parsed.title ?? msg;
      } catch {
        if (err.message && err.message.length < 200) msg = err.message;
      }
      setUploadError(msg);
    },
  });

  const documentosOrdenables = useMemo(() => {
    if (!documentosQuery.data) return undefined;
    return documentosQuery.data.map((d) => ({
      ...d,
      documentoOrd: d.tipoDocumento ?? `Documento ${d.id}`,
      estadoOrd: d.estadoCae ?? d.estado,
    }));
  }, [documentosQuery.data]);

  const {
    sorted: documentosSorted,
    sort: documentosSort,
    toggle: toggleDocumentosSort,
  } = useSortable<
    NonNullable<typeof documentosOrdenables>[number],
    'documentoOrd' | 'estadoOrd' | 'vigencia' | 'fechaModificacion'
  >(documentosOrdenables, { key: 'vigencia', dir: 'asc' });

  const renderFilas = (filas: CaeDocumentoRead[], colSpan: number, mostrarCategoriaChip = true) => {
    if (filas.length === 0) {
      return (
        <TableRow>
          <TableCell
            colSpan={colSpan}
            className="text-center text-sm text-muted-foreground py-8"
          >
            No hay documentos en esta sección.
          </TableCell>
        </TableRow>
      );
    }
    return filas.map((documento) => {
      const estado = documento.estadoCae ?? documento.estado;
      return (
        <TableRow key={documento.id}>
          <TableCell>
            <div className="flex flex-col gap-1">
              <span>{documento.tipoDocumento ?? `Documento ${documento.id}`}</span>
              {mostrarCategoriaChip && <CategoriaDocBadge categoria={documento.categoriaDoc} />}
            </div>
          </TableCell>
          <TableCell>
            <Badge
              className={
                estado === 'VALIDADO' || estado === 'VIGENTE'
                  ? 'bg-success/15 text-success-foreground'
                  : estado === 'CADUCADO'
                    ? 'bg-destructive/15 text-destructive'
                    : estado === 'FALTANTE'
                      ? 'bg-amber-100 text-amber-700'
                      : estado === 'RECHAZADO'
                        ? 'bg-destructive/15 text-destructive'
                        : 'bg-warning/15 text-warning-foreground'
              }
            >
              {estado}
            </Badge>
          </TableCell>
          <TableCell>{formatDate(documento.vigencia)}</TableCell>
          <TableCell>{formatDate(documento.fechaModificacion)}</TableCell>
          <TableCell>{documento.tieneBlob ? 'Sí' : 'No'}</TableCell>
          <TableCell className="text-right">
            {documento.id < 0 ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setUploadDoc(documento);
                  setUploadFile(null);
                  setUploadError(null);
                  setUploadOpen(true);
                }}
              >
                Subir archivo
              </Button>
            ) : (
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setDocumentoAValidar(documento);
                    setVigenciaInput(
                      documento.vigencia ? documento.vigencia.slice(0, 10) : '',
                    );
                  }}
                  disabled={validarMutation.isPending}
                >
                  Validar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setRechazarDocId(documento.id);
                    setRechazarTipoDoc(documento.tipoDocumento);
                    setRechazarMotivo('');
                    setRechazarOpen(true);
                  }}
                  disabled={rechazarMutation.isPending}
                >
                  Rechazar
                </Button>
                {documento.modoCaducidad?.toUpperCase() === 'PRORROGABLE_MUTUA' &&
                  estado !== 'VALIDADO' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setProrrogarDocId(documento.id);
                        setProrrogarOpen(true);
                      }}
                    >
                      Prorrogar
                    </Button>
                  )}
                {!documento.tieneBlob && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setUploadDoc(documento);
                      setUploadFile(null);
                      setUploadError(null);
                      setUploadOpen(true);
                    }}
                  >
                    Subir
                  </Button>
                )}
              </div>
            )}
          </TableCell>
        </TableRow>
      );
    });
  };

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <SortableHead
          className="w-[32%]"
          sortKey="documentoOrd"
          currentKey={documentosSort.key}
          currentDir={documentosSort.dir}
          onSort={(k) => toggleDocumentosSort(k as 'documentoOrd')}
        >
          Documento
        </SortableHead>
        <SortableHead
          className="w-[13%]"
          sortKey="estadoOrd"
          currentKey={documentosSort.key}
          currentDir={documentosSort.dir}
          onSort={(k) => toggleDocumentosSort(k as 'estadoOrd')}
        >
          Estado
        </SortableHead>
        <SortableHead
          className="w-[11%]"
          sortKey="vigencia"
          currentKey={documentosSort.key}
          currentDir={documentosSort.dir}
          onSort={(k) => toggleDocumentosSort(k as 'vigencia')}
        >
          Vigencia
        </SortableHead>
        <SortableHead
          className="w-[17%]"
          sortKey="fechaModificacion"
          currentKey={documentosSort.key}
          currentDir={documentosSort.dir}
          onSort={(k) => toggleDocumentosSort(k as 'fechaModificacion')}
        >
          Última modificación
        </SortableHead>
        <TableHead className="w-[7%]">BLOB</TableHead>
        <TableHead className="w-[20%] text-right">Acciones</TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <h2 className="text-base font-semibold">Checklist documental</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Estados calculados por Core desde Oracle DEV y persistidos en las tablas normativas{' '}
          <code>TB_CAE_*</code>.
        </p>
        <Separator className="my-4" />

        {documentosQuery.isLoading && (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}

        {documentosQuery.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              No se pudieron cargar los documentos del proveedor.
            </AlertDescription>
          </Alert>
        )}

        {documentosSorted &&
          (() => {
            const documentos = documentosSorted;
            const grupos = agruparPorCategoria(documentos);
            const tieneCategorias = documentos.length > 0;

            if (!tieneCategorias) {
              return (
                <Table className="table-fixed w-full">
                  {tableHeader}
                  <TableBody>
                    {documentos.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center text-sm text-muted-foreground py-8"
                        >
                          No hay documentos registrados para este proveedor.
                        </TableCell>
                      </TableRow>
                    ) : (
                      renderFilas(documentos, 6)
                    )}
                  </TableBody>
                </Table>
              );
            }

            const renderSeccionTrabajador = (filas: CaeDocumentoRead[]) => {
              const docsSinAsignar = filas.filter((d) => d.idTrabajador == null);
              const idsConDocs = new Set(
                filas.map((d) => d.idTrabajador).filter((id): id is number => id != null),
              );
              const trabajadoresConDocs = trabajadores.filter((t) => idsConDocs.has(t.id));

              if (trabajadoresConDocs.length === 0 && docsSinAsignar.length > 0) {
                return (
                  <div className="flex flex-col gap-3">
                    <p className="text-xs text-muted-foreground">
                      Estos documentos pertenecen a la categoría Trabajador pero no están
                      vinculados a un trabajador concreto en el sistema Oracle.
                    </p>
                    <Table className="table-fixed w-full">
                      {tableHeader}
                      <TableBody>{renderFilas(docsSinAsignar, 6, false)}</TableBody>
                    </Table>
                  </div>
                );
              }

              const filasFiltradas =
                trabajadorSeleccionado === ''
                  ? []
                  : trabajadorSeleccionado === 'sin-asignar'
                    ? docsSinAsignar
                    : filas.filter((d) => d.idTrabajador === Number(trabajadorSeleccionado));

              return (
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
                        {docsSinAsignar.length > 0 && (
                          <SelectItem value="sin-asignar">
                            Sin trabajador asignado ({docsSinAsignar.length})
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
                    <Table className="table-fixed w-full">
                      {tableHeader}
                      <TableBody>{renderFilas(filasFiltradas, 6, false)}</TableBody>
                    </Table>
                  )}
                </div>
              );
            };

            const renderSeccionVehiculo = (filas: CaeDocumentoRead[]) => {
              const docsSinAsignar = filas.filter((d) => !d.vehiculoMatricula);
              const matriculasConDocs = Array.from(
                new Set(
                  filas
                    .map((d) => d.vehiculoMatricula)
                    .filter((m): m is string => Boolean(m)),
                ),
              );

              if (matriculasConDocs.length === 0 && docsSinAsignar.length > 0) {
                return (
                  <div className="flex flex-col gap-3">
                    <p className="text-xs text-muted-foreground">
                      Documentos de categoría Vehículo sin matrícula asignada en Oracle.
                    </p>
                    <Table className="table-fixed w-full">
                      {tableHeader}
                      <TableBody>{renderFilas(docsSinAsignar, 6, false)}</TableBody>
                    </Table>
                  </div>
                );
              }

              const filasFiltradas =
                vehiculoSeleccionado === ''
                  ? []
                  : vehiculoSeleccionado === 'sin-asignar'
                    ? docsSinAsignar
                    : filas.filter((d) => d.vehiculoMatricula === vehiculoSeleccionado);

              return (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <Select
                      value={vehiculoSeleccionado}
                      onValueChange={setVehiculoSeleccionado}
                    >
                      <SelectTrigger className="w-72">
                        <SelectValue placeholder="Selecciona un vehículo…" />
                      </SelectTrigger>
                      <SelectContent>
                        {matriculasConDocs.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                        {docsSinAsignar.length > 0 && (
                          <SelectItem value="sin-asignar">
                            Sin vehículo asignado ({docsSinAsignar.length})
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    {vehiculoSeleccionado && (
                      <button
                        className="text-xs text-muted-foreground underline underline-offset-2"
                        onClick={() => setVehiculoSeleccionado('')}
                      >
                        Limpiar
                      </button>
                    )}
                  </div>

                  {vehiculoSeleccionado === '' ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      Selecciona un vehículo para ver sus documentos.
                    </p>
                  ) : (
                    <Table className="table-fixed w-full">
                      {tableHeader}
                      <TableBody>{renderFilas(filasFiltradas, 6, false)}</TableBody>
                    </Table>
                  )}
                </div>
              );
            };

            const empresaCount = grupos.CERTIFICADO.length + grupos.SIN_CLASIFICAR.length;
            return (
              <Tabs defaultValue="empresa" className="w-full">
                <TabsList className="h-8 mb-4">
                  <TabsTrigger value="empresa" className="text-xs">Empresa</TabsTrigger>
                  <TabsTrigger value="trabajadores" className="text-xs">Trabajadores</TabsTrigger>
                  <TabsTrigger value="vehiculos" className="text-xs">Vehículos</TabsTrigger>
                </TabsList>

                <TabsContent value="empresa">
                  {empresaCount === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      Sin documentos de empresa.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-6">
                      {grupos.CERTIFICADO.length > 0 && (
                        <SeccionCategoria
                          titulo={categoriaDocLabel('CERTIFICADO')}
                          contador={grupos.CERTIFICADO.length}
                        >
                          <Table className="table-fixed w-full">
                            {tableHeader}
                            <TableBody>{renderFilas(grupos.CERTIFICADO, 6)}</TableBody>
                          </Table>
                        </SeccionCategoria>
                      )}
                      {grupos.SIN_CLASIFICAR.length > 0 && (
                        <SeccionCategoria
                          titulo="Sin clasificar"
                          contador={grupos.SIN_CLASIFICAR.length}
                        >
                          <Table className="table-fixed w-full">
                            {tableHeader}
                            <TableBody>{renderFilas(grupos.SIN_CLASIFICAR, 6)}</TableBody>
                          </Table>
                        </SeccionCategoria>
                      )}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="trabajadores">
                  {grupos.TRABAJADOR.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      Sin documentos de trabajadores.
                    </p>
                  ) : (
                    <SeccionCategoria
                      titulo={categoriaDocLabel('TRABAJADOR')}
                      contador={grupos.TRABAJADOR.length}
                    >
                      {renderSeccionTrabajador(grupos.TRABAJADOR)}
                    </SeccionCategoria>
                  )}
                </TabsContent>

                <TabsContent value="vehiculos">
                  {grupos.VEHICULO.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      Sin documentos de vehículos.
                    </p>
                  ) : (
                    <SeccionCategoria
                      titulo={categoriaDocLabel('VEHICULO')}
                      contador={grupos.VEHICULO.length}
                    >
                      {renderSeccionVehiculo(grupos.VEHICULO)}
                    </SeccionCategoria>
                  )}
                </TabsContent>
              </Tabs>
            );
          })()}

        {validarMutation.isError && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>
              No se pudo validar el documento. Revisa Core API y Oracle API.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>

      <Dialog
        open={!!documentoAValidar}
        onOpenChange={(open) => {
          if (!open) {
            setDocumentoAValidar(null);
            setVigenciaInput('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar validación de documento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            {documentoAValidar && (
              <p className="text-sm text-muted-foreground">
                Documento:{' '}
                <strong>
                  {documentoAValidar.tipoDocumento ?? `#${documentoAValidar.id}`}
                </strong>
              </p>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="validar-vigencia">Fecha de vigencia</Label>
              <Input
                id="validar-vigencia"
                type="date"
                value={vigenciaInput}
                onChange={(e) => setVigenciaInput(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDocumentoAValidar(null);
                setVigenciaInput('');
              }}
            >
              Cancelar
            </Button>
            <Button
              disabled={!vigenciaInput || validarMutation.isPending}
              onClick={() => {
                if (documentoAValidar && vigenciaInput) {
                  validarMutation.mutate({
                    documentoId: documentoAValidar.id,
                    tipoDocumento: documentoAValidar.tipoDocumento,
                    vigencia: vigenciaInput,
                  });
                }
              }}
            >
              {validarMutation.isPending ? 'Validando...' : 'Confirmar validación'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={rechazarOpen}
        onOpenChange={(open) => {
          if (!open) {
            setRechazarOpen(false);
            setRechazarMotivo('');
            setRechazarDocId(null);
            setRechazarTipoDoc(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rechazar documento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="motivo-rechazo">Motivo de rechazo</Label>
            <Textarea
              id="motivo-rechazo"
              value={rechazarMotivo}
              onChange={(e) => setRechazarMotivo(e.target.value)}
              placeholder="Describe el motivo del rechazo..."
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRechazarOpen(false);
                setRechazarMotivo('');
                setRechazarDocId(null);
                setRechazarTipoDoc(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!rechazarMotivo.trim() || rechazarMutation.isPending}
              onClick={() => {
                if (rechazarDocId !== null && rechazarMotivo.trim()) {
                  rechazarMutation.mutate({
                    documentoId: rechazarDocId,
                    tipoDocumento: rechazarTipoDoc,
                    motivo: rechazarMotivo.trim(),
                  });
                }
              }}
            >
              {rechazarMutation.isPending ? 'Rechazando...' : 'Confirmar rechazo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={prorrogarOpen}
        onOpenChange={(open) => {
          if (!open) {
            setProrrogarOpen(false);
            setProrrogarDocId(null);
            setProrrogarNuevaFecha('');
            setProrrogarMotivo('');
            setProrrogarActor('PRL');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Prorrogar vigencia del documento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="prorrogar-fecha">Nueva fecha de vigencia</Label>
              <Input
                id="prorrogar-fecha"
                type="date"
                value={prorrogarNuevaFecha}
                onChange={(e) => setProrrogarNuevaFecha(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="prorrogar-actor">Actor que solicita</Label>
              <Select
                value={prorrogarActor}
                onValueChange={(v) => setProrrogarActor(v as 'PRL' | 'PROVEEDOR')}
              >
                <SelectTrigger id="prorrogar-actor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRL">Equipo PRL</SelectItem>
                  <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="prorrogar-motivo">Motivo (obligatorio)</Label>
              <Textarea
                id="prorrogar-motivo"
                value={prorrogarMotivo}
                onChange={(e) => setProrrogarMotivo(e.target.value)}
                placeholder="Describe el acuerdo mutuo..."
                rows={4}
                maxLength={500}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProrrogarOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={
                !prorrogarNuevaFecha || !prorrogarMotivo.trim() || prorrogarMutation.isPending
              }
              onClick={() => prorrogarMutation.mutate()}
            >
              {prorrogarMutation.isPending ? 'Aplicando...' : 'Confirmar prórroga'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!open) {
            setUploadOpen(false);
            setUploadDoc(null);
            setUploadFile(null);
            setUploadError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Subir archivo</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            {uploadDoc && (
              <p className="text-sm text-muted-foreground">
                Documento: <strong>{uploadDoc.tipoDocumento ?? `#${uploadDoc.id}`}</strong>
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="upload-file">Archivo (PDF, JPG, PNG — máx. 10 MB)</Label>
              <Input
                id="upload-file"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setUploadError(null);
                  if (f && f.size > 10 * 1024 * 1024) {
                    setUploadError('El archivo supera el límite de 10 MB.');
                    setUploadFile(null);
                  } else {
                    setUploadFile(f);
                  }
                }}
              />
            </div>
            {uploadError && (
              <p className="text-sm text-destructive break-words">{uploadError}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={!uploadFile || uploadMutation.isPending}
              onClick={() => uploadMutation.mutate()}
            >
              {uploadMutation.isPending ? 'Subiendo...' : 'Confirmar subida'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
