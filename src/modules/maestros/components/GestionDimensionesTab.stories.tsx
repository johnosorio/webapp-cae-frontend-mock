import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { GestionDimensionesTab } from './GestionDimensionesTab'

// El componente no recibe datos por props: inicializa su useState interno desde
// DIMENSIONES_INICIALES (dimensiones.mock.ts). Las stories solo controlan `readOnly`,
// que es la única prop y el eje real de variación del componente.
// TODO: reemplazar el mock interno con useQuery → GET /bff/dimensions

const meta = {
  component: GestionDimensionesTab,
  tags: ['autodocs'],
} satisfies Meta<typeof GestionDimensionesTab>

export default meta
type Story = StoryObj<typeof meta>

export const Admin: Story = {
  args: { readOnly: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /nueva dimensión/i })).toBeVisible()
    await expect(canvas.getByText('Proveedor')).toBeVisible()
    await expect(canvas.getByText('Protegida')).toBeVisible()
    await expect(canvas.getByText('3 activas · 3 total')).toBeVisible()
    // Proveedor está protegida (sin acciones); Trabajador y Maquinaria son editables.
    await expect(canvas.getAllByRole('button', { name: /^editar$/i })).toHaveLength(2)
  },
}

export const ReadOnly: Story = {
  name: 'Solo lectura (Técnico PRL)',
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /nueva dimensión/i })).toBeNull()
    await expect(canvas.queryByRole('button', { name: /^editar$/i })).toBeNull()
    await expect(canvas.getByText('Proveedor')).toBeVisible()
    await expect(canvas.getByText('3 activas · 3 total')).toBeVisible()
  },
}
