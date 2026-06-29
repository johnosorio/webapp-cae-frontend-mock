import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AlertaSubItem {
  label: string;
  value: number;
  colorCls?: string;
}

type AlertasVariant = 'default' | 'warning' | 'critical';

const totalColorMap: Record<AlertasVariant, string> = {
  default: 'text-foreground',
  warning: 'text-amber-500',
  critical: 'text-destructive',
};

interface AlertasKpiCardProps {
  label?: string;
  total: number;
  items: AlertaSubItem[];
  variant?: AlertasVariant;
  className?: string;
}

export function AlertasKpiCard({
  label = 'Alertas Activas',
  total,
  items,
  variant = 'default',
  className,
}: AlertasKpiCardProps) {
  return (
    <Card className={cn('border-border', className)}>
      <CardContent className="flex min-h-[6rem] flex-col justify-between p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
          {label}
        </p>
        <div className="flex items-start gap-6 mt-3">
          <p className={cn('text-4xl font-bold tabular-nums leading-none shrink-0 pt-0.5', totalColorMap[variant])}>
            {total}
          </p>
          {items.length > 0 && (
            <ul className="space-y-2 min-w-0">
              {items.map((item) => (
                <li
                  key={item.label}
                  className={cn(
                    'flex items-center gap-2 text-xs',
                    item.colorCls ?? 'text-muted-foreground',
                  )}
                >
                  <span className="inline-block h-2 w-2 rounded-full bg-current shrink-0" />
                  {item.value} {item.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
