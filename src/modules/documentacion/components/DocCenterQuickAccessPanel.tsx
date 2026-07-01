import { FolderOpen } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  DocCenterQuickAccessItem,
  type QuickAccessItemData,
} from './DocCenterQuickAccessItem';

interface DocCenterQuickAccessPanelProps {
  title?: string;
  items: QuickAccessItemData[];
  className?: string;
}

/** Panel "Accesos Rápidos": header + lista de accesos. */
export function DocCenterQuickAccessPanel({
  title = 'Accesos Rápidos',
  items,
  className,
}: DocCenterQuickAccessPanelProps) {
  return (
    <Card className={cn('flex flex-col overflow-hidden', className)}>
      <div className="border-b px-5 py-4">
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <div className="flex flex-col gap-2 px-5 py-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <FolderOpen className="h-8 w-8" />
            <span className="text-sm font-medium">Sin accesos configurados</span>
            <span className="text-xs">El administrador puede configurar accesos rápidos desde Maestros.</span>
          </div>
        ) : (
          items.map((item) => (
            <DocCenterQuickAccessItem key={item.title} {...item} />
          ))
        )}
      </div>
    </Card>
  );
}
