import { ComplianceKpiCard } from '../components/DashboardKpiCard';
import { AlertasKpiCard } from '../components/AlertasKpiCard';
import { ProveedoresActivosKpiCard } from '../components/ProveedoresActivosKpiCard';
import { RevisionesPendientesKpiCard } from '../components/RevisionesPendientesKpiCard';
import { AlertasDashboardTable, type ProveedorGroup } from '../components/AlertasDashboardTable';

// ── Datos mock estáticos (se sustituirán por useQuery(getDashboardSummary)) ──

const SUMMARY = {
  cumplimientoGlobal: 82,
  proveedoresTotal:   145,
  alertasTotal:        24,
  alertasCaducado:     12,
  alertasAusente:       8,
  alertasPorVencer:     4,
  documentosPendientes: 15,
};

const ALERTAS_GRUPOS: ProveedorGroup[] = [
  {
    id: 'logistica-global',
    nombre: 'Logística Global S.A.',
    alertas: [
      {
        n: 1,
        tipo: 'por_vencer',
        dominio: 'contrato',
        sujetoNombre: 'Contrato V-OUT-012',
        documento: 'Seguro RC',
        vencimiento: '15/11/2023',
      },
      {
        n: 2,
        tipo: 'ausente',
        dominio: 'trabajador',
        sujetoNombre: 'Juan Pérez',
        sujetoDetalle: 'ID: 029384X',
        documento: 'Certificado Médico',
      },
    ],
  },
  {
    id: 'transportes-rapidos',
    nombre: 'Transportes Rápidos S.L.',
    alertas: [
      {
        n: 3,
        tipo: 'caducado',
        dominio: 'maquinaria',
        sujetoNombre: '1234-BBB',
        sujetoDetalle: 'Volvo FH16',
        documento: 'ITV',
        vencimiento: '01/10/2023',
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const compliantCount = Math.round(
    (SUMMARY.proveedoresTotal * SUMMARY.cumplimientoGlobal) / 100,
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* ── Fila de KPI cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ComplianceKpiCard
          label="Cumplimiento Global"
          value={compliantCount}
          total={SUMMARY.proveedoresTotal}
          variant="compliant"
        />
        <AlertasKpiCard
          total={SUMMARY.alertasTotal}
          variant="critical"
          items={[
            { label: 'caducados',  value: SUMMARY.alertasCaducado,  colorCls: 'text-destructive' },
            { label: 'ausentes',   value: SUMMARY.alertasAusente,   colorCls: 'text-orange-500'  },
          ]}
        />
        <ProveedoresActivosKpiCard count={SUMMARY.proveedoresTotal} />
        <RevisionesPendientesKpiCard count={SUMMARY.documentosPendientes} />
      </div>

      {/* ── Tabla de alertas ───────────────────────────────────────────────── */}
      <AlertasDashboardTable
        grupos={ALERTAS_GRUPOS}
        totalAlertas={SUMMARY.alertasTotal}
        paginaActual={1}
        totalPaginas={8}
      />
    </div>
  );
}
