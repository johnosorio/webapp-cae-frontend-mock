/**
 * DocumentoFichaCard — ficha de lectura de un documento CAE (maqueta v3.1).
 *
 * Muestra los metadatos relevantes del documento: tipo, estado, proveedor,
 * fechas, vigencia/vencimiento, motivo de rechazo y disponibilidad de archivo.
 */
import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { CaeDocumentoRead } from '@shared/services/cae';
import { formatDate } from '@shared/utils/dates';
import { DocumentoEstadoBadge } from './DocumentoEstadoBadge';

interface DocumentoFichaCardProps {
  documento: CaeDocumentoRead;
  proveedorNombre?: string | null;
}

/** Fila etiqueta/valor reutilizable dentro de la ficha. */
function Campo({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

export function DocumentoFichaCard({ documento, proveedorNombre }: DocumentoFichaCardProps) {
  const vencimiento = documento.fechaVencimiento ?? documento.vigencia;

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <CardTitle className="text-lg">
            {documento.tipoDocumento ?? `Documento ${documento.id}`}
          </CardTitle>
          <DocumentoEstadoBadge estado={documento.estado} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Campo
            label="Proveedor"
            value={proveedorNombre ?? `Proveedor ${documento.proveedorId}`}
          />
          {documento.trabajadorNombre && (
            <Campo label="Trabajador" value={documento.trabajadorNombre} />
          )}
          {documento.vehiculoMatricula && (
            <Campo label="Vehículo" value={documento.vehiculoMatricula} />
          )}
          <Campo label="Fecha de entrega" value={formatDate(documento.fechaEntrega)} />
          <Campo label="Vigencia / vencimiento" value={formatDate(vencimiento)} />
          <Campo label="Última modificación" value={formatDate(documento.fechaModificacion)} />
          <Campo
            label="Archivo"
            value={documento.tieneBlob ? 'Disponible' : 'Sin archivo'}
          />
        </div>

        {documento.motivoRechazo && (
          <>
            <Separator />
            <Alert variant="destructive">
              <AlertDescription>
                <span className="font-semibold">Motivo de rechazo:</span>{' '}
                {documento.motivoRechazo}
              </AlertDescription>
            </Alert>
          </>
        )}
      </CardContent>
    </Card>
  );
}
