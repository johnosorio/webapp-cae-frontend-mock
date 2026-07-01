import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProveedoresPage } from './ProveedoresPage'

function Wrapper({ initialEntries = ['/proveedores'] }: { initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="*" element={<ProveedoresPage />} />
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
  args: { initialEntries: ['/proveedores'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /listado de proveedores/i })).toBeVisible()
    await expect(canvas.getByText(/monitorización/i)).toBeVisible()
    await expect(canvas.getByRole('columnheader', { name: /razón social/i })).toBeVisible()
  },
}

export const PrefiltradoDesdeBusqueda: Story = {
  name: 'Prefiltrado — desde búsqueda global (?q=Transport)',
  args: { initialEntries: ['/proveedores?q=Transport'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue('Transport')).toBeVisible()
  },
}
