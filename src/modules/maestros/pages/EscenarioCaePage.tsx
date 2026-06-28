/**
 * EscenarioCaePage — stub de escenarios CAE (P-11, pendiente cliente).
 * Ruta: /maestros/escenario
 *
 * UI deshabilitada a la espera de confirmación del cliente.
 */
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const PENDIENTE_CLIENTE =
  'Funcionalidad de escenarios CAE pendiente de confirmación por parte del cliente';

export function EscenarioCaePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold">Escenarios CAE</h2>
      </div>

      <Alert className="border-yellow-200 bg-yellow-50">
        <AlertTitle className="text-yellow-900">⚠ Pendiente confirmación cliente</AlertTitle>
        <AlertDescription className="text-yellow-800">
          {PENDIENTE_CLIENTE}
        </AlertDescription>
      </Alert>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {/* span envolvente: un botón disabled no dispara eventos de hover. */}
            <span tabIndex={0} className="inline-block w-fit">
              <Button disabled>Crear escenario</Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{PENDIENTE_CLIENTE}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
