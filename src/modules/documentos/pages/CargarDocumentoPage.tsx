/**
 * CargarDocumentoPage — V-FIL-P01-ok
 * Ruta: /proveedores/:id/documentos/nuevo
 */
import { useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Cloud } from 'lucide-react';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getProveedores, getTiposDocumento, uploadDocumento, type SujetoTipo } from '../services/documentosApi';
import { SujetSelector } from '../components/SujetSelector';

const SUJETOS: ReadonlyArray<{ value: SujetoTipo; label: string }> = [
  { value: 'proveedor', label: 'Proveedor' },
  { value: 'contrato', label: 'Contrato' },
  { value: 'trabajador', label: 'Trabajador' },
  { value: 'trabajadorAutónomo', label: 'Trabajador autónomo' },
  { value: 'vehículo', label: 'Vehículo' },
  { value: 'centroTrabajo', label: 'Centro de trabajo' },
  { value: 'eventoCoordinacion', label: 'Evento de coordinación' },
];

const SUJETOS_CON_SUBSUJETO: ReadonlySet<SujetoTipo> = new Set<SujetoTipo>([
  'trabajadorAutónomo',
  'centroTrabajo',
  'eventoCoordinacion',
]);

const MAX_SIZE_BYTES = 20 * 1024 * 1024;
const FORMATOS_VALIDOS = /\.(pdf|docx|jpg|jpeg|png)$/i;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface ApiErrorShape {
  response?: { status?: number; data?: { errorCode?: string } };
}

function esDuplicado(error: unknown): boolean {
  const e = error as ApiErrorShape;
  return e?.response?.status === 409 && e?.response?.data?.errorCode === 'DOCUMENTO_DUPLICADO';
}

