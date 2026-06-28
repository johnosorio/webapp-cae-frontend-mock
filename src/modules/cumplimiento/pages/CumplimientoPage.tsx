/**
 * CumplimientoPage — semáforo de cumplimiento CAE de un proveedor (v3.1).
 * Ruta: /proveedores/:id/cumplimiento
 *
 * Carga el cumplimiento consolidado (semáforo + breakdown + faltantes) y lo
 * presenta. La lista de documentos faltantes enlaza a la carga de cada tipo.
 */
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getCumplimiento } from '../services/cumplimientoApi';
import { SemaforoCumplimiento } from '../components/SemaforoCumplimiento';
import { DocumentoFaltanteItem } from '../components/DocumentoFaltanteItem';

// Tarjeta de un contador del breakdown de cumplimiento.
function BreakdownCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <p className="mb-1 text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

export function CumplimientoPage() {
  const { id } = useParams();

  const cumplimientoQuery = useQuery({
    queryKey: ['cumplimiento', id],
    queryFn: () => getCumplimiento(id!),
    enabled: Boolean(id),
  });

  if (cumplimientoQuery.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (cumplimientoQuery.isError || !cumplimientoQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertDescription>No se pudo cargar el cumplimiento del proveedor.</AlertDescription>
      </Alert>
    );
  }

  const { proveedor, cumple, semaforo, documentosFaltantes, resumen } =
    cumplimientoQuery.data;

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
              <RouterLink to={`/proveedores/${id}`}>
                {proveedor.razonSocial ?? `Proveedor ${id}`}
              </RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Cumplimiento</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Semáforo de cumplimiento</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {proveedor.razonSocial ?? `Proveedor ${id}`} · CIF {proveedor.cif ?? '-'} · ID {id}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button asChild variant="outline" size="sm">
            <RouterLink to={`/proveedores/${id}`}>Ver todos los documentos</RouterLink>
          </Button>
          <Button variant="outline" size="sm" onClick={() => toast.info('Exportar informe (mock)')}>
            Exportar informe
          </Button>
        </div>
      </div>

      <Card className="border-border">
        <CardContent className="p-6 flex flex-col gap-3">
          <SemaforoCumplimiento cumple={cumple} semaforo={semaforo} />
          {cumple && (
            <p className="text-sm text-green-700 font-medium">
              Todos los documentos requeridos están aprobados y vigentes.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <BreakdownCard label="Faltantes" value={resumen.faltantes} />
        <BreakdownCard label="Pendientes" value={resumen.pendientes} />
        <BreakdownCard label="Caducados" value={resumen.caducados} />
        <BreakdownCard label="Rechazados" value={resumen.rechazados} />
      </div>

      <Card className="border-border">
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Documentos faltantes</h2>
          <Separator />
          {documentosFaltantes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay documentos obligatorios pendientes.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {documentosFaltantes.map((td) => (
                <DocumentoFaltanteItem
                  key={td.id}
                  tipoDocumento={td}
                  proveedorId={id!}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
