import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProveedorDetailPage } from './ProveedorDetailPage'

function Wrapper({ initialEntries = ['/proveedores/p01'] }: { initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/proveedores/:id" element={<ProveedorDetailPage />} />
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

// p01: arranca en la dimensión SUPPLIER (flat) → tabla de docs con incumplimientos.
// La dimensión WORKER es multi-entidad: al seleccionarla muestra la lista de 4
// trabajadores, 2 de ellos NO CUMPLE.
export const NoCumple: Story = {
  name: 'No cumple (p01) — incumplimientos',
  args: { initialEntries: ['/proveedores/p01'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByText('Iberia Automoción S.L.').length).toBeGreaterThan(0)
    await expect(canvas.getByText('NO CUMPLE')).toBeVisible()
    // SUPPLIER (flat) arranca mostrando la tabla de documentos de la empresa.
    await expect(canvas.getByText(/documentación: proveedor/i)).toBeVisible()
  },
}

// Verifica la navegación multi-entidad: seleccionar WORKER muestra la lista de
// trabajadores; pulsar "Ver documentos" abre la tabla de docs de uno concreto.
export const NavegacionTrabajadores: Story = {
  name: 'Navegación a trabajadores (p01)',
  args: { initialEntries: ['/proveedores/p01'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Seleccionar la dimensión multi-entidad "Trabajadores".
    await userEvent.click(canvas.getByText('Trabajadores'))
    // Aparece la lista de entidades con los 4 trabajadores.
    await expect(canvas.getByText('Juan García Pérez')).toBeVisible()
    await expect(canvas.getByText('Ana Martín López')).toBeVisible()
    // Abrir los documentos del primer trabajador.
    const verBotones = canvas.getAllByRole('button', { name: /ver documentos/i })
    await userEvent.click(verBotones[0])
    // Se muestra el botón de volver y la tabla del trabajador concreto.
    await expect(canvas.getByText(/volver a trabajadores/i)).toBeVisible()
  },
}

export const Cumple: Story = {
  name: 'Cumple (p02) — autorizado',
  args: { initialEntries: ['/proveedores/p02'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByText('Transportes Centrales S.A.').length).toBeGreaterThan(0)
    // "CUMPLE" aparece en dos nodos por diseño (Badge + span secundario); basta con el primero.
    await expect(canvas.getAllByText('CUMPLE')[0]).toBeVisible()
  },
}

// p99: SUPPLIER arranca con tabla vacía (empty state). El proveedor es de nivel
// de riesgo D: la regla HU-21 excluye la dimensión WORKER (0 docs requeridos
// para trabajadores en nivel D), así que en el sidebar solo deben verse las
// dimensiones PROVEEDOR y MAQUINARIA.
export const SinDocumentos: Story = {
  name: 'Sin documentos (p99, nivel D) — sin dimensión Trabajadores',
  args: { initialEntries: ['/proveedores/p99'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/sin documentos para esta dimensión/i)).toBeVisible()
    // HU-21: en nivel D no hay docs requeridos para trabajadores → sin dimensión WORKER.
    await expect(canvas.queryByText('Trabajadores')).not.toBeInTheDocument()
    // Las dimensiones que sí aplican siguen presentes.
    await expect(canvas.getByText('Maquinaria')).toBeVisible()
  },
}

// p03: panel de próximos vencimientos activo; la dimensión MACHINERY tiene un
// vehículo cuya ITV está en AVISO.
export const ProximosVencimientos: Story = {
  name: 'Próximos vencimientos (p03)',
  args: { initialEntries: ['/proveedores/p03'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/próximos vencimientos/i)).toBeVisible()
    await expect(canvas.getAllByText(/seguro rc/i).length).toBeGreaterThan(0)
  },
}
