import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { GestorDocumentosPage } from './GestorDocumentosPage'

function Wrapper({ initialEntries = ['/documentos'] }: { initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="*" element={<GestorDocumentosPage />} />
      </Routes>
    </MemoryRouter>
  )
}

const meta = {
  component: Wrapper,
  tags: ['autodocs'],
} satisfies Meta<typeof Wrapper>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { initialEntries: ['/documentos'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /gestor de documentos/i })).toBeVisible()
    await expect(canvas.getByRole('columnheader', { name: /nombre del documento/i })).toBeVisible()
    await expect(canvas.getByText('2.841')).toBeVisible()
  },
}

export const PrefiltradoCaducados: Story = {
  name: 'Prefiltrado — Cola de Revisión (?estado=CADUCADO)',
  args: { initialEntries: ['/documentos?estado=CADUCADO'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /gestor de documentos/i })).toBeVisible()
    await expect(canvas.getByText(/filtro activo/i)).toBeVisible()
  },
}

export const PrefiltradoDesdeBusqueda: Story = {
  name: 'Prefiltrado — búsqueda global (?q=Seguridad)',
  args: { initialEntries: ['/documentos?q=Seguridad'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue('Seguridad')).toBeVisible()
  },
}

export const PrefiltradoPorDimension: Story = {
  name: 'Prefiltrado — dimensión (?resourceType=WORKER)',
  args: { initialEntries: ['/documentos?resourceType=WORKER'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /gestor de documentos/i })).toBeVisible()
    // Con dimensión=trabajador solo aparecen las filas con tipoSujeto 'persona'.
    await expect(canvas.getByText('Carlos Gómez')).toBeVisible()
    await expect(canvas.getByText('Lucía Martínez')).toBeVisible()
  },
}

export const SinResultados: Story = {
  name: 'Sin resultados — búsqueda sin coincidencias',
  args: { initialEntries: ['/documentos?q=zzz-sin-coincidencias'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sin resultados')).toBeVisible()
    await expect(
      canvas.getByText(/no se encontraron documentos que coincidan/i),
    ).toBeVisible()
  },
}
