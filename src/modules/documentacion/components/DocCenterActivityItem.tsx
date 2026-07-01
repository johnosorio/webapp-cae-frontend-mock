import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DocCenterActivityItemProps {
  icon: LucideIcon;
  /** Clase de fondo del círculo del icono (p.ej. "bg-blue-100"). */
  iconBg?: string;
  /** Clase de color del icono (p.ej. "text-blue-600"). */
  iconColor?: string;
  /** Texto de la acción. Si hay `companyName`, va precedido por él en negrita. */
  text: string;
  companyName?: string;
  timestamp: string;
  className?: string;
}

/** Datos de una entrada de actividad sin la prop de estilo (consumido por el feed). */
export type ActivityItemData = Omit<DocCenterActivityItemProps, 'className'>;

/** Item de la lista "Actividad Reciente": icono en círculo + texto + timestamp. */
export function DocCenterActivityItem({
  icon: Icon,
  iconBg = 'bg-muted',
  iconColor = 'text-muted-foreground',
  text,
  companyName,
  timestamp,
  className,
}: DocCenterActivityItemProps) {
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          iconBg,
        )}
      >
        <Icon className={cn('h-4 w-4', iconColor)} />
      </div>
      <div className="flex flex-col">
        <p className="text-sm leading-relaxed">
          {companyName && <span className="font-semibold">{companyName}</span>}
          {/* Si la acción empieza por puntuación (": …"), no insertar espacio. */}
          {companyName ? (/^[.,:;!?]/.test(text) ? text : ` ${text}`) : text}
        </p>
        <span className="mt-0.5 text-xs text-muted-foreground">{timestamp}</span>
      </div>
    </div>
  );
}
