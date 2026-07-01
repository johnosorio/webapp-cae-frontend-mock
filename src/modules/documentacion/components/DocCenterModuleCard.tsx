import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DocCenterModuleCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Link de texto en el footer (excluyente con urgentBadge en la práctica). */
  linkLabel?: string;
  linkTo?: string;
  /** Badge con punto rojo (p.ej. "8 Urgentes"). */
  urgentBadge?: string;
  className?: string;
}

/**
 * Tarjeta de módulo lateral del Centro de Documentación. No es clickable en su
 * totalidad — solo el link de texto del footer navega, evitando objetivos de
 * click ambiguos.
 */
export function DocCenterModuleCard({
  icon: Icon,
  title,
  description,
  linkLabel,
  linkTo,
  urgentBadge,
  className,
}: DocCenterModuleCardProps) {
  return (
    <Card className={cn('flex h-full flex-col gap-3 p-5', className)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {(linkLabel || urgentBadge) && (
        <div className="mt-auto pt-2">
          {linkLabel && linkTo && (
            <Link
              to={linkTo}
              className="text-sm font-medium text-foreground hover:underline"
            >
              {linkLabel} &gt;
            </Link>
          )}
          {urgentBadge && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-destructive">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              {urgentBadge}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
