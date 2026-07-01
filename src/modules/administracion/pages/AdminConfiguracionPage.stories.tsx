import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { AdminConfiguracionPage } from './AdminConfiguracionPage'

const meta = {
  component: AdminConfiguracionPage,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof AdminConfiguracionPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Configuración del Sistema')).toBeVisible()
    await expect(
      canvas.getByRole('tab', { name: /parámetros del sistema/i }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('tab', { name: /documentación técnica/i }),
    ).toBeVisible()
  },
}
