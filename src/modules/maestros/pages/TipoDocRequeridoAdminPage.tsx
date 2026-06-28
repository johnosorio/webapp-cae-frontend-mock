/**
 * TipoDocRequeridoAdminPage — configuración de la matriz
 * "tipos de documento requerido × nivel de riesgo CAE".
 *
 * Solo accesible para usuarios con rol cae-admin.
 * La ruta /maestros/tipos-doc-requerido está protegida por RequireAdmin en el router.
 *
 * Flujo de datos:
 * 1. Carga paralela: getTiposDocumento() + getTiposDocumentoRequerido().
 * 2. Los niveles de riesgo (A/B/C/D) son constantes de dominio — no hay endpoint
 *    de maestros para ello (confirmado: ningún endpoint existe en la API).
 * 3. Toggle de un checkbox:
 *    - activo=true  → crearTipoDocumentoRequerido(...)  (POST)
 *    - activo=false → eliminarTipoDocumentoRequerido(...) (DELETE)
 *    Actualización optimista del estado local + revalidación en caso de error.
 */
import { useEffect, useState, useCallback } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import {
  getTiposDocumento,
  getTiposDocumentoRequerido,
  crearTipoDocumentoRequerido,
  eliminarTipoDocumentoRequerido,
  type CaeTipoDocumentoRead,
  type TipoDocumentoRequeridoItem,
} from '@shared/services/cae';
import { formatApiError } from '@shared/utils';
import {
  MatrizTipoDocRequerido,
  MatrizTipoDocRequeridoSkeleton,
  type NivelRiesgoCae,
} from '../components/MatrizTipoDocRequerido';

/**
 * Niveles de riesgo CAE — constantes de dominio.
 * El orden A→D es el orden de visualización (mayor riesgo primero).
 * Los IDs (codNivelRiesgoCae) corresponden a las PKs de la tabla
 * TB_PRV_TIPO_NIVEL_RIESGO_CAE en Oracle:
 *   1=A (Muy Alto), 2=B (Alto), 3=C (Medio), 4=D (Bajo)
 * — valores verificados en el DDL de PROVEEDORES_OWN.
 */
const NIVELES_RIESGO_CAE: NivelRiesgoCae[] = [
  { id: 1, codigo: 'A', descripcion: 'Muy Alto' },
  { id: 2, codigo: 'B', descripcion: 'Alto' },
  { id: 3, codigo: 'C', descripcion: 'Medio' },
  { id: 4, codigo: 'D', descripcion: 'Bajo' },
];

export function TipoDocRequeridoAdminPage() {
  const [tiposDocumento, setTiposDocumento] = useState<CaeTipoDocumentoRead[]>([]);
  const [combinaciones, setCombinaciones] = useState<TipoDocumentoRequeridoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTogglingLoading, setIsTogglingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);

  // Carga paralela de tipos de documento y combinaciones activas
  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setIsLoading(true);
      setError(null);
      try {
        const [tipos, combs] = await Promise.all([
          getTiposDocumento(),
          getTiposDocumentoRequerido(),
        ]);
        if (!cancelled) {
          setTiposDocumento(tipos);
          setCombinaciones(combs);
        }
      } catch (e) {
        if (!cancelled) {
          setError(formatApiError(e, {
            fallback: 'No se pudieron cargar los datos de configuración.',
            context: '[TipoDocRequerido]',
          }));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Maneja el toggle de un checkbox.
   * Actualización optimista: modifica el estado local antes de la llamada API
   * para respuesta inmediata. Si la llamada falla, revierte al estado anterior
   * y muestra un mensaje de error.
   */
  const handleToggle = useCallback(
    async (codTipoDoc: number, codNivel: number, activo: boolean) => {
      setToggleError(null);
      setIsTogglingLoading(true);

      // Snapshot previo para rollback en caso de error
      const prevCombinaciones = combinaciones;

      // Actualización optimista del estado local
      if (activo) {
        // Crear: añadir combinación provisional (id=-1 hasta confirmación del server)
        setCombinaciones((prev) => [
          ...prev,
          { id: -1, codTipoDocumento: codTipoDoc, codNivelRiesgoCae: codNivel },
        ]);
      } else {
        // Eliminar: quitar la combinación del estado local
        setCombinaciones((prev) =>
          prev.filter(
            (c) => !(c.codTipoDocumento === codTipoDoc && c.codNivelRiesgoCae === codNivel),
          ),
        );
      }

      try {
        if (activo) {
          await crearTipoDocumentoRequerido(codTipoDoc, codNivel);
          // Revalidar tras crear para obtener el ID real del servidor
          const combs = await getTiposDocumentoRequerido();
          setCombinaciones(combs);
        } else {
          await eliminarTipoDocumentoRequerido(codTipoDoc, codNivel);
        }
      } catch {
        // Rollback al estado previo
        setCombinaciones(prevCombinaciones);
        setToggleError(
          activo
            ? 'No se pudo activar el tipo de documento para este nivel. Inténtalo de nuevo.'
            : 'No se pudo desactivar el tipo de documento para este nivel. Inténtalo de nuevo.',
        );
      } finally {
        setIsTogglingLoading(false);
      }
    },
    [combinaciones],
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Configuración de documentos requeridos por nivel de riesgo</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Marca los tipos de documento que deben ser entregados para cada nivel de riesgo CAE.
          Los cambios se persisten inmediatamente.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {toggleError && (
        <Alert variant="destructive">
          <AlertDescription>{toggleError}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Card className="border-border">
          <CardContent className="p-4">
            <MatrizTipoDocRequeridoSkeleton rows={4} cols={6} />
          </CardContent>
        </Card>
      ) : !error && (
        <Card className="border-border">
          <CardContent className="p-4">
            <MatrizTipoDocRequerido
              nivelesRiesgo={NIVELES_RIESGO_CAE}
              tiposDocumento={tiposDocumento}
              combinaciones={combinaciones}
              onToggle={handleToggle}
              loading={isTogglingLoading}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
