/**
 * MatrizTipoDocRequerido — tabla de checkboxes tipo-documento × nivel-riesgo.
 *
 * Filas    = tipos de documento configurados en el catálogo CAE.
 * Columnas = niveles de riesgo (A, B, C, D).
 *
 * Un checkbox marcado indica que existe una entrada en
 * TB_PRV_TIPO_DOCUMENTO_REQUERIDO_CAE para esa combinación
 * (codTipoDocumento, codNivelRiesgoCae). Al hacer click se llama `onToggle`
 * con los parámetros necesarios para que la página dispare POST o DELETE.
 *
 * El estado `loading` (operación en vuelo) deshabilita todos los inputs para
 * evitar doble-click y actualizations concurrentes.
 */
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import type { CaeTipoDocumentoRead, TipoDocumentoRequeridoItem } from '@shared/services/cae';

/** Nivel de riesgo CAE — orden fijo de negocio: A (más alto) → D (más bajo). */
export interface NivelRiesgoCae {
  /** ID numérico del nivel (codNivelRiesgoCae en Oracle). */
  id: number;
  /** Código de una letra: A | B | C | D. */
  codigo: string;
  /** Descripción larga para el tooltip/label de fila. */
  descripcion: string;
}

export interface MatrizTipoDocRequeridoProps {
  /** Niveles de riesgo para las columnas de la tabla. */
  nivelesRiesgo: NivelRiesgoCae[];
  /** Tipos de documento para las filas de la tabla. */
  tiposDocumento: CaeTipoDocumentoRead[];
  /** Combinaciones activas cargadas desde la API. */
  combinaciones: TipoDocumentoRequeridoItem[];
  /**
   * Callback invocado al hacer click en un checkbox.
   * @param codTipoDoc  ID del tipo de documento (fila).
   * @param codNivel    ID numérico del nivel de riesgo (columna).
   * @param activo      Nuevo estado deseado (true = crear, false = eliminar).
   */
  onToggle: (codTipoDoc: number, codNivel: number, activo: boolean) => void;
  /** Si true, deshabilita todos los checkboxes (operación en curso). */
  loading: boolean;
}

export function MatrizTipoDocRequerido({
  nivelesRiesgo,
  tiposDocumento,
  combinaciones,
  onToggle,
  loading,
}: MatrizTipoDocRequeridoProps) {
  /**
   * Determina si la combinación (tipo, nivel) está activa.
   * Compara por codTipoDocumento e codNivelRiesgoCae para evitar
   * dependencia del campo `id` (que varía entre entornos).
   */
  function estaActivo(codTipoDoc: number, codNivel: number): boolean {
    return combinaciones.some(
      (c) => c.codTipoDocumento === codTipoDoc && c.codNivelRiesgoCae === codNivel,
    );
  }

  if (tiposDocumento.length === 0 || nivelesRiesgo.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        No hay datos suficientes para mostrar la matriz.
      </p>
    );
  }

  return (
    <div className="overflow-y-auto max-h-[600px]">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {/* Cabecera de la columna de nombres de tipo de documento */}
            <th className="text-left text-muted-foreground font-medium py-2 pr-4 min-w-[200px] border-b border-border sticky top-0 bg-background z-10">
              Tipo de documento
            </th>
            {nivelesRiesgo.map((nivel) => (
              <th
                key={nivel.id}
                className="text-center font-medium py-2 px-2 border-b border-border sticky top-0 bg-background z-10"
                title={nivel.descripcion}
              >
                <span className="inline-flex flex-col items-center gap-1">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                    {nivel.codigo}
                  </span>
                  <span className="text-muted-foreground text-xs hidden sm:inline">
                    {nivel.descripcion}
                  </span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tiposDocumento.map((tipo) => (
            <tr key={tipo.id} className="border-b border-border last:border-0 hover:bg-muted/30">
              <td className="py-3 pr-4 font-medium" title={tipo.nombre}>
                {tipo.nombre}
              </td>
              {nivelesRiesgo.map((nivel) => {
                const activo = estaActivo(tipo.id, nivel.id);
                const checkboxId = `chk-${tipo.id}-${nivel.id}`;
                return (
                  <td key={nivel.id} className="text-center py-3 px-2">
                    <Checkbox
                      id={checkboxId}
                      checked={activo}
                      disabled={loading}
                      onCheckedChange={(checked) => {
                        onToggle(tipo.id, nivel.id, checked === true);
                      }}
                      aria-label={`${tipo.nombre} requerido para nivel ${nivel.codigo}`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Skeleton de carga para la matriz — muestra filas y columnas vacías mientras
 * se resuelven las 3 queries paralelas (combinaciones + tiposDocumento + niveles).
 */
export function MatrizTipoDocRequeridoSkeleton({
  rows = 8,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="overflow-y-auto max-h-[600px]">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="py-2 pr-4">
              <Skeleton className="h-4 w-32" />
            </th>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="py-2 px-2 text-center">
                <Skeleton className="h-6 w-6 mx-auto rounded-full" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, ri) => (
            <tr key={ri} className="border-b border-border">
              <td className="py-3 pr-4">
                <Skeleton className="h-4 w-40" />
              </td>
              {Array.from({ length: cols }).map((_, ci) => (
                <td key={ci} className="py-3 px-2 text-center">
                  <Skeleton className="h-5 w-5 mx-auto rounded" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
