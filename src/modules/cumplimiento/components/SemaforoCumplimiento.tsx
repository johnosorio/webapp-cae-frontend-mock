/**
 * SemaforoCumplimiento — indicador visual de cumplimiento CAE (v3.1).
 *
 * Verde (CUMPLE): el proveedor tiene toda la documentación obligatoria al día.
 * Rojo (NO CUMPLE): falta documentación o hay documentos inválidos.
 */
interface SemaforoCumplimientoProps {
  cumple: boolean;
  semaforo: 'VERDE' | 'ROJO';
}

export function SemaforoCumplimiento({ cumple, semaforo }: SemaforoCumplimientoProps) {
  const esVerde = semaforo === 'VERDE';

  return (
    <div className="flex items-center gap-4">
      <div
        role="img"
        aria-label={cumple ? 'Cumple' : 'No cumple'}
        className={`flex size-20 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
          esVerde ? 'bg-green-600' : 'bg-destructive'
        }`}
      >
        {esVerde ? 'CUMPLE' : 'NO CUMPLE'}
      </div>
      <div>
        <p className="text-lg font-semibold">
          {esVerde ? 'Proveedor conforme' : 'Proveedor no conforme'}
        </p>
        <p className="text-sm text-muted-foreground">
          {esVerde
            ? 'Toda la documentación obligatoria está al día.'
            : 'Falta documentación obligatoria o hay documentos inválidos.'}
        </p>
      </div>
    </div>
  );
}
