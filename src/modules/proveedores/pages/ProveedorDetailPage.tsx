import { useMemo, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { PATHS } from '@app/routes/paths'
import type { TipoAsunto } from '@modules/documentos/pages/CargarDocumentoPage'
import { FichaProveedorHeader } from '../components/FichaProveedorHeader'
import {
  ProximosVencimientosPanel,
  type VencimientoProximo,
} from '../components/ProximosVencimientosPanel'
import { CumplimientoDimensionesSidebar } from '../components/CumplimientoDimensionesSidebar'
import {
  DocumentosDimensionTable,
  type DocumentoFicha,
} from '../components/DocumentosDimensionTable'
import {
  EntidadesDimensionList,
  type DimensionCumplimiento,
  type EntidadDimension,
} from '../components/EntidadesDimensionList'

// ── Modelo de la ficha (mock) ──────────────────────────────────────────────────
// Un perfil agrupa todos los datos que renderiza la vista para un proveedor.
// En producción cada bloque vendrá de un endpoint distinto del BFF.

// Documentos indexados por clave de scope:
//   - SUPPLIER (flat):     `${dimensionId}`                    → 'supplier'
//   - Multi-entidad:       `${dimensionId}::${entityId}`       → 'worker::W-001'
type DocIndex = Record<string, DocumentoFicha[]>

// Dimensión de cumplimiento con sus entidades anidadas. Modela exactamente el
// response de GET /suppliers/{id}/compliance/summary, donde cada dimensión
// multi-entidad trae su lista de entidades dentro.
interface DimensionFicha extends DimensionCumplimiento {
  entidades?: EntidadDimension[] // solo presente si esMultiEntidad === true
}

interface FichaProveedor {
  // Datos básicos del proveedor (vienen de SupplierDetail en el BFF). Sin
  // contadores trabajadores/vehiculos/contratos: se derivan de las dimensiones.
  cabecera: {
    razonSocial: string
    cif: string
    nivelRiesgo: 'A' | 'B' | 'C' | 'D'
    estadoGlobal: 'cumple' | 'no_cumple'
  }
  // Solo dimensiones relevantes según la regla HU-21: SUPPLIER siempre; las
  // multi-entidad solo si la matriz exige docs para el nivel de riesgo Y hay
  // al menos una entidad activa.
  dimensiones: DimensionFicha[]
  // Documentos indexados por scope (ver DocIndex).
  docsPorDimension: DocIndex
  vencimientos: VencimientoProximo[]
}

// ── Mock data ──────────────────────────────────────────────────────────────────

// TODO: reemplazar con useQuery → GET /suppliers/:id
// TODO: reemplazar con useQuery → GET /suppliers/:id/compliance/summary
// TODO: reemplazar con useQuery → GET /suppliers/:id/workers (entidades WORKER)
// TODO: reemplazar con useQuery → GET /suppliers/:id/machinery (entidades MACHINERY)
// TODO: reemplazar con useQuery → GET /suppliers/:id/contracts (entidades CONTRACT)
// TODO: reemplazar con useQuery → GET /documents?supplierId=:id&resourceType=&resourceId=
// TODO: reemplazar con useQuery → GET /suppliers/:id/expiring-documents
// TODO: reemplazar con useQuery → GET /resource-types (dimensiones dinámicas)

// p01 — Iberia Automoción S.L.: proveedor con incumplimientos.
//   SUPPLIER  → flat, no cumple (5 OB, 3 cumplidos, 2 faltantes).
//   WORKER    → 4 trabajadores, 2 no cumplen.
//   MACHINERY → 2 vehículos, todos cumplen.
//   CONTRACT no aparece — p01 no tiene contratos registrados.
const FICHA_NO_CUMPLE: FichaProveedor = {
  cabecera: {
    razonSocial: 'Iberia Automoción S.L.',
    cif: 'B12345678',
    nivelRiesgo: 'A',
    estadoGlobal: 'no_cumple',
  },
  dimensiones: [
    {
      id: 'supplier',
      resourceType: 'SUPPLIER',
      label: 'Proveedor',
      icono: 'building2',
      estado: 'no_cumple',
      esMultiEntidad: false,
      obligatorios: 5,
      cumplidos: 3,
      faltantes: 2,
    },
    {
      id: 'worker',
      resourceType: 'WORKER',
      label: 'Trabajadores',
      icono: 'user',
      estado: 'no_cumple',
      esMultiEntidad: true,
      // Contadores de docs irrelevantes para multi-entidad: cuentan las entidades.
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 4,
      entidadesCumplen: 2,
      entidades: [
        {
          entityId: 'W-001',
          entityName: 'Juan García Pérez',
          entitySubtitle: 'DNI: 12345678A',
          estado: 'no_cumple',
          obligatorios: 3,
          cumplidos: 1,
          faltantes: 2,
        },
        {
          entityId: 'W-002',
          entityName: 'Ana Martín López',
          entitySubtitle: 'DNI: 87654321B',
          estado: 'cumple',
          obligatorios: 3,
          cumplidos: 3,
          faltantes: 0,
        },
        {
          entityId: 'W-003',
          entityName: 'Carlos Ruiz Sanz',
          entitySubtitle: 'NIE: X1234567Z',
          estado: 'no_cumple',
          obligatorios: 3,
          cumplidos: 2,
          faltantes: 1,
        },
        {
          entityId: 'W-004',
          entityName: 'María Pérez Torres',
          entitySubtitle: 'DNI: 11223344C',
          estado: 'cumple',
          obligatorios: 3,
          cumplidos: 3,
          faltantes: 0,
        },
      ],
    },
    {
      id: 'machinery',
      resourceType: 'MACHINERY',
      label: 'Maquinaria',
      icono: 'truck',
      estado: 'cumple',
      esMultiEntidad: true,
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 2,
      entidadesCumplen: 2,
      entidades: [
        {
          entityId: 'MAQ-001',
          entityName: 'Furgoneta Renault Traffic',
          entitySubtitle: '4321-KLS',
          estado: 'cumple',
          obligatorios: 2,
          cumplidos: 2,
          faltantes: 0,
        },
        {
          entityId: 'MAQ-002',
          entityName: 'Camión Mercedes Sprinter',
          entitySubtitle: '8765-ABC',
          estado: 'cumple',
          obligatorios: 2,
          cumplidos: 2,
          faltantes: 0,
        },
      ],
    },
  ],
  docsPorDimension: {
    supplier: [
      {
        id: 'doc-ep-001',
        documentTypeId: 'dt-declaracion-responsable',
        documentTypeSlug: 'declaracion-responsable-cae',
        documentTypeName: 'Declaración Responsable CAE',
        codigo: 'DOC-EP-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-01-15',
        diasRestantes: 200,
      },
      {
        id: 'doc-ep-005',
        documentTypeId: 'dt-evaluacion-riesgos',
        documentTypeSlug: 'evaluacion-riesgos',
        documentTypeName: 'Evaluación de Riesgos',
        codigo: 'DOC-EP-005',
        descripcion: 'Documento Crítico Faltante',
        requisito: 'OB',
        estado: 'FALTANTE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
      {
        id: 'doc-ep-007',
        documentTypeId: 'dt-planificacion-preventiva',
        documentTypeSlug: 'planificacion-preventiva',
        documentTypeName: 'Planificación Preventiva',
        codigo: 'DOC-EP-007',
        descripcion: 'Documento caducado: renovación obligatoria',
        requisito: 'OB',
        estado: 'CADUCADO',
        fechaVencimiento: '2026-05-01',
        diasRestantes: -60,
      },
      {
        id: 'doc-ep-009',
        documentTypeId: 'dt-seguro-rc-empresa',
        documentTypeSlug: 'seguro-rc-empresa',
        documentTypeName: 'Seguro RC Empresa',
        codigo: 'DOC-EP-009',
        descripcion: 'Próximo a vencer',
        requisito: 'OP',
        estado: 'APROBADO',
        fechaVencimiento: '2026-08-01',
        diasRestantes: 32,
      },
      {
        id: 'doc-ep-011',
        documentTypeId: 'dt-manual-acogida',
        documentTypeSlug: 'manual-acogida',
        documentTypeName: 'Manual de Acogida',
        codigo: 'DOC-EP-011',
        requisito: 'OP',
        estado: 'PENDIENTE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
      {
        id: 'doc-ep-013',
        documentTypeId: 'dt-cert-formacion-prl',
        documentTypeSlug: 'cert-formacion-prl',
        documentTypeName: 'Certificado Formación PRL',
        codigo: 'DOC-EP-013',
        descripcion: 'Alerta: Ventana T-7 Activa',
        requisito: 'OB',
        estado: 'AVISO',
        fechaVencimiento: '2026-07-07',
        diasRestantes: 7,
      },
      // Slots ofrecidos por la matriz pero sin documento cargado.
      {
        id: 'slot-welcome-manual',
        documentTypeId: 'dt-welcome-manual',
        documentTypeSlug: 'welcome-manual',
        documentTypeName: 'Manual de Bienvenida',
        codigo: 'DOC-EP-019',
        requisito: 'OP',
        estado: 'DISPONIBLE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
      {
        id: 'slot-policy-environment',
        documentTypeId: 'dt-policy-environment',
        documentTypeSlug: 'policy-environment',
        documentTypeName: 'Política Medioambiental',
        codigo: 'DOC-EP-021',
        requisito: 'OP',
        estado: 'DISPONIBLE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
      {
        id: 'slot-sector-agreement',
        documentTypeId: 'dt-sector-agreement',
        documentTypeSlug: 'sector-agreement',
        documentTypeName: 'Convenio Sectorial',
        codigo: 'DOC-EP-015',
        requisito: 'NA',
        estado: 'NA_INFO',
        fechaVencimiento: null,
        diasRestantes: null,
      },
    ],
    // W-001: 3 OB, 1 cumplido, 2 faltantes (1 FALTANTE crítico + 1 CADUCADO).
    'worker::W-001': [
      {
        id: 'wd1',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'FALTANTE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
      {
        id: 'wd2',
        documentTypeId: 'dt-formacion-prl-basica',
        documentTypeSlug: 'formacion-prl-basica',
        documentTypeName: 'Formación PRL Básica',
        codigo: 'DOC-TRB-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-06-01',
        diasRestantes: 336,
      },
      {
        id: 'wd3',
        documentTypeId: 'dt-aptitud-trabajos-altura',
        documentTypeSlug: 'aptitud-trabajos-altura',
        documentTypeName: 'Aptitud Trabajos Altura',
        codigo: 'DOC-TRB-003',
        descripcion: 'Documento Crítico Faltante',
        requisito: 'OB',
        estado: 'CADUCADO',
        fechaVencimiento: '2026-03-15',
        diasRestantes: -107,
      },
      // OP ofrecido por la matriz para trabajadores, sin cargar.
      {
        id: 'slot-driving-license',
        documentTypeId: 'dt-driving-license',
        documentTypeSlug: 'driving-license',
        documentTypeName: 'Carné de Conducir',
        codigo: 'DOC-TRB-008',
        requisito: 'OP',
        estado: 'DISPONIBLE',
        fechaVencimiento: null,
        diasRestantes: null,
      },
    ],
    // W-002: 3 OB, todos aprobados.
    'worker::W-002': [
      {
        id: 'wd4',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-04-10',
        diasRestantes: 284,
      },
      {
        id: 'wd5',
        documentTypeId: 'dt-formacion-prl-basica',
        documentTypeSlug: 'formacion-prl-basica',
        documentTypeName: 'Formación PRL Básica',
        codigo: 'DOC-TRB-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-05-20',
        diasRestantes: 324,
      },
      {
        id: 'wd6',
        documentTypeId: 'dt-alta-seguridad-social',
        documentTypeSlug: 'alta-seguridad-social',
        documentTypeName: 'Alta Seguridad Social',
        codigo: 'DOC-TRB-004',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-01-31',
        diasRestantes: 215,
      },
    ],
    // W-003: 3 OB, 2 aprobados, 1 faltante próximo (AVISO).
    'worker::W-003': [
      {
        id: 'wd7',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-02-15',
        diasRestantes: 230,
      },
      {
        id: 'wd8',
        documentTypeId: 'dt-formacion-prl-basica',
        documentTypeSlug: 'formacion-prl-basica',
        documentTypeName: 'Formación PRL Básica',
        codigo: 'DOC-TRB-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-03-01',
        diasRestantes: 244,
      },
      {
        id: 'wd9',
        documentTypeId: 'dt-alta-seguridad-social',
        documentTypeSlug: 'alta-seguridad-social',
        documentTypeName: 'Alta Seguridad Social',
        codigo: 'DOC-TRB-004',
        descripcion: 'Alerta: Ventana T-7 Activa',
        requisito: 'OB',
        estado: 'AVISO',
        fechaVencimiento: '2026-07-05',
        diasRestantes: 5,
      },
    ],
    // W-004: 3 OB, todos aprobados.
    'worker::W-004': [
      {
        id: 'wd10',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-03-22',
        diasRestantes: 265,
      },
      {
        id: 'wd11',
        documentTypeId: 'dt-formacion-prl-basica',
        documentTypeSlug: 'formacion-prl-basica',
        documentTypeName: 'Formación PRL Básica',
        codigo: 'DOC-TRB-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-04-30',
        diasRestantes: 304,
      },
      {
        id: 'wd12',
        documentTypeId: 'dt-alta-seguridad-social',
        documentTypeSlug: 'alta-seguridad-social',
        documentTypeName: 'Alta Seguridad Social',
        codigo: 'DOC-TRB-004',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-02-28',
        diasRestantes: 243,
      },
    ],
    // MAQ-001: ITV + Seguro, ambos aprobados.
    'machinery::MAQ-001': [
      {
        id: 'md1',
        documentTypeId: 'dt-itv-en-vigor',
        documentTypeSlug: 'itv-en-vigor',
        documentTypeName: 'ITV en vigor',
        codigo: 'DOC-MAQ-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-02-10',
        diasRestantes: 225,
      },
      {
        id: 'md2',
        documentTypeId: 'dt-seguro-del-vehiculo',
        documentTypeSlug: 'seguro-del-vehiculo',
        documentTypeName: 'Seguro del Vehículo',
        codigo: 'DOC-MAQ-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-01-05',
        diasRestantes: 189,
      },
    ],
    // MAQ-002: ITV + Seguro, ambos aprobados.
    'machinery::MAQ-002': [
      {
        id: 'md3',
        documentTypeId: 'dt-itv-en-vigor',
        documentTypeSlug: 'itv-en-vigor',
        documentTypeName: 'ITV en vigor',
        codigo: 'DOC-MAQ-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-03-18',
        diasRestantes: 261,
      },
      {
        id: 'md4',
        documentTypeId: 'dt-seguro-del-vehiculo',
        documentTypeSlug: 'seguro-del-vehiculo',
        documentTypeName: 'Seguro del Vehículo',
        codigo: 'DOC-MAQ-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-04-01',
        diasRestantes: 275,
      },
    ],
  },
  vencimientos: [],
}

// p02 — Transportes Centrales S.A.: cumple en todas las dimensiones.
//   Nombre alineado con el listado de ProveedoresPage (p02).
const FICHA_CUMPLE: FichaProveedor = {
  cabecera: {
    razonSocial: 'Transportes Centrales S.A.',
    cif: 'A87654321',
    nivelRiesgo: 'B',
    estadoGlobal: 'cumple',
  },
  dimensiones: [
    {
      id: 'supplier',
      resourceType: 'SUPPLIER',
      label: 'Proveedor',
      icono: 'building2',
      estado: 'cumple',
      esMultiEntidad: false,
      obligatorios: 5,
      cumplidos: 5,
      faltantes: 0,
    },
    {
      id: 'worker',
      resourceType: 'WORKER',
      label: 'Trabajadores',
      icono: 'user',
      estado: 'cumple',
      esMultiEntidad: true,
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 2,
      entidadesCumplen: 2,
      entidades: [
        {
          entityId: 'W-101',
          entityName: 'Laura Gómez Díaz',
          entitySubtitle: 'DNI: 22334455D',
          estado: 'cumple',
          obligatorios: 3,
          cumplidos: 3,
          faltantes: 0,
        },
        {
          entityId: 'W-102',
          entityName: 'Pedro Navarro Gil',
          entitySubtitle: 'DNI: 33445566E',
          estado: 'cumple',
          obligatorios: 3,
          cumplidos: 3,
          faltantes: 0,
        },
      ],
    },
    {
      id: 'machinery',
      resourceType: 'MACHINERY',
      label: 'Maquinaria',
      icono: 'truck',
      estado: 'cumple',
      esMultiEntidad: true,
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 1,
      entidadesCumplen: 1,
      entidades: [
        {
          entityId: 'MAQ-101',
          entityName: 'Furgoneta Citroën Jumpy',
          entitySubtitle: '5566-MNO',
          estado: 'cumple',
          obligatorios: 2,
          cumplidos: 2,
          faltantes: 0,
        },
      ],
    },
  ],
  docsPorDimension: {
    supplier: [
      {
        id: 'doc-ep-001',
        documentTypeId: 'dt-declaracion-responsable-cae',
        documentTypeSlug: 'declaracion-responsable-cae',
        documentTypeName: 'Declaración Responsable CAE',
        codigo: 'DOC-EP-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-03-15',
        diasRestantes: 258,
      },
      {
        id: 'doc-ep-005',
        documentTypeId: 'dt-evaluacion-riesgos',
        documentTypeSlug: 'evaluacion-riesgos',
        documentTypeName: 'Evaluación de Riesgos',
        codigo: 'DOC-EP-005',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-01-20',
        diasRestantes: 204,
      },
      {
        id: 'doc-ep-007',
        documentTypeId: 'dt-planificacion-preventiva',
        documentTypeSlug: 'planificacion-preventiva',
        documentTypeName: 'Planificación Preventiva',
        codigo: 'DOC-EP-007',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-04-01',
        diasRestantes: 275,
      },
      // p02 cumple y tiene todos los OP cargados; solo expone un NA informativo.
      {
        id: 'slot-sector-agreement',
        documentTypeId: 'dt-sector-agreement',
        documentTypeSlug: 'sector-agreement',
        documentTypeName: 'Convenio Sectorial',
        codigo: 'DOC-EP-015',
        requisito: 'NA',
        estado: 'NA_INFO',
        fechaVencimiento: null,
        diasRestantes: null,
      },
    ],
    'worker::W-101': [
      {
        id: 'wd101',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-01-15',
        diasRestantes: 199,
      },
    ],
    'worker::W-102': [
      {
        id: 'wd102',
        documentTypeId: 'dt-reconocimiento-medico',
        documentTypeSlug: 'reconocimiento-medico',
        documentTypeName: 'Reconocimiento Médico',
        codigo: 'DOC-TRB-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-02-15',
        diasRestantes: 230,
      },
    ],
    'machinery::MAQ-101': [
      {
        id: 'md101',
        documentTypeId: 'dt-itv-en-vigor',
        documentTypeSlug: 'itv-en-vigor',
        documentTypeName: 'ITV en vigor',
        codigo: 'DOC-MAQ-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-03-10',
        diasRestantes: 253,
      },
    ],
  },
  vencimientos: [],
}

// p03 — Transportes Norte S.L.: cumple, pero con avisos próximos a vencer.
//   MACHINERY → 1 vehículo con ITV en AVISO.
const FICHA_VENCIMIENTOS: FichaProveedor = {
  cabecera: {
    razonSocial: 'Transportes Norte S.L.',
    cif: 'C11223344',
    nivelRiesgo: 'C',
    estadoGlobal: 'cumple',
  },
  dimensiones: [
    {
      id: 'supplier',
      resourceType: 'SUPPLIER',
      label: 'Proveedor',
      icono: 'building2',
      estado: 'cumple',
      esMultiEntidad: false,
      obligatorios: 4,
      cumplidos: 4,
      faltantes: 0,
    },
    {
      id: 'machinery',
      resourceType: 'MACHINERY',
      label: 'Maquinaria',
      icono: 'truck',
      estado: 'cumple',
      esMultiEntidad: true,
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 1,
      entidadesCumplen: 1,
      entidades: [
        {
          entityId: 'MAQ-201',
          entityName: 'Camión Iveco Eurocargo',
          entitySubtitle: '1122-KLS',
          estado: 'cumple',
          obligatorios: 2,
          cumplidos: 2,
          faltantes: 0,
        },
      ],
    },
  ],
  docsPorDimension: {
    supplier: [
      {
        id: 'doc-ep-001',
        documentTypeId: 'dt-declaracion-responsable-cae',
        documentTypeSlug: 'declaracion-responsable-cae',
        documentTypeName: 'Declaración Responsable CAE',
        codigo: 'DOC-EP-001',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-05-10',
        diasRestantes: 314,
      },
      {
        id: 'doc-ep-009',
        documentTypeId: 'dt-seguro-rc-empresa',
        documentTypeSlug: 'seguro-rc-empresa',
        documentTypeName: 'Seguro RC (Empresa)',
        codigo: 'DOC-EP-009',
        descripcion: 'Próximo a vencer',
        requisito: 'OB',
        estado: 'AVISO',
        fechaVencimiento: '2026-07-07',
        diasRestantes: 7,
      },
    ],
    'machinery::MAQ-201': [
      {
        id: 'doc-mq-002',
        documentTypeId: 'dt-itv-camion',
        documentTypeSlug: 'itv-camion',
        documentTypeName: 'ITV Camión (1122-KLS)',
        codigo: 'DOC-MAQ-001',
        descripcion: 'Próximo a vencer',
        requisito: 'OB',
        estado: 'AVISO',
        fechaVencimiento: '2026-07-14',
        diasRestantes: 14,
      },
      {
        id: 'doc-mq-003',
        documentTypeId: 'dt-seguro-del-vehiculo',
        documentTypeSlug: 'seguro-del-vehiculo',
        documentTypeName: 'Seguro del Vehículo',
        codigo: 'DOC-MAQ-002',
        requisito: 'OB',
        estado: 'APROBADO',
        fechaVencimiento: '2027-02-01',
        diasRestantes: 216,
      },
    ],
  },
  vencimientos: [
    {
      documentoId: 'doc-ep-009',
      nombre: 'Seguro RC (Empresa)',
      dimensionLabel: 'Proveedor',
      fechaVencimiento: '2026-07-07',
      diasRestantes: 7,
    },
    {
      documentoId: 'doc-mq-002',
      nombre: 'ITV Camión (1122-KLS)',
      dimensionLabel: 'Maquinaria',
      fechaVencimiento: '2026-07-14',
      diasRestantes: 14,
    },
  ],
}

// p99 — Proveedor Sin Docs S.L.: no cumple, sin documentación cargada.
//   Nivel de riesgo D: la regla HU-21 excluye la dimensión WORKER (0 docs
//   requeridos para trabajadores en nivel D), por eso aquí solo aparecen
//   SUPPLIER y MACHINERY aunque el proveedor tenga trabajadores.
const FICHA_SIN_DOCS: FichaProveedor = {
  cabecera: {
    razonSocial: 'Proveedor Sin Docs S.L.',
    cif: 'D99887766',
    nivelRiesgo: 'D',
    estadoGlobal: 'no_cumple',
  },
  dimensiones: [
    {
      id: 'supplier',
      resourceType: 'SUPPLIER',
      label: 'Proveedor',
      icono: 'building2',
      estado: 'no_cumple',
      esMultiEntidad: false,
      obligatorios: 3,
      cumplidos: 0,
      faltantes: 3,
    },
    {
      id: 'machinery',
      resourceType: 'MACHINERY',
      label: 'Maquinaria',
      icono: 'truck',
      estado: 'no_cumple',
      esMultiEntidad: true,
      obligatorios: 0,
      cumplidos: 0,
      faltantes: 0,
      entidadesTotal: 1,
      entidadesCumplen: 0,
      entidades: [
        {
          entityId: 'MAQ-901',
          entityName: 'Vehículo Sin Documentar',
          entitySubtitle: '0000-XXX',
          estado: 'no_cumple',
          obligatorios: 2,
          cumplidos: 0,
          faltantes: 2,
        },
      ],
    },
  ],
  docsPorDimension: {
    supplier: [],
    'machinery::MAQ-901': [],
  },
  vencimientos: [],
}

const FICHAS_MOCK: Record<string, FichaProveedor> = {
  p01: FICHA_NO_CUMPLE,
  p02: FICHA_CUMPLE,
  p03: FICHA_VENCIMIENTOS,
  p99: FICHA_SIN_DOCS,
}

// ── Componente ────────────────────────────────────────────────────────────────

export function ProveedorDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Selección del perfil mock; id desconocido cae en el proveedor por defecto.
  const ficha = (id && FICHAS_MOCK[id]) || FICHA_NO_CUMPLE

  // Dimensión seleccionada en la barra lateral; arranca en la primera.
  const [dimensionActiva, setDimensionActiva] = useState<string>(
    () => ficha.dimensiones[0]?.id ?? '',
  )
  // null = mostrando lista de entidades; non-null = mostrando docs de esa entidad.
  const [entidadActiva, setEntidadActiva] = useState<EntidadDimension | null>(null)

  // Cambiar de dimensión resetea la entidad seleccionada: cada dimensión arranca
  // mostrando su lista de entidades (o su tabla flat si es SUPPLIER).
  function handleSeleccionarDimension(idDimension: string) {
    setDimensionActiva(idDimension)
    setEntidadActiva(null)
  }

  const dimension = useMemo(
    () => ficha.dimensiones.find((d) => d.id === dimensionActiva) ?? ficha.dimensiones[0],
    [ficha.dimensiones, dimensionActiva],
  )

  // Navega al formulario de carga con el contexto completo del proveedor y, si
  // aplica, de la entidad activa (trabajador/máquina). Compartido por los dos
  // call sites de DocumentosDimensionTable (SUPPLIER flat y multi-entidad).
  function irACargar(
    doc: DocumentoFicha,
    ctx: { tipoAsunto: TipoAsunto },
    entidad: EntidadDimension | null,
  ) {
    if (!id) return
    navigate(PATHS.CARGAR_DOCUMENTO.replace(':id', id), {
      state: {
        contexto: {
          proveedorId: id,
          proveedorNombre: ficha.cabecera.razonSocial,
          proveedorNivelRiesgo: ficha.cabecera.nivelRiesgo,
          tipoAsunto: ctx.tipoAsunto,
          entidadId: entidad?.entityId,
          entidadNombre: entidad?.entityName,
          tipoDocumentalSlug: doc.documentTypeSlug,
          tipoDocumentalNombre: doc.documentTypeName,
          esObligatorio: doc.requisito === 'OB',
        },
      },
    })
  }

  // Panel de contenido: tres modos según la dimensión y la selección de entidad.
  const panelContenido = (() => {
    if (!dimension) return null

    // SUPPLIER (flat): directo a la tabla de documentos de la empresa.
    if (!dimension.esMultiEntidad) {
      return (
        <DocumentosDimensionTable
          dimensionLabel={dimension.label}
          documentos={ficha.docsPorDimension[dimension.id] ?? []}
          resourceType={dimension.resourceType}
          onCargar={(doc, ctx) => irACargar(doc, ctx, null)}
        />
      )
    }

    // Multi-entidad sin selección: lista de entidades a elegir.
    if (!entidadActiva) {
      return (
        <EntidadesDimensionList
          dimensionLabel={dimension.label}
          entidades={dimension.entidades ?? []}
          onVerDocumentos={setEntidadActiva}
        />
      )
    }

    // Multi-entidad con entidad seleccionada: docs de esa entidad + volver.
    // Clave del índice de docs: las flat usan el id de dimensión; las multi
    // anidan el entityId tras '::'.
    const docKey = dimension.esMultiEntidad
      ? `${dimension.id}::${entidadActiva.entityId}`
      : dimension.id
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setEntidadActiva(null)}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Volver a {dimension.label}
        </button>
        {/* Contexto de la entidad activa */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{entidadActiva.entityName}</span>
          {entidadActiva.entitySubtitle && (
            <span className="text-xs text-muted-foreground">{entidadActiva.entitySubtitle}</span>
          )}
        </div>
        <DocumentosDimensionTable
          dimensionLabel={`${dimension.label} · ${entidadActiva.entityName}`}
          documentos={ficha.docsPorDimension[docKey] ?? []}
          resourceType={dimension.resourceType}
          onCargar={(doc, ctx) => irACargar(doc, ctx, entidadActiva)}
        />
      </div>
    )
  })()

  // Contadores del header: solo dimensiones multi-entidad con entidades reales.
  // En producción vendrán del GET /suppliers/:id/compliance/summary.
  const contadoresHeader = ficha.dimensiones
    .filter((d) => d.esMultiEntidad && (d.entidadesTotal ?? 0) > 0)
    .map((d) => ({
      resourceType: d.resourceType,
      label: d.label,
      valor: d.entidadesTotal!,
      icono: d.icono,
    }))

  return (
    <div className="flex flex-col gap-6 p-6">
      <FichaProveedorHeader
        {...ficha.cabecera}
        contadores={contadoresHeader}
        onVolver={() => navigate(-1)}
        onCargarDocumento={
          id
            ? () =>
                navigate(PATHS.CARGAR_DOCUMENTO.replace(':id', id), {
                  state: {
                    contexto: {
                      proveedorId: id,
                      proveedorNombre: ficha.cabecera.razonSocial,
                      proveedorNivelRiesgo: ficha.cabecera.nivelRiesgo,
                      tipoAsunto: 'proveedor',
                    },
                  },
                })
            : undefined
        }
      />

      {/* Fila superior: próximos vencimientos (se autoculta si no hay) */}
      <ProximosVencimientosPanel vencimientos={ficha.vencimientos} />

      {/* Contenido principal: sidebar de dimensiones + panel de contenido */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="lg:w-72 lg:shrink-0">
          <CumplimientoDimensionesSidebar
            dimensiones={ficha.dimensiones}
            dimensionActiva={dimensionActiva}
            onSeleccionar={handleSeleccionarDimension}
          />
        </div>
        <div className="flex-1">{panelContenido}</div>
      </div>
    </div>
  )
}
