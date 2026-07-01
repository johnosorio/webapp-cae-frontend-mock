import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface DocCenterQuickAccessItemProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Si se pasa, el item navega vía <Link>. */
  to?: string;
  /** Si no hay `to` pero sí `onClick`, el item es un <button> nativo. */
  onClick?: () => void;
  className?: string;
}

/** Datos de un acceso rápido sin la prop de estilo (consumido por el panel). */
export type QuickAccessItemData = Omit<DocCenterQuickAccessItemProps, 'className'>;

const ITEM_CLASSES =
  'flex items-start gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50';

export function DocCenterQuickAccessItem({
  icon: Icon,
  title,
  description,
  to,
  onClick,
  className,
}: DocCenterQuickAccessItemProps) {
  const body = (
    <>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </span>
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cn(ITEM_CLASSES, 'cursor-pointer', className)}>
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(ITEM_CLASSES, 'w-full cursor-pointer', className)}
    >
      {body}
    </button>
  );
}
