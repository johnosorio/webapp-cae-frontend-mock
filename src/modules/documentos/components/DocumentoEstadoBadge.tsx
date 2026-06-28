/**
 * DocumentoEstadoBadge — chip de estado del documento CAE (maqueta v3.1).
 *
 * Mapea cada estado del ciclo de vida a una etiqueta legible y un variant de
 * Badge. Estados desconocidos degradan a `outline` con el código crudo.
 */
import { Badge } from '@/components/ui/badge';

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

interface EstadoConfig {
  label: string;
  variant: BadgeVariant;
  className?: string;
}

const ESTADO_CONFIG: Record<string, EstadoConfig> = {
  CARGADO: { label: 'Pendiente revisión', variant: 'secondary' },
  APROBADO: { label: 'Aprobado', variant: 'default', className: 'bg-green-100 text-green-800' },
  RECHAZADO: { label: 'Rechazado', variant: 'destructive' },
  VENCIDO: { label: 'Vencido — INVÁLIDO', variant: 'destructive' },
  ELIMINADO: {
    label: 'Eliminado lógico',
    variant: 'outline',
    className: 'text-muted-foreground',
  },
  OCR_PENDIENTE: {
    label: 'Pendiente OCR',
    variant: 'secondary',
    className: 'bg-orange-100 text-orange-800',
  },
};

export function DocumentoEstadoBadge({ estado }: { estado: string }) {
  const config = ESTADO_CONFIG[estado] ?? { label: estado, variant: 'outline' as const };
  return (
    <Badge variant={config.variant} className={config.className}>
      {config.label}
    </Badge>
  );
}
