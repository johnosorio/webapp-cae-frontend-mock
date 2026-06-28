/**
 * RevisarDocumentoPage — revisión (aprobar/rechazar) de un documento (v3.1).
 * Ruta: /documentos/:id/revisar
 *
 * Muestra la ficha del documento y, para usuarios con rol cae-equipo-prl o
 * cae-admin, los botones de Aprobar / Rechazar. El rechazo exige motivo
 * (validación inline literal). Si el documento está en OCR_PENDIENTE, los
 * botones se deshabilitan y se muestra el aviso correspondiente.
 */
import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import {
  aprobarDocumento,
  getDocumento,
  getVersiones,
  rechazarDocumento,
} from '../services/documentosApi';
import { DocumentoFichaCard } from '../components/DocumentoFichaCard';

const ROLES_REVISORES = ['cae-equipo-prl', 'cae-admin'];

export function RevisarDocumentoPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [rechazarOpen, setRechazarOpen] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [motivoError, setMotivoError] = useState<string | undefined>(undefined);

  const documentoQuery = useQuery({
    queryKey: ['documento', id],
    queryFn: () => getDocumento(id!),
    enabled: Boolean(id),
  });

  const versionesQuery = useQuery({
    queryKey: ['documento-versiones', id],
    queryFn: () => getVersiones(id!),
    enabled: Boolean(id),
  });

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['documento', id] }),
      queryClient.invalidateQueries({ queryKey: ['proveedor-documentos'] }),
      queryClient.invalidateQueries({ queryKey: ['cumplimiento'] }),
    ]);

  const aprobarMutation = useMutation({
    mutationFn: () => aprobarDocumento(id!),
    onSuccess: () => {
      toast.success('Documento aprobado');
      return invalidate();
    },
    onError: () => toast.error('No se pudo aprobar el documento.'),
  });

  const rechazarMutation = useMutation({
    mutationFn: () => rechazarDocumento(id!, motivo.trim()),
    onSuccess: () => {
      setRechazarOpen(false);
      setMotivo('');
      toast.success('Documento rechazado');
      return invalidate();
    },
    onError: () => toast.error('No se pudo rechazar el documento.'),
  });

  const puedeRevisar = (user?.roles ?? []).some((r) => ROLES_REVISORES.includes(r));

  if (documentoQuery.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (documentoQuery.isError || !documentoQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertDescription>No se pudo cargar el documento.</AlertDescription>
      </Alert>
    );
  }

  const documento = documentoQuery.data;
  const esOcrPendiente = documento.estado === 'OCR_PENDIENTE';

  const motivoValido = motivo.trim().length >= 10;

  const handleRechazarConfirm = () => {
    if (!motivoValido) {
      setMotivoError('El motivo de rechazo debe tener al menos 10 caracteres');
      return;
    }
    setMotivoError(undefined);
    rechazarMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <RouterLink to={`/proveedores/${documento.proveedorId}`}>
                Proveedor {documento.proveedorId}
              </RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Revisar documento</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Revisar documento</h1>
        <Button variant="outline" size="sm" onClick={() => toast.info('Descarga simulada (mock)')}>
          <Download className="mr-1.5 h-4 w-4" />
          Descargar archivo
        </Button>
      </div>

      <DocumentoFichaCard documento={documento} />

      {/* Preview stub */}
      <div className="flex h-32 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 text-sm text-muted-foreground">
        Vista previa del archivo (mock — tipo: {documento.tipoDocumento ?? 'documento'})
      </div>

      {esOcrPendiente && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertDescription className="text-orange-800">
            El documento está pendiente de validación OCR
          </AlertDescription>
        </Alert>
      )}

      {puedeRevisar && (
        <div className="flex gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  onClick={() => aprobarMutation.mutate()}
                  disabled={esOcrPendiente || aprobarMutation.isPending}
                >
                  {aprobarMutation.isPending ? 'Aprobando...' : 'Aprobar'}
                </Button>
              </span>
            </TooltipTrigger>
            {esOcrPendiente && (
              <TooltipContent>Documento pendiente de validación OCR</TooltipContent>
            )}
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setMotivo('');
                    setMotivoError(undefined);
                    setRechazarOpen(true);
                  }}
                  disabled={esOcrPendiente}
                >
                  Rechazar
                </Button>
              </span>
            </TooltipTrigger>
            {esOcrPendiente && (
              <TooltipContent>Documento pendiente de validación OCR</TooltipContent>
            )}
          </Tooltip>
        </div>
      )}

      {/* Historial de versiones previas (inline, si existen) */}
      {(versionesQuery.data ?? []).length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-medium">Versiones anteriores</h2>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Versión</th>
                  <th className="px-3 py-2 text-left font-medium">Fecha</th>
                  <th className="px-3 py-2 text-left font-medium">Estado</th>
                  <th className="px-3 py-2 text-left font-medium">Revisor</th>
                </tr>
              </thead>
              <tbody>
                {(versionesQuery.data ?? []).map((v) => (
                  <tr key={v.id} className="border-t border-border">
                    <td className="px-3 py-2">v{v.version}</td>
                    <td className="px-3 py-2">{v.fechaEntrega}</td>
                    <td className="px-3 py-2">
                      <Badge variant="outline">{v.estado}</Badge>
                    </td>
                    <td className="px-3 py-2">{v.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog
        open={rechazarOpen}
        onOpenChange={(open) => {
          if (!open) {
            setRechazarOpen(false);
            setMotivo('');
            setMotivoError(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rechazar documento</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-1.5 py-2">
            <Label htmlFor="motivo-rechazo">Motivo de rechazo</Label>
            <Textarea
              id="motivo-rechazo"
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                if (e.target.value.trim().length >= 10) setMotivoError(undefined);
              }}
              placeholder="Describe el motivo del rechazo (mínimo 10 caracteres)..."
              rows={4}
            />
            <p className="text-xs text-muted-foreground">{motivo.trim().length}/10 caracteres mínimos</p>
            {motivoError && <p className="text-xs text-destructive">{motivoError}</p>}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRechazarOpen(false);
                setMotivo('');
                setMotivoError(undefined);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleRechazarConfirm}
              disabled={rechazarMutation.isPending || !motivoValido}
            >
              {rechazarMutation.isPending ? 'Rechazando...' : 'Confirmar rechazo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
