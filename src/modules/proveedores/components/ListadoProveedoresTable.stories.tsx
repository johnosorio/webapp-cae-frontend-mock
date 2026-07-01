import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'
import { fn } from 'storybook/test'
import { ListadoProveedoresTable, type ProveedorListItem } from './ListadoProveedoresTable'

// TODO: reemplazar con useQuery cuando exista el BFF (GET /suppliers?page=&q=&cumplimiento=&nivelRiesgo=)
const PROVEEDORES_MOCK: ProveedorListItem[] = [
  { id: 'p1', razonSocial: 'Iberia Automoción S.L.', cif: 'B12345678', nivelRiesgo: 'A', cumplimiento: 'no_cumple' },
  { id: 'p2', razonSocial: 'Transportes Centrales S.A.', cif: 'A87654321', nivelRiesgo: 'B', cumplimiento: 'cumple' },
  { id: 'p3', razonSocial: 'Soluciones Logísticas Levante', cif: 'B99887766', nivelRiesgo: 'C', cumplimiento: 'cumple' },
  { id: 'p4', razonSocial: 'Extintores del Cabo', cif: 'A11223344', nivelRiesgo: 'D', cumplimiento: 'no_cumple' },
  { id: 'p5', razonSocial: 'Mantenimientos Metalúrgicos', cif: 'B55443322', nivelRiesgo: 'B', cumplimiento: 'cumple' },
]

const meta = {
  component: ListadoProveedoresTable,
  tags: ['autodocs'],
  args: {
    onBuscar: fn(),
    onPaginaChange: fn(),
    onVerFicha: fn(),
  },
} satisfies Meta<typeof ListadoProveedoresTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    proveedores: PROVEEDORES_MOCK,
    total: 142,
    paginaActual: 1,
    totalPaginas: 28,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: /razón social/i })).toBeVisible()
    await expect(canvas.getByText('Iberia Automoción S.L.')).toBeVisible()
    await expect(canvas.getByText('Mostrando 5 de 142 proveedores')).toBeVisible()
  },
}

export const PrefiltradoPorNombre: Story = {
  args: {
    proveedores: PROVEEDORES_MOCK.filter((p) =>
      p.razonSocial.toLowerCase().includes('transport'),
    ),
    total: 3,
    paginaActual: 1,
    totalPaginas: 1,
    filtroTexto: 'Transport',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue('Transport')).toBeVisible()
    await expect(canvas.getByText('Mostrando 1 de 3 proveedores')).toBeVisible()
  },
}

export const SoloCumplen: Story = {
  name: 'Filtro cumplimiento — Cumple',
  args: {
    proveedores: PROVEEDORES_MOCK.filter((p) => p.cumplimiento === 'cumple'),
    total: 3,
    paginaActual: 1,
    totalPaginas: 1,
    filtroCumplimiento: 'cumple',
  },
}

export const SinResultados: Story = {
  name: 'Sin resultados — búsqueda sin coincidencias',
  args: {
    proveedores: [],
    total: 0,
    paginaActual: 1,
    totalPaginas: 1,
    filtroTexto: 'zzz-sin-coincidencias',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sin resultados')).toBeVisible()
    await expect(
      canvas.getByText(/no se encontraron proveedores que coincidan/i),
    ).toBeVisible()
    await expect(
      canvas.getByText('No hay proveedores que coincidan con la búsqueda'),
    ).toBeVisible()
  },
}

export const AplicarFiltros: Story = {
  args: {
    proveedores: PROVEEDORES_MOCK,
    total: 142,
    paginaActual: 1,
    totalPaginas: 28,
  },
  play: async ({ canvas, args }) => {
    const input = canvas.getByPlaceholderText(/construcciones/i)
    await userEvent.type(input, 'Trans')
    const btn = canvas.getByRole('button', { name: /aplicar filtros/i })
    await userEvent.click(btn)
    await expect(args.onBuscar).toHaveBeenCalledWith(
      expect.objectContaining({ texto: 'Trans' }),
    )
  },
}
