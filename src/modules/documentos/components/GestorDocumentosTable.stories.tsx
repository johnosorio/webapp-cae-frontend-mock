import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { expect } from 'storybook/test'
import { GestorDocumentosTable, type DocumentoListItem, type KpiDocumentos } from './GestorDocumentosTable'

// TODO: reemplazar con useQuery → GET /bff/documents
const DOCUMENTOS_MOCK: DocumentoListItem[] = [
  { id: 'd01', nombre: 'TC2 - Seguridad Social', codigo: 'DOC-88219', tipo: 'Legal/Fiscal', sujetoNombre: 'Logistics Solutions SL', tipoSujeto: 'empresa', fechaVencimiento: '2024-05-15', estado: 'CADUCADO', nivelRiesgo: 'A' },
  { id: 'd02', nombre: 'Carnet de Conducir C+E', codigo: 'EMP-3342', tipo: 'Licencia', sujetoNombre: 'Carlos Gómez', tipoSujeto: 'persona', fechaVencimiento: '2026-09-12', estado: 'APROBADO', nivelRiesgo: 'B' },
  { id: 'd03', nombre: 'Certificado ITV', codigo: 'VEH-1192', tipo: 'Técnico', sujetoNombre: 'IVECO 440 (5512-KLM)', tipoSujeto: 'vehiculo', fechaVencimiento: '2025-01-01', estado: 'PENDIENTE', nivelRiesgo: 'C' },
  { id: 'd04', nombre: 'Póliza de Seguro', codigo: 'DOC-77120', tipo: 'Seguro', sujetoNombre: 'Transportes Rápidos SA', tipoSujeto: 'empresa', fechaVencimiento: '2024-06-03', estado: 'RECHAZADO', nivelRiesgo: 'A' },
  { id: 'd05', nombre: 'Reconocimiento Médico', codigo: 'EMP-9901', tipo: 'Salud', sujetoNombre: 'Lucía Martínez', tipoSujeto: 'persona', fechaVencimiento: '2024-05-10', estado: 'CADUCADO', nivelRiesgo: 'B' },
]

const KPI_MOCK: KpiDocumentos = {
  total: 2841,
  caducados: 42,
  pendientesRevision: 156,
  proximosVencer: 89,
}

const meta = {
  component: GestorDocumentosTable,
  tags: ['autodocs'],
  args: {
    onBuscar: fn(),
    onPaginaChange: fn(),
    onVerDetalle: fn(),
    onDescargar: fn(),
  },
} satisfies Meta<typeof GestorDocumentosTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    documentos: DOCUMENTOS_MOCK,
    total: 128,
    paginaActual: 1,
    totalPaginas: 26,
    kpis: KPI_MOCK,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: /nombre del documento/i })).toBeVisible()
    await expect(canvas.getByText('TC2 - Seguridad Social')).toBeVisible()
    await expect(canvas.getByText('2.841')).toBeVisible()
  },
}

export const FiltroActivoCaducados: Story = {
  name: 'Con filtro activo — Caducados',
  args: {
    documentos: DOCUMENTOS_MOCK.filter((d) => d.estado === 'CADUCADO'),
    total: 2,
    paginaActual: 1,
    totalPaginas: 1,
    filtroEstado: 'CADUCADO',
    filtroActivoBadge: 'Caducados',
    kpis: KPI_MOCK,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/filtro activo/i)).toBeVisible()
  },
}

export const FiltrosAvanzados: Story = {
  name: 'Filtros avanzados — dimensión, tipo, proveedor, riesgo y fechas',
  args: {
    documentos: DOCUMENTOS_MOCK.filter((d) => d.tipoSujeto === 'persona'),
    total: 2,
    paginaActual: 1,
    totalPaginas: 1,
    filtroDimension: 'trabajador',
    filtroTipoDocumental: 'Salud',
    filtroProveedor: 'Lucía',
    filtroNivelRiesgo: 'B',
    filtroVencDesde: '2024-01-01',
    filtroVencHasta: '2024-12-31',
    kpis: KPI_MOCK,
  },
  play: async ({ canvas }) => {
    // Todos los controles de filtro nuevos deben estar presentes en la barra.
    await expect(canvas.getByText('Dimensión')).toBeVisible()
    await expect(canvas.getByText('Tipo documental')).toBeVisible()
    await expect(canvas.getByText('Proveedor')).toBeVisible()
    await expect(canvas.getByText('Nivel de riesgo')).toBeVisible()
    await expect(canvas.getByText('Vence desde')).toBeVisible()
    await expect(canvas.getByText('Vence hasta')).toBeVisible()
    // El input de proveedor arranca con el valor inicial pasado por props.
    await expect(canvas.getByDisplayValue('Lucía')).toBeVisible()
  },
}

export const SinKpis: Story = {
  args: {
    documentos: DOCUMENTOS_MOCK,
    total: 5,
    paginaActual: 1,
    totalPaginas: 1,
  },
}

export const SinResultados: Story = {
  name: 'Sin resultados — búsqueda sin coincidencias',
  args: {
    documentos: [],
    total: 0,
    paginaActual: 1,
    totalPaginas: 1,
    filtroTexto: 'xyz-sin-coincidencias',
    kpis: KPI_MOCK,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sin resultados')).toBeVisible()
    await expect(
      canvas.getByText(/no se encontraron documentos que coincidan/i),
    ).toBeVisible()
    await expect(
      canvas.getByText('No hay documentos que coincidan con la búsqueda'),
    ).toBeVisible()
  },
}
