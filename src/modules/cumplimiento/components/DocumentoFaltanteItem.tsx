/**
 * DocumentoFaltanteItem — fila de un documento obligatorio pendiente (v3.1).
 *
 * Muestra el tipo de documento que falta y un botón "Subir" que enlaza a la
 * página de carga preseleccionando el tipo vía query param.
 */
import { Link as RouterLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { CaeTipoDocumentoRead } from '@shared/services/cae';

interface DocumentoFaltanteItemProps {
  tipoDocumento: CaeTipoDocumentoRead;
  proveedorId: number | string;
}

export function DocumentoFaltanteItem({
  tipoDocumento,
  proveedorId,
}: DocumentoFaltanteItemProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
      <div>
        <p className="text-sm font-medium">{tipoDocumento.nombre}</p>
        {tipoDocumento.descripcion && (
          <p className="text-xs text-muted-foreground">{tipoDocumento.descripcion}</p>
        )}
      </div>
      <Button asChild size="sm" variant="outline">
        <RouterLink
          to={`/proveedores/${proveedorId}/documentos/nuevo?tipoDocumentoId=${tipoDocumento.id}`}
        >
          Subir
        </RouterLink>
      </Button>
    </div>
  );
}
