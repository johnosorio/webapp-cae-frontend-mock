/**
 * SujetSelector — selector de sub-sujeto documental (maqueta v3.1).
 *
 * Algunos sujetos documentales requieren elegir un ítem concreto del proveedor
 * (un autónomo, un centro de trabajo o un evento de coordinación). Este
 * componente carga la lista correspondiente desde el cliente HTTP de mock y
 * renderiza un Select adicional. Para sujetos sin sub-entidad (proveedor,
 * trabajador, vehículo, contrato) no renderiza nada.
 */
import { useQuery } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { http } from '@shared/services/mock';
import type { SujetoTipo } from '../services/documentosApi';

interface SubSujetoOption {
  id: number;
  label: string;
}

// Mapea el sujeto a su endpoint mock y a la etiqueta del Select. Solo los tres
// sujetos con sub-entidad propia tienen entrada; el resto devuelve null.
const SUB_SUJETO_CONFIG: Partial<
  Record<SujetoTipo, { endpoint: string; label: string; placeholder: string }>
> = {
  trabajadorAutónomo: {
    endpoint: 'trabajadores-autonomos',
    label: 'Trabajador autónomo',
    placeholder: 'Seleccionar autónomo',
  },
  centroTrabajo: {
    endpoint: 'centros-trabajo',
    label: 'Centro de trabajo',
    placeholder: 'Seleccionar centro',
  },
  eventoCoordinacion: {
    endpoint: 'eventos-coordinacion',
    label: 'Evento de coordinación',
    placeholder: 'Seleccionar evento',
  },
};

interface SujetSelectorProps {
  sujetoTipo: SujetoTipo;
  proveedorId: number | string;
  value: string;
  onChange: (value: string) => void;
}

/** Normaliza un ítem crudo de la API a { id, label } según el sujeto. */
function toOption(sujetoTipo: SujetoTipo, raw: Record<string, unknown>): SubSujetoOption {
  const id = Number(raw.id);
  if (sujetoTipo === 'centroTrabajo') {
    return { id, label: `${raw.nombre} — ${raw.direccion}` };
  }
  if (sujetoTipo === 'eventoCoordinacion') {
    return { id, label: `${raw.titulo} (${raw.fecha})` };
  }
  // trabajadorAutónomo
  return { id, label: `${raw.nombre} — ${raw.nif}` };
}

export function SujetSelector({
  sujetoTipo,
  proveedorId,
  value,
  onChange,
}: SujetSelectorProps) {
  const config = SUB_SUJETO_CONFIG[sujetoTipo];

  const { data, isLoading } = useQuery({
    queryKey: ['sub-sujeto', sujetoTipo, proveedorId],
    queryFn: async () => {
      const res = await http.get<Record<string, unknown>[]>(
        `/bff/api/proveedores/${proveedorId}/${config!.endpoint}`,
      );
      return res.data.map((raw) => toOption(sujetoTipo, raw));
    },
    enabled: Boolean(config),
  });

  // Sujetos sin sub-entidad: no renderizar nada.
  if (!config) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="sub-sujeto">{config.label}</Label>
      <Select value={value} onValueChange={onChange} disabled={isLoading}>
        <SelectTrigger id="sub-sujeto" className="min-w-[280px]">
          <SelectValue placeholder={isLoading ? 'Cargando...' : config.placeholder} />
        </SelectTrigger>
        <SelectContent>
          {Array.isArray(data) && data.length > 0 ? (
            data.map((opt) => (
              <SelectItem key={opt.id} value={String(opt.id)}>
                {opt.label}
              </SelectItem>
            ))
          ) : (
            <SelectItem value="__empty__" disabled>
              Sin elementos disponibles
            </SelectItem>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
