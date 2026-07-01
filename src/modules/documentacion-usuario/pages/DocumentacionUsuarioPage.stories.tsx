import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { DocumentacionUsuarioPage } from './DocumentacionUsuarioPage'

const meta = {
  component: DocumentacionUsuarioPage,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof DocumentacionUsuarioPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Documentación de Usuario')).toBeVisible()
    await expect(canvas.getByText(/guías y documentación para el equipo prl/i)).toBeVisible()
  },
}
