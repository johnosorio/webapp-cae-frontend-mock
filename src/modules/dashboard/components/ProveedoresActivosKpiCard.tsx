import { DashboardKpiCard } from './DashboardKpiCard';

interface ProveedoresActivosKpiCardProps {
  count: number;
}

export function ProveedoresActivosKpiCard({ count }: ProveedoresActivosKpiCardProps) {
  return (
    <DashboardKpiCard
      label="Proveedores Activos"
      value={count}
      subtitle="Total de empresas dadas de alta"
    />
  );
}