export function CargarDocumentoPage() {
  const { id: proveedorId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tipoInicial = searchParams.get('tipoDocumentoId') ?? '';

  const [tipoDocumentoId, setTipoDocumentoId] = useState(tipoInicial);
  const [sujetoTipo, setSujetoTipo] = useState<SujetoTipo | ''>('');
  const [subSujetoId, setSubSujetoId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fechaInicioVigencia, setFechaInicioVigencia] = useState('');
  const [fechaFinVigencia, setFechaFinVigencia] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  const [errores, setErrores] = useState<{
    archivo?: string;
    tipo?: string;
    sujeto?: string;
    fechaFin?: string;
  }>({});
  const [duplicadoOpen, setDuplicadoOpen] = useState(false);

  const tiposQuery = useQuery({
    queryKey: ['tipos-documento'],
    queryFn: getTiposDocumento,
  });

  const proveedoresQuery = useQuery({
    queryKey: ['proveedores'],
    queryFn: getProveedores,
  });

  const proveedorActual = proveedoresQuery.data?.find(
    (p) => String(p.id) === proveedorId,
  );

  const uploadMutation = useMutation({
    mutationFn: async (confirmarDuplicado: boolean) => {
      // Simular progreso durante la subida.
      setUploadProgress(0);
      const steps = [20, 50, 80, 100];
      for (const step of steps) {
        await new Promise<void>((res) => setTimeout(res, 300));
        setUploadProgress(step);
      }
      return uploadDocumento({
        proveedorId: proveedorId!,
        tipoDocumentoId,
        sujetoTipo: sujetoTipo as SujetoTipo,
        subSujetoId: subSujetoId || null,
        vigencia: fechaFinVigencia || fechaInicioVigencia || null,
        observaciones: '',
        fileName: file?.name ?? '',
        confirmarDuplicado,
      });
    },
    onSuccess: async () => {
      setDuplicadoOpen(false);
      setUploadProgress(0);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['proveedor-documentos', proveedorId] }),
        queryClient.invalidateQueries({ queryKey: ['cumplimiento', proveedorId] }),
      ]);
      navigate(`/proveedores/${proveedorId}`);
    },
    onError: (error) => {
      setUploadProgress(0);
      if (esDuplicado(error)) {
        setDuplicadoOpen(true);
        return;
      }
    },
  });

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) procesarArchivo(dropped);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) procesarArchivo(selected);
  };

  const procesarArchivo = (f: File) => {
    if (!FORMATOS_VALIDOS.test(f.name)) {
      setErrores((prev) => ({
        ...prev,
        archivo: 'Formato no permitido. Solo se aceptan PDF, DOCX, JPG, PNG.',
      }));
      setFile(null);
      return;
    }
    if (f.size > MAX_SIZE_BYTES) {
      setErrores((prev) => ({
        ...prev,
        archivo: 'El archivo supera el tamaño máximo de 20 MB.',
      }));
      setFile(null);
      return;
    }
    setErrores((prev) => ({ ...prev, archivo: undefined }));
    setFile(f);
  };

  const eliminarArchivo = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const requiereSubSujeto = sujetoTipo !== '' && SUJETOS_CON_SUBSUJETO.has(sujetoTipo as SujetoTipo);

  const formularioCompleto =
    !!file &&
    !!tipoDocumentoId &&
    !!sujetoTipo &&
    (!requiereSubSujeto || !!subSujetoId) &&
    !!fechaInicioVigencia &&
    !errores.archivo &&
    !errores.fechaFin;

  const handleFechaFinChange = (v: string) => {
    setFechaFinVigencia(v);
    if (v && fechaInicioVigencia && v < fechaInicioVigencia) {
      setErrores((prev) => ({
        ...prev,
        fechaFin: 'La fecha de fin debe ser igual o posterior a la fecha de inicio.',
      }));
    } else {
      setErrores((prev) => ({ ...prev, fechaFin: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formularioCompleto) return;
    uploadMutation.mutate(false);
  };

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
            <BreadcrumbLink asChild>
              <RouterLink to={`/proveedores/${proveedorId}`}>
                {proveedorActual?.razonSocial ?? `Proveedor ${proveedorId}`}
              </RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Cargar documento</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div>
        <h1 className="text-2xl font-semibold">Cargar documento</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sube un documento del proveedor. Quedará pendiente de revisión por el equipo PRL.
        </p>
      </div>

      <Card className="border-border">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-5" noValidate>

            {/* Proveedor (pre-seleccionado del URL param) */}
            <div className="flex flex-col gap-1.5">
              <Label>Proveedor</Label>
              <div className="flex h-9 w-full items-center rounded-md border border-input bg-muted px-3 text-sm">
                {proveedoresQuery.isLoading
                  ? 'Cargando...'
                  : proveedorActual
                  ? `${proveedorActual.razonSocial ?? proveedorActual.id} — ${proveedorActual.cif ?? ''}`
                  : `ID ${proveedorId}`}
              </div>
            </div>

            {/* Área drag & drop */}
            <div className="flex flex-col gap-1.5">
              <Label>Archivo</Label>
              {!file ? (
                <div
                  role="button"
                  tabIndex={0}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border px-6 py-10 text-center transition-colors hover:border-primary hover:bg-accent"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                >
                  <Cloud className="h-10 w-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Arrastra tu archivo aquí o haz clic para seleccionar
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                  <span className="truncate">
                    {file.name} — {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    aria-label="Eliminar archivo"
                    className="ml-2 rounded-sm p-1 text-muted-foreground hover:text-destructive"
                    onClick={eliminarArchivo}
                  >
                    ×
                  </button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Tamaño máximo: 20 MB. Formatos permitidos: PDF, DOCX, JPG, PNG.
              </p>
              {errores.archivo && (
                <p className="text-xs text-destructive">{errores.archivo}</p>
              )}
            </div>

            {/* Tipo de documento */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tipo-documento">Tipo de documento</Label>
              <Select
                value={tipoDocumentoId}
                onValueChange={(v) => {
                  setTipoDocumentoId(v);
                  setErrores((prev) => ({ ...prev, tipo: undefined }));
                }}
                disabled={tiposQuery.isLoading}
              >
                <SelectTrigger id="tipo-documento" className="w-full">
                  <SelectValue
                    placeholder={tiposQuery.isLoading ? 'Cargando...' : 'Seleccionar tipo'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {(tiposQuery.data ?? []).map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errores.tipo && <p className="text-xs text-destructive">{errores.tipo}</p>}
            </div>

            {/* Sujeto documental */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sujeto">Sujeto documental</Label>
              <Select
                value={sujetoTipo}
                onValueChange={(v) => {
                  setSujetoTipo(v as SujetoTipo);
                  setSubSujetoId('');
                }}
              >
                <SelectTrigger id="sujeto" className="w-full">
                  <SelectValue placeholder="Seleccionar sujeto" />
                </SelectTrigger>
                <SelectContent>
                  {SUJETOS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sub-sujeto cuando aplica */}
            {requiereSubSujeto && (
              <SujetSelector
                sujetoTipo={sujetoTipo as SujetoTipo}
                proveedorId={proveedorId!}
                value={subSujetoId}
                onChange={setSubSujetoId}
              />
            )}

            {/* Fecha inicio vigencia (obligatorio) */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fecha-inicio">
                Fecha inicio vigencia <span className="text-destructive">*</span>
              </Label>
              <Input
                id="fecha-inicio"
                type="date"
                value={fechaInicioVigencia}
                onChange={(e) => setFechaInicioVigencia(e.target.value)}
                className="w-[220px]"
              />
            </div>

            {/* Fecha fin vigencia (opcional) */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fecha-fin">Fecha fin vigencia</Label>
              <Input
                id="fecha-fin"
                type="date"
                value={fechaFinVigencia}
                onChange={(e) => handleFechaFinChange(e.target.value)}
                className="w-[220px]"
              />
              {errores.fechaFin && (
                <p className="text-xs text-destructive">{errores.fechaFin}</p>
              )}
            </div>

            {/* Barra de progreso durante subida */}
            {uploadMutation.isPending && (
              <div className="flex flex-col gap-1.5">
                <p className="text-sm text-muted-foreground">Subiendo... {uploadProgress}%</p>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={!formularioCompleto || uploadMutation.isPending}
              >
                Subir documento
              </Button>
              <Button asChild variant="outline" type="button">
                <RouterLink to={`/proveedores/${proveedorId}`}>Cancelar</RouterLink>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Diálogo confirmación duplicado (409) */}
      <Dialog
        open={duplicadoOpen}
        onOpenChange={(open) => {
          if (!open) setDuplicadoOpen(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Documento duplicado</DialogTitle>
            <DialogDescription>
              Ya existe un documento idéntico para este proveedor/sujeto. ¿Deseas cargarlo igualmente?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDuplicadoOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={uploadMutation.isPending}
              onClick={() => uploadMutation.mutate(true)}
            >
              {uploadMutation.isPending ? 'Subiendo...' : 'Cargar igualmente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
