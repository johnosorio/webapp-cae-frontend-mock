import { useNavigate } from 'react-router-dom';
import { PATHS } from '@app/routes/paths';
import { ComplianceKpiCard } from '../components/DashboardKpiCard';
import { AlertasKpiCard } from '../components/AlertasKpiCard';
import { ProveedoresActivosKpiCard } from '../components/ProveedoresActivosKpiCard';
import { RevisionesPendientesKpiCard } from '../components/RevisionesPendientesKpiCard';
import {
  AlertasDashboardTable,
  type DominioTipo,
  type ProveedorGroup,
} from '../components/AlertasDashboardTable';
import type { ContextoCarga, TipoAsunto } from '@modules/documentos/pages/CargarDocumentoPage';

// La tabla usa `DominioTipo` (4 valores, incluye 'contrato'); CargarDocumentoPage
// espera `TipoAsunto` (3 valores, sin 'contrato'). Este mapa traduce entre ambos
// al inyectar el contexto de carga por route state. 'contrato' colapsa a 'proveedor'
// porque un contrato pertenece a un proveedor (mismo criterio que el resto del portal).
const MAPA_DOMINIO_A_ASUNTO: Record<DominioTipo, TipoAsunto> = {
  proveedor: 'proveedor',
  contrato: 'proveedor',
  trabajador: 'trabajador',
  maquinaria: 'maquinaria',
};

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
  const navigate = useNavigate();

  const compliantCount = Math.round(
    (SUMMARY.proveedoresTotal * SUMMARY.cumplimientoGlobal) / 100,
  );

  // Inyecta `onCargarDocumento` por alerta sin mutar los datos mock estáticos.
  // El grupo aporta solo nombres (no hay `proveedorId` real: `grupo.id` es un slug
  // de UI que no existe en PROVEEDORES_MOCK), así que se navega a la ruta standalone
  // con contexto parcial. Los combobox de CargarDocumentoPage quedan editables porque
  // no se fija ningún ID — mismo patrón que GestorDocumentosPage.onCargarNuevaVersion.
  const gruposConAcciones: ProveedorGroup[] = ALERTAS_GRUPOS.map((grupo) => ({
    ...grupo,
    alertas: grupo.alertas.map((alerta) => ({
      ...alerta,
      onCargarDocumento: () =>
        navigate(PATHS.CARGAR_DOCUMENTO_STANDALONE, {
          state: {
            contexto: {
              proveedorNombre: grupo.nombre,
              tipoAsunto: MAPA_DOMINIO_A_ASUNTO[alerta.dominio],
              entidadNombre: alerta.sujetoNombre,
              tipoDocumentalNombre: alerta.documento,
            } satisfies ContextoCarga,
          },
        }),
    })),
  }));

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
        grupos={gruposConAcciones}
        totalAlertas={SUMMARY.alertasTotal}
        paginaActual={1}
        totalPaginas={8}
      />
    </div>
  );
}
