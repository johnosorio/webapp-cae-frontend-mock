import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  DocCenterActivityItem,
  type ActivityItemData,
} from './DocCenterActivityItem';

interface DocCenterActivityFeedProps {
  title?: string;
  items: ActivityItemData[];
  onVerTodo?: () => void;
  className?: string;
}

export type { ActivityItemData };

/** Panel "Actividad Reciente": header con "Ver Todo" + lista de eventos. */
export function DocCenterActivityFeed({
  title = 'Actividad Reciente',
  items,
  onVerTodo,
  className,
}: DocCenterActivityFeedProps) {
  return (
    <Card className={cn('flex flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between border-b px-5 py-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Button variant="ghost" size="sm" onClick={onVerTodo}>
          Ver Todo
        </Button>
      </div>
      <div className="flex flex-col divide-y divide-border px-5 py-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
            <Clock className="h-8 w-8" />
            <span className="text-sm font-medium">No hay actividad reciente</span>
            <span className="text-xs">Las acciones sobre documentos aparecerán aquí.</span>
          </div>
        ) : (
          items.map((item, index) => (
            // Las entradas de actividad son estáticas y sin id propio; el índice
            // es estable porque la lista no se reordena ni filtra.
            <DocCenterActivityItem key={index} className="py-3" {...item} />
          ))
        )}
      </div>
    </Card>
  );
}
