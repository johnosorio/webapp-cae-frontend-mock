import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { MemoryRouter } from 'react-router-dom'
import {
  DocumentosDimensionTable,
  type DocumentoFicha,
} from './DocumentosDimensionTable'

// TODO: reemplazar con useQuery → GET /suppliers/:id/dimensions/:dimId/documents
// Cubre los 8 estados posibles, incluidos DISPONIBLE (OP sin cargar) y NA_INFO (NA).
const DOCS_COMPLETOS: DocumentoFicha[] = [
  {
    id: 'd1',
    documentTypeId: 'dt-decl',
    documentTypeSlug: 'declaracion-responsable',
    documentTypeName: 'Declaración Responsable CAE',
    codigo: 'DOC-EP-001',
    requisito: 'OB',
    estado: 'APROBADO',
    fechaVencimiento: '2027-01-15',
    diasRestantes: 200,
  },
  {
    id: 'd2',
    documentTypeId: 'dt-eval',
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
    id: 'd3',
    documentTypeId: 'dt-plan',
    documentTypeSlug: 'planificacion-preventiva',
    documentTypeName: 'Planificación Preventiva',
    codigo: 'DOC-EP-007',
    descripcion: 'Documento Crítico Faltante',
    requisito: 'OB',
    estado: 'CADUCADO',
    fechaVencimiento: '2026-05-01',
    diasRestantes: -60,
  },
  {
    id: 'd4',
    documentTypeId: 'dt-cert',
    documentTypeSlug: 'cert-formacion-prl',
    documentTypeName: 'Certificado Formación PRL',
    codigo: 'DOC-EP-013',
    descripcion: 'Alerta: Ventana T-X Activa',
    requisito: 'OB',
    estado: 'AVISO',
    fechaVencimiento: '2026-07-07',
    diasRestantes: 7,
  },
  {
    id: 'd5',
    documentTypeId: 'dt-segu',
    documentTypeSlug: 'seguro-rc-empresa',
    documentTypeName: 'Seguro RC Empresa',
    codigo: 'DOC-EP-009',
    requisito: 'OP',
    estado: 'APROBADO',
    fechaVencimiento: '2026-08-01',
    diasRestantes: 32,
  },
  {
    id: 'slot-manual',
    documentTypeId: 'dt-manu',
    documentTypeSlug: 'manual-acogida',
    documentTypeName: 'Manual de Acogida',
    codigo: 'DOC-EP-011',
    requisito: 'OP',
    estado: 'DISPONIBLE',
    fechaVencimiento: null,
    diasRestantes: null,
  },
  {
    id: 'd7',
    documentTypeId: 'dt-rech',
    documentTypeSlug: 'politica-prl',
    documentTypeName: 'Política de PRL',
    codigo: 'DOC-EP-017',
    requisito: 'OB',
    estado: 'RECHAZADO',
    fechaVencimiento: null,
    diasRestantes: null,
  },
  {
    id: 'slot-conv',
    documentTypeId: 'dt-conv',
    documentTypeSlug: 'convenio-sectorial',
    documentTypeName: 'Convenio Sectorial',
    codigo: 'DOC-EP-015',
    requisito: 'NA',
    estado: 'NA_INFO',
    fechaVencimiento: null,
    diasRestantes: null,
  },
]

const DOCS_SOLO_APROBADOS: DocumentoFicha[] = [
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
    requisito: 'OB',
    estado: 'APROBADO',
    fechaVencimiento: '2027-02-20',
    diasRestantes: 235,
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
]

// OB con varios estados + un OP cargado (APROBADO) + un OP sin cargar (DISPONIBLE)
// + un NA (NA_INFO). Story dedicada a la combinación de slots opcionales/no-aplica.
const DOCS_DISPONIBLES_NA: DocumentoFicha[] = [
  {
    id: 'wn1',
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
    id: 'wn2',
    documentTypeId: 'dt-formacion-prl-basica',
    documentTypeSlug: 'formacion-prl-basica',
    documentTypeName: 'Formación PRL Básica',
    codigo: 'DOC-TRB-002',
    descripcion: 'Documento Crítico Faltante',
    requisito: 'OB',
    estado: 'FALTANTE',
    fechaVencimiento: null,
    diasRestantes: null,
  },
  {
    id: 'wn3',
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
  {
    id: 'wn4',
    documentTypeId: 'dt-carne-conducir',
    documentTypeSlug: 'carne-conducir',
    documentTypeName: 'Carné de Conducir',
    codigo: 'DOC-TRB-007',
    requisito: 'OP',
    estado: 'APROBADO',
    fechaVencimiento: '2027-09-01',
    diasRestantes: 428,
  },
  {
    id: 'slot-driving-license',
    documentTypeId: 'dt-driving-license',
    documentTypeSlug: 'driving-license',
    documentTypeName: 'Permiso Trabajos Especiales',
    codigo: 'DOC-TRB-008',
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
    codigo: 'DOC-TRB-015',
    requisito: 'NA',
    estado: 'NA_INFO',
    fechaVencimiento: null,
    diasRestantes: null,
  },
]

const meta = {
  component: DocumentosDimensionTable,
  tags: ['autodocs'],
  // El componente usa useNavigate() para abrir el detalle/carga → necesita Router.
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DocumentosDimensionTable>

export default meta
type Story = StoryObj<typeof meta>

export const ConDocumentos: Story = {
  args: {
    dimensionLabel: 'Proveedor',
    documentos: DOCS_COMPLETOS,
    totalEnDimension: DOCS_COMPLETOS.length,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Declaración Responsable CAE')).toBeVisible()
    await expect(canvas.getByText('FALTANTE')).toBeVisible()
    await expect(canvas.getByText('CADUCADO')).toBeVisible()
    // Badge de requisito visible en la columna nombre (los tres valores).
    await expect(canvas.getAllByText('Obligatorio').length).toBeGreaterThan(0)
    await expect(canvas.getAllByText('Opcional').length).toBeGreaterThan(0)
    await expect(canvas.getByText('No aplica')).toBeVisible()
  },
}

export const ConDisponiblesYNa: Story = {
  args: {
    dimensionLabel: 'Trabajadores',
    documentos: DOCS_DISPONIBLES_NA,
    totalEnDimension: DOCS_DISPONIBLES_NA.length,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('DISPONIBLE')).toBeVisible()
    await expect(canvas.getByText('NA_INFO')).toBeVisible()
    await expect(canvas.getByText('1 Disponibles')).toBeVisible()
  },
}

export const SinResultados: Story = {
  args: {
    dimensionLabel: 'Maquinaria',
    documentos: [],
    totalEnDimension: 0,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/sin documentos para esta dimensión/i)).toBeVisible()
  },
}

export const SoloCumplidos: Story = {
  args: {
    dimensionLabel: 'Proveedor',
    documentos: DOCS_SOLO_APROBADOS,
    totalEnDimension: DOCS_SOLO_APROBADOS.length,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('3 Aprobados')).toBeVisible()
  },
}
