import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { fn } from 'storybook/test'
import { EntidadesDimensionList, type EntidadDimension } from './EntidadesDimensionList'

// TODO: reemplazar con useQuery → GET /suppliers/:id/workers | /machinery | /contracts
const TRABAJADORES: EntidadDimension[] = [
  {
    entityId: 'W-001',
    entityName: 'Juan García Pérez',
    entitySubtitle: 'DNI: 12345678A',
    estado: 'no_cumple',
    obligatorios: 3,
    cumplidos: 1,
    faltantes: 2,
  },
  {
    entityId: 'W-002',
    entityName: 'Ana Martín López',
    entitySubtitle: 'DNI: 87654321B',
    estado: 'cumple',
    obligatorios: 3,
    cumplidos: 3,
    faltantes: 0,
  },
  {
    entityId: 'W-003',
    entityName: 'Carlos Ruiz Sanz',
    entitySubtitle: 'NIE: X1234567Z',
    estado: 'no_cumple',
    obligatorios: 3,
    cumplidos: 2,
    faltantes: 1,
  },
  {
    entityId: 'W-004',
    entityName: 'María Pérez Torres',
    entitySubtitle: 'DNI: 11223344C',
    estado: 'cumple',
    obligatorios: 3,
    cumplidos: 3,
    faltantes: 0,
  },
]

// TODO: reemplazar con useQuery → GET /suppliers/:id/machinery
const VEHICULOS: EntidadDimension[] = [
  {
    entityId: 'MAQ-001',
    entityName: 'Furgoneta Renault Traffic',
    entitySubtitle: '4321-KLS',
    estado: 'cumple',
    obligatorios: 2,
    cumplidos: 2,
    faltantes: 0,
  },
  {
    entityId: 'MAQ-002',
    entityName: 'Camión Mercedes Sprinter',
    entitySubtitle: '8765-ABC',
    estado: 'cumple',
    obligatorios: 2,
    cumplidos: 2,
    faltantes: 0,
  },
]

const meta = {
  component: EntidadesDimensionList,
  tags: ['autodocs'],
} satisfies Meta<typeof EntidadesDimensionList>

export default meta
type Story = StoryObj<typeof meta>

export const ConIncumplimientos: Story = {
  args: {
    dimensionLabel: 'Trabajadores',
    entidades: TRABAJADORES,
    onVerDocumentos: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Juan García Pérez')).toBeVisible()
    // 2 cumplen, 2 no cumplen.
    await expect(canvas.getByText(/2 cumplen/i)).toBeVisible()
    await expect(canvas.getByText(/2 no cumplen/i)).toBeVisible()
  },
}

export const TodosCumplen: Story = {
  args: {
    dimensionLabel: 'Maquinaria',
    entidades: VEHICULOS,
    onVerDocumentos: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Furgoneta Renault Traffic')).toBeVisible()
    await expect(canvas.getByText(/2 cumplen/i)).toBeVisible()
  },
}

export const SinEntidades: Story = {
  args: {
    dimensionLabel: 'Contratos',
    entidades: [],
    onVerDocumentos: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/sin entidades registradas/i)).toBeVisible()
  },
}
