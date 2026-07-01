import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { fn } from 'storybook/test'
import {
  CumplimientoDimensionesSidebar,
  type DimensionCumplimiento,
} from './CumplimientoDimensionesSidebar'

// TODO: reemplazar con useQuery → GET /suppliers/:id/compliance/summary
// SUPPLIER es flat (contadores de documentos); WORKER/MACHINERY son multi-entidad
// (contadores de entidades) y su subtexto refleja "X/Y" entidades.
const DIMENSIONES_MIXTO: DimensionCumplimiento[] = [
  {
    id: 'supplier',
    resourceType: 'SUPPLIER',
    label: 'Proveedor',
    icono: 'building2',
    estado: 'no_cumple',
    esMultiEntidad: false,
    obligatorios: 5,
    cumplidos: 3,
    faltantes: 2,
  },
  {
    id: 'worker',
    resourceType: 'WORKER',
    label: 'Trabajadores',
    icono: 'user',
    estado: 'cumple',
    esMultiEntidad: true,
    obligatorios: 0,
    cumplidos: 0,
    faltantes: 0,
    entidadesTotal: 4,
    entidadesCumplen: 4,
  },
  {
    id: 'machinery',
    resourceType: 'MACHINERY',
    label: 'Maquinaria',
    icono: 'truck',
    estado: 'na',
    esMultiEntidad: true,
    obligatorios: 0,
    cumplidos: 0,
    faltantes: 0,
    entidadesTotal: 0,
    entidadesCumplen: 0,
  },
]

const DIMENSIONES_TODOS_CUMPLE: DimensionCumplimiento[] = [
  {
    id: 'supplier',
    resourceType: 'SUPPLIER',
    label: 'Proveedor',
    icono: 'building2',
    estado: 'cumple',
    esMultiEntidad: false,
    obligatorios: 5,
    cumplidos: 5,
    faltantes: 0,
  },
  {
    id: 'worker',
    resourceType: 'WORKER',
    label: 'Trabajadores',
    icono: 'user',
    estado: 'cumple',
    esMultiEntidad: true,
    obligatorios: 0,
    cumplidos: 0,
    faltantes: 0,
    entidadesTotal: 3,
    entidadesCumplen: 3,
  },
]

// Render interactivo: la selección de dimensión es estado local en la story
// para reflejar el comportamiento real de la barra lateral.
function InteractiveSidebar({ dimensiones }: { dimensiones: DimensionCumplimiento[] }) {
  const [activa, setActiva] = useState(dimensiones[0]?.id ?? '')
  return (
    <div className="w-72">
      <CumplimientoDimensionesSidebar
        dimensiones={dimensiones}
        dimensionActiva={activa}
        onSeleccionar={(id) => {
          setActiva(id)
          onSeleccionarSpy(id)
        }}
      />
    </div>
  )
}

const onSeleccionarSpy = fn()

const meta = {
  component: CumplimientoDimensionesSidebar,
  tags: ['autodocs'],
} satisfies Meta<typeof CumplimientoDimensionesSidebar>

export default meta
type Story = StoryObj<typeof meta>

export const Mixto: Story = {
  // args exigidos por el tipo StoryObj; el render usa InteractiveSidebar (estado propio).
  args: { dimensiones: DIMENSIONES_MIXTO, dimensionActiva: 'supplier', onSeleccionar: onSeleccionarSpy },
  render: () => <InteractiveSidebar dimensiones={DIMENSIONES_MIXTO} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // SUPPLIER flat no cumple: subtexto por documentos faltantes.
    await expect(canvas.getByText(/no cumple \(2\)/i)).toBeVisible()
    // WORKER multi-entidad cumple: subtexto por entidades "4/4".
    await expect(canvas.getByText(/cumple \(4\/4\)/i)).toBeVisible()
    // MACHINERY n/a.
    await expect(canvas.getByText('N/A')).toBeVisible()
  },
}

export const TodosCumple: Story = {
  // args exigidos por el tipo StoryObj; el render usa InteractiveSidebar (estado propio).
  args: { dimensiones: DIMENSIONES_TODOS_CUMPLE, dimensionActiva: 'supplier', onSeleccionar: onSeleccionarSpy },
  render: () => <InteractiveSidebar dimensiones={DIMENSIONES_TODOS_CUMPLE} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // SUPPLIER → "CUMPLE"; WORKER multi-entidad → "CUMPLE (3/3)".
    await expect(canvas.getAllByText(/^cumple/i)).toHaveLength(2)
  },
}
