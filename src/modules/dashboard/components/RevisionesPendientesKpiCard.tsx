import { ClipboardClock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface RevisionesPendientesKpiCardProps {
  count: number;
}

export function RevisionesPendientesKpiCard({ count }: RevisionesPendientesKpiCardProps) {
  return (
    <Card className="border-border">
      <CardContent className="flex min-h-[6rem] flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
            Revisiones Pendientes
          </p>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <ClipboardClock className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>

        <p className="text-3xl font-bold tabular-nums leading-none">
          {count}
        </p>
      </CardContent>
    </Card>
  );
}
