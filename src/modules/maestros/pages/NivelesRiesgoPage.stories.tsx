import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { AuthContext } from '@app/providers/AuthProvider/AuthProvider'
import { NivelesRiesgoPage } from './NivelesRiesgoPage'

const ADMIN_AUTH = {
  isAuthenticated: true,
  user: {
    userId: 'u2',
    displayName: 'Carlos Ruiz',
    email: 'carlos@ontime.es',
    roles: ['cae-admin', 'cae-equipo-prl'],
    authenticated: true,
  },
  loading: false,
  logout: () => {},
}

const meta = {
  component: NivelesRiesgoPage,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof NivelesRiesgoPage>

export default meta
type Story = StoryObj<typeof meta>

export const TecnicoPrl: Story = {
  name: 'Solo lectura (Técnico PRL)',
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /editar/i })).toBeNull()
    await expect(canvas.getByText('A - Crítico')).toBeVisible()
    await expect(canvas.getByText('Niveles de Riesgo')).toBeVisible()
  },
}

export const Admin: Story = {
  decorators: [
    (Story) => (
      <AuthContext.Provider value={ADMIN_AUTH}>
        <Story />
      </AuthContext.Provider>
    ),
  ],
  play: async ({ canvas }) => {
    const editButtons = canvas.getAllByTitle('Editar')
    await expect(editButtons).toHaveLength(4)
    await expect(canvas.getByText('A - Crítico')).toBeVisible()
    await expect(canvas.getByText('4 niveles · los identificadores A–D son fijos por normativa')).toBeVisible()
  },
}
