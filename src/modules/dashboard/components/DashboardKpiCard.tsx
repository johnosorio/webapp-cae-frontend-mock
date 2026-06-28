import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface SubItem {
  label: string;
  value: number;
  colorCls?: string;
}

interface DashboardKpiCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  variant?: 'default' | 'warning' | 'destructive' | 'success';
  subItems?: SubItem[];
  trend?: { delta: number; label: string };
  to?: string;
  className?: string;
}

const valueCls: Record<string, string> = {
  default: 'text-foreground',
  warning: 'text-warning',
  destructive: 'text-destructive',
  success: 'text-emerald-600',
};

const iconCls: Record<string, string> = {
  default: 'text-muted-foreground',
  warning: 'text-warning/80',
  destructive: 'text-destructive/80',
  success: 'text-emerald-500/80',
};

export function DashboardKpiCard({
  label,
  value,
  icon: Icon,
  variant = 'default',
  subItems,
  trend,
  to,
  className,
}: DashboardKpiCardProps) {
  const inner = (
    <Card className={cn('border-border', to && 'hover:shadow-md transition-shadow cursor-pointer', className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
            {label}
          </p>
          {Icon && <Icon className={cn('h-4 w-4 shrink-0', iconCls[variant])} />}
        </div>

        <p className={cn('mt-2 text-3xl font-bold tabular-nums leading-none', valueCls[variant])}>
          {value}
        </p>

        {trend && (
          <p className={cn('mt-1.5 text-xs', trend.delta >= 0 ? 'text-emerald-600' : 'text-destructive')}>
            {trend.delta >= 0 ? '↑' : '↓'} {Math.abs(trend.delta)}% {trend.label}
          </p>
        )}

        {subItems && subItems.length > 0 && (
          <ul className="mt-2 space-y-0.5">
            {subItems.map((item) => (
              <li
                key={item.label}
                className={cn('flex items-center gap-1.5 text-xs', item.colorCls ?? 'text-muted-foreground')}
              >
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-current shrink-0" />
                {item.value} {item.label}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );

  if (to) {
    return (
      <Link to={to} className="block">
        {inner}
      </Link>
    );
  }
  return inner;
}

// ── Tarjeta especial para cumplimiento con anillo SVG ────────────────────────

interface ComplianceKpiCardProps {
  pct: number;
  cumple: number;
  total: number;
}

export function ComplianceKpiCard({ pct, cumple, total }: ComplianceKpiCardProps) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const filled = (pct / 100) * c;
  const gap = c - filled;

  const ringColor =
    pct >= 70 ? 'var(--color-primary)' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
            Cumplimiento Global
          </p>
          <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0" aria-hidden>
            {/* track */}
            <circle
              cx="22" cy="22" r={r}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="4"
            />
            {/* fill */}
            <circle
              cx="22" cy="22" r={r}
              fill="none"
              stroke={ringColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${gap}`}
              transform="rotate(-90 22 22)"
            />
            <text
              x="22" y="26"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="currentColor"
            >
              {pct}%
            </text>
          </svg>
        </div>

        <p className="mt-2 text-3xl font-bold tabular-nums leading-none">{pct}%</p>

        <p className="mt-1.5 text-xs text-muted-foreground">
          {cumple} de {total} proveedores activos
        </p>
      </CardContent>
    </Card>
  );
}
