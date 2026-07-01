import type { Meta, StoryObj } from '@storybook/react'
import { fn } from 'storybook/test'
import { TiposDocumentoTable, type TipoDocumental } from './TiposDocumentoTable'

const meta: Meta<typeof TiposDocumentoTable> = {
  component: TiposDocumentoTable,
  decorators: [
    (Story) => (
      <div className="p-6">
        <Story />
      </div>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof TiposDocumentoTable>

// TODO: reemplazar con useQuery (GET /document-types)
const TIPOS_MOCK: TipoDocumental[] = [
  { id: 1,  codigo: 'DOC-EP-001', nombre: 'Declaración Responsable CAE',     dominio: 'Cumplimiento Corporativo',  bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 2,  codigo: 'DOC-EP-005', nombre: 'Evaluación de Riesgos',            dominio: 'Prevención de Riesgos',     bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'S', renovacionDias: 730, activo: true,  documentosCargados: 4 },
  { id: 3,  codigo: 'DOC-EP-007', nombre: 'Planificación Preventiva',         dominio: 'Seguridad de Proyecto',     bloqueaInicio: 'S', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 730, activo: true,  documentosCargados: 4 },
  { id: 4,  codigo: 'DOC-EP-012', nombre: 'Aptitud Médica (PRL)',             dominio: 'Salud Personal',            bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 5,  codigo: 'DOC-EP-022', nombre: 'Mantenimiento de Vehículo',        dominio: 'Gestión de Activos',        bloqueaInicio: 'N', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 6,  codigo: 'DOC-EP-030', nombre: 'Certificado de Formación',         dominio: 'Formación y Competencias',  bloqueaInicio: 'N', aprobacion: 'S', ocrOpt: 'S', renovacionDias: 180, activo: true,  documentosCargados: 0 },
  { id: 7,  codigo: 'DOC-EP-031', nombre: 'Plan de Emergencia',               dominio: 'Seguridad de Proyecto',     bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 0 },
  { id: 8,  codigo: 'DOC-EP-032', nombre: 'Seguro de Responsabilidad Civil',  dominio: 'Cumplimiento Corporativo',  bloqueaInicio: 'S', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 0 },
  { id: 9,  codigo: 'DOC-EP-040', nombre: 'Ficha de Datos de Seguridad',      dominio: 'Prevención de Riesgos',     bloqueaInicio: 'N', aprobacion: 'N', ocrOpt: 'S', renovacionDias: 0,   activo: false, documentosCargados: 0 },
  { id: 10, codigo: 'DOC-EP-050', nombre: 'Protocolo de Coordinación',        dominio: 'Cumplimiento Corporativo',  bloqueaInicio: 'N', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 180, activo: true,  documentosCargados: 0 },
]

export const Default: Story = {
  args: {
    tipos: TIPOS_MOCK,
    totalTipos: 10,
    paginaActual: 1,
    totalPaginas: 1,
    filasPorPagina: 15,
    onPaginaChange: fn(),
    onFilasPorPaginaChange: fn(),
    onGuardar: fn(),
    onToggleActivo: fn(),
    onEliminar: fn(),
  },
}

export const SinTipos: Story = {
  name: 'Sin tipos documentales',
  args: {
    ...Default.args,
    tipos: [],
    totalTipos: 0,
    totalPaginas: 0,
  },
}

export const ConPaginacion: Story = {
  name: 'Con paginación (página 2 de 4)',
  args: {
    ...Default.args,
    tipos: TIPOS_MOCK.slice(0, 5),
    paginaActual: 2,
    totalPaginas: 4,
    filasPorPagina: 5,
    totalTipos: 20,
  },
}
