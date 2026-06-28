/**
 * HistorialVersionesPage — V-OUT-O07-ok
 * Ruta: /documentos/:id/versiones
 */
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getDocumento, getVersiones } from '../services/documentosApi';
import { DocumentoEstadoBadge } from '../components/DocumentoEstadoBadge';
import { formatDate } from '@shared/utils/dates';

export function HistorialVersionesPage() {
  const { id } = useParams();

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

  const documento = documentoQuery.data;
  const versiones = versionesQuery.data ?? [];

  const esVersionUnica = versiones.length === 1;
  const totalVersiones = versiones.length;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <RouterLink to={`/documentos/${id}/revisar`}>Documento {id}</RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Versiones</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">
            Historial de versiones
            {documento ? ` — ${documento.tipoDocumento ?? id}` : ''}
          </h1>
          {documento && (
            <p className="text-sm text-muted-foreground">
              Proveedor: {documento.proveedorId}
              {documento.trabajadorNombre ? ` · Trabajador: ${documento.trabajadorNombre}` : ''}
              {documento.vehiculoMatricula ? ` · Vehículo: ${documento.vehiculoMatricula}` : ''}
            </p>
          )}
          {!versionesQuery.isLoading && (
            <p className="text-sm text-muted-foreground">
              {totalVersiones === 0
                ? 'Sin versiones registradas'
                : `${totalVersiones} versión${totalVersiones > 1 ? 'es' : ''} encontrada${totalVersiones > 1 ? 's' : ''}`}
              {esVersionUnica && (
                <Badge variant="outline" className="ml-2">Versión única</Badge>
              )}
            </p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          {documento && (
            <Button asChild size="sm">
              <RouterLink
                to={`/proveedores/${documento.proveedorId}/documentos/nuevo?tipoDocumentoId=${documento.tipoDocumentoId}`}
              >
                Subir nueva versión
              </RouterLink>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <RouterLink to={`/documentos/${id}/revisar`}>Volver</RouterLink>
          </Button>
        </div>
      </div>

      {(versionesQuery.isLoading || documentoQuery.isLoading) && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      )}

      {versionesQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>No se pudo cargar el historial de versiones.</AlertDescription>
        </Alert>
      )}

      {Array.isArray(versionesQuery.data) && (
        <Card className="border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Versión</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha de subida</TableHead>
                <TableHead>Actor que subió</TableHead>
                <TableHead>Fecha aprobación/rechazo</TableHead>
                <TableHead>Revisor</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versiones.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    Este documento no tiene versiones registradas.
                  </TableCell>
                </TableRow>
              ) : (
                versiones.map((v) => {
                  const esEliminado = v.estado === 'ELIMINADO' || v.estado === 'FIL-S07';
                  const esActual = v.version === Math.max(...versiones.map((x) => x.version));
                  return (
                    <TableRow
                      key={v.id}
                      className={esActual ? 'bg-muted/40 font-medium' : undefined}
                    >
                      <TableCell className="font-medium">
                        v{v.version}
                        {esActual && (
                          <Badge variant="outline" className="ml-2 text-xs">actual</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <DocumentoEstadoBadge estado={v.estado} />
                      </TableCell>
                      <TableCell>{formatDate(v.fechaEntrega)}</TableCell>
                      <TableCell>{v.actor}</TableCell>
                      <TableCell className="text-muted-foreground">-</TableCell>
                      <TableCell className="text-muted-foreground">-</TableCell>
                      <TableCell className="text-right">
                        {esEliminado ? (
                          <span className="text-xs text-muted-foreground">No disponible</span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toast.info(`Descarga v${v.version} simulada (mock)`)}
                          >
                            <Download className="mr-1 h-3.5 w-3.5" />
                            Descargar v{v.version}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
