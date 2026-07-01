import { ClipboardCheck, FileUp, ListChecks, Pencil, Upload, Users, X } from 'lucide-react';
import { PATHS } from '@app/routes/paths';
import { DocCenterActivityFeed } from '../components/DocCenterActivityFeed';
import type { ActivityItemData } from '../components/DocCenterActivityItem';
import { DocCenterHeroCard } from '../components/DocCenterHeroCard';
import { DocCenterModuleCard } from '../components/DocCenterModuleCard';
import { DocCenterQuickAccessPanel } from '../components/DocCenterQuickAccessPanel';
import type { QuickAccessItemData } from '../components/DocCenterQuickAccessItem';

// ── Datos mock estáticos (se sustituirán por useQuery cuando exista el BFF) ──

const ACCESOS_RAPIDOS: QuickAccessItemData[] = [
  {
    icon: Users,
    title: 'Listado de Proveedores',
    description:
      'Consulta y gestiona el cumplimiento de toda tu base de proveedores',
    to: PATHS.PROVEEDORES,
  },
  {
    icon: FileUp,
    title: 'Cargar Documento',
    description: 'Sube nuevos archivos para validación técnica',
    to: PATHS.CARGAR_DOCUMENTO_STANDALONE,
  },
];

const ACTIVIDAD_RECIENTE: ActivityItemData[] = [
  {
    icon: Upload,
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    companyName: 'Sacyr Chile',
    text: "cargó 12 documentos de 'Pólizas de Seguro'.",
    timestamp: 'Hace 14 minutos • Pendiente revisión',
  },
  {
    icon: X,
    iconBg: 'bg-destructive/10',
    iconColor: 'text-destructive',
    companyName: 'Andes Logística',
    text: ": 'Certificado de Antecedentes' rechazado.",
    timestamp: 'Hace 2 horas • Motivo: Fecha vencida',
  },
  {
    icon: Pencil,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    text: "Matriz de Riesgos actualizada para 'Trabajos en Altura'.",
    timestamp: 'Ayer, 16:45 • Autor: Admin Central',
  },
];

// ─────────────────────────────────────────────────────────────────────────────

export function CentroDocumentacionPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Centro de Documentación</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestión centralizada de cumplimiento normativo y validación técnica.
        </p>
      </div>

      {/* Franja 1: hero + module cards laterales */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DocCenterHeroCard
            badge="Módulo Principal"
            title="Repositorio de Documentos"
            description="Consulta todos los documentos cargados, filtra por nombre, proveedor o fecha, y aprueba o rechaza directamente desde el repositorio central."
            imageSrc="/hero-documents.png"
            ctaLabel="Acceder al Gestor"
            ctaTo={PATHS.GESTOR_DOCUMENTOS}
          />
        </div>
        <div className="flex flex-col gap-4">
          <DocCenterModuleCard
            icon={ListChecks}
            title="Matriz Normativa"
            description="Motor de lógica legal para requisitos por nivel de riesgo y tipo de actividad."
            linkLabel="Configurar Reglas"
            linkTo={PATHS.MAESTROS_MATRIZ_NORMATIVA}
          />
          <DocCenterModuleCard
            icon={ClipboardCheck}
            title="Cola de Revisión"
            description="Validación técnica de documentos pendientes. Flujo de aprobación para analistas."
            linkLabel="Ver Caducados"
            linkTo={`${PATHS.GESTOR_DOCUMENTOS}?estado=CADUCADO`}
            urgentBadge="8 Urgentes"
          />
        </div>
      </div>

      {/* Franja 2: accesos rápidos + actividad reciente */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DocCenterQuickAccessPanel items={ACCESOS_RAPIDOS} />
        <div className="lg:col-span-2">
          <DocCenterActivityFeed items={ACTIVIDAD_RECIENTE} />
        </div>
      </div>
    </div>
  );
}
