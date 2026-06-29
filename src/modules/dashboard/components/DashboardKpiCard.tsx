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
  subtitle?: string;
  icon?: LucideIcon;
  iconBadge?: boolean;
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
  subtitle,
  icon: Icon,
  iconBadge = false,
  variant = 'default',
  subItems,
  trend,
  to,
  className,
}: DashboardKpiCardProps) {
  const inner = (
    <Card className={cn('border-border', to && 'hover:shadow-md transition-shadow cursor-pointer', className)}>
      <CardContent className="flex min-h-[6rem] flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
            {label}
          </p>
          {Icon && (
            iconBadge ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Icon className={cn('h-5 w-5', iconCls[variant])} />
              </div>
            ) : (
              <Icon className={cn('h-4 w-4 shrink-0', iconCls[variant])} />
            )
          )}
        </div>

        <p className={cn('mt-2 text-3xl font-bold tabular-nums leading-none', valueCls[variant])}>
          {value}
        </p>

        {subtitle && (
          <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>
        )}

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
  label: string;
  value: number;
  total: number;
  variant: 'compliant' | 'warning' | 'critical';
  trend?: { delta: number; label: string };
}

const ringColorMap: Record<string, string> = {
  compliant: '#16a34a',
  warning: '#f59e0b',
  critical: '#ef4444',
};

const valueColorMap: Record<string, string> = {
  compliant: 'text-emerald-600',
  warning: 'text-amber-500',
  critical: 'text-red-500',
};

export function ComplianceKpiCard({ label, value, total, variant, trend }: ComplianceKpiCardProps) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = 18;
  const circumference = 2 * Math.PI * r;
  const filled = (pct / 100) * circumference;
  const gap = circumference - filled;

  return (
    <Card className="border-border">
      <CardContent className="flex min-h-[6rem] flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
              {label}
            </p>
            <p className={cn('mt-2 text-3xl font-bold tabular-nums leading-none', valueColorMap[variant])}>
              {pct}%
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {value} de {total} proveedores
            </p>
            {trend && (
              <p className={cn('mt-1 text-xs', trend.delta >= 0 ? 'text-emerald-600' : 'text-destructive')}>
                {trend.delta >= 0 ? '↑' : '↓'} {Math.abs(trend.delta)}% {trend.label}
              </p>
            )}
          </div>
          <svg width="60" height="60" viewBox="0 0 60 60" className="shrink-0" aria-hidden>
            <circle cx="30" cy="30" r={r} fill="none" stroke="var(--color-border)" strokeWidth="5" />
            <circle
              cx="30" cy="30" r={r}
              fill="none"
              stroke={ringColorMap[variant]}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${gap}`}
              transform="rotate(-90 30 30)"
            />
            <text x="30" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">
              {pct}%
            </text>
          </svg>
        </div>
      </CardContent>
    </Card>
  );
}
