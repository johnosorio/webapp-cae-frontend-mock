import type { Meta, StoryObj } from '@storybook/react'
import { fn } from 'storybook/test'
import {
  MatrizNormativaTable,
  type Dimension,
  type DocumentoNormativo,
} from './MatrizNormativaTable'

const meta: Meta<typeof MatrizNormativaTable> = {
  component: MatrizNormativaTable,
  decorators: [
    (Story) => (
      <div className="p-6">
        <Story />
      </div>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof MatrizNormativaTable>

// TODO: reemplazar con useQuery (GET /matrices/{nivelRiesgo}/dimensiones)
const DIMENSIONES_MOCK: Dimension[] = [
  { id: 'proveedores', label: 'Proveedores', protected: true },
  { id: 'trabajador', label: 'Trabajador', protected: false },
  { id: 'maquinaria', label: 'Maquinaria', protected: false },
]

// TODO: reemplazar con useQuery (GET /matrices/{nivelRiesgo}/documentos)
const TABLA_MOCK: DocumentoNormativo[] = [
  {
    n: 1,
    nombre: 'Declaración Responsable CAE',
    codigo: 'DOC-EP-001',
    dominio: 'Cumplimiento Corporativo',
    dimensiones: { proveedores: 'OB', trabajador: 'NA', maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
  {
    n: 2,
    nombre: 'Evaluación de Riesgos',
    codigo: 'DOC-EP-005',
    dominio: 'Prevención de Riesgos',
    dimensiones: { proveedores: 'OB', trabajador: 'OP', maquinaria: 'OB' },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'S',
    renovacionDias: 730,
  },
  {
    n: 3,
    nombre: 'Planificación Preventiva',
    codigo: 'DOC-EP-007',
    dominio: 'Seguridad de Proyecto',
    dimensiones: { proveedores: 'OB', trabajador: null, maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'N',
    ocrOpt: 'N',
    renovacionDias: 730,
  },
  {
    n: 4,
    nombre: 'Aptitud Médica (PRL)',
    codigo: 'DOC-EP-012',
    dominio: 'Salud Personal',
    dimensiones: { proveedores: null, trabajador: 'OB', maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
  {
    n: 5,
    nombre: 'Mantenimiento de Vehículo',
    codigo: 'DOC-EP-022',
    dominio: 'Gestión de Activos',
    dimensiones: { proveedores: null, trabajador: null, maquinaria: 'OB' },
    bloqueaInicio: 'N',
    aprobacion: 'N',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
]

export const Default: Story = {
  args: {
    documentos: TABLA_MOCK,
    dimensiones: DIMENSIONES_MOCK,
    nivelRiesgo: 'B',
    totalDocumentos: 124,
    paginaActual: 1,
    totalPaginas: 9,
    filasPorPagina: 15,
    onPaginaChange: fn(),
    onFilasPorPaginaChange: fn(),
    onDimensionesChange: fn(),
  },
}

export const SinDocumentos: Story = {
  name: 'Sin documentos (lista vacía)',
  args: {
    ...Default.args,
    documentos: [],
    totalDocumentos: 0,
    totalPaginas: 0,
  },
}

export const DimensionMinima: Story = {
  name: 'Dimensión mínima (solo Proveedores)',
  args: {
    ...Default.args,
    dimensiones: [{ id: 'proveedores', label: 'Proveedores', protected: true }],
    documentos: TABLA_MOCK.map((d) => ({
      ...d,
      dimensiones: { proveedores: d.dimensiones.proveedores },
    })),
  },
}
