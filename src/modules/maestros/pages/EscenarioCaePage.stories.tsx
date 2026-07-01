import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { AuthContext } from '@app/providers/AuthProvider/AuthProvider'
import { EscenarioCaePage } from './EscenarioCaePage'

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
  component: EscenarioCaePage,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof EscenarioCaePage>

export default meta
type Story = StoryObj<typeof meta>

export const TecnicoPrl: Story = {
  name: 'Solo lectura (Técnico PRL)',
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /nuevo escenario/i })).toBeNull()
    await expect(canvas.getByText('SC-P01')).toBeVisible()
    await expect(canvas.getByText('Escenarios CAE')).toBeVisible()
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
    await expect(canvas.getByRole('button', { name: /nuevo escenario/i })).toBeVisible()
    await expect(canvas.getByText('SC-P01')).toBeVisible()
    await expect(canvas.getByText('6 activos · 7 total')).toBeVisible()
  },
}
