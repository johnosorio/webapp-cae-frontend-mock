import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { fn } from 'storybook/test'
import { NivelesRiesgoTable } from './NivelesRiesgoTable'
import type { NivelRiesgo } from '../types'

const NIVELES: NivelRiesgo[] = [
  { id: 'A', etiqueta: 'A - Crítico', descripcion: 'Máximo nivel de exigencia. Actividades con riesgo grave e inminente.' },
  { id: 'B', etiqueta: 'B - Alto', descripcion: 'Actividades con riesgo significativo que requieren controles estrictos.' },
  { id: 'C', etiqueta: 'C - Medio', descripcion: 'Actividades con riesgo moderado bajo supervisión habitual.' },
  { id: 'D', etiqueta: 'D - Bajo', descripcion: 'Actividades con riesgo bajo que requieren documentación básica.' },
]

const meta = {
  component: NivelesRiesgoTable,
  tags: ['autodocs'],
  args: { onChange: fn() },
} satisfies Meta<typeof NivelesRiesgoTable>

export default meta
type Story = StoryObj<typeof meta>

export const Admin: Story = {
  args: { niveles: NIVELES, readOnly: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('A - Crítico')).toBeVisible()
    await expect(canvas.getAllByRole('button', { name: /editar/i })).toHaveLength(4)
  },
}

export const ReadOnly: Story = {
  name: 'Solo lectura (PRL)',
  args: { niveles: NIVELES, readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /editar/i })).toBeNull()
    await expect(canvas.getByText('A - Crítico')).toBeVisible()
  },
}
