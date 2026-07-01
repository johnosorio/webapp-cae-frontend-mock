import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { AuthContext } from '@app/providers/AuthProvider/AuthProvider'
import { GestionDimensionesPage } from './GestionDimensionesPage'

// La página deriva el modo (edición vs solo lectura) del rol del usuario vía useAuth:
// cae-admin → CRUD completo; cualquier otro (Técnico PRL) → solo lectura.
// Mismo patrón de override de AuthContext que EscenarioCaePage.stories.tsx.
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
  component: GestionDimensionesPage,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof GestionDimensionesPage>

export default meta
type Story = StoryObj<typeof meta>

export const TecnicoPrl: Story = {
  name: 'Solo lectura (Técnico PRL)',
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /nueva dimensión/i })).toBeNull()
    await expect(canvas.getByText('Proveedor')).toBeVisible()
    await expect(canvas.getByText('Gestionar dimensiones')).toBeVisible()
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
    await expect(canvas.getByRole('button', { name: /nueva dimensión/i })).toBeVisible()
    await expect(canvas.getByText('Proveedor')).toBeVisible()
    await expect(canvas.getByText('3 activas · 3 total')).toBeVisible()
  },
}
