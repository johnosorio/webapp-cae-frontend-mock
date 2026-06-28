/**
 * CargaMasivaPage — stub de carga masiva de documentos (P-10, Q48 pendiente).
 * Ruta: /maestros/carga-masiva
 *
 * Funcionalidad aún no desarrollada. Muestra un banner informativo.
 */
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function CargaMasivaPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold">Carga masiva</h2>
      </div>
      <Alert>
        <AlertTitle>Carga masiva — Q48 pendiente</AlertTitle>
        <AlertDescription>
          La funcionalidad de importación masiva de documentos está pendiente de
          desarrollo (Q48).
        </AlertDescription>
      </Alert>
    </div>
  );
}
