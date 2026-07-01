import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { fn } from 'storybook/test'

import { EscenarioCaeTable } from './EscenarioCaeTable'
import type { EscenarioCAE } from '../types'

const ESCENARIOS: EscenarioCAE[] = [
  { id: 'SC-P01', codigo: 'SC-P01', label: 'Construcción con proyecto', activo: true },
  { id: 'SC-P02', codigo: 'SC-P02', label: 'Construcción sin proyecto', activo: true },
  { id: 'SC-P03', codigo: 'SC-P03', label: 'Empresario principal', activo: true },
  { id: 'SC-P04', codigo: 'SC-P04', label: 'Empresario titular', activo: true },
  { id: 'SC-P05', codigo: 'SC-P05', label: 'Centro ajeno', activo: true },
  { id: 'SC-P06', codigo: 'SC-P06', label: 'Titular sin trabajadores ONTIME', activo: false },
  { id: 'SC-P07', codigo: 'SC-P07', label: 'Cesión de equipos', activo: true },
]

const meta = {
  component: EscenarioCaeTable,
  tags: ['autodocs'],
  args: { onChange: fn() },
} satisfies Meta<typeof EscenarioCaeTable>

export default meta
type Story = StoryObj<typeof meta>

export const Admin: Story = {
  args: { escenarios: ESCENARIOS, readOnly: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /nuevo escenario/i })).toBeVisible()
    await expect(canvas.getByText('SC-P01')).toBeVisible()
    await expect(canvas.getByText('6 activos · 7 total')).toBeVisible()
  },
}

export const ReadOnly: Story = {
  name: 'Solo lectura (PRL)',
  args: { escenarios: ESCENARIOS, readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /nuevo escenario/i })).toBeNull()
  },
}

export const SinResultados: Story = {
  args: { escenarios: [], readOnly: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sin resultados')).toBeVisible()
    await expect(canvas.getByText('Sin escenarios que coincidan con los filtros aplicados.')).toBeVisible()
  },
}
